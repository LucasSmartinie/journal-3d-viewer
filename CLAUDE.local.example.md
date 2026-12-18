# Local environment (copy to CLAUDE.local.md and fill in; CLAUDE.local.md is not committed)

- OS: Windows with WSL (Ubuntu). Claude Code, Node and git run inside WSL.
- Repo path in WSL: `/mnt/d/Foundry Módulos/journal-3d-viewer` (Windows: `D:\Foundry Módulos\journal-3d-viewer`).
- Node 22 via nvm. GitHub CLI `gh` logged in as **lucassmartinie**. Never push with the `lucas-rvops` account;
  if `gh auth status` shows it, stop and tell me.
- Foundry VTT V14 runs on Windows.
  - Foundry user data folder (Windows): `<FILL IN, e.g. C:\Users\lucas\AppData\Local\FoundryVTT\Data>`
  - Module link: `<Data>\modules\journal-3d-viewer` → this repo (Windows junction, created by me with mklink /J).
  - Local URL: `http://localhost:30000`
  - Test worlds: `<FILL IN: CSB world name>`, `<FILL IN: Simple Worldbuilding world name>`
- E2E credentials live in `.env` (copy of `.env.example`). Never read or print `.env`.
