# Architecture

```
Journal page (server, synced)          Model files (Data folder)
  type journal-3d-viewer.model           .glb .gltf .obj .mtl textures
  system: src, mode, initialView, lighting       |
        |                                      |
--------v---- each user's browser (local) -----v----------------------
  Page sheet / model window (src/foundry, ApplicationV2), each with a ViewerHost
        |  passes file URL, mode id + options, initial view (or null)
        v
  ModelViewer (src/core/viewer.js)  -- live camera state lives HERE
        |  (local camera snapshots of turned-off viewers live in memory in the
        |   active viewers pool, src/core/active-viewers.js; never in a document)
        |                     |
   loaders catalog       modes catalog          lighting catalog   (src/catalogs.js)
   gltf, obj             orbit, turntable       studio, soft, dramatic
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
    // options come from page data (e.g. { mtl }) plus an optional
    // onProgress(loaded, total): call it with bytes downloaded so far and the total (0 when unknown)
    return { object, animations, warnings }; // THREE.Object3D, THREE.AnimationClip[] ([] if none)
  },
};
```

`warnings` is optional: `{ code: string, count?: number }[]`, partial problems that do not stop the model from
showing. Codes carry no text (core is framework-free); `src/foundry` translates them into a discreet line at the
bottom of the viewer. Codes in use: `materialsMissing` (OBJ whose `.mtl` could not be fetched or read: default
material) and `texturesMissing` with `count` (textures not found even as `.webp` or with the Media Optimizer's
normalized name; their maps are removed from the material and the URLs go to the console). A loader that has
nothing to report omits it or returns `[]`.

### Display mode (`src/modes/*.js`)

```js
/** @type {import("../core/viewer.js").DisplayMode} */
export const myMode = {
  id: "animation",
  label: "MYMODULE.Mode.Animation.Label", // optional translation key; the edit sheet shows the id without it
  // Optional: options the mode declares. The edit sheet builds one field per descriptor and saves it as
  // system.modeOptions.<key>; nothing in the sheet or the core asks which mode it is.
  options: [
    {
      key: "speed",
      type: "number",
      default: 30,
      min: 0,
      max: 180,
      step: 5,
      label: "MYMODULE.Speed",
      hint: "MYMODULE.SpeedHint",
    },
    { key: "loop", type: "boolean", default: true, label: "MYMODULE.Loop" },
    {
      key: "clip",
      type: "choice",
      default: "idle",
      choices: [{ value: "idle", label: "MYMODULE.Idle" }],
      label: "MYMODULE.Clip",
    },
  ],
  attach({ camera, domElement, pivot, target, options }) {
    // set up controls/listeners; options are the page's modeOptions already resolved (see below)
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

Options: descriptor types are `number` (`min`/`max`/`step` optional), `boolean` and `choice` (`choices: [{ value,
label }]`). `label`, `hint` and choice labels are translation keys; the core and the modes never translate. The host
passes `resolveModeOptions(mode.options, system.modeOptions)` (`src/core/mode-options.js`) to `setMode`: missing or
invalid values become the default, numbers are converted and clamped to `min`/`max`, unknown choices become the
default and keys the mode does not declare are dropped. A mode without `options` gets `{}`, and should still tolerate
missing options when called directly. The edit sheet saves the resolved options of the selected mode merged into
`modeOptions`, so another mode's options stay saved and come back when the GM switches back to it. Keys are shared
across modes; each mode only reads the keys it declares. `setMode` with a different mode puts the pivot back upright;
the same mode with new options keeps it. A saved `mode` id that is not registered falls
back to `orbit` when the page is read.

### Lighting preset (`src/lighting/*.js`)

```js
/** @type {import("../core/viewer.js").LightingPreset} */
export const myLighting = {
  id: "museum", // unique; stored in the page's `lighting` field
  label: "MYMODULE.Lighting.Museum", // optional translation key; the edit sheet shows the id without it
  apply({ scene, renderer }) {
    // add lights and/or set scene.environment (e.g. PMREM from the renderer)
    return {
      dispose() {}, // remove every light and free every texture/render target apply() created
    };
  },
};
```

Rules: the viewer calls `apply()` at construction and again through `viewer.setLighting(preset)`, which first calls
the current handle's `dispose()` (`null` leaves the scene without lights); `viewer.dispose()` disposes the last one.
The core adds no lights of its own and never branches on a preset id; the edit sheet lists the catalog (label or id)
and the host resolves `system.lighting` through it, falling back to `studio` for unknown ids. A preset must not
touch the model pivot or anything it did not add, and must leave the scene as it found it after `dispose()`.
Built-in: `studio` (room environment + key light, default), `soft` (hemisphere + weak key, no environment) and
`dramatic` (strong side key + rim + faint fill, no environment).

### Background

`system.background` is `""` (transparent, the default, DECISIONS #14) or a `#rrggbb` colour. The renderer is always
created with alpha; `viewer.setBackground(color)` sets an opaque clear colour or, for `""`, a transparent one. The
edit view shows a "transparent background" box (not a page field) and a `<color-picker>`; the submitted value goes
through `resolveBackgroundSubmit` (`src/core/page-rules.js`): transparent → `""`, a valid colour normalized, an
invalid one keeps the previous colour or `DEFAULT_SOLID_BACKGROUND` (`#202020`).

