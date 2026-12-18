# Needs attention

BiOp annual review · source prototype: https://esassoc.github.io/cb-fish-design/biop-annual-review/

![Needs attention, desktop](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/needs-attention.desktop.png)

Phone width: https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/needs-attention.phone.png

The open queue: every metric in scope that trips a check or is waiting on follow-up and is not yet confirmed or corrected, worst first. Each row opens that metric in the review grid.

## Key decisions

- One badge per cell, the most severe flag, plus a neutral +N for the rest; every flag is in the tooltip and accessible name.
- Correcting a value in the grid keeps the reported value (shown in a tooltip), confirms the row, and notifies the COR; in production that needs an audit trail.

## Done when

- Opening a row lands on /biop-annual-review/metrics?row=<id> with that row selected and in view.

## Components

- `cbf-biop-attention` (spoke) · `src\components\biop-annual-review\cbf-biop-attention-list.astro`
- `cbf-biop-badges` (spoke) · `src\components\biop-annual-review\cbf-biop-badge-templates.astro`
- `cbf-data-grid` (spoke) · `src\components\biop-annual-review\cbf-biop-measure-chart.astro`
- `cbf-icon` (spoke) · `src\components\contract-nav\cbf-find-page.astro`
- `cbf-search-field` (spoke) · `src\components\search\cbf-search-field.astro`
- `esa-badge` (hub) · `packages\ecology\src\components\esa-badge.astro`
- `esa-button` (hub) · `packages\ecology\src\components\esa-badge.astro`
- `esa-empty-state` (hub) · `packages\ecology\src\components\esa-empty-state.astro`

## Data

- Fixture: `src/data/biop-annual-review.mjs`
- Client store: `src/lib/biop-review.ts`
- Screens: /biop-annual-review (dashboard), /metrics (MPG rollup + editable grid), /map (every WSE at its first worksite, coloured by review state, over the BiOp population boundaries; confirm or flag a WSE, decide nearby work), /nearby (work just outside a population), /measures (chart against the 2026–2030 targets), /noaa-report (readiness, generate, download).
- Each annual report is named for the year it goes to NOAA (the 2027 report, due February 15, 2027) and carries two submissions: a draft of the fiscal year just ended (FY2026) and the final of the year before (FY2025), which replaces the draft NOAA got a year earlier.
- Taxonomy is real (ESU, MPG, population names, limiting factors, APR measure and metric type IDs, the 2026–2030 targets read from prod’s CRS habitat report measures chart). People, organizations, contract and project numbers, WSE titles, coordinates and every WSE-level value are invented, from a seeded RNG.
- In the real FY2026 export the contract HAL is blank on most rows (58 of 746); scoping by it only works once contracts are assigned, which is why the coordinator can assign one in the grid.
- The real report places a WSE in a population by its FIRST worksite only. Nearby work is the set of WSEs whose first worksite falls outside but within 15 km of a boundary.
- Population boundaries on the map are real: CBFish GeoServer TaurusGeoWorkspace:pop where IsAprRelevant (dbo.vMapPopulation), one shape per MPG, simplified by scripts/build-biop-population-shapes.mjs. The invented worksites are placed inside them, and nearby work just outside, at the distance each reports.
- The HAL lens ("Reviewing as") is prototype-only and stands in for whoever signs in.

| Field | Meaning |
|---|---|
| `row` | one WSE metric for one APR measure in one fiscal year: id, metricId, wseId, contract, measureId, population, mpgs[], planned, actual (null = missing), fy |
| `metricId` | the reported value a row shows. A water WSE reports the same metric under 16 and 84 (and 17 and 85), so the cumulative row shares its annual row’s metricId and one correction moves both |
| `mpgs` | every MPG the row counts toward: populations of different ESUs share rivers, and the real report counts the same metric in each |
| `draft` | final-year rows only: { planned, actual } as NOAA received them in that year’s draft, or null when the WSE was not in the draft |
| `hal` | the CONTRACT habitat area lead (lens scope). The MPG HAL is a separate field on the MPG |
| `signoffs` | keyed fy|hal|mpg: one HAL’s share of one MPG, in one report |
| `noaaLocked` | keyed by fy: the generated, frozen NOAA submission ({ by, at, rows }) |

`report`: `FY2026 draft` · `FY2025 final`

`status`: `Not reviewed` · `Confirmed` · `Needs follow-up`

`flag`: `Outside expected range` · `Missing actual` · `Far from planned` · `Changed since draft`

`measure`: `6 Instream miles improved` · `78 Screens installed or addressed` · `10 Stream miles with improved access` · `16 Acre-feet protected` · `17 CFS protected` · `83 Riparian acres improved` · `84 Acre-feet protected (cumulative)` · `85 CFS protected (cumulative)`

`nearbyDecision`: `Not reviewed` · `Fix worksite order` · `Count it (coordinator exception)` · `Does not count`

