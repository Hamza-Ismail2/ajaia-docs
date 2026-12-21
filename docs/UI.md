# UI.md — Ajaia Docs design direction

**Feel:** quiet, precise, expensive. Reference points: Stripe Dashboard, Linear, Vercel, Notion's editor.
Premium comes from **restraint, typography, spacing and motion detail**, not from decoration.
Read this before building any UI. If a choice isn't covered here, pick the calmer option.

---

## 1. Never do (these read as "AI-generated")
- Purple/blue gradients, glassmorphism, glowing shadows, neon accents
- Emoji in the UI, "✨", sparkle icons, "Welcome back! 👋"
- Cards with heavy shadows and `rounded-2xl` everywhere
- Centered hero layouts, big marketing headings inside the app
- Every button filled and coloured; rainbow badges
- Spinners for anything that has a known shape (use skeletons)
- `alert()` / `confirm()` dialogs
- Generic copy ("Oops! Something went wrong 😢"). Write like Stripe: short, specific, calm.

---

## 2. Tokens (put in `globals.css` as CSS variables; use via Tailwind arbitrary values or theme extension)

**Colour: white and near-black, one accent.**
```
--bg:            #FFFFFF
--bg-subtle:     #FAFAFA   /* app background behind the page, sidebars */
--bg-hover:      #F4F4F5
--border:        #EAEAEA   /* hairlines, 1px */
--border-strong: #D4D4D8
--text:          #0A0A0A
--text-muted:    #6B6B6B
--text-faint:    #A1A1A1   /* non-text decoration only: too light to read (2.6:1) */
--accent:        #635BFF   /* Stripe-like indigo; used sparingly: focus rings, primary button, links */
--accent-soft:   #F0EFFF
--danger:        #E5484D   /* fills and icons */
--danger-text:   #C62A2F   /* error and destructive text (5:1 on --danger-soft) */
--danger-soft:   #FFF0F0
--success:       #30A46C
```
Rule: 95% of the screen is white, grey and black. The accent appears on at most one or two elements per view.

**Typography:** Geist Sans, and Geist Mono for shortcuts/kbd. Loaded with `next/font/local` from `src/fonts`, so builds need no download.
```
UI text:      14px / 20px, weight 400–500, letter-spacing -0.006em
Small/meta:   12.5px / 16px, --text-muted
Page title:   20px, weight 600, letter-spacing -0.02em
Doc title:    32px, weight 650, letter-spacing -0.025em (editable, borderless)
Doc body:     16px / 28px, max-width 680px
Doc H1/H2/H3: 28 / 22 / 18px, weight 600, tight letter-spacing, generous top margin
```
Use `font-feature-settings: "cv11", "ss01"` and tabular numbers (`tabular-nums`) for dates/counts.

**Spacing and shape:** 4px grid. Radius: 6px controls, 8px popovers/dialogs, 10px max. Borders are 1px hairlines; shadows only on floating layers:
```
--shadow-pop: 0 0 0 1px rgba(0,0,0,.06), 0 4px 12px rgba(0,0,0,.06), 0 12px 32px rgba(0,0,0,.08)
```

**Motion:** fast and physical, never bouncy.
```
--ease-out: cubic-bezier(.16, 1, .3, 1)
durations:  120ms (hover/press) · 180ms (popover, toast) · 240ms (dialog)
```
Press feedback on buttons: `active:scale-[0.98]`. Respect `prefers-reduced-motion` (disable transforms, keep opacity).

---

## 3. Layout

**Sign-in picker (`/`):** a single narrow column (360px), left-aligned. Small wordmark "Ajaia Docs", one line of muted copy ("Choose a demo account. Auth is mocked for this prototype."), then three rows: avatar initials circle, name, email in muted text, `→` appearing on hover. Rows are full-width buttons with hairline separators. No cards, no illustration.

