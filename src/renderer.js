import * as THREE from 'three';
import { recommendedPixelRatio } from './device.js';

/**
 * Ajusta el renderer para nitidez y estabilidad.
 * Respeta tone mapping, sombras y antialias que el proyecto ya haya definido.
 */
export function prepareRenderer(renderer, options = {}, device = {}) {
  if (!renderer) {
    throw new Error('three-opt-az: falta el renderer.');
  }

  const quality = options.quality || 'preserve';
  const pixelRatio = typeof options.pixelRatio === 'number'
    ? options.pixelRatio
    : recommendedPixelRatio(device, quality);

  renderer.setPixelRatio(pixelRatio);

  if (!renderer.outputColorSpace) {
    renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  if (renderer.shadowMap && options.shadows === true) {
    renderer.shadowMap.enabled = true;
  }

  const canvas = renderer.domElement;
  if (canvas) {
    canvas.style.display = canvas.style.display || 'block';
    canvas.style.touchAction = canvas.style.touchAction || 'none';
  }

  return { pixelRatio };
}

export function resizeRenderer(renderer, camera, container) {
  const width = container?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1);
  const height = container?.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 1);
  const safeWidth = Math.max(1, width);
  const safeHeight = Math.max(1, height);

  renderer.setSize(safeWidth, safeHeight, false);

  if (camera) {
    if (camera.isPerspectiveCamera) {
      camera.aspect = safeWidth / safeHeight;
      camera.updateProjectionMatrix();
    } else if (camera.isOrthographicCamera) {
      const aspect = safeWidth / safeHeight;
      const frustumHeight = camera.top - camera.bottom;
      const frustumWidth = frustumHeight * aspect;
      camera.left = -frustumWidth / 2;
      camera.right = frustumWidth / 2;
      camera.updateProjectionMatrix();
    }
  }

  return { width: safeWidth, height: safeHeight };
}

export async function compileScene(renderer, scene, camera) {
  if (!renderer || !scene || !camera) return;

  if (typeof renderer.compileAsync === 'function') {
    await renderer.compileAsync(scene, camera);
    return;
  }

  if (typeof renderer.compile === 'function') {
    renderer.compile(scene, camera);
  }
}
