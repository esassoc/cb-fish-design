# Scope

Contract overview · source prototype: https://esassoc.github.io/cb-fish-design/contract-overview/

![Scope, desktop](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/scope.desktop.png)

Phone width: https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/scope.phone.png

What the contract pays for: its work elements rolled up by accrual category, with each category’s share of the budget, largest first.

## Key decisions

- The work element grid stays on the Scope tab. This links there and to the SOW report.

## Components

- `cbf-scope` (spoke) · `src\components\contract-shell\cbf-contract-scope-summary.astro`
- `esa-progress-bar` (hub) · `packages\ecology\src\components\esa-progress-bar.astro`

## Data

- Fixture: `src/data/contract-shell.mjs`
- Contacts, work elements and activity are in src/data/contract-overview.mjs.
- All names, dates and amounts are invented for the prototype. Its "today" is fixed at 2026-10-20.

`phase`: `pre-award` · `active` · `closeout` · `closed`

`action owner`: `vendor` · `cor` · `bpa`

`demo state`: `vendor-action` · `cor-action` · `bpa` · `quiet` · `closeout`

## Behavior

- `src/components/contract-shell/cbf-contract-scope-summary.astro`

## Markup

_3 repeated elements are collapsed in the markup below; the comments say where._

```html
<section
  class="cbf-ov-section stack"
  data-gap="sm"
  id="contract-scope"
  aria-labelledby="cbf-ov-scope"
>
  <header class="cbf-ov-section__head repel">
    <h2 id="cbf-ov-scope" class="typography-heading-md">Scope</h2>
    <span class="cluster" data-gap="md">
      <a class="cbf-ov-link typography-body-sm" href="#goto:scope/sow">Open statement of work</a>
      <a class="cbf-ov-link typography-body-sm" href="#goto:scope/sow-report">SOW report (PDF)</a>
    </span>
  </header>
  <p class="cbf-scope__lede typography-body-md">6 work elements, $312,500 in all.</p>
  <table class="cbf-summary-table">
    <thead>
      <tr>
        <th>Accrual category</th>
        <th class="is-num">Work elements</th>
        <th class="is-num">Budget</th>
        <th class="cbf-scope__share">Share of budget</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Hatchery</td>
        <td class="is-num">1</td>
        <td class="is-num">$148,100</td>
        <td class="cbf-scope__share">
          <div
            class="esa-progress-bar esa-progress-bar--sm esa-progress-bar--primary"
            role="progressbar"
            aria-valuenow="47"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label="Progress"
          >
            <div class="esa-progress-bar__header typography-body-xs">
              <span class="esa-progress-bar__value">47%</span>
            </div>
            <div class="esa-progress-bar__track">
              <div class="esa-progress-bar__fill" style="width: 47%"></div>
            </div>
          </div>
        </td>
      </tr>
      <tr>
        <td>Research, Monitoring &amp; Evaluation</td>
        <td class="is-num">1</td>
        <td class="is-num">$96,400</td>
        <td class="cbf-scope__share">
          <div
            class="esa-progress-bar esa-progress-bar--sm esa-progress-bar--primary"
            role="progressbar"
            aria-valuenow="31"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-label="Progress"
          >
            <div class="esa-progress-bar__header typography-body-xs">
              <span class="esa-progress-bar__value">31%</span>
            </div>
            <div class="esa-progress-bar__track">
              <div class="esa-progress-bar__fill" style="width: 31%"></div>
            </div>
          </div>
        </td>
      </tr>
      <!-- …and 3 more like this (<tr>) -->
    </tbody>
  </table>
</section>
```

## Styles

