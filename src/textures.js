import * as THREE from 'three';

const COLOR_MAPS = [
  'map',
  'emissiveMap',
  'sheenColorMap',
  'specularColorMap',
];

const DATA_MAPS = [
  'alphaMap',
  'aoMap',
  'bumpMap',
  'displacementMap',
  'metalnessMap',
  'normalMap',
  'roughnessMap',
  'clearcoatMap',
  'clearcoatNormalMap',
  'clearcoatRoughnessMap',
  'sheenRoughnessMap',
  'transmissionMap',
  'thicknessMap',
  'specularIntensityMap',
  'iridescenceMap',
  'iridescenceThicknessMap',
  'anisotropyMap',
];

function maxAnisotropy(renderer, device) {
  const gpuMax = renderer?.capabilities?.getMaxAnisotropy?.() ?? 1;
  if (device?.tier === 'low') return Math.min(4, gpuMax);
  if (device?.mobile) return Math.min(8, gpuMax);
  return Math.min(16, gpuMax);
}

function prepareTexture(texture, { color, anisotropy }) {
  if (!texture || !texture.isTexture) return false;

  let changed = false;

  if (texture.generateMipmaps !== false && texture.minFilter === THREE.LinearFilter) {
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    changed = true;
  }

  if (texture.magFilter !== THREE.NearestFilter && texture.magFilter !== THREE.LinearFilter) {
    texture.magFilter = THREE.LinearFilter;
    changed = true;
  }

  if (typeof texture.anisotropy === 'number' && texture.anisotropy < anisotropy) {
    texture.anisotropy = anisotropy;
    changed = true;
  }

  if (color && (!texture.colorSpace || texture.colorSpace === THREE.NoColorSpace)) {
    texture.colorSpace = THREE.SRGBColorSpace;
    changed = true;
  }

  if (changed) {
    texture.needsUpdate = true;
  }

  return changed;
}

/**
 * Prepara texturas de un material: mipmaps, filtrado y anisotropía.
 * Mejora nitidez a distancia y reduce aliasing, sin recortar resolución.
 */
export function optimizeMaterial(material, renderer, device) {
  if (!material) return 0;

  const materials = Array.isArray(material) ? material : [material];
  const anisotropy = maxAnisotropy(renderer, device);
  let touched = 0;

  for (const mat of materials) {
    if (!mat) continue;

    for (const key of COLOR_MAPS) {
      if (prepareTexture(mat[key], { color: true, anisotropy })) touched += 1;
    }

    for (const key of DATA_MAPS) {
      if (key === 'specularColorMap') continue;
      if (prepareTexture(mat[key], { color: false, anisotropy })) touched += 1;
    }

    if (mat.envMap && prepareTexture(mat.envMap, { color: true, anisotropy })) {
      touched += 1;
    }
  }

  return touched;
}

export function optimizeSceneTextures(scene, renderer, device) {
  let touched = 0;

  scene.traverse((object) => {
    if (object.material) {
      touched += optimizeMaterial(object.material, renderer, device);
    }
  });

  if (scene.background?.isTexture) {
    if (prepareTexture(scene.background, { color: true, anisotropy: maxAnisotropy(renderer, device) })) {
      touched += 1;
    }
  }

  if (scene.environment?.isTexture) {
    if (prepareTexture(scene.environment, { color: true, anisotropy: maxAnisotropy(renderer, device) })) {
      touched += 1;
    }
  }

  return touched;
}
