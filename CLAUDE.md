# Spoke — project instructions

## What this repo IS

An **Astro spoke of `@esa/ecology`**. It re-skins and composes the hub's `esa-*` web components for one brand/tenant. Its job is to **assemble existing legos**, not to hand-roll bespoke CSS/HTML primitives.

Reinventing a control that an `esa-*` lego already provides is a **bug**: it drifts from the design system, duplicates tested behavior, and rots.

## The non-negotiable lookup order

When ANY UI is needed, walk these tiers **in order**. Stop at the first hit.

1. **Ecology first — the `esa-*` legos.** Live at `node_modules/@esa/ecology/src/components/` (a `file:` symlink to the sibling `ecology` checkout — always the live source).
   - List the catalog (source of truth — it grows): `ls node_modules/@esa/ecology/src/components/`
   - `.astro` lego → `import EsaCard from '@esa/ecology/esa-card.astro';` (frontmatter)
   - `.ts` lego → `import '@esa/ecology/esa-dialog';` in a client `<script>`, then use `<esa-dialog>` in markup.
2. **Beacon next — the prod app.** `~/Dev/Beacon/Beacon.Web/src/app/shared/ui/components/` (Angular `ui-*`) and `~/Dev/Beacon/Beacon.Web/src/scss/`. Port the pattern faithfully (tokens, structure).
3. **Only then a `bcn-` component.** If nothing exists, build a *real, reusable, documented* component prefixed `bcn-` — never a one-off page blob. Token-driven, reusable in isolation.

## Match the real CBFish app

The lookup order picks the **lego**; the real CBFish app decides **how it is
used**. Beacon is a different product, so never take date formats, grid actions
or button icons from it. **Load the `cbfish-patterns` skill before building or
changing any prototype screen**, and check against it in `/new-prototype`,
`/design-qa` and design reviews. It lives in this repo
(`.claude/skills/cbfish-patterns/`) because, like the copy rules below, it
applies to CBFish only.

The two most often missed: dates are `MM/DD/YYYY`, and grid rows get one
**Actions** dropdown, not edit/delete/download icons.

## Reinvented → use the lego (cautionary)

Illustrative anti-patterns — don't hand-roll the left column; reach for the right.

| Reinvented (don't) | Use instead |
|--------------------|-------------|
| raw `<input>` / `<select>` / styled `<button>` | esa-text-field / esa-select / esa-button |
| a `.foo-modal` / `.foo-sidedrawer` CSS block | esa-dialog / esa-side-dialog |
| a `.foo-dropzone` + uploaded-file rows | esa-file-upload |
| a `.foo-icon-btn` styled icon button | esa-icon-button |
| a `.foo-card` / `.foo-tag` / `.foo-count` badge | esa-card / esa-pill / esa-badge |
| a `.foo-empty` empty state | esa-empty-state |

## Escape hatch — `bcn-lego-checked:`

A **PreToolUse hook** (`check-component-first`, shipped by the **spoke-kit plugin** from the ecology marketplace) **blocks** Write/Edit/MultiEdit that introduces bespoke UI in `.astro`/`.css`/`.scss`. To legitimately proceed (you walked Ecology → Beacon and nothing fits), assert it in the content:

```html
<!-- bcn-lego-checked: no esa- X fits because Y; checked Beacon (Z); bcn-foo is the reusable home -->
```

CSS file: `/* bcn-lego-checked: ... */`. The token is a *claim that you did the lookup* — write a real reason.

## Where the intelligence lives

The component-first skill, the hook, /spoke-init, and the pre-commit review all
ship from the **spoke-kit plugin** (`ecology` marketplace, hosted in the hub repo
`esassoc/ecology`). None of that is copied into this repo: `.claude/settings.json`
declares the marketplace and enables the plugin, and a SessionStart check warns
if it's missing. To update: `claude plugin marketplace update ecology`.

- Skill: `component-first` (→ `lego-lookup.md`, `bcn-authoring.md`)
- Hook: `check-component-first` (PreToolUse, from the plugin)
- Skill: `cbfish-patterns` (CBFish only, in this repo's `.claude/skills/`)

## Copy & capitalization (CBFish-only — always in design/UX QA)

CBFish follows the **Microsoft Writing Style Guide: sentence case** for all UI
chrome. This is a **CBFish-spoke rule**, deliberately kept out of the shared
`spoke-kit` skills so it never affects other spokes — so it must be applied
*here*, every time.

**Always run a sentence-case pass** as part of `/design-qa` and any
design/UX or copy review in this repo (it is not enforced by the hub's
`design-principles` skill or the `check-adherence` grep — this file is the
trigger). Flag Title Case in chrome — page titles, headings, breadcrumbs, tabs,
buttons, form labels, **table/column headers**, dialog headings, toasts — as a
fix, and re-case it.

Capitalize only the first word + proper nouns/acronyms; field and classification
names are common nouns (`RM&E type`, `Focal area`, `RM&E priority`), even where
prod shows Title Case. Acronyms stay uppercase (`RM&E`, `SOW`, `WSE`, `COTR`,
`SME`, `BiOp`); the brand is one word, `CBFish`. **Full rules + proper-noun list:
[`docs/copy-style.md`](docs/copy-style.md).**
