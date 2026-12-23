# three-opt-az

Metes esto en un proyecto de Three.js y te quita trabajo sucio de rendimiento: pixel ratio, texturas, culling, resize, pausa en segundo plano y fugas de memoria. No cambia el look de la escena a propósito. No simplifica mallas ni baja texturas de tamaño.

Funciona encima de lo que ya tienes. Sigues creando tu `renderer`, `scene` y `camera` igual que siempre.

## Probarlo en local

```bash
git clone https://github.com/AzBlacrow/three-opt-az.git
cd three-opt-az
npm install
npm start
```

Abre http://localhost:4173

Ahí hay una escena con muchas cajas repetidas. Si activas “Instanciar mallas repetidas”, los draw calls bajan de golpe y las cajas se ven igual. Arrastra para girar la cámara.

```bash
npm test
```

Hace falta Node 18+ y Three.js r160 o más nuevo.

## Meterlo en tu proyecto

Todavía no está en npm. Lo más simple es copiar la carpeta `src` a tu repo, por ejemplo `vendor/three-opt-az` o `libs/three-opt-az`.

### Si usas Vite, Webpack o similar

```js
import * as THREE from 'three';
import { optimize } from './vendor/three-opt-az/index.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);

document.body.appendChild(renderer.domElement);

const opt = optimize({
  renderer,
  scene,
  camera,
  container: document.body,
});

function animate() {
  // tu lógica de siempre
  opt.render();
  requestAnimationFrame(animate);
}

animate();
```

`optimize()` ya se encarga del resize. Si tu código también llama a `renderer.setSize`, puedes dejar `autoResize: false`.

### Si ya tienes tu propio loop

No hace falta tirarlo. Dos opciones:

```js
const opt = optimize({ renderer, scene, camera });

function animate() {
  controls.update();
  if (opt.shouldRender()) {
    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
}
```

O deja que three-opt-az pinte por ti:

```js
opt.start((time) => {
  controls.update();
  mesh.rotation.y = time * 0.001;
});
```

`opt.render()` no pinta nada si la pestaña está oculta. Eso es a propósito.

### Si cargas un GLB después

`optimize()` recorre la escena en el momento en que lo llamas. Si el modelo llega más tarde:

```js
loader.load('modelo.glb', (gltf) => {
  scene.add(gltf.scene);
  opt.refresh();
});
```

`refresh()` vuelve a preparar texturas y bounds. Si activaste `instanceDuplicates`, también reintenta agrupar mallas repetidas.

### HTML sin bundler

```html
<script type="importmap">
  {
    "imports": {
      "three": "./node_modules/three/build/three.module.js",
      "three-opt-az": "./vendor/three-opt-az/index.js"
    }
  }
</script>
<script type="module" src="./main.js"></script>
```

En `main.js` importas igual: `import { optimize } from 'three-opt-az';`

## Qué conviene activar y qué no

Por defecto three-opt-az no toca el grafo de la escena. Prepara renderer, texturas y culling, y ya.

```js
optimize({
  renderer,
  scene,
  camera,
  quality: 'preserve', // 'balanced' o 'native'
  instanceDuplicates: false,
  stats: false,
});
```

`quality: 'preserve'` usa `Math.min(devicePixelRatio, 2)`. En casi todas las pantallas se ve igual de nítido, y en muchos celulares evita pintar a DPR 3. Si de verdad necesitas el DPR completo, usa `'native'`. `'balanced'` baja un poco más el pixel ratio en móvil.

`instanceDuplicates: true` junta mallas que comparten geometría y material en un `InstancedMesh`. El aspecto no cambia, pero las mallas originales quedan ocultas. Si tu código guarda esas referencias para moverlas o hacer raycast, no lo actives, o marca esas mallas con:

```js
mesh.userData.threeOptAzIgnore = true;
```

`stats: true` pone un overlay con FPS, draw calls, triángulos y memoria. Útil mientras mides. En producción yo lo quitaría.

## Cuando cambias de escena o cierras el visor

Three.js no libera solo la memoria de GPU. Si quitas un modelo y no haces dispose, la RAM de vídeo se queda pillada.

```js
import { disposeObject, freezeStatic } from './vendor/three-opt-az/index.js';

disposeObject(modeloViejo);
scene.remove(modeloViejo);

// solo si ese objeto no se va a mover nunca
freezeStatic(edificio);
```

`freezeStatic` apaga `matrixAutoUpdate`. Si luego animas ese objeto, no se va a mover. Para deshacerlo está `unfreeze`.

Al destruir todo el visor:

```js
opt.dispose();
```

Eso quita listeners y el overlay. El renderer lo sigues manejando tú, o llamas a `opt.disposeRenderer()` si también quieres soltar el contexto WebGL.

## Cosas que no hace

No comprime GLB, no pasa texturas a KTX2 y no reescribe tus shaders. Si el modelo pesa 80 MB, eso se arregla en el export o con una herramienta tipo glTF Transform. three-opt-az entra cuando la escena ya está en el navegador.

Tampoco adivina qué objetos son estáticos. Congelar matrices o instanciar duplicados lo decides tú, porque si se hace solo se rompen animaciones y controles.

## Archivos

- `src/` — la librería
- `examples/basic/` — la demo
- `scripts/serve.js` — servidor mínimo para abrir la demo
- `scripts/test.js` — pruebas rápidas en Node

Licencia MIT.
