# AI Log

Running notes, written while building. Source material for `AI_WORKFLOW.md`.
One line per entry is fine. Only log things that mattered.

| Time | Phase | What AI produced | What I did (kept / changed / rejected) | Why / how I verified |
|---|---|---|---|---|
| 13:10 | Planning | Suggested stack + scope plan | Kept, but chose Neon over SQLite | SQLite on Vercel doesn't persist (ephemeral FS) |
| 13:29 | Phase 0 | `neon init` generated `neon.ts` and added two `@neon/*` packages | Agent removed them | Not on the approved dependency list; they declare Auth and storage, which the app does not use |
| 13:31 | Phase 0 | Library-check agent ran TipTap 3.35.3 in a scratch app | `happy-dom` accepted (engineer pre-approved it if required), to be added in Phase 4 | `@tiptap/html/server` fails to import without it; StarterKit already includes underline, so no separate package |
| 13:32 | Phase 0 | Agent commit for sign-in contained only file deletions, because `git add` failed on a missing path | Agent amended it before pushing | Caught by reading `git log --stat`; tests alone would not have shown it |
| 13:41 | Phase 0 | Agent noticed `CLAUDE.md` was truncated on paste (same spot every time, line 71) | Repaired from text the engineer supplied | Diff reviewed before committing |
| 13:50 | Phase 2 | `lib-checker` found that TipTap 3 `trailingNode` edits a document on first click | Disabled it | Opening a document would have triggered an autosave; a browser test confirms clicking in sends no request |
| 13:55 | Phase 2 | Agent autosave flushed on refresh, but the reloaded page could show the older text | Agent changed it to finish the save before loading | Found by driving the app in Chrome; typing after the refresh would have overwritten saved words |
| 14:00 | Phase 2 | Phase 2 `reviewer` reproduced two ways the agent's autosave could lose text when a save failed while leaving | Agent fixed both, with failing tests first; see `REVIEWS.md` | Unit tests with fake timers, plus browser checks with the server cut off |
| 14:02 | Phase 2 | Agent measured the contrast of the `UI.md` colours and flagged two as too light for text | Engineer approved a spec correction: `--text-faint` is decoration only, error text is `#C62A2F` | Accessibility: 2.6:1 and 3.5:1 are below the 4.5:1 minimum for small text |
| 14:18 | Phase 2 | Restyle `reviewer` found two ways the agent's editor could show "Saved" for work that wasn't saved | Agent fixed all nine main findings; see `REVIEWS.md` | Failing tests first for the logic, new browser checks for the rest |
| 14:22 | Phase 2 | Motion pass with the `emil-design-eng` skill | Changed: menus don't animate when used by keyboard; menus and dialogs close faster than they open. Rejected: its slower toasts and extra easing curves | Kept `UI.md` where the two disagree; menu frames measured in Chrome |
| 14:25 | Phase 2 | Agent's text style menu wrapped "Heading 1" over "Heading 2" | Engineer found it by hand at the gate; agent fixed it | The agent's browser checks clicked the menu but never looked at it; they now check that every item is one line |
| 14:25 | Phase 2 | Agent's editor gave no hint in an empty document | Engineer asked for a "Start writing…" placeholder | Found by hand at the gate; `lib-checker` showed it isn't in StarterKit, so `@tiptap/extensions` is now a direct dependency (it was already installed) |
| 14:25 | Phase 2 | Agent showed save times as "02:21 PM" | Engineer asked for "2:21 PM" | Found by hand at the gate; now a browser check |
| 14:25 | Phase 2 | Engineer asked whether deleting shows a message | Kept: "Deleted <title>" was already there | No check covered it; now checked from the dashboard and the editor |
| 14:33 | Phase 3 | `test-writer` wrote 42 sharing tests from the spec; 40 failed as expected | Kept, including cases it added (outsider entering their own email) | One failure exposed a leak in the agent's list code: shared users could see how many others had access |
| 14:36 | Phase 3 | Agent used `emil-design-eng` for the share dialog | Rows open in 200ms and close in 150ms; the suggestion list has no animation; the dialog keeps its 240/160ms | Suggestions change with every keystroke, so motion there would feel slow |
| 14:41 | Phase 3 | Phase 3 `reviewer` found that a failed access removal went unreported once the dialog was closed | Agent fixed it and four other findings; see `REVIEWS.md` | Failing tests first for the logic, browser checks with requests cut off for the rest |
| 14:44 | Phase 3 | A browser tab crashed once during a local check run | Unexplained; moved on | Not reproducible: six repeats on the live site passed, and memory stayed flat in the same scenario |
| 14:59 | Phase 4 | `test-writer` wrote 73 import tests; the agent's first version passed 72 | Kept all; then the agent tried its own code with hostile files | Deep nesting would have been a server error and long lists took seconds; both got failing tests, then fixes |
| 15:07 | Phase 4 | Agent's Markdown import silently lost text like `<file>`, and a 20 KB table could take 1 GB of memory | Found by the Phase 4 `reviewer`; agent fixed both and seven smaller findings, see `REVIEWS.md` | The agent's own probing had missed both; failing tests first |
| 15:11 | Phase 4 | Agent's first table limit could be bypassed, and its pattern was slow on long lines | Agent rewrote it | Caught by the agent rereading and timing its own fix |
| 15:18 | Phase 4 | Agent titled imports after the raw file name, so a heading was repeated under "project-notes" | Engineer found it at the manual Phase 4 gate; a leading H1 is now the title, otherwise the file name is tidied | Failing tests first. Agent added one exception: an H1 over 200 characters also stays in the body, so its end isn't lost |
| 15:18 | Phase 4 | Agent's import kept a link's text but dropped its address | Engineer found it at the manual Phase 4 gate; now "our site (https://example.com)" | Failing tests first, including raw HTML links, linked images and bare addresses (shown once) |
| 15:18 | Phase 4 | Agent's "Imported" message offered "Open" for a document that was already open | Engineer found it at the manual Phase 4 gate; "Open" now shows only if the user has moved to another page | Browser check |
| 15:18 | Phase 4 | Agent offered to raise the 500 KB document limit | Engineer kept it; the error now states the converted size | Listed under known limitations |
| 15:28 | Phase 5 | Agent's first command palette lost the first letters typed right after Ctrl+K | Agent fixed it by rendering the field before opening the dialog | Found by a browser check that types without waiting, as fast users do |
| 15:30 | Phase 5 | Agent audited expired sign-in: the editor said only "Sign in to continue", with no way to do so without losing the text | Agent added "Sign in", which opens a new tab, next to "Try again" | Browser check: type while signed out, sign in in the new tab, retry, text is stored |
| 15:30 | Phase 5 | Agent applied `emil-design-eng` to the polish | The palette and the arrow keys have no animation, because they are used often and by keyboard; the copied icon fades in 150ms | Rejected its stronger icon scaling and blur: more than a small button needs |
| 15:34 | Phase 5 | Agent's editor lost a title that was still being typed when the page was refreshed | Found by the final `reviewer`; agent fixed it and all six "should" findings, see `REVIEWS.md` | Four earlier reviews had missed it. Failing test first, then a browser check for each fix |
| | | | | |
