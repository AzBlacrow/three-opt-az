/**
 * Detecta el tipo de dispositivo y un nivel de capacidad aproximado.
 * Sirve para aplicar ajustes de rendimiento sin cambiar el aspecto de la escena.
 */
export function detectDevice() {
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  const ua = nav.userAgent || '';
  const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const height = typeof window !== 'undefined' ? window.innerHeight : 720;
  const touchPoints = nav.maxTouchPoints || 0;
  const mobileUa = /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry/i.test(ua);
  const mobile = mobileUa || (touchPoints > 1 && Math.min(width, height) < 900);
  const cores = nav.hardwareConcurrency || 4;
  const memory = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : mobile ? 4 : 8;
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

  let tier = 'high';
  if ((mobile && (cores <= 4 || memory <= 3)) || cores <= 2 || memory <= 2) {
    tier = 'low';
  } else if (mobile || cores <= 4 || memory <= 4) {
    tier = 'medium';
  }

  return {
    mobile,
    cores,
    memory,
    dpr,
    tier,
    width,
    height,
  };
}

/**
 * Pixel ratio que conserva nitidez en pantallas retina/móviles.
 * Por encima de 2 el coste se dispara y la diferencia visual es mínima.
 */
export function recommendedPixelRatio(device, quality = 'preserve') {
  const dpr = device?.dpr || 1;

  if (quality === 'native') {
    return dpr;
  }

  if (quality === 'balanced') {
    const cap = device?.mobile ? 1.75 : 2;
    return Math.min(dpr, cap);
  }

  return Math.min(dpr, 2);
}
