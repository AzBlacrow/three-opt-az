import * as THREE from 'three';
import {
  detectDevice,
  recommendedPixelRatio,
  optimizeScene,
  instanceDuplicateMeshes,
  disposeObject,
  freezeStatic,
} from '../src/index.js';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

const device = detectDevice();
assert(typeof device.dpr === 'number', 'detectDevice debe devolver dpr');
assert(recommendedPixelRatio({ dpr: 3, mobile: false }, 'preserve') === 2, 'preserve limita a 2');
assert(recommendedPixelRatio({ dpr: 3, mobile: false }, 'native') === 3, 'native conserva dpr');

const scene = new THREE.Scene();
const geometry = new THREE.BoxGeometry(1, 1, 1);
const material = new THREE.MeshStandardMaterial({ color: 0x44aa88 });

for (let i = 0; i < 6; i += 1) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.x = i * 2;
  scene.add(mesh);
}

const unique = new THREE.Mesh(new THREE.SphereGeometry(0.5), material);
scene.add(unique);

const fakeRenderer = {
  capabilities: { getMaxAnisotropy: () => 8 },
};

const report = optimizeScene(scene, fakeRenderer, device);
assert(report.meshes === 7, `se esperaban 7 mallas, hubo ${report.meshes}`);
assert(geometry.boundingSphere, 'la geometría debe tener boundingSphere');

const groups = instanceDuplicateMeshes(scene, { minCount: 3 });
assert(groups.length === 1, 'debe crear un grupo de instancias');
assert(groups[0].count === 6, 'debe instanciar las 6 cajas');
assert(unique.visible === true, 'la esfera única debe seguir visible');

const frozen = new THREE.Group();
frozen.add(new THREE.Mesh(geometry, material));
freezeStatic(frozen);
assert(frozen.matrixAutoUpdate === false, 'freezeStatic debe apagar matrixAutoUpdate');

disposeObject(scene);

console.log('three-opt-az: tests ok');
console.log(report);