```css
.typography-heading-md {
  font-family: var(--typography-heading-md-font-family);
  font-size: var(--typography-heading-md-font-size);
  font-weight: var(--typography-heading-md-font-weight);
  line-height: var(--typography-heading-md-line-height);
  letter-spacing: var(--typography-heading-md-letter-spacing);
}
.typography-body-md {
  font-family: var(--typography-body-md-font-family);
  font-size: var(--typography-body-md-font-size);
  font-weight: var(--typography-body-md-font-weight);
  line-height: var(--typography-body-md-line-height);
  letter-spacing: var(--typography-body-md-letter-spacing);
}
.typography-body-sm {
  font-family: var(--typography-body-sm-font-family);
  font-size: var(--typography-body-sm-font-size);
  font-weight: var(--typography-body-sm-font-weight);
  line-height: var(--typography-body-sm-line-height);
  letter-spacing: var(--typography-body-sm-letter-spacing);
}
.typography-body-xs {
  font-family: var(--typography-body-xs-font-family);
  font-size: var(--typography-body-xs-font-size);
  font-weight: var(--typography-body-xs-font-weight);
  line-height: var(--typography-body-xs-line-height);
  letter-spacing: var(--typography-body-xs-letter-spacing);
}
.cbf-scope__lede {
  margin: 0;
  color: var(--color-content-default-secondary);
}
.cbf-scope__share {
  inline-size: 30%;
  min-inline-size: 10rem;
}
.typography-heading-md {
  font-family: var(--typography-heading-md-font-family);
  font-size: var(--typography-heading-md-font-size);
  font-weight: var(--typography-heading-md-font-weight);
  line-height: var(--typography-heading-md-line-height);
  letter-spacing: var(--typography-heading-md-letter-spacing);
}
.typography-body-md {
  font-family: var(--typography-body-md-font-family);
  font-size: var(--typography-body-md-font-size);
  font-weight: var(--typography-body-md-font-weight);
  line-height: var(--typography-body-md-line-height);
  letter-spacing: var(--typography-body-md-letter-spacing);
}
.typography-body-sm {
  font-family: var(--typography-body-sm-font-family);
  font-size: var(--typography-body-sm-font-size);
  font-weight: var(--typography-body-sm-font-weight);
  line-height: var(--typography-body-sm-line-height);
  letter-spacing: var(--typography-body-sm-letter-spacing);
}
.typography-body-xs {
  font-family: var(--typography-body-xs-font-family);
  font-size: var(--typography-body-xs-font-size);
  font-weight: var(--typography-body-xs-font-weight);
  line-height: var(--typography-body-xs-line-height);
  letter-spacing: var(--typography-body-xs-letter-spacing);
}
.esa-progress-bar {
  --_progress-height: var(--progress-bar-height-md, 8px);
  --_progress-radius: var(--radius-pill, 9999px);
  --_progress-track-bg: var(--color-background-elevation-sunken, #f0f0f0);
  --_progress-fill-bg: var(--color-background-brand, #46a758);
  display: block;
  width: 100%;
}
.esa-progress-bar__header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: var(--spacing-100, 0.25rem);
}
.esa-progress-bar__value {
  color: var(--color-content-default-secondary, #646464);
  font-variant-numeric: tabular-nums;
}
.esa-progress-bar__track {
  position: relative;
  height: var(--_progress-height);
  border-radius: var(--_progress-radius);
  background: var(--_progress-track-bg);
  overflow: hidden;
}
.esa-progress-bar__fill {
  height: 100%;
  border-radius: var(--_progress-radius);
  background: var(--_progress-fill-bg);
  transition: width 0.3s ease;
}
.esa-progress-bar--sm {
  --_progress-height: var(--progress-bar-height-sm, 4px);
}
.esa-progress-bar--indeterminate .esa-progress-bar__fill {
  width: 40% !important;
  animation: esa-progress-indeterminate var(--animation-indeterminate, 1.5s ease-in-out infinite);
}
@media (prefers-reduced-motion: reduce) {
  .esa-progress-bar--indeterminate .esa-progress-bar__fill {
    animation: esa-progress-pulse 2s ease-in-out infinite;
    width: 100% !important;
  }
}
@media (prefers-reduced-motion: reduce) {
  .esa-progress-bar__fill {
    transition: none;
  }
}
@media (forced-colors: active) {
  .esa-progress-bar__track {
    border: 1px solid CanvasText;
    background: Canvas;
  }
}
@media (forced-colors: active) {
  .esa-progress-bar__fill {
    background: Highlight;
  }
}
.cbf-ov-section {
  padding-block-end: var(--spacing-600);
  border-block-end: 1px solid var(--color-border-default);
}
.cbf-ov-section:last-child {
  padding-block-end: 0;
  border-block-end: 0;
}
.cbf-ov-section__head {
  --align: baseline;
  flex-wrap: wrap;
}
.cbf-ov-section__head h2,
.cbf-ov-section__head h3 {
  margin: 0;
}
.cbf-ov-link {
  color: var(--color-content-link);
}
.cbf-summary-table {
  width: 100%;
  border-collapse: collapse;
}
.cbf-summary-table th,
.cbf-summary-table td {
  text-align: left;
  vertical-align: top;
  padding: var(--spacing-200) var(--spacing-400);
  border-bottom: 1px solid var(--color-border-default-subtle, var(--color-border-default));
}
.cbf-summary-table th {
  background: var(--color-background-elevation-sunken, #f4f4f4);
  font-weight: var(--typography-font-weight-semibold);
}
.cbf-summary-table .is-nowrap {
  white-space: nowrap;
}
.cbf-summary-table .is-num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.cbf-summary-table a {
  color: var(--color-content-link);
}
.stack {
  --gap: var(--spacing-400, 1rem);
  display: flex;
  flex-direction: column;
  gap: var(--gap);
}
.stack[data-split] > [data-split] {
  margin-block-end: auto;
}
.cluster {
  --gap: var(--spacing-300, 0.75rem);
  --align: center;
  --justify: flex-start;
  display: flex;
  flex-wrap: wrap;
  gap: var(--gap);
  align-items: var(--align);
  justify-content: var(--justify);
}
.repel {
  --gap: var(--spacing-400, 1rem);
  --align: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--gap);
  align-items: var(--align);
  justify-content: space-between;
}
```

