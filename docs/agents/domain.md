# Domain docs

How the engineering skills (`wayfinder`, `to-spec`, `to-tickets`, `domain-modeling`, `grilling`) consume this repo's
domain documentation. Single-context repo.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root, if it exists. It is created lazily by `domain-modeling` when the first term is
  resolved. Glossary entries are written in English (they name things in the code), with a Portuguese gloss if useful.
- **`docs/DECISIONS.md`**: this repo's decision log. It plays the role the skills call "ADRs" (`docs/adr/` is not
  used). Read the rows that touch the area you are working in.
- **`docs/ARCHITECTURE.md`** (contracts for loaders, modes and page data) and **`docs/ROADMAP.md`** (phases, gates,
  requirements by version).

If `GLOSSARY.md` does not exist, proceed silently; do not suggest creating it upfront.

## Recording decisions

When a skill would "create an ADR", add one row at the bottom of `docs/DECISIONS.md` instead (next number, date,
decision, why), only when the decision is hard to reverse, surprising without context and the result of a real
trade-off. Changing an existing row needs the orchestrator's OK.

## Use the glossary's vocabulary

When your output names a domain concept (ticket title, test name, refactor proposal), use the term as defined in
`GLOSSARY.md`. Don't drift to synonyms it explicitly avoids.

## Flag decision conflicts

If your output contradicts a row in `docs/DECISIONS.md`, say so explicitly instead of silently overriding:

> _Contradicts DECISIONS #5 (plug-in catalogs), but worth reopening because…_
