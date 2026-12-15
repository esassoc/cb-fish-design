# Recent activity

Contract overview · source prototype: https://esassoc.github.io/cb-fish-design/contract-overview/

![Recent activity, desktop](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/recent-activity.desktop.png)

Phone width: https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/recent-activity.phone.png

The last handoffs between the vendor and BPA, newest first. The header shows only the latest one.

## Components

- `cbf-activity` (spoke) · `src\components\contract-shell\cbf-contract-activity.astro`

## Data

- Fixture: `src/data/contract-shell.mjs`
- Contacts, work elements and activity are in src/data/contract-overview.mjs.
- All names, dates and amounts are invented for the prototype. Its "today" is fixed at 2026-10-20.

`phase`: `pre-award` · `active` · `closeout` · `closed`

`action owner`: `vendor` · `cor` · `bpa`

`demo state`: `vendor-action` · `cor-action` · `bpa` · `quiet` · `closeout`

## Behavior

- `src/components/contract-shell/cbf-contract-activity.astro`

## Markup

_9 repeated elements are collapsed in the markup below; the comments say where._

```html
<section
  class="cbf-ov-section stack"
  data-gap="sm"
  id="contract-activity"
  aria-labelledby="cbf-ov-activity"
>
  <header class="cbf-ov-section__head repel">
    <h2 id="cbf-ov-activity" class="typography-heading-md">Recent activity</h2>
    <a class="cbf-ov-link typography-body-sm" href="#goto:changes/workflow"
      >Open approval history</a
    >
  </header>
  <ol class="cbf-activity" data-cs-s="vendor-action">
    <li class="cbf-activity__item">
      <span class="cbf-activity__date typography-body-sm">Oct 16</span>
      <span class="typography-body-md"
        >Marguerite Ozuna sent a reminder that the Q3 status report is overdue</span
      >
    </li>
    <li class="cbf-activity__item">
      <span class="cbf-activity__date typography-body-sm">Sep 30</span>
      <span class="typography-body-md">Devon Iwasaki submitted invoice 3 (August)</span>
    </li>
    <!-- …and 3 more like this (<li class="cbf-activity__item">) -->
  </ol>
  <ol class="cbf-activity" data-cs-s="cor-action">
    <li class="cbf-activity__item">
      <span class="cbf-activity__date typography-body-sm">Oct 18</span>
      <span class="typography-body-md">Devon Iwasaki resubmitted the line item budget</span>
    </li>
    <li class="cbf-activity__item">
      <span class="cbf-activity__date typography-body-sm">Sep 30</span>
      <span class="typography-body-md">Devon Iwasaki submitted invoice 3 (August)</span>
    </li>
    <!-- …and 3 more like this (<li class="cbf-activity__item">) -->
  </ol>
  <!-- …and 3 more like this (<ol class="cbf-activity">) -->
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
.cbf-activity {
  margin: 0;
  padding: 0;
  list-style: none;
}
.cbf-activity__item {
  display: grid;
  grid-template-columns: 7.5rem 1fr;
  gap: var(--spacing-400);
  padding-block: var(--spacing-200);
  border-block-end: 1px solid var(--color-border-default-subtle, var(--color-border-default));
}
.cbf-activity__date {
  color: var(--color-content-default-secondary);
  font-variant-numeric: tabular-nums;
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
.stack {
  --gap: var(--spacing-400, 1rem);
  display: flex;
  flex-direction: column;
  gap: var(--gap);
}
.stack[data-split] > [data-split] {
  margin-block-end: auto;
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
| `--color-border-default` | `#dcdcdc` | semantic |
| `--color-border-default-subtle` | `#efefef` | semantic |
| `--color-content-default-secondary` | `#525252` | semantic |
| `--color-content-link` | `#1e5386` | semantic |
| `--gap` | `.75rem` | component |
| `--spacing-200` | `.5rem` | primitive |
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
| `--typography-heading-md-font-family` | `"IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif` | semantic |
| `--typography-heading-md-font-size` | `clamp(1.125rem, .98rem + .72vw, 1.5rem)` | semantic |
| `--typography-heading-md-font-weight` | `600` | semantic |
| `--typography-heading-md-letter-spacing` | `-.01em` | semantic |
| `--typography-heading-md-line-height` | `1.3` | semantic |
