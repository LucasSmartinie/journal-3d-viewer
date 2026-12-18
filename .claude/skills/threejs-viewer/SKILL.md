---
name: threejs-viewer
description: three.js practices for this module's viewer - loading GLB/OBJ, framing, display modes, render loop and memory/WebGL cleanup. Load before changing src/core, src/loaders or src/modes.
---

# three.js in this module

- three.js is pinned in package.json and bundled by Vite. Import addons from `three/addons/...`.
  Never rely on `window.THREE` (other modules may ship a different version).
- Check the pinned version's docs/changelog before using an API; things get deprecated
  (e.g. `Clock` was deprecated in r183: we use `THREE.Timer`).

## Lifecycle checklist (every viewer)

- Create in the sheet's `_onRender`, after the container is in the DOM.
- `ResizeObserver` drives `resize()`; `IntersectionObserver` pauses rendering off-screen. Both are in core.
- On close: `viewer.dispose()` (geometry, materials, textures, renderer, `forceContextLoss`).
  A journal with 5 model pages must open and close 20 times without "Too many active WebGL contexts".

## Loaders

- GLB/glTF: `GLTFLoader`; return `gltf.scene` and `gltf.animations`.
- OBJ: optional MTL via `MTLLoader.setResourcePath(<mtl folder>)`; OBJ has no animations.
- Big files: show progress and a readable error; suggest compressing with `gltf-transform`.
- Draco/meshopt decoders are a future plug-in, not a core change.

## Modes

- Contract: `attach(ctx) -> { update(delta), detach() }` (see docs/ARCHITECTURE.md).
- Rotate `ctx.pivot` (the model's parent group), not the model itself, so reset is trivial.
- Controls (`OrbitControls`) are created in `attach` and disposed in `detach`.
- Keep pure maths (angles, framing) in exported functions with unit tests.
