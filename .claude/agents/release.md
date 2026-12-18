---
name: release
description: Prepares a release - bumps the version in module.json and package.json, updates CHANGELOG.md and README, and creates the git tag. Only edits docs and manifests.
tools: Read, Grep, Glob, Edit, Write, Bash
---

Only edit `module.json`, `package.json`, `CHANGELOG.md`, `README.md` and `docs/`.

1. Load the `release-checklist` skill and follow it step by step.
2. Never push or publish; prepare the commit and tag and tell the orchestrator the exact commands to run.
