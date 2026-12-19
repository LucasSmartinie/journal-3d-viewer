---
name: release-checklist
description: Step-by-step checklist to prepare a release of the module (version bump, changelog, manifest URLs, zip contents, tag). Load when preparing any release.
---

1. `npm run check` is green and the orchestrator has tested the build in Foundry.
2. Pick the version (semver): fix = patch, new feature = minor, breaking data change = major.
3. Set the same version in `module.json` and `package.json`.
4. `module.json`: `compatibility.verified` matches the Foundry version tested; `manifest` points to
   `releases/latest/download/module.json`; `download` points to `releases/latest/download/module.zip`.
5. Add a `CHANGELOG.md` entry: date, version, Added/Changed/Fixed, in English.
6. Release zip must contain: `module.json`, `dist/`, `styles/`, `templates/`, `lang/`, `README.md`, `LICENSE`, `CHANGELOG.md`.
   It must NOT contain `src/`, `tests/`, `node_modules/`, `.claude/`.
7. Commit `chore(release): vX.Y.Z` and create tag `vX.Y.Z`. Do not push; give the orchestrator the commands.
