# Ajaia Docs

A lightweight collaborative document editor: create a document, format it, have it saved automatically, share it with another user, and import text files. Built as a timeboxed assignment.

**Live:** https://ajaia-docs-eight-orpin.vercel.app

Design and tradeoffs: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

How AI was used and checked: [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md)

## Try it in 2 minutes

There are no passwords. Pick a demo account on the first page:

| User | Email | Starts with |
|---|---|---|
| Alice Owner | alice@ajaia.test | Owns "Welcome to Ajaia Docs" |
| Bob Reviewer | bob@ajaia.test | Can edit Alice's welcome document |
| Carol Outsider | carol@ajaia.test | No documents |

The live demo is shared, so other visitors may have changed its documents.

1. Sign in as **Alice** and open "Welcome to Ajaia Docs". Change some text, wait for "Saved", then refresh. Your change is still there.
2. Go back to **Documents**, click **Import** and choose [`samples/project-notes.md`](samples/project-notes.md). It opens as a new document.
3. Click **Share**, type `bob` and press Enter.
4. Open the avatar menu, choose **Switch user** and sign in as **Bob**. The document is under "Shared with me". Bob can edit it, but can't rename, share or delete it.
5. Switch to **Carol** and open [/documents/welcome](https://ajaia-docs-eight-orpin.vercel.app/documents/welcome). She gets a 404 page, the same as for a document that doesn't exist.

To delete a document, open its **…** menu and hold **Hold to delete** for just over a second.

## What works

- Create, rename, edit, reopen and delete documents.
- Bold, italic, underline, three heading levels, bulleted and numbered lists, undo and redo.
- Autosave with a visible status, a retry, and a warning before unsaved text is lost.
- Sharing by email, and removing access. Only the owner can rename, share or delete, and the server enforces it.
- Import of `.txt` and `.md` files.
- A command palette (Ctrl+K or ⌘K) to search documents and run actions. On the dashboard, `C` creates a document, `I` imports one, and the arrow keys and Enter open a row.
- Copy link, and a word count with reading time.

## Importing files

`.txt` and `.md` files, up to 1 MB, in UTF-8. Each import creates a new document that you own.

- A Markdown file that starts with an H1 uses it as the title. Otherwise the title is the tidied file name: `project-notes` becomes "Project notes".
- `.txt` files are kept as literal text. Markdown and HTML in them are not interpreted.

`samples/` has three files to try: `project-notes.md` (formatting, plus things the editor doesn't support), `meeting-notes.txt` (symbols that must stay as typed) and `windows-notes.txt` (Windows line endings).

## Run it locally

You need Node 24 (the version used for development) and an empty Postgres database on [Neon](https://neon.tech).

1. Install:

   ```bash
   git clone https://github.com/Hamza-Ismail2/ajaia-docs.git
   cd ajaia-docs
   npm install
   ```

2. Create a file named `.env` in the project root with both Neon connection strings:

   ```bash
   DATABASE_URL="..."  # pooled connection, used by the app
   DIRECT_URL="..."    # direct connection, used by migrations
   ```

3. Create the tables, add the demo users and start the app:

   ```bash
   npx prisma migrate deploy
   npx prisma db seed
   npm run dev
   ```

4. Open http://localhost:3000.

Seeding again is safe: it doesn't overwrite edits to the welcome document.

> **`npm run build` changes the database.** It runs `prisma migrate deploy` before building, against whatever database `.env` points to. With the production URLs, that is the live database.

## Tests

```bash
npm test
npm run typecheck
npm run lint
```

The tests need no database or `.env`. They cover access rules, validation, services, import, and the logic for autosave, renaming and sharing. React components and database queries are checked by hand and in the browser instead. [ARCHITECTURE.md](docs/ARCHITECTURE.md#testing) explains why.

## Left out on purpose

Real-time co-editing, presence, real sign-in, comments, version history, images, tables, `.docx` import and mobile layouts. The time went into one complete flow, its access rules and its tests.

## Known limitations

- **Last save wins.** If two people edit the same document at once, the later save overwrites the earlier one. Neither sees the other's changes until they reload.
- **Sign-in is mocked.** Anyone can use any demo account, so don't put private text in the live demo.
- **A document holds at most 500 KB of stored content.** Formatting data counts too, so a file under 1 MB can still be refused. The error states the converted size and the limit. If the file is refused before conversion finishes, it only says "far too large".
- **Imported Markdown is simplified.** Tables, code blocks and quotes become plain paragraphs. Links become text, as in "our site (https://example.com)". Images are dropped. A heading inside a list item is moved out of the list. YAML front matter shows up as text.
- **Hold to delete doesn't work with voice control,** which can only click. There is no alternative yet.
- **The "Shared with N" count has no unit test.** It is a database query, checked in the browser.
- **Small screens** are not designed for.

## What I'd do next

TODO(me): confirm this list and its order.

1. Detect conflicting saves with a version number, and warn instead of overwriting.
2. Test the Prisma queries against a real Postgres database.
3. Add a confirm step for people who can't hold to delete.
4. Keep headings inside list items on import.

## Agent skills

Third-party agent skills are not stored in the repo. `skills-lock.json` records their source and version. To restore the design skill used for the UI:

```bash
npx skills add https://github.com/emilkowalski/skills --skill emil-design-eng
```

## Credits

The Geist and Geist Mono fonts in `src/fonts` are © Vercel, in collaboration with basement.studio, and licensed under the [SIL Open Font License 1.1](src/fonts/LICENSE.txt). They are stored in the repo so builds don't depend on a font download.
