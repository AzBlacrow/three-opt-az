/**
 * Lee métricas reales del último frame: FPS, draw calls, triángulos y memoria GPU.
 */
export function createStats(renderer) {
  const state = {
    fps: 0,
    ms: 0,
    frames: 0,
    last: typeof performance !== 'undefined' ? performance.now() : 0,
    calls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0,
    programs: 0,
  };

  function sample() {
    const info = renderer?.info;
    if (!info) return state;

    state.calls = info.render?.calls ?? 0;
    state.triangles = info.render?.triangles ?? 0;
    state.geometries = info.memory?.geometries ?? 0;
    state.textures = info.memory?.textures ?? 0;
    state.programs = info.programs?.length ?? 0;
    return state;
  }

  function tick(now = performance.now()) {
    state.frames += 1;
    const elapsed = now - state.last;

    if (elapsed >= 500) {
      state.fps = Math.round((state.frames * 1000) / elapsed);
      state.ms = Number((elapsed / state.frames).toFixed(2));
      state.frames = 0;
      state.last = now;
    }

    return sample();
  }

  return {
    state,
    tick,
    sample,
  };
}

export function createStatsOverlay(stats) {
  if (typeof document === 'undefined') return null;

  const el = document.createElement('div');
  el.setAttribute('data-three-opt-az-stats', '');
  el.style.cssText = [
    'position:fixed',
    'left:8px',
    'top:8px',
    'z-index:9999',
    'padding:8px 10px',
    'font:12px/1.4 ui-monospace,Consolas,monospace',
    'color:#e8ffe8',
    'background:rgba(0,0,0,.62)',
    'border-radius:8px',
    'pointer-events:none',
    'white-space:pre',
  ].join(';');

  document.body.appendChild(el);

  function render() {
    const s = stats.state;
    el.textContent = [
      `FPS ${s.fps}  ${s.ms} ms`,
      `draws ${s.calls}  tris ${s.triangles}`,
      `geo ${s.geometries}  tex ${s.textures}  prog ${s.programs}`,
    ].join('\n');
  }

  return {
    el,
    render,
    dispose() {
      el.remove();
    },
  };
}
