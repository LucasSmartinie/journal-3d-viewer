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
   loaders catalog       modes catalog          (src/catalogs.js)
   gltf, obj             orbit, turntable
   later: stl, draco     later: animation (v1.1), physics (v2.0)
        ^                     ^
        +--- public API: game.modules.get(id).api.loaders/modes.register()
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

Rules: a mode may move the camera and rotate `pivot`, never write documents. A mode must work if
`detach()` is followed by another mode's `attach()` on the same viewer.

## Page data (F1, planned)

`TypeDataModel` for sub-type `journal-3d-viewer.model`. Every field has a default.

| Field         | Type                         | Default      |
| ------------- | ---------------------------- | ------------ |
| `src`         | file path (model)            | `""`         |
| `mtl`         | file path (OBJ only)         | `""`         |
| `mode`        | string, a registered mode id | `"orbit"`    |
| `modeOptions` | object                       | `{}`         |
| `camera`      | `{ position, target, fov }`  | auto-frame   |
| `background`  | colour or empty              | `""` (theme) |
| `lighting`    | preset id                    | `"studio"`   |
| `autoFrame`   | boolean                      | `true`       |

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
| Integration  | Playwright         | orchestrator's PC | real Foundry V14, two users, WebGL cleanup |
