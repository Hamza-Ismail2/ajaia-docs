# AI workflow

The application code, the tests and the first drafts of the docs, including this one, were written by AI. The engineer set the scope, approved the plans and tested the result.

This page is built from [AI_LOG.md](AI_LOG.md), [REVIEWS.md](REVIEWS.md) and the git history. Hashes are commits in this repo.

## Tools and roles

| Tool | Role |
|---|---|
| Claude Code in VS Code | Main agent: plans each phase, writes the implementation, commits |
| A separate chat assistant | Planning before the build. The stack and scope plan is logged at 13:10. |
| `test-writer` subagent | Writes failing tests from a spec, before the implementation |
| `lib-checker` subagent | Checks library APIs against the installed versions |
| `reviewer` subagent | Reviews code it didn't write |
| `docs-writer` subagent | Drafts the docs from the repo and the logs |

The subagents are defined in [`.claude/agents/`](../.claude/agents), the commit and review steps in [`.claude/commands/`](../.claude/commands), and the project rules in [CLAUDE.md](../CLAUDE.md). The main rules:

- One writer per file. Parallel agents get separate lists of files.
- Subagents never commit. The main agent checks their output first.
- `test-writer` works from the spec and is told not to shape tests around existing code. `reviewer` is told not to edit files. These are instructions, not technical locks.

## Who decided what

- **Engineer:** the scope, the stack, plan approvals, and whether a phase passed its manual gate. The brief is [HANDOVER.md](HANDOVER.md). One early example: the engineer chose Neon over SQLite, because Vercel's filesystem doesn't persist.
- **Agent:** the code, and the design details within the brief. It also proposed changes, such as raising the 500 KB document limit. The engineer kept the limit.

TODO(me): confirm this split, and add any plan you changed or rejected before approving it.

## Where AI sped things up

- **Tests and code in parallel.** Three rule modules (access, validation, HTTP errors) have their failing tests and passing code committed between 13:45 and 13:46.
- **Broad test lists.** `test-writer` wrote 42 sharing tests and 73 import tests from the spec. One sharing test exposed a leak in the agent's list code: shared users could see how many others had access.
- **Library questions.** `lib-checker` read and ran the installed packages, which caught two problems before they reached users (see below).

Commit times show when work landed, not how long it took. Nobody measured the same work without AI.

## What was changed or rejected

**Found by the engineer at the manual gates**

1. **Style menu.** "Heading 1" wrapped over "Heading 2". The agent's browser checks had clicked the menu but never looked at it. They now check that every item is one line (`6b9c9d1`). At the same gate the engineer asked for a "Start writing…" placeholder, and for "2:21 PM" instead of "02:21 PM".
2. **Imports.** The document title came from the raw file name, as the brief said, so a file's own heading was repeated below it. Links lost their address. The engineer changed both: a leading H1 becomes the title, and links read "our site (https://example.com)" (`d9220b4`, `9da554d`). Tests that pinned the old behaviour were changed on purpose. A redundant "Open" in the import message was removed (`17f6e3e`).

**Found by the reviewer subagent**

3. **False "Saved".** Ctrl+S while typing a title showed "Saved" without saving the title. A failed "Switch and lose changes" had a similar effect on the text (`0159d52`).
4. **Silent failed access removal.** If removing someone failed after the share dialog was closed, the owner wasn't told and could think access was gone. It is now a message (`d4f5257`).
5. **Import: memory and lost text.** A 20 KB table with a very wide header took about 1 GB of memory, and a 100 KB one crashed the process. Text such as `<file>` vanished. The verdict was BLOCK. Both were fixed after failing tests (`e949f2f`, `d77743f`). The agent's first table limit could be bypassed; it found that by rereading and timing its own fix.
6. **Title lost on refresh.** A title still being typed was lost without a warning (`58d6582`, `2e8ff50`).

**Found by library checks**

7. **TipTap.** `trailingNode` edits a document on the first click, so opening one would have triggered a save. It is turned off. `@tiptap/html/server` doesn't import without `happy-dom`, so that dependency was accepted, as the engineer had pre-approved if it was needed.

**Advice the agent rejected**

8. **Design skill.** The agent used the `emil-design-eng` skill for motion. It rejected the skill's slower messages, extra easing curves, and stronger icon scaling and blur. Where the skill and [UI.md](UI.md) disagreed on motion, it kept `UI.md`.

The agent also disagreed with some review findings. Each one is in REVIEWS.md with a reason.

## How it was verified

- **Failing tests first.** Server logic has a `(red)` test commit before the code that passes it. To see them: `git log --oneline --grep="(red)"`. Some of these commits also contain stubs or interfaces, so that the tests fail on behaviour.
- **Six independent reviews.**

  | Review | Verdict |
  |---|---|
  | Phase 2, documents and editor | SHIP WITH FIXES |
  | Phase 2, restyle | SHIP WITH FIXES |
  | Phase 3, sharing | SHIP WITH FIXES |
  | Phase 4, import | BLOCK, then resolved |
  | Final, everything since the scaffold | SHIP WITH FIXES, then resolved |
  | End of release, everything again | CHANGES_NEEDED, then CLEAN |

  All "must fix" findings were fixed. Deferred and rejected findings are listed in REVIEWS.md.
- **Browser checks.** At the end of each phase the agent drove the app in Chrome, including on the live site. The checks covered cut-off requests, refreshes while typing and expired sign-in.
- **Manual gates on production.** The brief stops the agent at the end of each phase until the engineer confirms it on the live site. The Phase 2 and Phase 4 gates found the problems in items 1 and 2. At the Phase 4 gate, for example, the engineer imported Markdown with a quote, link, table, code and a script, a Windows text file and an uppercase `.MD` on the live site, called the API directly with a renamed PDF, an oversized file and an empty one, and checked that Carol got a 404 on the page and the API. The Phase 5 gate found three more: a repeated title in the welcome document, a word count that only appeared after editing, and a command palette that preselected "New document".

TODO(me): add what you tested at the Phase 0 to 3 gates, or delete this line.

## Limits

- **The browser check scripts are not in the repo.** They ran from a scratch folder, so a reviewer can't rerun them.
- **Not everything was test-first.** Autosave and relative times got their tests after the code. React components, route handlers and the database queries have no unit tests. [ARCHITECTURE.md](ARCHITECTURE.md#testing) lists what checks them instead.
- **Reviews missed things.** Four reviews missed the lost title before the final one found it. The engineer found the wrapped style menu after the restyle review, and the import title and link problems after the Phase 4 review.
- **Fixes caused new bugs twice.** The fix for the lost title let an older copy of the text overwrite a newer one; the end-of-release review caught it. The fix for letters lost after pressing Enter in the title added an empty line; rerunning every browser check caught it.
- **One crash is unexplained.** A browser tab crashed once during a local check. Six repeats on the live site passed, and memory stayed flat in the same scenario.

## What I would do differently

TODO(me): write this section.
