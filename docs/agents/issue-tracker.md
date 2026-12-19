# Issue tracker: local Markdown in `docs/work/`

Maps, specs and tickets for this repo live as Markdown files in `docs/work/`, committed to git.
There are no GitHub issues for planning. Write their prose in **Brazilian Portuguese** (the orchestrator reads and
approves them); keep code identifiers, file names and technical terms in English.

## Conventions

- One effort or feature per directory: `docs/work/<slug>/` (slug in kebab-case, e.g. `f1-mvp-glb`).
- The spec is `docs/work/<slug>/spec.md`.
- Tickets are one file each at `docs/work/<slug>/issues/<NN>-<slug>.md`, numbered from `01` in dependency order,
  never a single combined file. If a wayfinder map already used the folder, implementation tickets continue the
  numbering (e.g. F1: wayfinder 01–09, implementation 10+).
- A `Status:` line near the top of each ticket records its state:
  - implementation tickets (from `/to-tickets` or `/to-spec`): `ready-for-agent` → `in-progress` → `done`;
    `ready-for-human` marks a ticket only the orchestrator can drive (e.g. a manual gate check)
  - wayfinder tickets: open (no status) → `claimed` → `resolved`; out-of-scope ones are `closed`
- Comments and conversation history are appended at the bottom under a `## Comments` heading.
- A skill that says "apply the `ready-for-agent` label" means: write `Status: ready-for-agent`.

## When a skill says "publish to the issue tracker"

Create a new file under `docs/work/<slug>/` (creating the directory if needed).

## When a skill says "fetch the relevant ticket"

Read the file at the referenced path. The orchestrator will normally pass the path or the ticket number.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a file with one **child** file per ticket.

- **Map**: `docs/work/<effort>/map.md` (Destination / Notes / Decisions so far / Not yet specified / Out of scope).
- **Child ticket**: `docs/work/<effort>/issues/NN-<slug>.md`, numbered from `01`, with the question in the body.
  A `Type:` line records the ticket type (`research`/`prototype`/`grilling`/`task`); a `Status:` line records
  `claimed`/`resolved`/`closed`.
- **Blocking**: a `Blocked by: NN, NN` line near the top. A ticket is unblocked when every file it lists is `resolved`.
- **Frontier**: scan `docs/work/<effort>/issues/` for files that are open, unblocked and unclaimed; lowest number wins.
- **Claim**: set `Status: claimed` and save before any work.
- **Resolve**: append the answer under an `## Answer` heading, set `Status: resolved`, then add a context pointer
  (gist + relative link) under the `## Decisions so far` heading in `map.md`.
- **Research findings**: instead of a throwaway `research/<name>` branch, write them to
  `docs/work/<effort>/research/<NN>-<slug>.md` and link that file from the ticket. Do not push branches for this.
- **Prototypes**: live on a local throwaway branch `prototype/<slug>` (never merged, never pushed unless the
  orchestrator asks); the ticket records the branch name and the verdict.
