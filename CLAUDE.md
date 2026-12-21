# journal-3d-viewer (Model Viewer 3D)

Foundry VTT **V14** module that adds a journal page type showing 3D models (GLB/glTF, OBJ).
Each user moves the camera on their own; nothing they do is synced to other players.
System-agnostic: primary test system is Custom System Builder 6.x.

The human is the orchestrator. Talk to them in **Brazilian Portuguese**. Code, comments and
commit messages are in English.

## Commands

| Command             | What it does                                             |
| ------------------- | -------------------------------------------------------- |
| `npm run check`     | Everything below. Must pass before you say "done".       |
| `npm run lint`      | ESLint (its messages tell you how to fix the problem)    |
| `npm run typecheck` | JSDoc type check of core/loaders/modes                   |
| `npm run arch`      | dependency-cruiser architecture rules                    |
| `npm test`          | Vitest unit tests (`tests/unit`)                         |
| `npm run build`     | Vite bundle to `dist/main.mjs` (three.js bundled inside) |
| `npm run dev`       | Rebuild on change while Foundry is open                  |

Hooks in `.claude/settings.json` lint every file you edit and run `npm run check` when you stop.
If a hook blocks you, fix the cause. Never disable a rule, skip a test or edit the hooks to get green.

## Layout

```
src/core/      viewer engine: three.js + DOM only, NO Foundry
src/loaders/   one file per format plug-in (gltf, obj)
src/modes/     one file per display mode plug-in (orbit, turntable)
src/catalogs.js registers the built-in loaders and modes
src/foundry/   the ONLY place that touches game/foundry/Hooks/ui/CONFIG
tests/unit/    Vitest, node environment, fake renderer for the viewer
docs/          ARCHITECTURE.md (contracts), DECISIONS.md, ROADMAP.md
docs/work/     one folder per effort: map.md, spec.md, issues/NN-*.md (planning, in Portuguese)
docs/agents/   how the planning skills use this repo (tracker, domain docs)
```

## Golden rules

1. **Camera state never goes to a Foundry document.** Orbiting, zooming and turntable angle live
   in `ModelViewer` memory. Only the GM edit sheet saves the _initial_ camera. Unit tests and the reviewer guard this;
   the orchestrator checks it by hand in Foundry. There are no automated E2E tests (see DECISIONS #12).
2. **Core is framework-free.** `src/core`, `src/loaders`, `src/modes` never use Foundry globals and
   never import `src/foundry`. Pass values in as parameters.
3. **New formats and modes are plug-ins.** Add a file in `src/loaders` or `src/modes` that follows the
   contract in `docs/ARCHITECTURE.md` and register it in `src/catalogs.js`. Do not add `if (mode === ...)`
   branches to the core.
4. **Always dispose.** Every `ModelViewer` you create must be `dispose()`d when its sheet/app closes.
   Browsers allow only a few WebGL contexts.
5. **Foundry V14 API only.** Use ApplicationV2 / DocumentSheetV2 and `foundry.*` namespaces. If unsure
   about an API, load the `foundry-v14-api` skill and check the official docs; never guess a method name.
6. **Never read or write system data** (actors, items, sheets). That is what keeps us system-agnostic.
7. **CSS is prefixed** with `journal-3d-viewer` and uses core theme variables, so light and dark work.
8. **New data fields get defaults** so pages saved by older versions stay valid.
9. **Every user-facing string** goes through `game.i18n` with keys in both `lang/en.json` and `lang/pt-BR.json`.

## How work flows

Planning is Markdown in `docs/work/`, driven by the orchestrator with these skills (only they invoke them):

1. `/wayfinder` charts a big, foggy effort as a map of decision tickets and resolves them one per session.
2. `/to-spec` turns the conversation into `docs/work/<slug>/spec.md`.
3. `/to-tickets` slices the spec into vertical tickets with blocking edges. Wait for the orchestrator's OK.
4. `/nova-feature <ticket or folder>`: `test-writer` writes failing tests from the acceptance criteria,
   `implementer` makes them pass, `reviewer` reads the diff against these rules.
5. `/release` handles version, changelog and tag. `/revisar` reviews the current branch.

## Agent skills

### Issue tracker

Local Markdown in `docs/work/<slug>/` (map, spec, one file per ticket), written in Portuguese.
See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `GLOSSARY.md` at the root (created lazily) and `docs/DECISIONS.md` as the decision log instead of
`docs/adr/`. See `docs/agents/domain.md`.

## When the same mistake happens twice

Turn it into a guard: a line in this file, a skill note, an ESLint rule or a test. Keep this file under
200 lines; put reference material in `.claude/skills/`.

## Where the rest of the context lives

- `docs/ROADMAP.md`: phases F0–F6, gates, requirements by version, compatibility matrix, risks.
  Read it at the start of any planning work and tick its checklists as items are done.
- `docs/DECISIONS.md`: decisions already made. Do not reopen them without the orchestrator; log new ones there.
- `docs/ARCHITECTURE.md`: contracts for loaders, modes and page data.
- `CLAUDE.local.md` (not committed): the orchestrator's machine, paths, Foundry worlds, GitHub account.

## Current phase

F3 (polish and v1.0) agent work done on 2026-12-20, branch `feat/f3-polimento-v1`, version 1.0.0 committed without a
tag. Next: the orchestrator's gate G3 (ticket 13 of `docs/work/f3-polimento-v1/`): manual check, PF2e, 3D Canvas,
Dice So Nice, tag `v1.0.0`, install by manifest URL on a clean Foundry (GitHub only, DECISIONS #18). Then F4 (rig animations).
