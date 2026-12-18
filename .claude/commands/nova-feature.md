---
description: Start a new feature from a spec - plan, write tests, implement, review.
argument-hint: <path to spec in docs/specs/ or issue number>
---

Feature source: $ARGUMENTS

1. Use the `planner` agent on this spec. Show me the task list and WAIT for my OK.
2. For each approved task, in order: `test-writer` writes the failing tests, then `implementer` makes them
   pass in a new git worktree/branch named `feat/<short-name>`.
3. Use the `reviewer` agent on the result. If it requests changes, send them back to `implementer`.
4. When approved, tell me (in Portuguese) what to test by hand in Foundry and stop.
