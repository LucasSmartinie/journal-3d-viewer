# Decisions

Short log of decisions already made, so agents do not reopen them. Add new ones at the bottom with the date.
Changing a decision needs the orchestrator's OK.

| #   | Date       | Decision                                                                                                        | Why                                                                                                                     |
| --- | ---------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 1   | 2026-12-18 | Own JournalEntryPage sub-type (`journal-3d-viewer.model`), not flags on another page type                       | Cleanest UX; low risk for journal pages. Plan B: enricher in text pages (F5).                                           |
| 2   | 2026-12-18 | Camera state is client-only; only the GM's initial camera is saved in the document                              | Core requirement: each user moves the model without affecting others.                                                   |
| 3   | 2026-12-18 | three.js bundled by Vite into `dist/main.mjs`, pinned exactly (0.187.0), never a global                         | Avoid clashes with 3D Canvas / Dice So Nice.                                                                            |
| 4   | 2026-12-18 | GLB/glTF is the primary format; OBJ (+MTL) supported in v1.0                                                    | glTF carries materials, textures and animations; OBJ requested by the orchestrator.                                     |
| 5   | 2026-12-18 | Loaders and display modes are plug-ins in catalogs; core never branches on a mode id                            | Future modes (turntable, animation, physics) without touching the core.                                                 |
| 6   | 2026-12-18 | JavaScript + JSDoc with `tsc` checking core/loaders/modes; no TypeScript build step                             | Simple build, still a type sensor for agents. Foundry layer unchecked (no V14 typings).                                 |
| 7   | 2026-12-18 | Foundry V14 only (`compatibility.minimum: 14`)                                                                  | Target of the project; avoids appv1 legacy APIs.                                                                        |
| 8   | 2026-12-18 | Agent files and code in English; agents talk to the orchestrator in Brazilian Portuguese; README in Portuguese  | Agents work best with English instructions; the orchestrator reads Portuguese.                                          |
| 9   | 2026-12-18 | Public repo `lucassmartinie/journal-3d-viewer`, MIT licence                                                     | Free CI and releases; manifest hosted on GitHub releases. Never use the `lucas-rvops` account.                          |
| 10  | 2026-12-18 | ~~E2E tests run only on the orchestrator's PC, not in CI~~ (superseded by #12)                                  | Foundry licence is personal. CI runs lint, format, types, architecture, unit tests, build.                              |
| 11  | 2026-12-18 | Physics (v2.0) starts with a time-boxed spike (Rapier vs cannon-es)                                             | Highest uncertainty; scope decided after the spike.                                                                     |
| 12  | 2026-12-18 | No automated E2E tests. Removed Playwright, `tests/e2e` and `.env.example`; Foundry behaviour is tested by hand | Orchestrator's call. Unit tests, lint, architecture rules and the reviewer guard the code; manual checks cover Foundry. |
