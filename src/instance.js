import * as THREE from 'three';

function materialKey(material) {
  if (!material) return 'none';
  if (Array.isArray(material)) {
    return material.map((item) => item?.uuid || 'none').join('|');
  }
  return material.uuid;
}

function canInstance(mesh) {
  if (!mesh?.isMesh || mesh.isSkinnedMesh || mesh.isInstancedMesh) return false;
  if (mesh.userData?.threeOptAzIgnore) return false;
  if (mesh.children?.length) return false;
  if (!mesh.geometry || !mesh.material) return false;
  if (Array.isArray(mesh.material)) return false;
  if (mesh.geometry.morphAttributes && Object.keys(mesh.geometry.morphAttributes).length > 0) {
    return false;
  }
  if (mesh.morphTargetInfluences?.length) return false;
  return true;
}

/**
 * Convierte mallas repetidas (misma geometría y material) en InstancedMesh.
 * El aspecto se mantiene y bajan mucho los draw calls.
 * Cambia el grafo de la escena: las referencias a las mallas originales dejan de dibujarse.
 */
export function instanceDuplicateMeshes(scene, options = {}) {
  const minCount = options.minCount ?? 3;
  const groups = new Map();

  scene.updateMatrixWorld(true);

  scene.traverse((object) => {
    if (!canInstance(object)) return;

    const key = `${object.geometry.uuid}::${materialKey(object.material)}::${object.castShadow ? 1 : 0}::${object.receiveShadow ? 1 : 0}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(object);
  });

  const created = [];
  const dummy = new THREE.Object3D();

  for (const meshes of groups.values()) {
    if (meshes.length < minCount) continue;

    const source = meshes[0];
    const instanced = new THREE.InstancedMesh(source.geometry, source.material, meshes.length);
    instanced.name = source.name ? `${source.name}_instances` : 'three-opt-az-instances';
    instanced.castShadow = source.castShadow;
    instanced.receiveShadow = source.receiveShadow;
    instanced.frustumCulled = true;
    instanced.userData.threeOptAzInstanced = true;

    meshes.forEach((mesh, index) => {
      dummy.matrix.copy(mesh.matrixWorld);
      dummy.matrix.decompose(dummy.position, dummy.quaternion, dummy.scale);
      dummy.updateMatrix();
      instanced.setMatrixAt(index, dummy.matrix);
      mesh.visible = false;
      mesh.userData.threeOptAzReplacedBy = instanced.uuid;
    });

    instanced.instanceMatrix.needsUpdate = true;
    instanced.computeBoundingSphere();
    scene.add(instanced);
    created.push({
      mesh: instanced,
      count: meshes.length,
      source: meshes,
    });
  }

  return created;
}