## Tokens

| Token | Value | Tier |
|---|---|---|
| `--animation-indeterminate` | `1.5s ease-in-out infinite` | semantic |
| `--color-background-brand` | `#1e5386` | semantic |
| `--color-background-elevation-sunken` | `#f3f7fc` | semantic |
| `--color-border-default` | `#dcdcdc` | semantic |
| `--color-border-default-subtle` | `#efefef` | semantic |
| `--color-content-default-secondary` | `#525252` | semantic |
| `--color-content-link` | `#1e5386` | semantic |
| `--gap` | `.75rem` | component |
| `--progress-bar-height-md` | `8px` | component |
| `--progress-bar-height-sm` | `4px` | component |
| `--radius-pill` | `9999px` | semantic |
| `--spacing-100` | `.25rem` | primitive |
| `--spacing-200` | `.5rem` | primitive |
| `--spacing-300` | `.75rem` | primitive |
| `--spacing-400` | `1rem` | primitive |
| `--spacing-600` | `2rem` | primitive |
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
| `--typography-body-xs-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-body-xs-font-size` | `clamp(.625rem, .56rem + .32vw, .75rem)` | semantic |
| `--typography-body-xs-font-weight` | `400` | semantic |
| `--typography-body-xs-letter-spacing` | `.01em` | semantic |
| `--typography-body-xs-line-height` | `1.6` | semantic |
| `--typography-font-weight-semibold` | `600` | semantic |
| `--typography-heading-md-font-family` | `"IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif` | semantic |
| `--typography-heading-md-font-size` | `clamp(1.125rem, .98rem + .72vw, 1.5rem)` | semantic |
| `--typography-heading-md-font-weight` | `600` | semantic |
| `--typography-heading-md-letter-spacing` | `-.01em` | semantic |
| `--typography-heading-md-line-height` | `1.3` | semantic |
