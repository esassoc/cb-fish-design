# Tasks

Contract overview · source prototype: https://esassoc.github.io/cb-fish-design/contract-overview/

![Tasks, desktop](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/tasks.desktop.png)

Phone width: https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/tasks.phone.png

Every open task on the contract, for the vendor, the COR and BPA, with who it is assigned to and when it is due.

## Key decisions

- The header shows one task. This is where its "View all tasks" lands.
- The viewer’s own tasks come first and read "You".
- An overdue task carries a badge beside its date.

## Components

- `cbf-tasks` (spoke) · `src\components\contract-shell\cbf-contract-tasks.astro`
- `esa-badge` (hub) · `packages\ecology\src\components\esa-badge.astro`

## Data

- Fixture: `src/data/contract-shell.mjs`
- Contacts, work elements and activity are in src/data/contract-overview.mjs.
- All names, dates and amounts are invented for the prototype. Its "today" is fixed at 2026-10-20.

`phase`: `pre-award` · `active` · `closeout` · `closed`

`action owner`: `vendor` · `cor` · `bpa`

`demo state`: `vendor-action` · `cor-action` · `bpa` · `quiet` · `closeout`

## Behavior

- `src/components/contract-shell/cbf-contract-tasks.astro`
- `src/data/contract-shell.mjs`

## Markup

_8 repeated elements are collapsed in the markup below; the comments say where._

```html
<section
  class="cbf-ov-section stack"
  data-gap="sm"
  id="contract-tasks"
  aria-labelledby="cbf-ov-tasks"
>
  <h2 id="cbf-ov-tasks" class="typography-heading-md">Tasks</h2>
  <div data-cs-v="vendor:vendor-action">
    <table class="cbf-summary-table">
      <thead>
        <tr>
          <th>Task</th>
          <th>Assigned to</th>
          <th>Due</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <a href="/cb-fish-design/contract/reporting/status-reports"
              >Submit the Q3 status report</a
            >
          </td>
          <td>You</td>
          <td class="is-nowrap">
            <span class="cluster" data-gap="xs">
              Oct 15
              <span
                class="esa-badge esa-badge--danger esa-badge--sm typography-microcopy-xs-strong"
              >
                <span class="esa-badge__text">Overdue</span>
              </span>
            </span>
          </td>
        </tr>
        <tr>
          <td>
            <a href="/cb-fish-design/lib-entry">Revise the line item budget: 3 required changes</a>
          </td>
          <td>You</td>
          <td class="is-nowrap"><span class="cluster" data-gap="xs"> Nov 1 </span></td>
        </tr>
        <tr>
          <td>
            <a href="/cb-fish-design/contract/budget/property-inventory"
              >Update the property inventory</a
            >
          </td>
          <td>You</td>
          <td class="is-nowrap"><span class="cluster" data-gap="xs"> Nov 15 </span></td>
        </tr>
      </tbody>
    </table>
  </div>
  <div data-cs-v="vendor:cor-action">
    <table class="cbf-summary-table">
      <thead>
        <tr>
          <th>Task</th>
          <th>Assigned to</th>
          <th>Due</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><a href="/cb-fish-design/lib-entry">Review the resubmitted line item budget</a></td>
          <td>Marguerite Ozuna (COR)</td>
          <td class="is-nowrap"><span class="cluster" data-gap="xs"> Oct 28 </span></td>
        </tr>
        <tr>
          <td>
            <a href="/cb-fish-design/contract/invoices/invoices">Review invoice 4 (September)</a>
          </td>
          <td>Marguerite Ozuna (COR)</td>
          <td class="is-nowrap"><span class="cluster" data-gap="xs"> Nov 3 </span></td>
        </tr>
      </tbody>
    </table>
  </div>
  <!-- …and 8 more like this (<div>) -->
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
.typography-microcopy-xs-strong {
  font-family: var(--typography-microcopy-xs-strong-font-family);
  font-size: var(--typography-microcopy-xs-strong-font-size);
  font-weight: var(--typography-microcopy-xs-strong-font-weight);
  line-height: var(--typography-microcopy-xs-strong-line-height);
  letter-spacing: var(--typography-microcopy-xs-strong-letter-spacing);
}
.cbf-tasks__none {
  margin: 0;
  color: var(--color-content-default-secondary);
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
.typography-microcopy-xs-strong {
  font-family: var(--typography-microcopy-xs-strong-font-family);
  font-size: var(--typography-microcopy-xs-strong-font-size);
  font-weight: var(--typography-microcopy-xs-strong-font-weight);
  line-height: var(--typography-microcopy-xs-strong-line-height);
  letter-spacing: var(--typography-microcopy-xs-strong-letter-spacing);
}
.cbf-ov-section {
  padding-block-end: var(--spacing-600);
  border-block-end: 1px solid var(--color-border-default);
}
.cbf-ov-section:last-child {
  padding-block-end: 0;
  border-block-end: 0;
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
.esa-badge {
  --_badge-bg: var(--badge-bg, var(--color-background-elevation-raised, #fcfcfc));
  --_badge-text: var(--badge-text-color, var(--color-content-default-secondary, #646464));
  --_badge-border: var(--badge-border-color, var(--color-border-default, #cecece));
  --_badge-padding-y: var(--spacing-150, 0.375rem);
  --_badge-padding-x: var(--spacing-200, 0.5rem);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: calc(1lh + 2 * var(--_badge-padding-y));
  padding-block: var(--_badge-padding-y);
  padding-inline: var(--_badge-padding-x);
  border-radius: var(--radius-chip, var(--radius-sm, 0.25rem));
  background: var(--_badge-bg);
  color: var(--_badge-text);
  white-space: nowrap;
  box-sizing: border-box;
}
.esa-badge--sm {
  --_badge-padding-y: var(--spacing-100, 0.25rem);
  --_badge-padding-x: var(--spacing-150, 0.375rem);
}
.esa-badge--danger {
  --_badge-bg: var(--color-background-utility-danger-muted, #feebec);
  --_badge-text: var(--color-content-utility-danger, #ce2c31);
  --_badge-border: var(--color-border-utility-danger, #fdbdbe);
}
.esa-badge--neutral:not(.esa-badge--dot),
.esa-badge--success:not(.esa-badge--dot),
.esa-badge--warning:not(.esa-badge--dot),
.esa-badge--danger:not(.esa-badge--dot),
.esa-badge--info:not(.esa-badge--dot) {
  border: 1px solid var(--_badge-border, transparent);
}
.esa-badge--dot.esa-badge--danger {
  --_badge-bg: var(--color-background-utility-danger-hover, #dc3e42);
}
@media (forced-colors: active) {
  .esa-badge {
    border: 1px solid CanvasText;
  }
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
```

