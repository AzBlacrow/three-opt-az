function disposeMaterial(material, seen) {
  if (!material || seen.has(material)) return;
  seen.add(material);

  for (const value of Object.values(material)) {
    if (value && value.isTexture && !seen.has(value)) {
      seen.add(value);
      value.dispose();
    }
  }

  material.dispose();
}

/**
 * Libera geometrías, materiales y texturas de un objeto y sus hijos.
 * Evita fugas de memoria GPU al cambiar de escena o destruir modelos.
 */
export function disposeObject(root) {
  if (!root) return;

  const seen = new Set();

  root.traverse((object) => {
    if (object.geometry && !seen.has(object.geometry)) {
      seen.add(object.geometry);
      object.geometry.dispose();
    }

    if (object.material) {
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        disposeMaterial(material, seen);
      }
    }
  });
}

export function disposeRenderer(renderer) {
  if (!renderer) return;
  renderer.dispose();
  renderer.forceContextLoss?.();
  renderer.domElement?.remove();
}
