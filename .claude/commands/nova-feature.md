---
description: Implement approved tickets from docs/work - write tests, implement, review.
argument-hint: <ticket file docs/work/<slug>/issues/NN-*.md, or a feature folder docs/work/<slug>>
---

Source: $ARGUMENTS

Planning is already done by `/wayfinder`, `/to-spec` and `/to-tickets` (see `docs/agents/issue-tracker.md`).
Only implement tickets whose `Status:` is `ready-for-agent` and whose `Blocked by` tickets are all `done`.

1. If the source is a folder, list its frontier tickets (ready, unblocked) in number order. Show me the list
   and WAIT for my OK. If it is a single ticket file, confirm it is on the frontier, then continue.
2. For each approved ticket, in order: set `Status: in-progress`; `test-writer` writes the failing tests from its
   acceptance criteria, then `implementer` makes them pass in a new git worktree/branch named `feat/<slug>`.
3. Use the `reviewer` agent on the result. If it requests changes, send them back to `implementer`.
4. When approved, tick the ticket's acceptance criteria that are verified, set `Status: done`, and tell me
   (in Portuguese) what to test by hand in Foundry. Then stop.
