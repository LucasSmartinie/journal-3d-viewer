---
name: threejs-viewer
description: three.js practices for this module's viewer - loading GLB/OBJ, framing, display modes, render loop and memory/WebGL cleanup. Load before changing src/core, src/loaders or src/modes.
---

# three.js in this module

- three.js is pinned in package.json and bundled by Vite. Import addons from `three/addons/...`.
  Never rely on `window.THREE` (other modules may ship a different version).
- Check the pinned version's docs/changelog before using an API; things get deprecated
  (e.g. `Clock` was deprecated in r183: we use `THREE.Timer`).

## Camera: initial view and automatic framing

- Terms come from `GLOSSARY.md`: **initial view**, **automatic framing**, **local camera**, **active viewer**.
- `initialView` (`{ position, target, fov }`) is optional; `null`/omitted means automatic framing from the
  model's size. Automatic framing never overwrites a saved initial view.
- `setInitialView(view)` only changes what `resetCamera()` goes back to; it never moves the local camera.
- `getLocalCamera()` / `setLocalCamera(snapshot)` read and restore the local camera (memory only, golden rule 1).

## Lighting

- Presets are plug-ins in `src/lighting` (`studio` is the default), registered in `src/catalogs.js`.
- The core imports no preset and adds no lights of its own; the host passes `options.lighting`.

## Lifecycle checklist (every viewer)

- Only the read view of the sheet has a viewer (one per view instance); the edit sheet has no 3D preview.
- The viewer is created when the active viewers pool gives the page a slot (at most 7 per client, see
  `docs/ARCHITECTURE.md`), and survives re-renders: `_onRender` calls `viewer.mount(newStage)` instead of
  creating a new one; the model reloads only when `src` changes.
- Never measure in `_onRender` (the element may not be in the DOM yet): `ResizeObserver` drives `resize()`;
  `IntersectionObserver` pauses rendering off-screen. Both are in core.
- `onContextLost` tells the host when the browser drops the WebGL context; the render loop stops and the host
  offers "Reload", restoring the local camera snapshot.
- Release the slot and `viewer.dispose()` in both `_onClose` and `_onCloseView` (geometry, materials,
  textures, renderer, `forceContextLoss`).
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