**Dashboard:**
- Top bar (56px, hairline bottom border): wordmark left; right side: "New document" (primary), "Import" (secondary), user avatar menu (name, email, "Switch user").
- Content max-width 960px. Two sections, "My documents" and "Shared with me", each a **list, not a card grid**: title (500 weight), meta in muted text ("Edited 4 min ago", or "Shared by Alice · Edited 2h ago"), owner avatar for shared items. Rows: 52px, hover `--bg-hover`, whole row clickable.
- Row actions appear on hover only (`…` menu: Rename, Delete).
- Empty states: one muted sentence plus one text button ("No documents yet. Create one or import a .txt / .md file.").

**Editor page:**
- Slim top bar: `← Documents` (muted), breadcrumb title, save status, avatar stack of people with access, "Share" button (owner only).
- **Sticky formatting toolbar** under the top bar: icon buttons 28px, grouped with thin dividers (Undo/Redo | Text style dropdown: Normal, H1, H2, H3 | B I U | bullets, numbers). Active state: `--bg-hover` background + `--text` colour. Tooltips show the shortcut (`Bold  ⌘B`).
- Page: white, centered 680px text column on `--bg` (no fake paper sheet with shadow). Large borderless title input above the body; placeholder "Untitled".
- Shared users see the title as plain text and a small muted "Shared by Alice · You can edit" note.

---

## 4. Signature interactions (these create the premium feel; build all of them)

1. **Hold to delete.** Delete button shows "Hold to delete". On pointer down, a red fill sweeps left→right over 1.2s (`--danger-soft` background, `--danger-text` text). Release early → fill retracts in 150ms, nothing happens. Complete → row collapses (height + opacity, 200ms) and the document is deleted. Keyboard: holding Enter/Space works the same. Use it on the dashboard row menu and on the editor page. Pure CSS transition + pointer events; no library.
2. **Save status that feels alive but quiet.** "Saving…" in `--text-muted` with a 6px pulsing dot (`--text-faint`) → "Saved" with a check that fades in, then after 2s settles to "Saved 12:41" in muted text. Errors: "Couldn't save — retrying" in `--danger-text`, persistent until resolved.
3. **Optimistic UI.** Create, rename, share and unshare update the UI instantly and roll back with a toast if the request fails. "New document" navigates straight to the editor with the title focused.
4. **Toasts** (`sonner`, bottom-center, small, dark `#0A0A0A` pill with white text, 180ms slide+fade): "Shared with Bob", "Imported notes.md", "Access removed — Undo". Undo where the action is reversible (unshare).
5. **Keyboard-first:** `⌘/Ctrl+B/I/U`, `⌘⇧7/8` lists, `⌘S` shows "Saved" (no-op save flush), `Esc` closes dialogs, `C` on the dashboard creates a document, `/` focuses search if built. Show shortcuts in tooltips with `<kbd>` styling.
6. **Share dialog:** 440px, `--shadow-pop`. Email input with inline suggestions of the seeded users (avatar + name + email) as you type; Enter adds. Below: "People with access" list: owner row ("Owner", not removable), each shared user with a `Remove` text button on hover. Inline validation messages under the field, never alerts ("No user with that email", "You already own this document").
7. **Import:** dashboard "Import" opens the file picker; also support **drag a file anywhere onto the dashboard**: a full-page hairline-dashed overlay "Drop a .txt or .md file to import (max 1 MB)". Rejected types get a precise toast.
8. **Skeletons, not spinners:** dashboard rows and the editor body show grey shimmer blocks matching the final layout while loading.
9. **Focus states:** every interactive element has a visible 2px `--accent` focus ring with 2px offset (`focus-visible` only).
10. **Relative times** ("just now", "4 min ago") with the full timestamp in a tooltip.

---

## 4b. Signature details, level 2 (what makes it feel "crafted")

These come from how Linear, Vercel, Stripe and Emil Kowalski's design-engineering work handle motion. Principle: **every animation has a purpose, stays under 300ms, and is interruptible.**

**Progress you can see**
1. **Route progress bar:** a 2px `--accent` bar at the very top of the viewport fills while navigating (dashboard ↔ editor), then fades out. `nextjs-toploader`, styled: no spinner, no glow, `showSpinner={false}`, height 2, accent colour.
2. **Import progress that tells the truth:** upload with `XMLHttpRequest` (real `upload.onprogress`), a thin bar fills in the toast/overlay with real percentage, then switches to an indeterminate shimmer labelled "Converting…", then the toast morphs into "Imported notes.md · Open" and the editor opens.
3. **Save hairline:** a 1px line under the editor toolbar fills left→right while a save is in flight (fast ease-out), completes, then fades. Pairs with the status pill.
4. **Button loading states keep their width:** label cross-fades to a small spinner or "Sharing…" without the button jumping in size.

