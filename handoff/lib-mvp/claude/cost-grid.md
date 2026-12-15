# Cost grid

LIB MVP · source prototype: https://esassoc.github.io/cb-fish-design/lib-mvp/

![Cost grid, desktop](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/cost-grid.desktop.png)

Phone width: https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/cost-grid.phone.png

Where the vendor enters the budget: nine standard categories of cost lines, edited inline, with subtotals and a total that includes indirect and subcontracts.

## Key decisions

- A grid, not a modal per line, because lines depend on each other: fringe follows salary, a quantity can follow a position, and indirect follows its base. Add line appends an editable row in place.
- Each category captions its own columns. Quantity means months in Personnel and nights in a lodging line.
- Three line shapes: quantity × rate, percent of a base (fringe only, one per salary line, generated), and lump sum, which must be described.
- What a line is comes from a dropdown over a fixed list. Picking a vehicle type prefills the GSA rate as an editable default.
- A quantity can follow one position, one hop only. The row menu stops or resumes following.
- A subcontract is one line whose amount is the total of its child LIB, one level deep.

## Gotchas

- The grid never does arithmetic. priceLines() reprices every line after each edit.
- Prefilling a vehicle rate never overwrites a number the vendor typed.
- Edits autosave on blur. In the prototype that is sessionStorage, one key per budget.
- The table cannot scroll inside its own box, because row menus and mark popovers have to escape it. The page reserves 68rem for it.

## Done when

- The vendor can edit only while the budget is a draft or returned. The COR can mark lines only while it is in review.
- Changing a salary line updates its fringe, any quantity that follows it, indirect and the total together.

## Components

- `cbf-lct` (spoke) · `src\components\lib-entry\cbf-lib-cost-table.astro`
- `esa-alert-box` (hub) · `packages\ecology\src\components\esa-alert-box.astro`
- `esa-badge` (hub) · `packages\ecology\src\components\esa-badge.astro`
- `esa-button` (hub) · `packages\ecology\src\components\esa-badge.astro`
- `esa-dropdown-menu` (hub) · `packages\ecology\src\components\esa-dropdown-menu.ts`
- `esa-empty-state` (hub) · `packages\ecology\src\components\esa-empty-state.astro`
- `esa-field-error` (hub) · `packages\ecology\src\components\esa-field-error.astro`
- `esa-icon` (hub) · `packages\ecology\src\components\esa-collapsible.astro`
- `esa-popover` (hub) · `packages\ecology\src\components\esa-popover.ts`

## Data

- Fixture: `src/data/lib-mvp.mjs`
- Client store: `src/lib/lib-mvp-view.ts`
- The review model (status, marks, addressed ticks) is src/data/lib-mvp-review.mjs.
- All names, dates and amounts are invented for the prototype.
- sessionStorage stands in for the backend. In production totals are computed server-side.

`line shape`: `qty-rate` · `pct-of-base` · `lump`

`review status`: `draft` · `in-review` · `returned` · `approved`

`mark severity`: `required` · `question`

`indirect base`: `mtdc` · `tdc` · `sw` · `swf`

## Behavior

- `src/components/lib-mvp/cbf-libmvp-cost-table.astro`
- `src/lib/lib-mvp-view.ts`
- `src/data/lib-mvp.mjs`

## Markup and styles

_41 repeated elements are collapsed in the markup below; the comments say where._

- [cost-grid.markup-1.md](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/cost-grid.markup-1.md) (47 KB)
- [cost-grid.markup-2.md](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/cost-grid.markup-2.md) (14 KB)
- [cost-grid.styles.md](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/cost-grid.styles.md) (27 KB)

## Tokens

