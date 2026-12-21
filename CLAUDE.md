# CLAUDE.md — Ajaia Docs

Lightweight collaborative document editor (Google Docs-inspired) built for a 4–6h timeboxed assignment.
Goal: one coherent, well-tested product slice, not feature breadth. Scope cuts are intentional.

## Stack (do not change without asking)
- Next.js (App Router) + TypeScript, Tailwind
- TipTap editor; document content stored as **TipTap JSON** (never HTML strings in the DB)
- Postgres on Neon via Prisma (`DATABASE_URL`). **Never SQLite or file storage** — Vercel's filesystem is ephemeral.
- Zod for all API input validation
- Vitest for tests
- Deploy: Vercel

## Data model
```
User(id, name, email unique)
Document(id, title, content Json, ownerId -> User, createdAt, updatedAt)
DocumentShare(documentId, userId, createdAt)  @@unique([documentId, userId])
```

## Auth (mocked, on purpose)
- Seeded users only (alice@, bob@, carol@ ajaia.test). "Sign in as…" picker sets an httpOnly cookie with the user id.
- All server code gets the current user via ONE helper: `getCurrentUser()` in `src/lib/auth.ts`.

## Access rules (single source of truth: `src/lib/access.ts`)
- `canView(user, doc)`: owner OR has a DocumentShare row
- `canEdit(user, doc)`: same as canView (shared users may edit content)
- `canManage(user, doc)`: owner only — rename, share, unshare, delete
- Every API route that touches a document MUST call these. Return 404 (not 403) for docs the user can't view, so IDs aren't leaked.
- Owner cannot share with themselves; sharing to an unknown email returns 400.

## File import
- Supported: `.txt`, `.md` (and `.docx` via mammoth only if added deliberately). Max 1 MB.
- Import creates a NEW document owned by the uploader. Conversion logic lives in `src/lib/import.ts` as pure functions (testable).
- Supported types must be stated in the UI next to the upload button.

## Out of scope — do NOT build
Real-time co-editing, real auth/passwords, comments, version history, images in docs, mobile-specific layouts.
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

## Working rules
- Start every phase in plan mode; the plan lists the test cases first, then the implementation. Confirm before writing code.
- Small commits, one logical change each, Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`). Body explains *why*, not *what*.
- Before any commit: `npm run typecheck && npm run lint && npm test` must pass, except a `(red)` test commit, where only the newly added tests may fail. Use `/checkpoint`.
- At the end of each phase run `/review` (reviewer subagent) and resolve or consciously reject each finding.
- Log notable AI decisions in `docs/AI_LOG.md` (what was generated, what was changed/rejected, why).
- Don't add dependencies without saying why. Prefer fewer, well-known libraries.
- Never print or commit secrets. `.env*` stays gitignored.

## Commands
- `npm run dev` · `npm run typecheck` · `npm run lint` · `npm test`
- `npx prisma migrate dev` · `npx prisma db seed`