### Active viewers pool (`src/core/active-viewers.js`)

Browsers allow only a few WebGL contexts, so one pool per client (`src/foundry/active-viewers.js`) decides which
viewers hold one. Pure module: no Foundry, no WebGL, no timers.

```js
const handle = pool.register(pageUuid, {
  onActivate(snapshot) {}, // create the viewer; restore `snapshot` (or null) as the local camera
  onDeactivate() {}, // dispose the viewer and return its local camera snapshot (or null)
  onBlock() {}, // show "too many viewers" with a "load here" button
  isConnected() {}, // optional: false once the page is no longer shown, so its slot is freed
});
handle.show(); // page entered the visible area: ask for a slot
handle.hide(); // page left the visible area (keeps its slot until someone needs it)
handle.loadHere(); // take a slot even if every active viewer is visible
handle.release(); // free the slot for good (sheet closed, page hidden, no file, error)
```

Rules: at most 7 active viewers per client (`ACTIVE_VIEWER_LIMIT`), across every journal. A viewer turns on only
when visible; when one more needs a slot, the active viewer off screen the longest is turned off (its
`onDeactivate` runs before the new `onActivate`); if every active one is visible, the request is blocked until a
slot frees up or `loadHere()`. Camera snapshots are kept per key in memory only, vanish when Foundry reloads and
are never written to a document (golden rule 1).

### Viewer hosts (`src/foundry/viewer-host.js`)

`ViewerHost` runs one viewer inside a Foundry app: its pool slot, the visibility observer, loading (progress,
warnings, errors), the status overlay, context loss + reload, the move between browser windows, and applying a
changed mode, mode options, background or lighting preset to an open viewer (only what changed, without reloading
the model or moving the local camera). It reads the data on every call through `data()` and never writes
to a document: save/clear initial view stay in the app. Markup comes from the shared partial `templates/viewer.hbs`.

| Host                                    | Pool key        | Takes its slot                         | Window moves                               |
| --------------------------------------- | --------------- | -------------------------------------- | ------------------------------------------ |
| `ModelPageSheet` (page in a journal)    | page uuid       | when visible (IntersectionObserver)    | `openDetachedWindow`/`closeDetachedWindow` |
| `ModelWindow` ("Open in window", local) | `window:<uuid>` | at once, like "load here", when opened | `_onDetach`/`_onAttach`                    |

`ModelWindow` (`src/foundry/model-window.js`): `HandlebarsApplicationMixin(ApplicationV2)`, resizable, one per page
(id from the page uuid). It registers in `page.apps`, so Foundry re-renders it on page updates (same viewer and local
camera while `src` is unchanged) and closes it when the page is deleted. Closing releases the slot and disposes the
viewer. The constructor takes `{ page }` (live page) or `{ snapshot }` (a copy of the page data, for showing a model
to players); only a window opened from the page may save or clear the initial view, and only for users who can edit
the page.

