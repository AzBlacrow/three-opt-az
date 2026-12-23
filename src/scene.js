import { optimizeSceneTextures } from './textures.js';

function ensureBounds(geometry) {
  if (!geometry) return;

  if (!geometry.boundingSphere) {
    geometry.computeBoundingSphere();
  }

  if (!geometry.boundingBox) {
    geometry.computeBoundingBox();
  }
}

/**
 * Recorre la escena y aplica mejoras que no cambian el aspecto:
 * culling correcto, bounds y texturas bien filtradas.
 */
export function optimizeScene(scene, renderer, device, options = {}) {
  if (!scene) {
    throw new Error('three-opt-az: falta la escena.');
  }

  const report = {
    meshes: 0,
    lights: 0,
    geometries: 0,
    textures: 0,
    skipped: 0,
  };

  scene.traverse((object) => {
    if (object.userData?.threeOptAzIgnore) {
      report.skipped += 1;
      return;
    }

    if (object.isMesh || object.isPoints || object.isLine) {
      report.meshes += 1;

      if (object.frustumCulled !== false) {
        object.frustumCulled = true;
      }

      if (object.geometry) {
        ensureBounds(object.geometry);
        report.geometries += 1;
      }
    }

    if (object.isLight) {
      report.lights += 1;
    }
  });

  if (options.textures !== false) {
    report.textures = optimizeSceneTextures(scene, renderer, device);
  }

  scene.updateMatrixWorld(true);
  return report;
}

/**
 * Congela matrices de un objeto estático. Úsalo solo si ese objeto no se mueve.
 */
export function freezeStatic(object) {
  if (!object) return;

  object.updateMatrixWorld(true);
  object.traverse((child) => {
    child.matrixAutoUpdate = false;
  });
  object.matrixWorldAutoUpdate = false;
}

/**
 * Vuelve a activar matrices si un objeto congelado necesita moverse.
 */
export function unfreeze(object) {
  if (!object) return;

  object.traverse((child) => {
    child.matrixAutoUpdate = true;
  });
  object.matrixWorldAutoUpdate = true;
}
