# CLAUDE.md — Ajaia Docs

Lightweight collaborative document editor (Google Docs-inspired) built for a 4–6h timeboxed assignment.
Goal: one coherent, well-tested product slice, not feature breadth. Scope cuts are intentional.
Full build brief, phases and gates: `docs/HANDOVER.md`. If this file and the brief conflict, ask.

## Stack (do not change without asking)
- Next.js (App Router) + TypeScript, Tailwind
- TipTap editor; document content stored as **TipTap JSON** (never HTML strings in the DB)
- Postgres on Neon via **Prisma 6 (pinned)**. Runtime uses the pooled URL (`DATABASE_URL`); migrations use the direct URL (`directUrl = env("DIRECT_URL")`).
- Neon: default (production) branch only. Do not create dev branches; they expire.
- **Never SQLite or file storage** — Vercel's filesystem is ephemeral.
- Zod for all API input validation
- Vitest for tests
- `marked` (Markdown → HTML) and `@tiptap/html` (HTML → TipTap JSON) for import; `happy-dom` allowed if `@tiptap/html` needs it server-side
- Deploy: Vercel

## Data model
```
User(id, name, email unique)
Document(id, title, content Json, ownerId -> User, createdAt, updatedAt)
DocumentShare(documentId, userId, createdAt)  @@id([documentId, userId])
```

## Auth (mocked, on purpose)
- Seeded users only: alice@, bob@, carol@ ajaia.test. "Sign in as…" picker sets an httpOnly cookie with the user id.
- All server code gets the current user via ONE helper: `getCurrentUser()` in `src/lib/auth.ts`.
- Never trust a userId/ownerId sent in a request body for authorization.

## Access rules (single source of truth: `src/lib/access.ts`)
- `canView(userId, doc)`: owner OR has a DocumentShare row
- `canEdit(userId, doc)`: same as canView (shared users may edit content)
- `canManage(userId, doc)`: owner only — rename, share, unshare, delete
- Every route touching a document goes through these. Can't view → **404** (don't leak existence). Can view but not manage → **403**.
- Owner cannot share with themselves; sharing to an unknown email → 400; sharing twice is idempotent.

## File import
- Supported: `.txt`, `.md`. Max 1 MB. (`.docx` via mammoth only if approved as stretch.)
- Import creates a NEW document owned by the uploader. Conversion logic lives in `src/lib/import.ts` as pure functions.
- Extension and size are checked server-side; supported types are stated in the UI next to the upload button.

## Out of scope — do NOT build
Real-time co-editing, presence, real auth/passwords, comments, version history, images/embeds, tables, mobile-specific layouts.
If a task seems to need one of these, stop and ask.

## Architecture for testability
Route handlers are thin: parse → `getCurrentUser()` → service → map result to HTTP.
- `src/lib/{access,validation,import}.ts`: pure functions
- `src/server/repo.ts`: `DocumentRepo` interface + Prisma implementation
- `src/server/documents.ts`: services `(repo, userId, input) → Result`, never HTTP objects
- `src/server/http.ts`: Result error → status code
- `tests/fakes/memoryRepo.ts`: in-memory repo; service tests never touch the DB

## Test-driven development (mandatory for all server logic)
1. **Red:** write failing tests, run them, show the failure. Commit `test: <behaviour> (red)`.
2. **Green:** minimum code to pass; full suite green. Commit `feat:`/`fix:`.
3. **Refactor** with tests green. Commit `refactor:` if anything changed.
- Never weaken a test to make it pass. If a test was wrong, say so and log it in `docs/AI_LOG.md`.
- Every bug gets a failing reproduction test before the fix.
- Not TDD'd (verified manually at phase gates): React components, editor toolbar, autosave timing, styling, the Prisma repo implementation.

## Subagents (`.claude/agents/`)
You (the main agent) orchestrate and write the implementation (TDD green step). Delegate:
| Agent | Writes | Use for |
|---|---|---|
| `test-writer` | test files only | TDD red step, from the spec, without seeing the implementation |
| `lib-checker` | nothing | verify TipTap / Prisma / Next / marked APIs against installed versions |
| `reviewer` | nothing | end-of-phase independent review (`/review`) |
| `docs-writer` | README, SUBMISSION, docs/ | docs phase |

Rules:
- **Run independent subagents in parallel** (several Agent calls in one message), e.g. test-writers for different modules plus a lib-checker. Per-phase plan: HANDOVER section 6a.
- **One writer per file.** Never let two agents (or an agent and you) write the same file at the same time. Give each parallel agent an explicit list of files it owns.
- **Shared contracts first.** Write interfaces and fakes (e.g. `DocumentRepo`, `memoryRepo`) before launching parallel test-writers that depend on them.
- **Subagents never commit.** You read and verify their output, then commit via `/checkpoint`. A test-writer's tests become the `(red)` commit, your implementation the `feat:` commit.
- **Give each subagent a complete brief**: the spec, the files it owns, and what to report back. They don't see this conversation.
- Don't delegate small tasks you can do in under a minute. Delegation has overhead.
- Log in `docs/AI_LOG.md` when a subagent's output was wrong or rejected.

## Working rules
- Start every phase in plan mode; the plan lists the test cases first, then the implementation. Confirm before writing code.
- Stop at every 🛑 gate in the handover and tell me exactly what to click to verify.
- Small commits, one logical change each, Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`). Body explains *why*, not *what*.
- Before any commit: `npm run typecheck && npm run lint && npm test` must pass, except a `(red)` test commit, where only the newly added tests may fail. Use `/checkpoint`.
- At the end of phases 2–5 run `/review`, plus a final review; resolve or consciously reject each finding.
- Log notable AI decisions in `docs/AI_LOG.md` (what was generated, what was changed/rejected, why).
- Verify library APIs against installed versions (use `lib-checker`), not memory.
- Don't add dependencies without saying why. Prefer fewer, well-known libraries.
- If something runs ~10 min over plan, stop and give me options.
- Never print or commit secrets. `.env*` stays gitignored.

## Commands
- `npm run dev` · `npm run typecheck` · `npm run lint` · `npm test`
- `npx prisma migrate deploy` · `npx prisma db seed`
