# Package listing (foundryvtt.com)

Text to paste on the package page at foundryvtt.com (the site's public is mostly English; the README stays in
Portuguese, DECISIONS #8). No GIFs (DECISIONS #17).

- **Title:** Model Viewer 3D
- **Package id:** `journal-3d-viewer`
- **Manifest URL:** `https://github.com/lucassmartinie/journal-3d-viewer/releases/latest/download/module.json`
- **Project URL:** `https://github.com/lucassmartinie/journal-3d-viewer`
- **Compatibility:** Foundry VTT V14 (minimum 14, verified 14)
- **Categories / tags:** journal, 3D, models, utility
- **License:** MIT

## Short description

Journal pages that show 3D models (GLB/glTF and OBJ). Every user turns and zooms the model on their own screen.

## Description

**Model Viewer 3D** adds a **3D Model** page type to journals. Pick a `.glb`, `.gltf` or `.obj` file (with an
optional `.mtl` and textures) and everyone who reads the page can orbit, zoom and pan the model on their own screen,
without changing what anyone else sees.

**Features**

- **Local camera for every user.** Nothing a player does with the model is saved or sent to others.
- **Initial view.** The GM can save the current view as the page's starting view, or let the module frame the model
  automatically. Everyone has a "Reset view" button.
- **Display modes.** Orbit (default) or turntable, a continuous spin like an old-school item screen, with speed,
  direction, axis and an option to let players drag it.
- **Lighting and background.** Studio, Soft or Dramatic lighting, and a transparent background (the model sits on the
  page) or a solid colour. Open pages and windows update at once.
- **Model window and Show to players.** Open the model in its own resizable window, or, as GM, show it to chosen
  players: each gets the window with their own camera, even without permission on the page.
- **Built for many models.** Models turn on only when visible; a per-browser limit keeps WebGL contexts in check,
  with a "Load here" button and automatic recovery.
- **OBJ friendly.** Missing materials or textures show a discreet warning instead of breaking the page, with fallbacks
  for files renamed by Media Optimizer.
- **Settings per browser.** Maximum number of 3D models turned on and graphics quality (quality or performance).
- **System-agnostic.** Never reads or writes system data. Tested with Custom System Builder, D&D 5e and Simple
  Worldbuilding.
- **Extensible.** Other modules can register loaders, display modes and lighting presets through the module API.
- English and Brazilian Portuguese.

**Installation**

Paste the manifest URL in Foundry's **Install Module** dialog, then enable the module in your world. Create a journal
page of type **3D Model** and choose a model file in its edit view. Prefer `.glb`: it is a single file.

**Limitations**

No FBX, STL, Draco or meshopt yet; no synced "presentation" camera; rig animations are planned for 1.1.
