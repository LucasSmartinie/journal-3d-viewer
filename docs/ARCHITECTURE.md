# Architecture

```
Journal page (server, synced)          Model files (Data folder)
  type journal-3d-viewer.model           .glb .gltf .obj .mtl textures
  system: file, mode, camera, light            |
        |                                      |
--------v---- each user's browser (local) -----v----------------------
  Page sheet (src/foundry, ApplicationV2)
        |  passes file URL, mode id + options, initial camera
        v
  ModelViewer (src/core/viewer.js)  -- camera state lives HERE only
        |                     |
   loaders catalog       modes catalog          lighting catalog   (src/catalogs.js)
   gltf, obj             orbit, turntable       studio
   later: stl, draco     later: animation (v1.1), physics (v2.0)
        ^                     ^                      ^
        +--- public API: game.modules.get(id).api.loaders/modes/lighting.register()
```

## Contracts

### Loader (`src/loaders/*.js`)

```js
/** @type {import("../core/registry.js").ModelLoader} */
export const myLoader = {
  id: "stl", // unique
  extensions: ["stl"], // lower-case, no dot
  async load(url, options) {
    // options come from page data (e.g. { mtl })
    return { object, animations }; // THREE.Object3D, THREE.AnimationClip[] ([] if none)
  },
};
```

### Display mode (`src/modes/*.js`)

```js
/** @type {import("../core/viewer.js").DisplayMode} */
export const myMode = {
  id: "animation",
  attach({ camera, domElement, pivot, target, options }) {
    // set up controls/listeners; options come from page data (modeOptions)
    return {
      update(delta) {}, // every frame, seconds since last frame
      detach() {}, // remove everything attach() created
    };
  },
};
```

Rules: a mode may move the camera and rotate `pivot`, never write documents. `target` is the viewer's own
vector and the viewer changes it in place (automatic framing, reset): use it directly (e.g.
`controls.target = target`), never a copy taken at `attach()`. A mode must work if
`detach()` is followed by another mode's `attach()` on the same viewer.

### Lighting preset (`src/lighting/*.js`)

```js
/** @type {import("../core/viewer.js").LightingPreset} */
export const myLighting = {
  id: "museum", // unique; stored in the page's `lighting` field
  apply({ scene, renderer }) {
    // add lights and/or set scene.environment (e.g. PMREM from the renderer)
    return {
      dispose() {}, // remove every light and free every texture/render target apply() created
    };
  },
};
```

Rules: the viewer calls `apply()` once at construction and the handle's `dispose()` once in `viewer.dispose()`.
The core adds no lights of its own and never branches on a preset id; the sheet resolves `system.lighting`
through the catalog and falls back to `studio` for unknown ids. A preset must not touch the model pivot or
anything it did not add.

## Page data (F1; spec in docs/work/f1-mvp-glb/spec.md)

`TypeDataModel` for sub-type `journal-3d-viewer.model`. Every field has a default.

| Field         | Type                                  | Default                      |
| ------------- | ------------------------------------- | ---------------------------- |
| `src`         | file path (model)                     | `""`                         |
| `mtl`         | file path (OBJ only)                  | `""`                         |
| `mode`        | string, a registered mode id          | `"orbit"`                    |
| `modeOptions` | object                                | `{}`                         |
| `initialView` | `{ position, target, fov }` or `null` | `null` (= automatic framing) |
| `background`  | colour or empty                       | `""` (theme)                 |
| `lighting`    | preset id                             | `"studio"`                   |

`src` accepts `.glb`/`.gltf` in F1 (validated in the data model). Changing `src` clears `initialView`.
`initialView` is the only field the module writes from the viewer (golden rule 1). Terms: `GLOSSARY.md`.

Declare the sub-type in `module.json` → `documentTypes.JournalEntryPage.model` in F1, together with the
data model and sheet registration in `src/foundry/index.js`.

## Plan B (if a system rejects the sub-type)

An enricher (`@Model3D[...]`) that embeds the same `ModelViewer` inside a normal text page (F5 / v1.2).

## Testing layers

| Layer        | Tool               | Where             | Guards                                     |
| ------------ | ------------------ | ----------------- | ------------------------------------------ |
| Pure logic   | Vitest             | CI + Stop hook    | framing, registries, mode maths, dispose   |
| Architecture | dependency-cruiser | CI + Stop hook    | core free of Foundry, plug-ins independent |
| Style/rules  | ESLint + Prettier  | every edit + CI   | Foundry globals outside src/foundry, etc.  |
| Integration  | Manual             | orchestrator's PC | real Foundry V14, two users, WebGL cleanup |
