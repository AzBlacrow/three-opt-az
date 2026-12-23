import { detectDevice } from './device.js';
import { compileScene, prepareRenderer } from './renderer.js';
import { optimizeScene } from './scene.js';
import { instanceDuplicateMeshes } from './instance.js';
import { createLoopController } from './loop.js';
import { createStats, createStatsOverlay } from './stats.js';
import { disposeObject, disposeRenderer } from './dispose.js';

/**
 * Punto de entrada de la librería.
 *
 * Uso mínimo:
 *   const opt = optimize({ renderer, scene, camera });
 *   function animate() {
 *     opt.render();
 *     requestAnimationFrame(animate);
 *   }
 */
export function optimize({
  renderer,
  scene,
  camera,
  container,
  quality = 'preserve',
  pixelRatio,
  autoResize = true,
  pauseWhenHidden = true,
  compile = true,
  textures = true,
  instanceDuplicates = false,
  instanceMinCount = 3,
  stats: showStats = false,
  shadows,
} = {}) {
  if (!renderer || !scene || !camera) {
    throw new Error('three-opt-az: optimize() necesita renderer, scene y camera.');
  }

  const device = detectDevice();
  const rendererInfo = prepareRenderer(renderer, { quality, pixelRatio, shadows }, device);
  const sceneReport = optimizeScene(scene, renderer, device, { textures });

  let instances = [];
  if (instanceDuplicates) {
    instances = instanceDuplicateMeshes(scene, { minCount: instanceMinCount });
  }

  const stats = createStats(renderer);
  const overlay = showStats ? createStatsOverlay(stats) : null;

  const loop = createLoopController({
    renderer,
    scene,
    camera,
    container,
    autoResize,
    pauseWhenHidden,
  });

  const ready = compile ? compileScene(renderer, scene, camera) : Promise.resolve();

  const api = {
    device,
    quality,
    pixelRatio: rendererInfo.pixelRatio,
    report: {
      ...sceneReport,
      instances: instances.reduce((sum, item) => sum + item.count, 0),
      instanceGroups: instances.length,
    },
    stats: stats.state,
    ready,
    refresh() {
      const nextDevice = detectDevice();
      api.device = nextDevice;
      prepareRenderer(renderer, { quality, pixelRatio, shadows }, nextDevice);
      const nextReport = optimizeScene(scene, renderer, nextDevice, { textures });
      if (instanceDuplicates) {
        instances = instanceDuplicateMeshes(scene, { minCount: instanceMinCount });
      }
      api.report = {
        ...nextReport,
        instances: instances.reduce((sum, item) => sum + item.count, 0),
        instanceGroups: instances.length,
      };
      loop.resize();
      return api.report;
    },
    resize() {
      return loop.resize();
    },
    shouldRender() {
      return loop.shouldRender();
    },
    render() {
      if (!loop.shouldRender()) return false;
      renderer.render(scene, camera);
      stats.tick();
      overlay?.render();
      return true;
    },
    start(update) {
      loop.start((time) => {
        update?.(time, api);
        api.render();
      });
    },
    stop() {
      loop.stop();
    },
    disposeScene(root = scene) {
      disposeObject(root);
    },
    dispose() {
      loop.dispose();
      overlay?.dispose();
    },
    disposeRenderer() {
      api.dispose();
      disposeRenderer(renderer);
    },
  };

  return api;
}
