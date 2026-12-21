# Ajaia Docs

A lightweight collaborative document editor. Full documentation is written in the last phase of the build.

## Agent skills

Third-party skills are not stored in the repo; `skills-lock.json` records the source and version. To restore the design skill used for the UI:

```bash
npx skills add https://github.com/emilkowalski/skills --skill emil-design-eng
```

## Credits

The Geist and Geist Mono fonts in `src/fonts` are © Vercel, in collaboration with basement.studio, and licensed under the [SIL Open Font License 1.1](src/fonts/LICENSE.txt). They are stored in the repo so builds don't depend on a font download.
