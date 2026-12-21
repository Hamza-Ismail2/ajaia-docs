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
| | | | | |
