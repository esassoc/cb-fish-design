# Reconciliation rail

LIB MVP · source prototype: https://esassoc.github.io/cb-fish-design/lib-mvp/

![Reconciliation rail, desktop](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/reconciliation-rail.desktop.png)

Phone width: https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/reconciliation-rail.phone.png

What the vendor watches while they type: the running total against the Contract Value, the submit gates that still fail, the advisories the COR will see, and the Submit button.

## Key decisions

- Nine gates block submitting: positions named; no line past the contract period; travel has a destination; vehicles have a type; lump sums described; indirect rate selected; total within the Contract Value; every Required mark addressed; every child LIB passes the same checks.
- Only failing gates show by default. A toggle reveals the passing ones.
- Three advisories never block: indirect rate pending CO approval, fringe overridden, an expensed supply line over $5,000.
- The button reads "Resubmit line item budget" once the budget has been returned.
- The direct / indirect breakdown is not repeated here. The grid footer is its one home.
- The COR reads the rail but does not act on it. Return and Approve live in the review panel.

## Gotchas

- The rail renders gates and never computes them: they arrive whole on EVENTS.totals from the grid, one row per entry.
- The progress bar clamps at 100%. The text below it states any overage.
- The rail stops sticking at the same width the sidebar wraps (1561px). Change one and the other has to follow.

## Done when

- Submit is disabled while any gate fails, or while the budget is with the COR or approved.
- The total in the rail always equals the total in the grid footer.

## Components

- `cbf-libmvp-rail` (spoke) · `src\components\lib-mvp\cbf-libmvp-reconcile-rail.astro`
- `esa-badge` (hub) · `packages\ecology\src\components\esa-badge.astro`
- `esa-button` (hub) · `packages\ecology\src\components\esa-badge.astro`
- `esa-icon` (hub) · `packages\ecology\src\components\esa-collapsible.astro`
- `esa-progress-bar` (hub) · `packages\ecology\src\components\esa-progress-bar.astro`
- `esa-stat` (hub) · `packages\ecology\src\components\esa-stat.astro`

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

- `src/components/lib-mvp/cbf-libmvp-reconcile-rail.astro`
- `src/data/lib-mvp.mjs`

## Markup and styles

_8 repeated elements are collapsed in the markup below; the comments say where._

