# Handover: Ajaia Docs — build brief for the coding agent

You are the coding agent (Claude Code) building this project with me in VS Code. I am the engineer responsible for it; you implement, I decide. Read this whole brief and `CLAUDE.md` before doing anything. If they ever conflict, ask me.

---

## 1. Context

This is a timeboxed take-home assignment for an "AI-Native Full Stack Developer" role. Reviewers grade **product judgment, full-stack execution, tradeoff awareness, and mature AI use** — not feature count. They will read the git history, the docs, and the `.claude/` config, and they will test a live URL.

**Hard deadline:** all work, including docs, done by **16:30 local time** (submission closes ~16:55; the last 25 min are mine for the video). If we're behind, we cut scope — we never skip tests, deploy, or docs.

**Product:** a lightweight collaborative document editor inspired by Google Docs. One coherent slice done well:
create → edit with rich text → autosave → reopen → share with another user → import a file.

---

## 2. Already done (by me, before you start)

- Next.js app created (App Router, TypeScript, Tailwind, ESLint, `src/` dir).
- Neon linked via `neon init` on the project's **default (production) branch**. Credentials are in `.env`. **Never print, log, or commit their values.**
- Workflow kit unzipped at repo root: `CLAUDE.md`, `.claude/agents/reviewer.md`, `.claude/commands/checkpoint.md`, `.claude/commands/review.md`, `docs/AI_LOG.md`.
- GitHub and Vercel accounts exist; the repo may not be pushed yet.

**First action:** verify all of the above (`git status`, check `.env` is gitignored, check which env var names `neon init` wrote — do not print values). Report what you found and anything missing. Then wait for my go.

---

## 3. How we work (non-negotiable)

1. **Plan before code.** Start each phase in plan mode. Show me: the **list of test cases you'll write first**, files to create/change, any new dependency and why, and the acceptance check. Wait for approval.
2. **Test-driven development: red → green → refactor.** For every unit of server logic:
   - **Red:** write the failing tests first, run them, show me the failure output. Commit as `test: <behaviour> (red)`.
   - **Green:** write the minimum code to pass. Run the full suite. Commit as `feat:` / `fix:`.
   - **Refactor:** clean up with tests green. Commit as `refactor:` only if something changed.
   - Never edit a test to make it pass unless the test itself was wrong. If so, say so and log it in `AI_LOG.md`.
   - Bug found later (by me, the reviewer, or a gate)? Write a failing test reproducing it first, then fix.
   - What TDD covers and what it doesn't is defined in §5 "Testing strategy".
3. **Small commits** through `/checkpoint`. One logical change per commit, Conventional Commits, body explains *why*. Typecheck, lint and tests must pass before every commit, **except** a `(red)` test commit, where only the newly added tests may fail.
4. **Stop at every phase gate** (marked 🛑). Tell me exactly what to click to verify it in the browser. Don't start the next phase until I confirm.
5. **Run `/review` at the end of phases 2, 3, 4 and 5.** Fix "must fix" findings as separate commits. If you disagree with a finding, say why.
6. **Log AI decisions** in `docs/AI_LOG.md` when something you produced was changed, rejected, or turned out wrong — including corrections I make to you.
7. **No new dependencies** beyond the list in §5 without asking.
8. **If something takes more than ~10 minutes longer than planned, stop and tell me** with options (simplify, cut, or continue). Don't silently push through.
9. **Verify library APIs against installed versions** (check `node_modules` / package docs) instead of relying on memory, especially TipTap and Prisma, whose APIs changed across major versions.
10. **Use subagents for parallel, independent work**, following the "Subagents" section of `CLAUDE.md` and the plan in §6a. You orchestrate and implement; `test-writer` writes red tests, `lib-checker` verifies APIs, `reviewer` reviews, `docs-writer` drafts docs. One writer per file, subagents never commit, and you verify their output before it lands.

---

## 4. Scope

### In scope
| Area | Must have |
|---|---|
| Documents | Create, rename (owner), edit, autosave, reopen, delete (owner) |
| Editor | Bold, italic, underline, H1/H2/H3, bulleted list, numbered list, undo/redo; toolbar shows active state |
| Persistence | Postgres (Neon) via Prisma; content stored as TipTap JSON so formatting survives reload |
| Sharing | Owner shares by email with a seeded user; owner can remove access; dashboard separates "My documents" and "Shared with me"; shared docs show owner name |
| File import | Upload `.txt` or `.md` (≤ 1 MB) → creates a new editable document; supported types stated next to the button |
| Auth | Mocked: "Sign in as…" picker over seeded users, httpOnly cookie |
| Quality | Zod validation, clear error states, Vitest tests, live Vercel deploy, docs |