## Behavior

- `src/components/biop-annual-review/cbf-biop-attention-list.astro`
- `src/components/biop-annual-review/biop-grid.ts`

## Markup and styles

_61 repeated elements are collapsed in the markup below; the comments say where._

- [needs-attention.markup-1.md](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/needs-attention.markup-1.md) (47 KB)
- [needs-attention.markup-2.md](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/needs-attention.markup-2.md) (12 KB)
- [needs-attention.styles.md](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/needs-attention.styles.md) (16 KB)

## Tokens

| Token | Value | Tier |
|---|---|---|
| `--badge-bg` | `#fcfcfc` | component |
| `--badge-border-color` | `#dcdcdc` | component |
| `--badge-text-color` | `#525252` | component |
| `--border-width-default` | `1px` | semantic |
| `--button-chrome-bg-hover` | `color-mix(in srgb, currentColor 14%, transparent)` | component |
| `--button-radius-md` | `.5rem` | component |
| `--button-radius-sm` | `.25rem` | component |
| `--cbf-text-placeholder` | `#9aa3ad` | brand |
| `--color-background-brand` | `#1e5386` | semantic |
| `--color-background-brand-hover` | `#1a4570` | semantic |
| `--color-background-brand-muted` | `#2770b2` | semantic |
| `--color-background-brand-muted-hover` | `#1e5386` | semantic |
| `--color-background-brand-subtle` | `#f3f7fc` | semantic |
| `--color-background-elevation-raised` | `#fcfcfc` | semantic |
| `--color-background-elevation-sunken` | `#f3f7fc` | semantic |
| `--color-background-utility-danger-hover` | `#641723` | semantic |
| `--color-background-utility-danger-muted` | `#feebec` | semantic |
| `--color-background-utility-warning-hover` | `#ffba18` | semantic |
| `--color-background-utility-warning-muted` | `#fff7c2` | semantic |
| `--color-border-default` | `#dcdcdc` | semantic |
| `--color-border-default-strong` | `#bdbdbd` | semantic |
| `--color-border-utility-danger` | `#fdbdbe` | semantic |
| `--color-border-utility-warning` | `#f3d673` | semantic |
| `--color-content-brand` | `#1e5386` | semantic |
| `--color-content-default` | `#3d3d3d` | semantic |
| `--color-content-default-knockout` | `#fcfcfc` | semantic |
| `--color-content-default-secondary` | `#525252` | semantic |
| `--color-content-default-tertiary` | `#656565` | semantic |
| `--color-content-on-brand-muted` | `#203c25` | semantic |
| `--color-content-utility-danger` | `#ce2c31` | semantic |
| `--color-content-utility-warning` | `#ab6400` | semantic |
| `--empty-state-icon-size-md` | `48px` | component |
| `--empty-state-icon-size-sm` | `32px` | component |
| `--focus-ring-color` | `#3e9b4f` | component |
| `--focus-ring-offset` | `2px` | component |
| `--focus-ring-width` | `2px` | component |
| `--gap` | `1rem` | component |
| `--radius-050` | `.125rem` | primitive |
| `--radius-100` | `.25rem` | primitive |
| `--radius-200` | `.5rem` | primitive |
| `--radius-chip` | `.25rem` | semantic |
| `--radius-sm` | `.25rem` | semantic |
| `--spacing-100` | `.25rem` | primitive |
| `--spacing-150` | `.375rem` | primitive |
| `--spacing-200` | `.5rem` | primitive |
| `--spacing-250` | `.625rem` | primitive |
| `--spacing-300` | `.75rem` | primitive |
| `--spacing-400` | `1rem` | primitive |
| `--spacing-600` | `2rem` | primitive |
| `--transition-fast` | `.15s ease` | semantic |
| `--typography-body-xs-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-body-xs-font-size` | `clamp(.625rem, .56rem + .32vw, .75rem)` | semantic |
| `--typography-body-xs-font-weight` | `400` | semantic |
| `--typography-body-xs-letter-spacing` | `.01em` | semantic |
| `--typography-body-xs-line-height` | `1.6` | semantic |
| `--typography-font-family-sans` | `"IBM Plex Sans", sans-serif` | semantic |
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
| `--typography-label-sm-strong-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-label-sm-strong-font-size` | `clamp(.6875rem, .61rem + .38vw, .875rem)` | semantic |
| `--typography-label-sm-strong-font-weight` | `600` | semantic |
| `--typography-label-sm-strong-letter-spacing` | `.01em` | semantic |
| `--typography-label-sm-strong-line-height` | `1.6` | semantic |
| `--typography-meta-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-meta-font-size` | `clamp(.625rem, .56rem + .32vw, .75rem)` | semantic |
| `--typography-meta-font-weight` | `400` | semantic |
| `--typography-meta-letter-spacing` | `.01em` | semantic |
| `--typography-meta-line-height` | `1.6` | semantic |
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