- [reconciliation-rail.markup.md](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/reconciliation-rail.markup.md) (18 KB)
- [reconciliation-rail.styles.md](https://esassoc.github.io/cb-fish-design/handoff/lib-mvp/claude/reconciliation-rail.styles.md) (21 KB)

## Tokens

| Token | Value | Tier |
|---|---|---|
| `--animation-indeterminate` | `1.5s ease-in-out infinite` | semantic |
| `--badge-bg` | `#fcfcfc` | component |
| `--badge-border-color` | `#dcdcdc` | component |
| `--badge-text-color` | `#525252` | component |
| `--border-width-default` | `1px` | semantic |
| `--button-chrome-bg-hover` | `color-mix(in srgb, currentColor 14%, transparent)` | component |
| `--button-radius-lg` | `.5rem` | component |
| `--button-radius-md` | `.5rem` | component |
| `--button-radius-sm` | `.25rem` | component |
| `--cbf-contract-bar-h` | `151px` | brand |
| `--color-background-brand` | `#1e5386` | semantic |
| `--color-background-brand-hover` | `#1a4570` | semantic |
| `--color-background-brand-muted` | `#2770b2` | semantic |
| `--color-background-elevation-raised` | `#fcfcfc` | semantic |
| `--color-background-elevation-sunken` | `#f3f7fc` | semantic |
| `--color-background-utility-info-hover` | `#113264` | semantic |
| `--color-background-utility-info-muted` | `#e6f4fe` | semantic |
| `--color-background-utility-success-hover` | `#193b2d` | semantic |
| `--color-background-utility-success-muted` | `#e6f6eb` | semantic |
| `--color-background-utility-warning-hover` | `#ffba18` | semantic |
| `--color-background-utility-warning-muted` | `#fff7c2` | semantic |
| `--color-background-utility-warning-subtle` | `#fefdfb` | semantic |
| `--color-border-default` | `#dcdcdc` | semantic |
| `--color-border-default-strong` | `#bdbdbd` | semantic |
| `--color-border-default-subtle` | `#efefef` | semantic |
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
| `--focus-ring-color` | `#3e9b4f` | component |
| `--focus-ring-offset` | `2px` | component |
| `--focus-ring-width` | `2px` | component |
| `--font-size-150` | `clamp(.6875rem, .61rem + .38vw, .875rem)` | primitive |
| `--font-size-200` | `clamp(.75rem, .66rem + .44vw, .9375rem)` | primitive |
| `--font-size-700` | `clamp(1.625rem, 1.41rem + 1.08vw, 2.25rem)` | primitive |
| `--gap` | `1.5rem` | component |
| `--icon-size-md` | `20px` | primitive |
| `--icon-size-sm` | `16px` | primitive |
| `--progress-bar-height-lg` | `12px` | component |
| `--progress-bar-height-md` | `8px` | component |
| `--radius-100` | `.25rem` | primitive |
| `--radius-200` | `.5rem` | primitive |
| `--radius-chip` | `.25rem` | semantic |
| `--radius-pill` | `9999px` | semantic |
| `--radius-sm` | `.25rem` | semantic |
| `--spacing-050` | `.125rem` | primitive |
| `--spacing-100` | `.25rem` | primitive |
| `--spacing-150` | `.375rem` | primitive |
| `--spacing-200` | `.5rem` | primitive |
| `--spacing-250` | `.625rem` | primitive |
| `--spacing-300` | `.75rem` | primitive |
| `--spacing-400` | `1rem` | primitive |
| `--spacing-500` | `1.5rem` | primitive |
| `--spacing-800` | `4rem` | primitive |
| `--stat-accent-color` | `#1e5386` | component |
| `--stat-value-color` | `#3d3d3d` | component |
| `--stat-value-size` | `clamp(1.625rem, 1.41rem + 1.08vw, 2.25rem)` | component |
| `--transition-fast` | `.15s ease` | semantic |
| `--typography-body-md-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-body-md-font-size` | `clamp(.75rem, .66rem + .44vw, .9375rem)` | semantic |
| `--typography-body-md-font-weight` | `400` | semantic |
| `--typography-body-md-letter-spacing` | `.01em` | semantic |
| `--typography-body-md-line-height` | `1.6` | semantic |
| `--typography-body-sm-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-body-sm-font-size` | `clamp(.6875rem, .61rem + .38vw, .875rem)` | semantic |
| `--typography-body-sm-font-weight` | `400` | semantic |
| `--typography-body-sm-letter-spacing` | `.01em` | semantic |
| `--typography-body-sm-line-height` | `1.6` | semantic |
| `--typography-display-sm-font-family` | `"IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif` | semantic |
| `--typography-display-sm-font-size` | `clamp(1.625rem, 1.41rem + 1.08vw, 2.25rem)` | semantic |
| `--typography-display-sm-font-weight` | `700` | semantic |
| `--typography-display-sm-letter-spacing` | `-.01em` | semantic |
| `--typography-display-sm-line-height` | `1.3` | semantic |
| `--typography-font-family-display` | `"IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif` | semantic |
| `--typography-font-weight-bold` | `700` | semantic |
| `--typography-font-weight-medium` | `500` | semantic |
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
| `--typography-microcopy-lg-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-microcopy-lg-font-size` | `clamp(.875rem, .77rem + .52vw, 1.125rem)` | semantic |
| `--typography-microcopy-lg-font-weight` | `500` | semantic |
| `--typography-microcopy-lg-letter-spacing` | `.01em` | semantic |
| `--typography-microcopy-lg-line-height` | `1` | semantic |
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
| `--typography-title-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-title-font-size` | `clamp(1rem, .88rem + .6vw, 1.25rem)` | semantic |
| `--typography-title-font-weight` | `500` | semantic |
| `--typography-title-letter-spacing` | `.01em` | semantic |
| `--typography-title-line-height` | `1.6` | semantic |
