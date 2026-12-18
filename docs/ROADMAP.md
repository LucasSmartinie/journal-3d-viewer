# Roadmap

Seven phases. Each ends at a gate with objective criteria; do not start the next phase until the gate is green.
Hours are the orchestrator's time (specs, approvals, manual tests), not agent time. Assumes 8–10 h/week.

| Phase | Name                     | Weeks   | Orchestrator h | Gate / release |
| ----- | ------------------------ | ------- | -------------- | -------------- |
| F0    | Foundation and harness   | 0–2     | 10–16          | G0             |
| F1    | MVP with GLB             | 2–4     | 6–10           | G1             |
| F2    | OBJ, turntable, robust   | 4–6     | 5–8            | G2             |
| F3    | Polish and release       | 6–7.5   | 5–8            | v1.0           |
| F4    | Rig animations           | 7.5–8.5 | 3–5            | v1.1           |
| F5    | Embed in text pages      | 8.5–9.5 | 3–5            | v1.2           |
| F6    | Physics on rigged models | 9.5–14  | 8–15           | v2.0           |

F4 and F5 touch different plug-ins and may run in parallel. F6 is only estimated after its spike.

## Requirements and target version

| Requirement                                              | Version |
| -------------------------------------------------------- | ------- |
| Journal page type "3D model"                             | v1.0    |
| GLB / glTF                                               | v1.0    |
| OBJ (+ optional MTL)                                     | v1.0    |
| Per-user camera (local only, never saved)                | v1.0    |
| GM-defined initial camera + reset button                 | v1.0    |
| Works with Custom System Builder and other systems       | v1.0    |
| Display mode: mouse orbit (default)                      | v1.0    |
| Display mode: turntable (continuous spin, old-game look) | v1.0    |
| Play animations embedded in the GLB rig                  | v1.1    |
| Model embedded inside a text page (enricher)             | v1.2    |
| Physics on rigged models (secondary motion / ragdoll)    | v2.0    |

Out of scope for v1: syncing a camera to all players ("GM presentation mode"), FBX, editing models in Foundry, physics.
The architecture keeps room for all of them.

## F0 — Foundation and harness (gate G0 closed 2026-12-18)

- Done: repository, Vite + bundled three.js, viewer core, loader/mode catalogs, prototype cube, CLAUDE.md,
  agents, skills, commands, hooks, ESLint/Prettier/Vitest/Playwright/dependency-cruiser, CI, first push.
- Still to do:
  - [x] Link the repo folder into Foundry's `Data/modules` (see CLAUDE.local.md for paths).
  - [ ] Test worlds: Custom System Builder 6.x (done: `mundo-teste-csb`, CSB 6.1.2, Foundry 14.371) and
        Simple Worldbuilding (system not installed yet).
  - [ ] Check whether CSB changes the journal sheet (expected: only actor/item sheets).
  - [ ] Run the prototype macro in both worlds (CSB done 2026-12-18: cube renders and spins; Simple Worldbuilding pending).
  - [ ] Fix `tests/e2e/helpers.js` login selectors for the V14 login screen (changed in 14.366) and run `npm run test:e2e`.
  - [x] Confirm CI is green on GitHub.
- **Gate G0:** cube renders in V14 with CSB; a deliberate lint error is blocked by the hooks; CI green.
  **Closed 2026-12-18**: all three verified. The unchecked items above are carried into F1 and must be done
  before gate G1 (G1 depends on the E2E login).

## F1 — MVP with GLB

- Agents: page sub-type `journal-3d-viewer.model` (module.json `documentTypes`), `TypeDataModel` (fields in
  docs/ARCHITECTURE.md), read view + GM edit view (ApplicationV2 sheet), glTF loader wired to FilePicker, orbit
  mode, GM "save current view as initial camera", reset button. Remove the prototype cube.
- Orchestrator: one spec per feature in docs/specs/, approve the plan, test with two browsers logged in as
  different users.
- **Gate G1:** E2E "orbiting does not update the document" green; two users orbit the same model independently;
  closing the page frees the WebGL context.

## F2 — OBJ, turntable and robustness

- Agents: OBJ + MTL in the edit view (warn that textures must sit beside the .mtl), auto-frame for every format,
  turntable options (speed, axis, pause while dragging), several 3D pages in one journal, popout, loading and
  error states, pause off-screen.
- **Gate G2:** CSB, Simple Worldbuilding and D&D 5e pass; a journal with 5 model pages opens and closes 20 times
  without WebGL context errors. Turntable must land without touching `src/core` (proves the plug-in design).

## F3 — Polish and v1.0

- Agents: pt-BR + English strings, module settings, README with GIFs, CHANGELOG, GitHub release workflow
  (zip with module.json, dist, styles, lang, README, LICENSE, CHANGELOG).
- Orchestrator: test PF2e, 3D Canvas and Dice So Nice; record GIFs; submit the package on foundryvtt.com.
- **Gate G3:** install by manifest URL works on a clean Foundry; package listed.

## F4 — v1.1 rig animations

- New `animation` mode: list GLB clips, play/pause, GM default clip. Each user pauses only for themselves.

## F5 — v1.2 embed in text

- Enricher `@Model3D[...]` that embeds a small viewer in a text page, reusing the core. Same model works as its
  own page and embedded, with independent cameras. Also the plan B if a system rejects the sub-type.

## F6 — v2.0 physics

- Time-boxed spike comparing Rapier and cannon-es (Dice So Nice already uses cannon-es in Foundry).
  The orchestrator decides the scope after the spike; secondary motion alone may be enough.

## Compatibility matrix

| Target                                  | Why                                                     | Priority |
| --------------------------------------- | ------------------------------------------------------- | -------- |
| Custom System Builder 6.x               | Main system for this project                            | High     |
| Simple Worldbuilding                    | Minimal baseline                                        | High     |
| D&D 5e                                  | Largest user base; defines its own page types           | High     |
| Pathfinder 2e                           | Large system with heavy UI customisation                | Medium   |
| 3D Canvas, Dice So Nice                 | Also ship three.js; library and WebGL-context conflicts | Medium   |
| Modules that replace the journal window | May swap the journal sheet                              | Low      |

## Risks

| Risk                                                          | Prob.  | Impact | Mitigation                                                                  |
| ------------------------------------------------------------- | ------ | ------ | --------------------------------------------------------------------------- |
| Agents use V12/V13 or invented Foundry APIs                   | High   | Medium | `foundry-v14-api` skill, reviewer, E2E                                      |
| Tests that always pass                                        | Medium | High   | separate test-writer; tests must fail first; orchestrator approves criteria |
| Memory leaks / WebGL context limit                            | Medium | High   | dispose on close; open/close 20× test; pause off-screen                     |
| Physics scope creep                                           | High   | Medium | time-boxed spike, orchestrator decision                                     |
| Heavy models freeze weak PCs                                  | Medium | Medium | size warning in edit view; recommend gltf-transform                         |
| three.js conflicts with other modules                         | Low    | Medium | bundled, no global; test with 3D Canvas and Dice So Nice                    |
| Claude plan usage limits slow phases                          | Medium | Low    | group small tasks; run E2E only before PRs                                  |
| Foundry V15 breaks something                                  | Medium | Medium | watch release notes; core is decoupled from Foundry                         |
| Copying code from another module without a compatible licence | Low    | Medium | check licence first; prefer studying the approach                           |

Reference: the Chat Snap module (brunocalado/chat-snap, V14) has a GLB viewer for chat; study it, check its licence
before reusing anything.
