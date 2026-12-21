# Reviews

Findings from the independent reviewer subagent, and what was done about each.

## 2026-12-21 — Phase 2 (fec3d6a..39a10fe)
Verdict: SHIP WITH FIXES

Fixed (failing test first where the bug was in logic):
- Must: a save that failed after leaving the editor was lost silently.
- Must: closing the tab during "Couldn't save — retrying" gave no warning.
- Should: the 800 ms debounce stopped applying once a save was in flight (14 saves in the test where 1 was expected).
- Should: an unload save could be overwritten by an older save still in flight. The browser now asks before closing in that case.
- Should: a rename response overwrote a title still being typed.
- Nit: the refresh replay could be skipped in development.
- Nit: concurrent deletes returned 500 instead of 404.

Found while fixing: discarding text during a failed attempt left the save marked as failed.

Deferred: none. Rejected: none.

## 2026-12-21 — Phase 2 restyle (38216d2..27a7f85)
Verdict: SHIP WITH FIXES

Fixed (failing test first where the bug was in logic):
- Must: a failed "Switch and lose changes" stopped tracking the unsaved text, and Ctrl+S then showed "Saved".
- Must: Ctrl+S while typing a title showed "Saved" without saving the title.
- Should: overlapping renames could roll back to the wrong title, on the dashboard and in the editor.
- Should: deleting a document during a save could warn about unsaved changes.
- Should: clicking the time in a dashboard row didn't open the document.
- Should: switching user and deleting could be started twice.
- Should: keyboard focus was lost after menu actions.
- Should: three texts were below 4.5:1 contrast.
- Nits: opening a document showed a save time; the progress line stayed on after a request ended; missing tests for relative times; focus before select; Enter during input-method typing.

Deferred: hold-to-delete has no alternative for voice control, which can only click. A confirm step for that case is future work.

Rejected:
- Focus ring on the document title: the caret already shows focus, as in the document body.
- Press animation on full-width rows and text links: `UI.md` asks for it on buttons, and scaling a whole row looks like a layout shift.

## 2026-12-21 — Phase 3 sharing (569067f..c1210d3)
Verdict: SHIP WITH FIXES. No access-control holes found.

Fixed (failing test first where the bug was in logic):
- Must: a failed share or removal was silent once the dialog was closed, so an owner could think access was removed when it wasn't. It is now a toast.
- Should: someone who lost access while typing got endless "Try again" and couldn't open other documents. The editor now goes read-only and says why, without retrying.
- Should: overlapping changes for one person could end up showing the wrong list.
- Should: double-clicking Remove sent two requests.
- Should: row animations used the library's default easing instead of ours, here and on the dashboard.
- Nits: focus after using the Share button, suggestions matching the middle of a word, late errors landing on new text, Enter on an empty field, reopening suggestions with the arrow key, a text selection closing the dialog, and the test fake treating an unknown user differently from the database.

Deferred: the "Shared with N" count is a database query, so unit tests only cover what the service does with it. It is checked in the browser on the live site instead.

Rejected: none.

## 2026-12-21 — Phase 4 import (aa8ffcd..1a0c449)
Verdict: BLOCK, resolved below. No access or script-injection holes found.

Fixed (failing test first where the bug was in logic):
- Must: a 20 KB Markdown table with a very wide header took about 1 GB of memory, and a 100 KB one crashed the process, because the parser pads every row to the header's width. Such files are now refused before parsing.
- Must: text in angle brackets, such as `<file>` or `List<T>`, vanished as an unknown HTML tag. It now stays as literal text.
- Should: an unclosed `<script>` or comment swallowed the rest of the file, and cells of HTML tables ran together.
- Should: an import that finished late pulled the user away from another page. It now only opens by itself if they are still on the list; otherwise the message offers Open.
- Should: a dead connection left the import running forever. It now gives up after 60 seconds.
- Should: a long title could be cut through the middle of an emoji.
- Found while fixing: two ways past the new table limit, and a pattern that slowed down badly on one very long line.
- Nits: two comments that claimed too much.

Deferred:
- A heading inside a list item is moved out of the list and splits it. The text is kept.
- The endpoint's own checks (declared length, missing file) are covered by browser and API checks, not unit tests.

Rejected:
- Sharing one "importing" state between the two Import controls of an empty list: two imports at once are harmless, each creates its own document.
- Dropping the time limits in tests: they are set far above the normal time, and speed is the behaviour being tested.

## 2026-12-21 — Final review (cbf7263..8ea6575)
Verdict: SHIP WITH FIXES, resolved below. No access-control holes found.

Fixed (failing test first where the bug was in logic):
- Must: a title that was still being typed was lost by a refresh, without a warning. The browser now asks first and the title is saved meanwhile; going back saves it too.
- Should: pressing Ctrl+K again didn't close the palette, because the palette library uses that key itself.
- Should: single-key shortcuts could act behind an open dialog.
- Should: the browser's Back button showed a list without the document just made.
- Should: the palette disappeared when a document finished loading, and said "Nothing matches" before the documents had arrived.
- Should: a logo above the heading of an imported file brought back the repeated heading.
- Nits: creating a document twice from two places, rows sliding under reduced motion, a missing test for sizes in MB.

Deferred:
- YAML front matter in an imported file shows up as text. Listed as a known limitation.

Rejected:
- Showing `[www.x.com](http://www.x.com)` once: the address differs from the text, and no address may be dropped.
- Smarter file names ("e-mail" becomes "E mail"): harmless, and the title is easy to change.

## 2026-12-21 — End-of-release check (cbf7263..60aeb53, then 28f417a)
Two rounds by fresh reviewers who weren't given the earlier findings. Round 1: CHANGES_NEEDED. Round 2, on the fix only: CLEAN.

Fixed:
- Must: if the user chose to stay when the browser asked about leaving, a stored copy of the text could overwrite newer saved text after a refresh within ten seconds. The fix for the title made this reachable.

Deferred:
- Text containing a NUL character, which only a direct API call can send, passes validation and probably ends in a generic error instead of a clear one.
- If the user stays, a save already sent by the closing page can't be recalled. A very slow one could still land after a newer save.

## 2026-12-21 — Phase 5 gate fixes (d645640..093eef5)
Verdict: CHANGES_NEEDED, then resolved. The review covered only the three fixes from the manual gate. The follow-up fix was checked with tests and browser checks, not by another review.

Fixed:
- Must: typing only a space in the command palette hid most documents and selected "New document", so Enter could still create one.
- Nit: moving the mouse over the search field while documents loaded counted as choosing an item, so nothing was selected afterwards.
