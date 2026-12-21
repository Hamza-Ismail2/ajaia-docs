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