### Out of scope (say so in README; do not build)
Real-time co-editing, presence, real auth/passwords, comments/suggestions, version history, images/embeds, tables, mobile-optimized layout, `.docx` import (unless I approve it in Phase 6).

### Stretch (Phase 6, only if on schedule at 16:00)
Export to Markdown, or `.docx` import via `mammoth`. Pick one; ask me.

---

## 5. Technical spec

### Stack
Next.js App Router + TypeScript + Tailwind · TipTap (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, plus `@tiptap/extension-underline` only if the installed StarterKit doesn't include underline) · `@tiptap/html` for server-side HTML→JSON on import · `marked` for Markdown→HTML · Prisma + Postgres (Neon) · Zod · Vitest · Vercel.

### Data model (Prisma)
```prisma
model User {
  id        String          @id @default(cuid())
  name      String
  email     String          @unique
  documents Document[]      @relation("owner")
  shares    DocumentShare[]
}

model Document {
  id        String          @id @default(cuid())
  title     String          @default("Untitled document")
  content   Json
  ownerId   String
  owner     User            @relation("owner", fields: [ownerId], references: [id], onDelete: Cascade)
  shares    DocumentShare[]
  createdAt DateTime        @default(now())
  updatedAt DateTime        @updatedAt
  @@index([ownerId])
}

model DocumentShare {
  documentId String
  userId     String
  document   Document @relation(fields: [documentId], references: [id], onDelete: Cascade)
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt  DateTime @default(now())
  @@id([documentId, userId])
  @@index([userId])
}
```
Use Neon's **pooled** URL for runtime (`DATABASE_URL`) and the **direct** URL for migrations (`directUrl = env("DIRECT_URL")`). Map whatever names `neon init` wrote to these two; tell me what you did.

### Seed (`prisma/seed.ts`, idempotent via upsert)
- Users: Alice Owner `alice@ajaia.test`, Bob Reviewer `bob@ajaia.test`, Carol Outsider `carol@ajaia.test`.
- One doc "Welcome to Ajaia Docs" owned by Alice, shared with Bob, containing every supported format, so reviewers see sharing and formatting immediately.

### Auth
- `src/lib/auth.ts` → `getCurrentUser()` reads the `uid` cookie, loads the user, returns `null` if missing/invalid. The only way server code learns who the user is.
- `POST /api/session { userId }` sets the cookie (httpOnly, sameSite=lax, secure in prod). `DELETE /api/session` clears it.
- `/` shows the picker when signed out, the dashboard when signed in. A header shows the current user and "Switch user".
- Never trust a userId/ownerId sent in a request body for authorization.

### Access control — `src/lib/access.ts` (pure functions, written test-first)
```ts
canView(userId, doc: { ownerId; shares: { userId }[] }): boolean   // owner or shared
canEdit(userId, doc): boolean                                       // same as canView
canManage(userId, doc): boolean                                     // owner only
```
Routes load the doc with its shares, then call these. A user who can't view gets **404**, not 403 (don't leak existence). A user who can view but not manage gets **403** on manage actions.

### API (route handlers, all inputs Zod-validated, JSON errors `{ error: string }`)
| Method & path | Who | Notes |
|---|---|---|
| `GET /api/documents` | signed in | `{ owned: [...], shared: [...] }`, sorted by `updatedAt` desc; shared items include owner name |
| `POST /api/documents` | signed in | optional `title`; creates an empty doc |
| `GET /api/documents/[id]` | canView | includes `isOwner`, owner name, shares list (for owner) |
| `PATCH /api/documents/[id]` | `title` → canManage; `content` → canEdit | title trimmed, 1–200 chars; content must be a TipTap doc object (`type: "doc"`), max ~500 KB serialized |
| `DELETE /api/documents/[id]` | canManage | |
| `POST /api/documents/[id]/shares` | canManage | `{ email }`; 400 unknown email; 400 sharing with self; idempotent if already shared |
| `DELETE /api/documents/[id]/shares/[userId]` | canManage | |
| `POST /api/import` | signed in | multipart `file`; `.txt`/`.md` only, ≤ 1 MB; 400/413 with clear messages; returns new doc id |

### Import — `src/lib/import.ts` (pure, tested)
- `.txt`: escape HTML, split on blank lines into paragraphs, single newlines → `<br>`.
- `.md`: `marked` → HTML.
- HTML → TipTap JSON with `generateJSON` using the **same extensions as the editor**. The schema drops anything unsupported, which also acts as sanitization.
- Title = filename without extension. Empty file → 400.
- Check extension and size server-side. The `accept` attribute is UX only.

