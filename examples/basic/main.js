import * as THREE from 'three';
import { optimize } from 'three-opt-az';

const container = document.getElementById('app');
const statusEl = document.getElementById('status');
const toggleOpt = document.getElementById('toggle-opt');
const toggleInstance = document.getElementById('toggle-instance');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1020);

const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
camera.position.set(0, 8, 18);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xb9d4ff, 0x1a140c, 1.1);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(8, 14, 6);
sun.castShadow = true;
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(28, 48),
  new THREE.MeshStandardMaterial({ color: 0x1b2744, roughness: 0.9 }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const boxGeometry = new THREE.BoxGeometry(0.7, 0.7, 0.7);
const palette = [0x5ee0b5, 0x6aa8ff, 0xffc857, 0xff7a90];
const materials = palette.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.15 }));

const group = new THREE.Group();
scene.add(group);

for (let i = 0; i < 180; i += 1) {
  const mesh = new THREE.Mesh(boxGeometry, materials[i % materials.length]);
  const angle = i * 0.37;
  const radius = 3 + (i % 18) * 0.55;
  mesh.position.set(Math.cos(angle) * radius, 0.45 + (i % 5) * 0.08, Math.sin(angle) * radius);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
}

const hero = new THREE.Mesh(
  new THREE.TorusKnotGeometry(1.1, 0.32, 160, 24),
  new THREE.MeshStandardMaterial({ color: 0xf4f7ff, roughness: 0.2, metalness: 0.45 }),
);
hero.position.y = 2.2;
hero.castShadow = true;
scene.add(hero);

let opt = null;
let dragging = false;
let lastX = 0;
let yaw = 0.4;

function applyOptimization() {
  opt?.dispose();
  group.traverse((child) => {
    if (child.isMesh) child.visible = true;
  });

  const leftovers = [];
  scene.traverse((child) => {
    if (child.userData?.threeOptAzInstanced) leftovers.push(child);
  });
  leftovers.forEach((child) => scene.remove(child));

  if (!toggleOpt.checked) {
    renderer.setPixelRatio(1);
    statusEl.textContent = 'Optimización apagada. El overlay de FPS sigue activo.';
    opt = optimize({
      renderer,
      scene,
      camera,
      container,
      quality: 'native',
      pixelRatio: 1,
      textures: false,
      instanceDuplicates: false,
      stats: true,
      compile: false,
    });
    return;
  }

  opt = optimize({
    renderer,
    scene,
    camera,
    container,
    quality: 'preserve',
    instanceDuplicates: toggleInstance.checked,
    stats: true,
  });

  opt.ready.then(() => {
    statusEl.textContent = `Listo · ${opt.device.mobile ? 'móvil' : 'escritorio'} · draws se actualizan en el overlay`;
  });
}

renderer.domElement.addEventListener('pointerdown', (event) => {
  dragging = true;
  lastX = event.clientX;
});

window.addEventListener('pointerup', () => {
  dragging = false;
});

window.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  yaw += (event.clientX - lastX) * 0.005;
  lastX = event.clientX;
});

toggleOpt.addEventListener('change', applyOptimization);
toggleInstance.addEventListener('change', applyOptimization);

applyOptimization();

function animate(time) {
  hero.rotation.y = time * 0.0006;
  hero.rotation.x = time * 0.0003;
  camera.position.x = Math.sin(yaw) * 18;
  camera.position.z = Math.cos(yaw) * 18;
  camera.lookAt(0, 1.2, 0);

  if (opt) {
    opt.render();
  } else {
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
