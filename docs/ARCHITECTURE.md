# Architecture

## Stack

| Part | Choice | Why |
|---|---|---|
| App | Next.js App Router, TypeScript, Tailwind | UI and API in one codebase and one deploy |
| Editor | TipTap 3 | Its schema defines which formats exist, for both the editor and import |
| Database | Postgres on Neon, through Prisma 6 | Vercel's filesystem doesn't persist, which rules out SQLite and file storage |
| Validation | Zod | Checks API input before a service uses it |
| Import | `marked`, `@tiptap/html`, `happy-dom` | Markdown to HTML, then HTML to TipTap JSON on the server |
| Tests | Vitest | |

## Request flow

```
browser -> src/app/api/**/route.ts     parse the request
             -> respond()              getCurrentUser(), 401 if signed out
               -> service              validate, check access, act
                 -> DocumentRepo       Prisma, or an in-memory fake in tests
               <- Result               { ok, value } or { ok, error, message }
             <- HTTP                   200/201/204, or 400/401/403/404/413 + { error }
```

- Services (`src/server/documents.ts`, `sharing.ts`, `importing.ts`) take `(repo, userId, input)` and return a `Result`. They never see HTTP objects.
- `src/server/handler.ts` runs the service as the signed-in user. `src/server/http.ts` maps error codes to statuses.
- The dashboard page calls `listDocuments` directly instead of calling its own API.
- The document page checks access on the server, then the browser loads the content from the API. Content rendered into the page could come back from the browser's back/forward cache, and editing that old copy would overwrite newer work.

## Data model

Defined in `prisma/schema.prisma`:

- `User`: `id`, `name`, unique `email`.
- `Document`: `id`, `title`, `content` (JSON), `ownerId`, `createdAt`, `updatedAt`.
- `DocumentShare`: `documentId` and `userId` as the primary key, plus `createdAt`. One person can't be added to a document twice.

Deleting a document deletes its shares.

## Sign-in and access

Sign-in is mocked. `POST /api/session` stores the chosen user's id in an httpOnly cookie. Server code learns who the user is only through `getCurrentUser()` in `src/lib/auth.ts`. A user or owner id in a request body is never used for authorization.

The rules are three pure functions in `src/lib/access.ts`:

| Rule | Who | Covers |
|---|---|---|
| `canView` | Owner, or anyone with a share | Open |
| `canEdit` | Same as `canView` | Change content |
| `canManage` | Owner only | Rename, share, unshare, delete |

- **404** if you can't view the document. The answer is the same as for an id that doesn't exist, so a stranger can't find out which documents exist.
- **403** if you can view it but aren't the owner. You already know it exists, so the error can say what isn't allowed.

Shared users don't receive the list of people with access, or the count.

## Content as TipTap JSON

- It is the editor's own format, so saving and loading need no conversion.
- No HTML is stored, so there is no stored HTML to sanitise when a document is shown.
- The server checks that content is an object with `type: "doc"` and is at most 500 KB. It does not check every node against the editor's schema.

## Autosave

The logic is in `src/lib/autosave.ts`, separate from React.

- **Debounce:** saves 800 ms after the last change, with one request in flight at a time, so an editor's own saves can't land out of order.
- **Leaving the editor:** pending text is sent at once. If that fails, `src/lib/pendingSaves.ts` keeps the text while the tab stays open.
- **Closing or refreshing the tab:** content up to 60,000 bytes is sent with a `keepalive` request. After a refresh, that save is repeated before the document loads, so the page can't show older text. If the text is larger, an earlier save failed, or an older save could still land last, the browser asks before closing.
- **Failure:** one retry after 2 seconds with the latest text. After that, the editor shows the error and "Try again", and the next change also triggers a save.
- **Permanent failure:** a 404 means the document was deleted or access was removed. The editor stops retrying, becomes read-only and says why. The text can still be copied.

Autosave sends content only, never the title. A shared user can't rename, so a save that included the title would be refused as a whole. Renames are a separate owner-only request (`src/lib/renamer.ts`), sent one at a time and rolled back if they fail.

## Import

The conversion functions in `src/lib/import.ts` are pure. `src/server/importing.ts` runs them and creates the document.

1. Check the extension and size, in the browser and again on the server. The route refuses a declared length over the limit before reading the body.
2. Decode as UTF-8. Other encodings and binary files are refused.
3. `.txt` is built directly as JSON, so every character stays literal. `.md` goes through `marked` to HTML, then `generateJSON` with the same extensions as the editor (`src/lib/editorExtensions.ts`).
4. Check the result against the 500 KB limit that saving uses, then create the document.

A Markdown file that starts with an H1 uses it as the title, and the heading is removed from the body. A heading over 200 characters is shortened for the title and stays in the body. Otherwise the title is the tidied file name.

**The schema is the sanitiser.** It has no place for scripts or event handlers, so they can't reach the stored document. It also drops tags it doesn't know, so text such as `<file>` or `List<T>` is escaped first to keep it.

**Limits run before the expensive steps.** `marked` pads each table row to the header's width, so a 20 KB file once took about 1 GB of memory. Table cells are now counted before parsing, and HTML elements before the DOM is built. Nesting that overflows the stack becomes a 400 error.

## Testing

Access rules, validation, services and import were written test-first. The git history has `(red)` test commits before the code that passes them. Autosave and relative times were written first and got tests afterwards; bugs that reviews found in autosave got a failing test before the fix. Service tests use `tests/fakes/memoryRepo.ts`, so `npm test` needs no database.

| Not unit tested | Checked instead by |
|---|---|
| React components, toolbar, styling | By hand and with browser checks at the end of each phase |
| Prisma repo, including the "Shared with N" count | Using the app against the real database |
| Route handlers, including the import route's own checks | Browser and API checks |
| The 800 ms autosave delay in a real browser | Browser checks. The save, retry and discard logic has unit tests with fake timers |

This was a choice for the timebox. The main gap is the Prisma repo: the fake could behave differently from Postgres, and no automated test would notice.

## Deployment

The app runs on Vercel. `npm run build` runs `prisma migrate deploy` and then `next build`, so a failed migration stops the build. The app uses Neon's pooled URL (`DATABASE_URL`). Migrations use the direct URL (`DIRECT_URL`). There is one database branch, production.

## Tradeoffs

| Choice | Cost |
|---|---|
| Last save wins | Two people editing at once can overwrite each other. |
| The whole document is sent on every save | Simple, but wasteful for large documents. |
| Shared users can always edit | There is no read-only sharing. |
| Access check and write are separate queries | A save already in progress can land just after access is removed. |

Priority went to one complete flow: create, edit, autosave, share, import. Real-time editing, real sign-in, comments, version history, images, tables, `.docx` import and mobile layouts were cut to leave time for access rules, saving and tests.

At a larger scale, these would change first:

- **Concurrent edits:** a version number on each save to detect conflicts, then a CRDT such as Yjs for real-time editing.
- **Dashboard:** pagination. It loads every document the user can see.
- **Share suggestions:** a search endpoint. The page loads every user, which only works for a demo.
- **Access checks:** a smaller query. Each check loads the full content.
- **Import:** a background job with rate limits. Conversion runs inside the request.