### Editor & autosave
- `/documents/[id]` page: editable title (owner only; read-only label for shared users), toolbar, editor, status "Saving… / Saved / Couldn't save — retrying", "Share" button (owner only), back to dashboard.
- Autosave: debounce ~800 ms after the last change; flush pending save on unmount/navigation; retry once on failure, then show error state.
- Concurrency: last-write-wins. **Documented as a known limitation**, not solved.
- Loading, 404 ("not found or no access") and error states must be real UI, not blank screens.

### UI
Clean, calm, Docs-like: white page on a light grey background, centered ~800px editor column, readable typography (Tailwind `prose` is fine). Dashboard: two clear sections with badges ("Owner" / "Shared by Alice"), "New document" and "Import file" buttons, empty states. Polish what's there instead of adding screens.

### Testing strategy (TDD)

**Architecture that makes TDD cheap.** Route handlers stay thin: parse the request, call `getCurrentUser()`, call a service, map the result to HTTP. All behaviour lives in testable layers:

```
src/lib/access.ts        pure rules (canView / canEdit / canManage)
src/lib/validation.ts    Zod schemas
src/lib/import.ts        pure file → TipTap JSON conversion
src/server/repo.ts       DocumentRepo interface + Prisma implementation
src/server/documents.ts  services: (repo, userId, input) → Result
src/server/http.ts       maps Result errors → 400/403/404/413
tests/fakes/memoryRepo.ts  in-memory DocumentRepo for service tests
```

