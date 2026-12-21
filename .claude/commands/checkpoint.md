---
description: Verify, then make a small Conventional Commit for the current logical change
---

Create a checkpoint commit. Extra context from me: $ARGUMENTS

1. Run `git status` and `git diff`. If the changes contain more than one logical change, STOP and propose how to split them into separate commits.
2. Run `npm run typecheck && npm run lint && npm test`.
   - **Red test commit** (only test files changed, TDD red step): allowed only if every failure is in a newly added test and fails for the expected reason (missing behaviour, not a typo or import error). Subject must end with `(red)`.
   - **Any other commit:** everything must pass. If anything fails, STOP and report — do not commit.
   - A `feat:`/`fix:` for server logic with no preceding `(red)` commit or test in the same change: STOP and ask me.
3. Check that no `.env*` file, secret or connection string is staged.
4. Write a Conventional Commit message:
   - subject ≤ 72 chars, imperative (`feat: add debounced autosave to editor`)
   - body: WHY this change, any tradeoff made, and anything deliberately left out
   - if AI output was materially changed or rejected in this change, add one line: `AI-note: <what and why>` and append the same note to `docs/AI_LOG.md`
5. Show me the message and the file list, then commit.