| Token | Value | Tier |
|---|---|---|
| `--alert-box-text-color` | `#525252` | component |
| `--badge-bg` | `#fcfcfc` | component |
| `--badge-border-color` | `#dcdcdc` | component |
| `--badge-text-color` | `#525252` | component |
| `--border-width-default` | `1px` | semantic |
| `--button-chrome-bg-hover` | `color-mix(in srgb, currentColor 14%, transparent)` | component |
| `--button-radius-md` | `.5rem` | component |
| `--button-radius-sm` | `.25rem` | component |
| `--button-radius-xs` | `.25rem` | component |
| `--cbf-surface-section-head` | `#f5f5f5` | brand |
| `--color-background-brand` | `#1e5386` | semantic |
| `--color-background-brand-hover` | `#1a4570` | semantic |
| `--color-background-brand-muted` | `#2770b2` | semantic |
| `--color-background-brand-muted-hover` | `#1e5386` | semantic |
| `--color-background-elevation-raised` | `#fcfcfc` | semantic |
| `--color-background-elevation-sunken` | `#f3f7fc` | semantic |
| `--color-background-utility-danger-hover` | `#641723` | semantic |
| `--color-background-utility-danger-muted` | `#feebec` | semantic |
| `--color-background-utility-danger-subtle` | `#fffcfc` | semantic |
| `--color-background-utility-info-hover` | `#113264` | semantic |
| `--color-background-utility-info-muted` | `#e6f4fe` | semantic |
| `--color-background-utility-info-subtle` | `#f3f7fc` | semantic |
| `--color-background-utility-success-hover` | `#193b2d` | semantic |
| `--color-background-utility-success-muted` | `#e6f6eb` | semantic |
| `--color-background-utility-success-subtle` | `#fbfefc` | semantic |
| `--color-background-utility-warning-hover` | `#ffba18` | semantic |
| `--color-background-utility-warning-muted` | `#fff7c2` | semantic |
| `--color-background-utility-warning-subtle` | `#fefdfb` | semantic |
| `--color-border-default` | `#dcdcdc` | semantic |
| `--color-border-default-strong` | `#bdbdbd` | semantic |
| `--color-border-default-subtle` | `#efefef` | semantic |
| `--color-border-utility-danger` | `#fdbdbe` | semantic |
| `--color-border-utility-info` | `#c6dcf1` | semantic |
| `--color-border-utility-success` | `#adddc0` | semantic |
| `--color-border-utility-warning` | `#f3d673` | semantic |
| `--color-content-brand` | `#1e5386` | semantic |
| `--color-content-default` | `#3d3d3d` | semantic |
| `--color-content-default-knockout` | `#fcfcfc` | semantic |
| `--color-content-default-secondary` | `#525252` | semantic |
| `--color-content-on-brand-muted` | `#203c25` | semantic |
| `--color-content-utility-danger` | `#ce2c31` | semantic |
| `--color-content-utility-info` | `#0d74ce` | semantic |
| `--color-content-utility-success` | `#218358` | semantic |
| `--color-content-utility-warning` | `#ab6400` | semantic |
| `--easing-enter` | `ease-out` | primitive |
| `--empty-state-icon-size-md` | `48px` | component |
| `--focus-ring-color` | `#3e9b4f` | component |
| `--focus-ring-offset` | `2px` | component |
| `--focus-ring-width` | `2px` | component |
| `--form-help-gap` | `.25rem` | component |
| `--gap` | `1rem` | component |
| `--icon-size-md` | `20px` | primitive |
| `--icon-size-sm` | `16px` | primitive |
| `--icon-size-xs` | `14px` | primitive |
| `--radius-100` | `.25rem` | primitive |
| `--radius-200` | `.5rem` | primitive |
| `--radius-chip` | `.25rem` | semantic |
| `--radius-md` | `.5rem` | semantic |
| `--radius-sm` | `.25rem` | semantic |
| `--spacing-050` | `.125rem` | primitive |
| `--spacing-100` | `.25rem` | primitive |
| `--spacing-150` | `.375rem` | primitive |
| `--spacing-200` | `.5rem` | primitive |
| `--spacing-250` | `.625rem` | primitive |
| `--spacing-300` | `.75rem` | primitive |
| `--spacing-400` | `1rem` | primitive |
| `--spacing-500` | `1.5rem` | primitive |
| `--spacing-600` | `2rem` | primitive |
| `--transition-fast` | `.15s ease` | semantic |
| `--typography-body-sm-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-body-sm-font-size` | `clamp(.6875rem, .61rem + .38vw, .875rem)` | semantic |
| `--typography-body-sm-font-weight` | `400` | semantic |
| `--typography-body-sm-letter-spacing` | `.01em` | semantic |
| `--typography-body-sm-line-height` | `1.6` | semantic |
| `--typography-body-xs-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-body-xs-font-size` | `clamp(.625rem, .56rem + .32vw, .75rem)` | semantic |
| `--typography-body-xs-font-weight` | `400` | semantic |
| `--typography-body-xs-letter-spacing` | `.01em` | semantic |
| `--typography-body-xs-line-height` | `1.6` | semantic |
| `--typography-font-weight-bold` | `700` | semantic |
| `--typography-font-weight-medium` | `500` | semantic |
| `--typography-font-weight-regular` | `400` | semantic |
| `--typography-font-weight-semibold` | `600` | semantic |
| `--typography-heading-md-font-family` | `"IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif` | semantic |
| `--typography-heading-md-font-size` | `clamp(1.125rem, .98rem + .72vw, 1.5rem)` | semantic |
| `--typography-heading-md-font-weight` | `600` | semantic |
| `--typography-heading-md-letter-spacing` | `-.01em` | semantic |
| `--typography-heading-md-line-height` | `1.3` | semantic |
| `--typography-label-md-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-label-md-font-size` | `clamp(.75rem, .66rem + .44vw, .9375rem)` | semantic |
| `--typography-label-md-font-weight` | `500` | semantic |
| `--typography-label-md-letter-spacing` | `.01em` | semantic |
| `--typography-label-md-line-height` | `1.6` | semantic |
| `--typography-label-md-strong-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-label-md-strong-font-size` | `clamp(.75rem, .66rem + .44vw, .9375rem)` | semantic |
| `--typography-label-md-strong-font-weight` | `600` | semantic |
| `--typography-label-md-strong-letter-spacing` | `.01em` | semantic |
| `--typography-label-md-strong-line-height` | `1.6` | semantic |
| `--typography-label-sm-strong-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-label-sm-strong-font-size` | `clamp(.6875rem, .61rem + .38vw, .875rem)` | semantic |
| `--typography-label-sm-strong-font-weight` | `600` | semantic |
| `--typography-label-sm-strong-letter-spacing` | `.01em` | semantic |
| `--typography-label-sm-strong-line-height` | `1.6` | semantic |
| `--typography-microcopy-2xs-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-microcopy-2xs-font-size` | `clamp(.5rem, .44rem + .3vw, .625rem)` | semantic |
| `--typography-microcopy-2xs-font-weight` | `500` | semantic |
| `--typography-microcopy-2xs-letter-spacing` | `.01em` | semantic |
| `--typography-microcopy-2xs-line-height` | `1` | semantic |
| `--typography-microcopy-xs-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-microcopy-xs-font-size` | `clamp(.625rem, .56rem + .32vw, .75rem)` | semantic |
| `--typography-microcopy-xs-font-weight` | `500` | semantic |
| `--typography-microcopy-xs-letter-spacing` | `.01em` | semantic |
| `--typography-microcopy-xs-line-height` | `1` | semantic |
| `--typography-microcopy-xs-strong-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-microcopy-xs-strong-font-size` | `clamp(.625rem, .56rem + .32vw, .75rem)` | semantic |
| `--typography-microcopy-xs-strong-font-weight` | `600` | semantic |
| `--typography-microcopy-xs-strong-letter-spacing` | `.01em` | semantic |
| `--typography-microcopy-xs-strong-line-height` | `1` | semantic |
