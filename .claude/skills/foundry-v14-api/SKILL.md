---
name: foundry-v14-api
description: Foundry VTT V14 API reference for this module - ApplicationV2, journal page sub-types, TypeDataModel, sheets, hooks, file picker, i18n. Load before writing or changing anything in src/foundry/, or when unsure whether an API exists in V14.
---

# Foundry VTT V14 API notes

Official docs (V14): https://foundryvtt.com/api/v14/
Sub-types guide: https://foundryvtt.com/article/module-sub-types
Release notes: https://foundryvtt.com/releases/

## Rules of thumb

- Target **V14 only** (`compatibility.minimum: "14"`). Do not copy V10–V12 examples (`Application`,
  `FormApplication`, `JournalPageSheet` from `appv1`) without checking the V14 docs: appv1 is legacy.
- Use namespaced classes: `foundry.applications.api.ApplicationV2`, `HandlebarsApplicationMixin`,
  `foundry.applications.sheets.journal.JournalEntryPageSheet`, `foundry.abstract.TypeDataModel`,
  `foundry.data.fields.*`.
- If a method is not in the V14 API docs, it does not exist. Fetch the page and check before using it.

## Page sub-type (F1)

1. `module.json`:
   ```json
   "documentTypes": { "JournalEntryPage": { "model": { "filePathFields": { "src": ["GRAPHICS"], "mtl": ["GRAPHICS"] } } } }
   ```
   The client type becomes `journal-3d-viewer.model`. Verify the `filePathFields` category name for 3D files
   in `CONST.FILE_CATEGORIES` of the V14 docs before relying on it.
2. `init` hook: `Object.assign(CONFIG.JournalEntryPage.dataModels, { "journal-3d-viewer.model": ModelPageData })`.
3. Register the sheet with `DocumentSheetConfig.registerSheet(JournalEntryPage, MODULE_ID, Sheet, { types: ["journal-3d-viewer.model"], makeDefault: true })`
   (check its V14 namespace in the docs).
4. Localise the type label: `TYPES.JournalEntryPage.journal-3d-viewer.model` in both lang files.

## ApplicationV2 lifecycle used here

- `static DEFAULT_OPTIONS` (merged with parents), `_renderHTML()` returns content, `_replaceHTML()` inserts it.
- `_onRender()` runs after insertion: create the `ModelViewer` here (the container now has a size).
- `_onClose()`: **dispose the viewer** before calling super.
- Re-renders happen on document updates: reuse the existing viewer if `src` did not change.

## Upload

V14 accepts `glb gltf obj mtl fbx stl usdz` uploads (`CONST.UPLOADABLE_FILE_EXTENSIONS`). Use the core
FilePicker in the edit view; do not write a custom uploader.

## Per-user state

Camera state is client-only. Never call `document.update`, `setFlag` or `updateSource` from viewer
interactions. Only the GM's explicit "save this view as initial camera" button writes `system.camera`.
