# Changelog

All notable changes to this module are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.0] - 2026-12-20

First public release, for Foundry VTT V14.

### Added

- "3D Model" journal page type that shows a `.glb`, `.gltf` or `.obj` model (with an optional `.mtl` and its
  textures). System-agnostic: it never reads or writes system data.
- Local camera: every user orbits, zooms and pans on their own; nothing they do is saved or sent to others.
- Optional initial view saved by the GM ("Save current view as initial"), automatic framing otherwise, and a
  "Reset view" button for everyone.
- Display modes as plug-ins: orbit (default) and turntable with speed, direction, spin axis and "players can drag".
- Lighting presets in the edit view (Studio, Soft, Dramatic) and a transparent or solid background colour; open
  viewers and model windows update at once, without reloading the model.
- Model window ("Open in window"), detached windows, and "Show to players" for the GM (each player keeps their own
  camera, even without permission on the page).
- Loading progress, large file warning (above 50 MB), clear load errors, and a discreet line for missing OBJ
  materials or textures (with fallbacks for Media Optimizer renames).
- Active viewers pool: models turn on only when visible, with "Load here" when the limit is reached and recovery
  after the browser drops a WebGL context.
- Client settings: maximum 3D models turned on (1–16, default 7) and graphics quality (quality or performance).
- English and Brazilian Portuguese translations.
- Public API (`game.modules.get("journal-3d-viewer").api`) to register loaders, display modes and lighting presets.
- GitHub release workflow that builds and publishes `module.zip` and `module.json`.