## Tokens

| Token | Value | Tier |
|---|---|---|
| `--badge-bg` | `#fcfcfc` | component |
| `--badge-border-color` | `#dcdcdc` | component |
| `--badge-text-color` | `#525252` | component |
| `--color-background-elevation-raised` | `#fcfcfc` | semantic |
| `--color-background-elevation-sunken` | `#f3f7fc` | semantic |
| `--color-background-utility-danger-hover` | `#641723` | semantic |
| `--color-background-utility-danger-muted` | `#feebec` | semantic |
| `--color-border-default` | `#dcdcdc` | semantic |
| `--color-border-default-subtle` | `#efefef` | semantic |
| `--color-border-utility-danger` | `#fdbdbe` | semantic |
| `--color-content-default-secondary` | `#525252` | semantic |
| `--color-content-link` | `#1e5386` | semantic |
| `--color-content-utility-danger` | `#ce2c31` | semantic |
| `--gap` | `.75rem` | component |
| `--radius-chip` | `.25rem` | semantic |
| `--radius-sm` | `.25rem` | semantic |
| `--spacing-100` | `.25rem` | primitive |
| `--spacing-150` | `.375rem` | primitive |
| `--spacing-200` | `.5rem` | primitive |
| `--spacing-300` | `.75rem` | primitive |
| `--spacing-400` | `1rem` | primitive |
| `--spacing-600` | `2rem` | primitive |
| `--typography-body-md-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-body-md-font-size` | `clamp(.75rem, .66rem + .44vw, .9375rem)` | semantic |
| `--typography-body-md-font-weight` | `400` | semantic |
| `--typography-body-md-letter-spacing` | `.01em` | semantic |
| `--typography-body-md-line-height` | `1.6` | semantic |
| `--typography-font-weight-semibold` | `600` | semantic |
| `--typography-heading-md-font-family` | `"IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif` | semantic |
| `--typography-heading-md-font-size` | `clamp(1.125rem, .98rem + .72vw, 1.5rem)` | semantic |
| `--typography-heading-md-font-weight` | `600` | semantic |
| `--typography-heading-md-letter-spacing` | `-.01em` | semantic |
| `--typography-heading-md-line-height` | `1.3` | semantic |
| `--typography-microcopy-xs-strong-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-microcopy-xs-strong-font-size` | `clamp(.625rem, .56rem + .32vw, .75rem)` | semantic |
| `--typography-microcopy-xs-strong-font-weight` | `600` | semantic |
| `--typography-microcopy-xs-strong-letter-spacing` | `.01em` | semantic |
| `--typography-microcopy-xs-strong-line-height` | `1` | semantic |