### Show to players (`src/core/show-model.js`, `src/foundry/show-model.js`)

- Query `journal-3d-viewer.showModel` (`SHOW_MODEL_QUERY`), registered in `CONFIG.queries` on `init`. The GM sends it
  with `foundry.documents.User.queryMany(users, name, payload, { timeout: 10000 })` to the connected non-GM users
  chosen in a DialogV2 ("All connected players" or one box per player). Results are counted with
  `summarizeShowResults` and reported with `JOURNAL3D.Show.Shown` / `JOURNAL3D.Show.Failed`.
- Payload (`buildShowPayload(page)`, validated on arrival by `parseShowPayload`): exactly `uuid`, `name`, `src`, `mtl`,
  `mode`, `modeOptions`, `initialView`, `lighting`, `background`, as plain deep-copied data. Unknown keys are dropped,
  wrong types fall back to the page defaults, a missing uuid or a `src` that is not an accepted model gives null. No
  camera state of the sender ever travels, and the flow writes no document (golden rule 1).
- The receiver (`createShowModelHandler`) throws unless the sender `user.isGM` (every user has `QUERY_USER` by
  default) or the payload is invalid; core turns the throw into a rejected result, which the GM counts as failed.
  Otherwise it calls `ModelWindow.show(snapshot)` and answers `{ ok: true }`.
- One window per uuid: an open snapshot window takes the new snapshot and comes to the front (same `src`: same viewer
  and local camera); an open window of the live page is kept as is and comes to the front. "Open in window" on a
  snapshot window turns it into a window of the live page. A snapshot window's title is the page name only when this
  user can see the page at LIMITED (`fromUuidSync`), else the "3D Model" label.
- The "Show to players" tool (`journal3dShowPlayers`, `fa-eye`) appears in the viewer toolbar of the page and of the
  model window only for `game.user.isGM`.

## Module settings (`src/foundry/settings.js`)

Both `client` scope (per browser), shown in the settings window, `requiresReload: true`:

| Key                | Type                        | Default   | Effect                                                 |
| ------------------ | --------------------------- | --------- | ------------------------------------------------------ |
| `maxActiveViewers` | number 1–16                 | `7`       | limit of the active viewers pool (`activeViewerLimit`) |
| `renderQuality`    | `"quality"`/`"performance"` | `quality` | renderer `antialias` and `maxPixelRatio` (2 or 1)      |

The pure rules live in `src/core/client-options.js`; the core never reads settings. The client pool
(`src/foundry/active-viewers.js`, `activeViewers()`) is created on first use with the configured limit, and every
`ViewerHost` passes `configuredRenderOptions()` to `new ModelViewer`.

## Page data (F1; spec in docs/work/f1-mvp-glb/spec.md)

`TypeDataModel` for sub-type `journal-3d-viewer.model`. Every field has a default.

| Field         | Type                                  | Default                      |
| ------------- | ------------------------------------- | ---------------------------- |
| `src`         | file path (model)                     | `""`                         |
| `mtl`         | file path (OBJ only)                  | `""`                         |
| `mode`        | string, a registered mode id          | `"orbit"`                    |
| `modeOptions` | object                                | `{}`                         |
| `initialView` | `{ position, target, fov }` or `null` | `null` (= automatic framing) |
| `background`  | colour or empty                       | `""` (transparent)           |
| `lighting`    | preset id                             | `"studio"`                   |

`src` accepts `.glb`, `.gltf` and `.obj` (validated in the data model). Changing `src` clears `initialView`.
`mtl` only matters for OBJ (the edit view shows it only when `src` is an `.obj`) and accepts empty or a `.mtl` path;
empty = the file named on the OBJ's `mtllib` line, in the OBJ's folder.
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
