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
   The client type becomes `journal-3d-viewer.model`. `GRAPHICS` covers glb/gltf/obj/mtl/fbx/stl/usdz in 14.371.
2. `init` hook: `Object.assign(CONFIG.JournalEntryPage.dataModels, { "journal-3d-viewer.model": ModelPageData })`.
3. Sheet: extend `foundry.applications.sheets.journal.JournalEntryPageHandlebarsSheet` with `EDIT_PARTS` /
   `VIEW_PARTS` (like the core image/video/PDF pages). Register it with
   `foundry.applications.apps.DocumentSheetConfig.registerSheet(JournalEntryPage, MODULE_ID, Sheet, { types: ["journal-3d-viewer.model"], makeDefault: true })`.
   The registration id is `${scope}.${Sheet.name}`: the class name must survive the Vite build (no minified names).
4. Localise the type label: `TYPES.JournalEntryPage.journal-3d-viewer.model` in both lang files.

## ApplicationV2 lifecycle used here

Verified against the 14.371 source; details and line numbers in
`docs/work/f1-mvp-glb/research/01-paginas-de-diario-no-v14.md` (Q3–Q5).

- `static DEFAULT_OPTIONS` (merged with parents), `_renderHTML()` returns content, `_replaceHTML()` inserts it.
- **View and edit are two instances.** The journal builds its own view-mode instance per page
  (`mode: "view"`, no frame, a `<div>` inside the journal); editing opens `page.sheet` in its own window.
- **`_onRender()` is NOT "after insertion" for pages shown inside the journal**: the journal appends the page
  element only after the page's render finishes, so the container measures 0x0 there. Do not read sizes in
  `_onRender`; let the viewer size itself with a `ResizeObserver` (as `ModelViewer` does) or defer start-up.
- **Re-renders are frequent and replace the DOM**: any update to any page (or the journal) re-renders every shown
  page, and `submitOnChange` re-renders the edit sheet on each field change. Keep the `ModelViewer` on the sheet
  instance, re-attach its canvas into the new container, and reload only when `src` changes. Never create a new
  viewer per render.
- **Dispose in both `_onClose()` and `_onCloseView()`** (before calling super). `_onCloseView` runs when the journal
  switches page in single-page mode, where the sheet is NOT closed. A page hidden by a permission change or by the
  search filter gets no callback.
- "Show all pages" renders every visible page at once: one WebGL context per 3D page.

## Upload

V14 accepts `glb gltf obj mtl fbx stl usdz` uploads (`CONST.UPLOADABLE_FILE_EXTENSIONS`); `.bin` is NOT
uploadable, so multi-file `.gltf` cannot be uploaded through Foundry (prefer `.glb`). Use the core FilePicker in the
edit view (`FilePathField({ categories: ["GRAPHICS"] })` renders `<file-picker type="graphics">`); it cannot restrict
extensions further, so validate them in the data model. Do not write a custom uploader.

## Per-user state

Camera state is client-only. Never call `document.update`, `setFlag` or `updateSource` from viewer
interactions. Only the explicit "save current view as initial" button writes `system.initialView`
(`null` = automatic framing; see `GLOSSARY.md`).
