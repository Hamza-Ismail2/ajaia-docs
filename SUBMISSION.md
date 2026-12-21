# Submission: Ajaia Docs

## Links

| Item | Where |
|---|---|
| Live app | https://ajaia-docs-eight-orpin.vercel.app |
| Source | https://github.com/Hamza-Ismail2/ajaia-docs |
| Walkthrough video | URL in [VIDEO_URL.txt](VIDEO_URL.txt) |

TODO(me): the GitHub repo is currently private. Make it public or share it with the reviewers, then delete this line.

## Demo accounts

There are no passwords. Pick an account on the first page.

| User | Email | Use it to see |
|---|---|---|
| Alice Owner | alice@ajaia.test | Owning and sharing a document |
| Bob Reviewer | bob@ajaia.test | Editing a document someone shared |
| Carol Outsider | carol@ajaia.test | A 404 for a document that isn't shared with her |

The [README](README.md#try-it-in-2-minutes) has a short walkthrough using all three.

## What's included

**Docs**

| Path | Contents |
|---|---|
| [README.md](README.md) | Walkthrough, local setup, features, known limitations |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Design, access rules, testing, tradeoffs |
| [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md) | How AI was used, what was changed, how it was checked |
| [docs/AI_LOG.md](docs/AI_LOG.md) | Notes on AI output, written during the build |
| [docs/REVIEWS.md](docs/REVIEWS.md) | Findings from five reviews and what was done about each |
| [docs/HANDOVER.md](docs/HANDOVER.md) | The build brief given to the coding agent |
| [docs/UI.md](docs/UI.md) | The UI design spec |

**Code**

| Path | Contents |
|---|---|
| [src/app/](src/app) | Pages and API routes |
| [src/components/](src/components) | React components |
| [src/server/](src/server) | Services, database access, error mapping |
| [src/lib/](src/lib) | Access rules, validation, import, autosave and other shared logic |
| [prisma/](prisma) | Database schema, migration and demo data |
| [tests/](tests) | Unit tests. Run `npm test`; no database needed. |
| [samples/](samples) | Files to import: `project-notes.md`, `meeting-notes.txt`, `windows-notes.txt` |

**AI configuration**

| Path | Contents |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Project rules for the coding agent |
| [.claude/agents/](.claude/agents) | The four subagents |
| [.claude/commands/](.claude/commands) | The `/checkpoint` and `/review` commands |
| [skills-lock.json](skills-lock.json) | Source and version of the design skill used |

## Status

**Works:** create, edit, autosave, reopen, rename, delete, share, remove access, and import of `.txt` and `.md`. Full list: [What works](README.md#what-works).

**Cut on purpose:** real-time co-editing, real sign-in, comments, version history, images, tables, `.docx` import and mobile layouts. Full list: [Left out on purpose](README.md#left-out-on-purpose).

**Know before testing:** sign-in is mocked, the live demo is shared, and the last save wins if two people edit at once. More: [Known limitations](README.md#known-limitations).
