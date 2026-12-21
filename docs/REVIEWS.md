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