**Elements that feel alive**
5. **Morphing status pill** (Dynamic-Island style) in the editor top bar: one pill that animates its width and content between "Saving…", "Saved", "Offline – retrying". Use `motion` `layout` animation so text changes resize smoothly.
6. **Hold-to-delete** (from §4.1) with a subtle scale to 0.98 while holding and a short shake if released very early (< 150ms), signalling "hold, don't click".
7. **List layout animations:** rows that are created, deleted or moved between sections slide and collapse smoothly (`motion` `AnimatePresence` + `layout`). A newly created document appears at the top with a 1s soft `--accent-soft` highlight that fades.
8. **Staggered first paint:** on the first dashboard load only, rows fade-up 4px with a 25ms stagger. Never on subsequent updates.
9. **Copy link button:** icon morphs clipboard → check for 1.5s with a cross-fade, tooltip "Copied".
10. **Tabular word count:** muted footer "1,284 words · 6 min read" with `tabular-nums` so digits don't jitter while typing.

**Precision details (felt, not seen)**
11. **Popovers grow from their trigger:** `transform-origin` set to the trigger side; scale 0.96→1 + opacity, 150ms.
12. **Tooltips:** 400ms delay on first hover; once one tooltip has shown, neighbouring tooltips open instantly (skip delay) for ~500ms. Essential on the toolbar.
13. **Command palette `⌘K` / `Ctrl+K`** (`cmdk`): search documents by title, plus actions "New document", "Import file", "Switch user", "Share current document". Fuzzy search, arrow-key navigation, recent docs on empty query. This is the single most "premium tool" signal.
14. **Single-key shortcuts** on the dashboard: `C` new document, `I` import, `/` or `⌘K` palette, `↑/↓` + `Enter` to move through and open rows. Shown in tooltips and menus.
15. **Toasts via `sonner`:** stacked, swipeable, bottom-center, with actions (Undo, Open). Styled to the tokens (dark pill), not the default look.
16. **Selection colour** and caret: `::selection` uses `--accent-soft`; editor `caret-color: var(--accent)`.
17. **Scrollbar and overscroll:** thin, neutral scrollbars; `overscroll-behavior: contain` in popovers/palette.
18. **Reduced motion:** all of the above degrade to opacity-only fades under `prefers-reduced-motion`.

---

## 5. Copy tone
Sentence case everywhere. Short and specific. Examples:
- "Shared with Bob Reviewer"
- "Only .txt and .md files up to 1 MB can be imported."
- "This document doesn't exist or you don't have access."
- "Only the owner can rename this document."

---

## 6. Dependencies (approved for UI)
- `lucide-react`: icons, 16px, stroke 1.75
- `motion`: layout animations, AnimatePresence, the morphing status pill
- `sonner`: toasts
- `cmdk`: command palette
- `nextjs-toploader`: route progress bar

Each is small, widely used, and replaces something that would take longer to hand-build well. Hold-to-delete, dialogs, tooltips and progress bars are built in-house. No component kits (no MUI, no full shadcn install). Copying an individual shadcn-style component is fine. Verify each library's API against the installed version with `lib-checker`.

## 7. Priority if time runs short
**Tier 1, must ship (Phase 2–4 UI):** tokens and typography, list dashboard, editor layout and toolbar, tooltips with skip-delay, save status pill, save hairline, hold-to-delete, sonner toasts, share dialog, import with real progress, route progress bar, focus states.
**Tier 2, Phase 5/6 polish (replaces the functional stretch goal):** ⌘K command palette, list layout animations + new-row highlight, single-key shortcuts, staggered first paint, copy-link morph, word count, drag-and-drop import, skeleton shimmer.
**Tier 3, only if everything else is done:** undo on unshare, avatar stack, view-transition title morph between dashboard and editor.