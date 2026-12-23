import { resizeRenderer } from './renderer.js';

/**
 * Controla resize, pausa en segundo plano y un loop opcional.
 * No obliga a abandonar el loop que el proyecto ya tenga.
 */
export function createLoopController({
  renderer,
  scene,
  camera,
  container,
  pauseWhenHidden = true,
  autoResize = true,
  onResize,
} = {}) {
  let running = false;
  let frameId = 0;
  let hidden = typeof document !== 'undefined' ? document.hidden : false;
  let userLoop = null;

  const target = container || renderer?.domElement?.parentElement || (typeof window !== 'undefined' ? window : null);

  function resize() {
    if (!renderer) return;
    const size = resizeRenderer(renderer, camera, container || renderer.domElement?.parentElement);
    onResize?.(size);
    return size;
  }

  function onVisibility() {
    hidden = document.hidden;
  }

  function onWindowResize() {
    resize();
  }

  if (typeof window !== 'undefined' && autoResize) {
    window.addEventListener('resize', onWindowResize);
    resize();
  }

  if (typeof document !== 'undefined' && pauseWhenHidden) {
    document.addEventListener('visibilitychange', onVisibility);
  }

  function frame(time) {
    if (!running) return;
    frameId = requestAnimationFrame(frame);

    if (pauseWhenHidden && hidden) return;

    userLoop?.(time);
  }

  return {
    resize,
    get hidden() {
      return hidden;
    },
    shouldRender() {
      return !(pauseWhenHidden && hidden);
    },
    start(loop) {
      userLoop = loop;
      if (running) return;
      running = true;
      frameId = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
    },
    render() {
      if (!renderer || !scene || !camera) return false;
      if (pauseWhenHidden && hidden) return false;
      renderer.render(scene, camera);
      return true;
    },
    dispose() {
      this.stop();
      if (typeof window !== 'undefined' && autoResize) {
        window.removeEventListener('resize', onWindowResize);
      }
      if (typeof document !== 'undefined' && pauseWhenHidden) {
        document.removeEventListener('visibilitychange', onVisibility);
      }
    },
    target,
  };
}