Services return `{ ok: true, value } | { ok: false, error: "NOT_FOUND" | "FORBIDDEN" | "INVALID" | ... }`, never HTTP responses. Services take the repo as a parameter, so tests use the in-memory fake: no database, no mocking library, and the suite runs in seconds anywhere (including Vercel builds and reviewers' machines).

**Test-first, in this order:**

| Layer | Test file | Cases (minimum) |
|---|---|---|
| Access rules | `access.test.ts` | owner / shared user / outsider × view / edit / manage (9 cases) |
| Validation | `validation.test.ts` | title trimmed, empty and >200 chars rejected; content must be `type: "doc"`; oversized content rejected; invalid email rejected |
| Document services | `documents.test.ts` | create sets owner; list splits owned vs shared; outsider get → NOT_FOUND; shared user can update content but rename → FORBIDDEN; delete by non-owner → FORBIDDEN |
| Sharing services | `sharing.test.ts` | share with seeded user works; unknown email → INVALID; share with self → INVALID; sharing twice is idempotent; non-owner share → FORBIDDEN; unshare removes access (then get → NOT_FOUND) |
| Import | `import.test.ts` | txt paragraphs and line breaks; md heading/list/bold → right TipTap node types; `<script>` stripped; empty file rejected; unsupported extension and >1 MB rejected |
| HTTP mapping | `http.test.ts` | each error code → correct status and `{ error }` body |

**Not test-driven (verified at the 🛑 gates instead):** React components, TipTap toolbar, autosave timing, styling, Prisma repo implementation (exercised by the live gates). Say this honestly in the docs. It's a deliberate tradeoff for the timebox, not an omission.

**Bonus, only if time allows:** one smoke test running the Prisma repo against a Neon test branch.

---

## 6. Phases and time budget

Times are targets. Start ≈ 13:25.

**Phase 0: Foundation (→ 13:50)**
Prisma schema + first migration, seed, `getCurrentUser`, session routes, sign-in picker, Vitest configured, scripts (`typecheck`, `lint`, `test`, `postinstall: prisma generate`, build runs `prisma migrate deploy`). Push to GitHub, connect Vercel, set env vars in Vercel (I'll paste values into the Vercel UI myself; just tell me which names).
🛑 Gate: live Vercel URL shows the picker listing the three seeded users; switching users works.

**Phase 1: Core rules, test-first (→ 14:05)**
Red → green for `access.ts`, `validation.ts`, `http.ts`. Define the `DocumentRepo` interface and the in-memory fake.
🛑 Gate: show me the red output, then green; `git log` shows `test: … (red)` before each `feat:`.

**Phase 2: Documents + editor (→ 14:55)**
Red → green for document services (`documents.test.ts`), then the Prisma repo, thin route handlers, dashboard, editor page with toolbar, title rename, autosave with status, delete.
🛑 Gate: create → format all styles → refresh → formatting intact; rename persists; delete works; Carol gets 404 on Alice's doc URL. Then `/review`.

**Phase 3: Sharing (→ 15:25)**
Red → green for sharing services (`sharing.test.ts`) first, then the share dialog (add by email, list, remove), shares API, dashboard sections and badges, owner-only controls hidden and enforced server-side.
🛑 Gate: Alice shares with Bob → Bob sees it under "Shared with me", can edit, can't rename/share/delete (UI hidden **and** API returns 403) → Alice removes Bob → Bob gets 404. Then `/review`.

**Phase 4: Import (→ 15:45)**
Red → green for `import.ts` (`import.test.ts`), then the import service and API, upload button with stated types and size limit, clear errors.
🛑 Gate: import a sample `.md` with headings/lists/bold and a `.txt`; both open correctly; a `.pdf` and a >1 MB file show clear errors. Commit sample files to `samples/` for reviewers. Then `/review`.

**Phase 5: Hardening + deploy check (→ 16:05)**
Fix review leftovers (each bug: failing test first, then fix), empty/loading/error states, run the full flow on the **live** URL (not just local).
🛑 Gate: full flow works on production. Then a final `/review` of everything since Phase 0.

**Phase 6: Stretch — only with my approval, and only if Phase 5 ended by 16:05 (→ 16:10).** Same red → green rule applies.

**Phase 7: Docs (→ 16:30)** — see §7.

If behind schedule, cut in this order: stretch → polish → delete-document → share removal. Never cut tests, TDD order, deploy, access checks, or docs.

---

## 6a. Subagent plan (same timeline, more parallelism)

Launch the parallel agents in a single message. Each gets an explicit list of files it owns.

| Phase | In parallel | Then (main agent) |
|---|---|---|
| 0 Foundation | `lib-checker`: Prisma 6 + Neon pooled/direct setup, Vitest config for Next.js · `lib-checker`: TipTap installed version (StarterKit contents, underline, `@tiptap/html` server usage) | Scaffold, schema, seed, session, deploy |
| 1 Core rules | `test-writer` ×3: `access.test.ts` · `validation.test.ts` · `http.test.ts` (each owns its own file) | Write `memoryRepo` fake + `DocumentRepo` interface first (test-writers import it), verify red, commit `(red)`, implement, commit green |
| 2 Documents + editor | `test-writer`: `documents.test.ts` · `lib-checker`: TipTap React editor + toolbar active-state APIs | Implement services → green; meanwhile build dashboard/editor UI (separate files) |
| 3 Sharing | `test-writer`: `sharing.test.ts` | Build share dialog UI while tests are written; then implement services → green |
| 4 Import | `test-writer`: `import.test.ts` · `lib-checker`: `marked` + `generateJSON` on the server | Upload UI, then implement → green |
| 5 Hardening | `reviewer` (final, whole range) | Fix findings, each with a failing test first |
| 7 Docs | `docs-writer` · `reviewer` (docs accuracy pass once the draft exists) | Edit, commit |

The `reviewer` runs at each `/review` as before. In Phase 1, the main agent writes the `DocumentRepo` interface and the fake *before* launching test-writers, so parallel tests share one contract.

---

## 7. Docs to produce (Phase 7)

Draft them; I'll edit for accuracy and voice. Be concrete, no marketing language.

- **`README.md`**: what it is, live URL, seeded accounts and a 60-second reviewer walkthrough (sign in as Alice → open Welcome doc → share → switch to Bob → switch to Carol to see the 404), local setup (Node version, `.env` names, migrate, seed, dev, test), supported import types, what works / what's incomplete / what's next with 2–4 more hours, known limitations (mock auth, last-write-wins, no realtime).
- **`docs/ARCHITECTURE.md`**: stack and why, data model, request flow (handler → service → repo), access-control design (single module, 404 vs 403), testing strategy (what's TDD'd, what's verified manually, and why), content-as-JSON decision, import pipeline, deployment, what was prioritized and what was cut, and why.
- **`docs/AI_WORKFLOW.md`**: built from `AI_LOG.md` and `REVIEWS.md`: tools used (Claude Code in VS Code, a separate chat assistant for planning, a reviewer subagent), where AI sped things up, specific outputs changed or rejected, how correctness, UX and reliability were verified (tests, reviewer, manual gates on prod). Only real entries. Leave a `TODO(me)` where you're unsure what I did.
- **`SUBMISSION.md`**: exact list of what's included, with paths and URLs.
- **`VIDEO_URL.txt`**: placeholder; I'll fill it in.

---

## 8. Definition of done

- [ ] Live URL works end to end with seeded users
- [ ] All 🛑 gates passed and confirmed by me
- [ ] `npm run typecheck && npm run lint && npm test` green
- [ ] No secrets in the repo or git history
- [ ] Git history shows small, explained commits, `(red)` test commits before features, and review-driven fixes
- [ ] Every service and pure module in §5 has tests written before its implementation
- [ ] README, ARCHITECTURE, AI_WORKFLOW, SUBMISSION, VIDEO_URL present and accurate
- [ ] Known limitations stated honestly

**Start now with the §2 verification and report back. Don't write code yet.**