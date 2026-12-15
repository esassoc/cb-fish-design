# Contract details

Contract overview · source prototype: https://esassoc.github.io/cb-fish-design/contract-overview/

![Contract details, desktop](https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/contract-details.desktop.png)

Phone width: https://esassoc.github.io/cb-fish-design/handoff/contract-overview/claude/contract-details.phone.png

The facts people use to place a contract: period, value, status, type, pricing method, renewal and work order.

## Key decisions

- All the Basics fields from today’s Contract Summary, and the map, open in a side drawer.

## Gotchas

- The drawer is opened by script in cbf-contract-people, so this section needs Key contacts on the same page.

## Components

- `cbf-details` (spoke) · `src\components\contract-shell\cbf-contract-details.astro`
- `cbf-doc-link` (spoke) · `src\components\contract-shell\cbf-contract-basics.astro`
- `cbf-summary` (spoke) · `src\components\contract-shell\cbf-contract-basics.astro`
- `esa-button` (hub) · `packages\ecology\src\components\esa-badge.astro`

## Data

- Fixture: `src/data/contract-shell.mjs`
- Contacts, work elements and activity are in src/data/contract-overview.mjs.
- All names, dates and amounts are invented for the prototype. Its "today" is fixed at 2026-10-20.

`phase`: `pre-award` · `active` · `closeout` · `closed`

`action owner`: `vendor` · `cor` · `bpa`

`demo state`: `vendor-action` · `cor-action` · `bpa` · `quiet` · `closeout`

## Behavior

- `src/components/contract-shell/cbf-contract-details.astro`

## Markup

_5 repeated elements are collapsed in the markup below; the comments say where._

```html
<section
  class="cbf-ov-section stack"
  data-gap="sm"
  id="contract-basics"
  aria-labelledby="cbf-ov-details"
>
  <h2 id="cbf-ov-details" class="typography-heading-md">Contract details</h2>
  <dl class="cbf-details">
    <div class="cbf-details__row">
      <dt class="typography-label-sm">Period of performance</dt>
      <dd class="typography-body-md">05/01/2026 – 04/30/2027</dd>
    </div>
    <div class="cbf-details__row">
      <dt class="typography-label-sm">Current contract value</dt>
      <dd class="typography-body-md">$312,500</dd>
    </div>
    <!-- …and 5 more like this (<div class="cbf-details__row">) -->
  </dl>
  <span data-cs-drawer-open="details">
    <span
      class="esa-button esa-button--variant-secondary esa-button--appearance-outline esa-button--sm"
      ><button class="esa-button__native typography-microcopy-xs" type="button">
        <span class="esa-button__label">All contract details</span>
      </button></span
    >
  </span>
  <esa-side-dialog position="right" size="lg" heading="Contract CR-411206" data-cs-drawer="details">
    <div class="cbf-summary">
      <p class="cbf-summary__modified typography-meta">
        Last modified by Marguerite Ozuna, 10/16/2026 3:42 PM
      </p>
      <div class="cbf-summary__basics">
        <div class="cbf-summary__basics-main">
          <dl class="cbf-summary__dl">
            <dt>Project number</dt>
            <dd><a class="cbf-doc-link" href="#">2019-402-00</a></dd>
            <dt>Project title</dt>
            <dd>Rock Creek Spring Chinook Supplementation Program</dd>
            <dt>BPA PM</dt>
            <dd>Alana Whitcomb</dd>
            <dt>Project stage</dt>
            <dd>Implementation</dd>
            <dt>Project area</dt>
            <dd>
              <table class="cbf-summary__subtable">
                <thead>
                  <tr>
                    <th>Province</th>
                    <th>Subbasin</th>
                    <th>%</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Blue Mountain</td>
                    <td>Grande Ronde</td>
                    <td>100.00%</td>
                  </tr>
                </tbody>
              </table>
            </dd>
            <dt>Contract number</dt>
            <dd>CR-411206</dd>
            <dt>Contract title</dt>
            <dd>Rock Creek Spring Chinook Supplementation Program</dd>
            <dt>Contract continuation</dt>
            <dd>
              <table class="cbf-summary__subtable">
                <thead>
                  <tr>
                    <th>Previous</th>
                    <th>Will be renewed</th>
                    <th>Next</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <span class="cbf-doc-link"
                        >CR-398114: Rock Creek Spring Chinook Supplementation Program FY2026</span
                      >
                    </td>
                    <td>Yes</td>
                    <td>—</td>
                  </tr>
                </tbody>
              </table>
            </dd>
            <dt>Contract status</dt>
            <dd>Issued</dd>
            <dt>Contract description</dt>
            <dd>
              <p class="cbf-summary__desc-lede">
                Rock Creek Spring Chinook Supplementation Program - Project 201940200
              </p>
              <p class="cbf-summary__desc">
                The Rock Creek Fisheries Council collects, spawns and rears spring Chinook
                broodstock at the Rock Creek acclimation site, releases smolts into Rock Creek each
                spring, and monitors adult returns at the weir. FY2027 adds a second acclimation
                pond and a genetics study of returning adults.
              </p>
            </dd>
            <dt>Account type(s)</dt>
            <dd>Expense</dd>
            <dt>Contract start date</dt>
            <dd>05/01/2026</dd>
            <dt>Contract end date</dt>
            <dd>04/30/2027</dd>
            <dt>Current contract value</dt>
            <dd>$312,500</dd>
            <dt>Expenditures</dt>
            <dd>
              $118,406<span class="typography-meta cbf-summary__note"
                >* Expenditures include accruals and are based on data through 30-Sep-2026.</span
              >
            </dd>
            <dt>BPA CO</dt>
            <dd><a class="cbf-doc-link" href="#">Renata Kowalski</a></dd>
            <dt>BPA COR</dt>
            <dd><a class="cbf-doc-link" href="#">Marguerite Ozuna</a></dd>
            <dt>Env. compliance lead</dt>
            <dd><a class="cbf-doc-link" href="#">Priya Natarajan</a></dd>
            <dt>Contract contractor</dt>
            <dd><a class="cbf-doc-link" href="#">Rock Creek Fisheries Council - ROCKCRK00</a></dd>
            <dt>Work order task(s)</dt>
            <dd><a class="cbf-doc-link" href="#">WO: 00118842, Task: 1</a></dd>
            <dt>Contract type</dt>
            <dd>Coop</dd>
            <dt>Accrual category</dt>
            <dd>Hatchery</dd>
            <dt>Pricing method</dt>
            <dd>Cost Reimbursement (CNF)</dd>
            <dt>Signature based</dt>
            <dd>Yes</dd>
          </dl>
        </div>
        <div class="cbf-summary__map" aria-hidden="true">
          <div class="cbf-summary__map-canvas">
            <svg
              viewBox="0 0 24 24"
              width="26"
              height="26"
              fill="var(--color-background-brand)"
              aria-hidden="true"
            >
              <path
                d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z"
              ></path>
            </svg>
          </div>
          <p class="cbf-summary__map-cap typography-meta">
            Select the map to see this contract's location details.
          </p>
        </div>
      </div>
    </div>
  </esa-side-dialog>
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
.typography-label-sm {
  font-family: var(--typography-label-sm-font-family);
  font-size: var(--typography-label-sm-font-size);
  font-weight: var(--typography-label-sm-font-weight);
  line-height: var(--typography-label-sm-line-height);
  letter-spacing: var(--typography-label-sm-letter-spacing);
}
.typography-microcopy-xs {
  font-family: var(--typography-microcopy-xs-font-family);
  font-size: var(--typography-microcopy-xs-font-size);
  font-weight: var(--typography-microcopy-xs-font-weight);
  line-height: var(--typography-microcopy-xs-line-height);
  letter-spacing: var(--typography-microcopy-xs-letter-spacing);
}
.typography-meta {
  font-family: var(--typography-meta-font-family);
  font-size: var(--typography-meta-font-size);
  font-weight: var(--typography-meta-font-weight);
  line-height: var(--typography-meta-line-height);
  letter-spacing: var(--typography-meta-letter-spacing);
}
.esa-button {
  --_btn-pad-y: var(--spacing-300, 0.75rem);
  --_btn-padding-x: var(--spacing-300, 0.75rem);
  --_btn-radius: var(--button-radius-md, 0.5rem);
  --_accent: var(--color-background-brand, #46a758);
  --_accent-hover: var(--color-background-brand-hover, #3e9b4f);
  --_on: var(--color-content-default-knockout, #fcfcfc);
  --_accent-text: var(--_accent);
  --_btn-tint-hover: color-mix(in srgb, var(--_accent) 8%, transparent);
  --_btn-tint-active: color-mix(in srgb, var(--_accent) 14%, transparent);
  display: inline-block;
}
.esa-button--sm {
  --_btn-pad-y: var(--spacing-250, 0.625rem);
  --_btn-padding-x: var(--spacing-250, 0.625rem);
  --_btn-radius: var(--button-radius-sm, 4px);
}
.esa-button--variant-secondary {
  --_accent: var(--color-background-brand-muted);
  --_accent-hover: var(--color-background-brand-muted-hover);
  --_on: var(--color-content-on-brand-muted, var(--color-content-default));
  --_accent-text: var(--color-content-brand);
  --_accent-border: var(--color-border-default-strong, #bbbbbb);
}
.esa-button--appearance-fill .esa-button__native {
  background: var(--_accent);
  color: var(--_on);
  border-color: var(--_accent-border, transparent);
}
.esa-button--appearance-fill .esa-button__native:hover:not(:disabled) {
  background: var(--_accent-hover);
}
.esa-button--appearance-fill.esa-button--active .esa-button__native {
  background: var(--_accent-hover);
}
.esa-button--appearance-outline .esa-button__native,
.esa-button--appearance-dashed .esa-button__native {
  background: transparent;
  color: var(--_accent-text);
  border-color: var(--_accent);
}
.esa-button--appearance-dashed .esa-button__native {
  border-style: dashed;
}
.esa-button--appearance-outline .esa-button__native:hover:not(:disabled),
.esa-button--appearance-dashed .esa-button__native:hover:not(:disabled) {
  background: var(--_btn-tint-hover);
}
.esa-button--appearance-outline.esa-button--active .esa-button__native,
.esa-button--appearance-dashed.esa-button--active .esa-button__native {
  background: var(--_btn-tint-active);
}
.esa-button--appearance-soft .esa-button__native {
  background: color-mix(
    in srgb,
    var(--color-background-elevation-sunken, #f0f0f0) 45%,
    var(--color-background-elevation-raised, #fcfcfc)
  );
  color: var(--_accent-text);
  border-color: var(--color-border-default-strong, #bbbbbb);
}
.esa-button--appearance-soft .esa-button__native:hover:not(:disabled),
.esa-button--appearance-soft.esa-button--active .esa-button__native {
  background: var(--_accent);
  color: var(--_on);
  border-color: var(--_accent);
}
.esa-button--variant-ghost .esa-button__native {
  background: transparent;
  color: var(--color-content-default, #202020);
  border-color: transparent;
}
.esa-button--variant-ghost.esa-button--appearance-outline .esa-button__native,
.esa-button--variant-ghost.esa-button--appearance-dashed .esa-button__native {
  border-color: var(--color-border-default, #cecece);
}
.esa-button--variant-ghost .esa-button__native:hover:not(:disabled),
.esa-button--variant-ghost.esa-button--active .esa-button__native {
  background: var(--color-background-elevation-sunken, #f0f0f0);
}
.esa-button--variant-chrome .esa-button__native {
  background: transparent;
  color: inherit;
  border-color: transparent;
}
.esa-button--variant-chrome .esa-button__native:hover:not(:disabled),
.esa-button--variant-chrome.esa-button--active .esa-button__native,
.esa-button--variant-chrome.esa-button--current .esa-button__native {
  background: var(--button-chrome-bg-hover, color-mix(in srgb, currentColor 14%, transparent));
}
.esa-button--variant-chrome .esa-button__native:focus-visible {
  outline-color: currentColor;
}
.esa-button__native {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-200, 8px);
  width: 100%;
  padding-block: var(--_btn-pad-y);
  padding-inline: var(--_btn-padding-x);
  border: var(--border-width-default, 1px) solid transparent;
  border-radius: var(--_btn-radius);
  text-decoration: none;
  cursor: pointer;
  transition:
    background var(--transition-fast, 0.15s ease),
    border-color var(--transition-fast, 0.15s ease);
  -webkit-appearance: none;
  appearance: none;
}
.esa-button__native:focus-visible {
  outline: var(--focus-ring-width, 2px) solid var(--focus-ring-color, #3e9b4f);
  outline-offset: var(--focus-ring-offset, 2px);
}
.esa-button--icon-only .esa-button__native {
  padding-inline: var(--_btn-pad-y);
  aspect-ratio: 1;
}
summary.esa-button {
  list-style: none;
  cursor: pointer;
}
summary.esa-button::-webkit-details-marker {
  display: none;
}
summary.esa-button:focus-visible {
  outline: var(--focus-ring-width, 2px) solid var(--focus-ring-color, #3e9b4f);
  outline-offset: var(--focus-ring-offset, 2px);
  border-radius: var(--_btn-radius);
}
.esa-button__label {
  white-space: nowrap;
}
.cbf-qa-icon .esa-button__native > .esa-icon:last-child {
  display: none;
}
.cbf-qa-icon .esa-button__native:after {
  content: "";
  flex: none;
  inline-size: 9px;
  block-size: 5px;
  background: currentColor;
  mask: var(--qa-down) center / contain no-repeat;
  transition: transform 0.15s ease;
}
.cbf-qa-icon details[open] > summary .esa-button__native:after {
  transform: rotate(180deg);
}
.cbf-qa-icon .esa-button__native:before,
.cbf-qa-icon__glyph {
  content: "";
  display: inline-block;
  flex: none;
  inline-size: var(--qa-w);
  block-size: var(--qa-h);
  background: currentColor;
  mask: var(--qa-icon) center / contain no-repeat;
}
.cbf-summary__modified {
  margin: 0 0 var(--spacing-300);
  color: var(--color-content-default-tertiary);
}
.cbf-summary__basics {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-500);
  align-items: flex-start;
}
.cbf-summary__basics-main {
  flex: 1;
  min-width: min(100%, 420px);
}
.cbf-summary__dl {
  display: grid;
  grid-template-columns: 210px 1fr;
  margin: 0;
}
.cbf-summary__dl > dt {
  grid-column: 1;
  text-align: right;
  padding: var(--spacing-300) var(--spacing-400);
  border-top: 1px solid var(--color-border-default-subtle, var(--color-border-default));
  color: var(--color-content-default-secondary);
  font-weight: var(--typography-font-weight-medium);
}
.cbf-summary__dl > dd {
  grid-column: 2;
  margin: 0;
  padding: var(--spacing-300) var(--spacing-400);
  border-top: 1px solid var(--color-border-default-subtle, var(--color-border-default));
  min-width: 0;
}
.cbf-summary__dl > dt:first-of-type,
.cbf-summary__dl > dt:first-of-type + dd {
  border-top: 0;
}
.cbf-summary__desc-lede {
  margin: 0 0 var(--spacing-200);
}
.cbf-summary__desc {
  margin: 0;
  color: var(--color-content-default-secondary);
  max-width: 80ch;
}
.cbf-summary__note {
  display: block;
  margin-top: 2px;
  color: var(--color-content-default-tertiary);
}
.cbf-summary__subtable {
  width: 100%;
  border-collapse: collapse;
}
.cbf-summary__subtable th,
.cbf-summary__subtable td {
  text-align: left;
  padding: var(--spacing-200) var(--spacing-300);
  border: 1px solid var(--color-border-default);
  font-size: var(--font-size-150, 0.875rem);
  vertical-align: top;
}
.cbf-summary__subtable th {
  background: var(--color-background-elevation-sunken, #f4f4f4);
  font-weight: var(--typography-font-weight-semibold);
  white-space: nowrap;
}
.cbf-summary__map {
  width: 320px;
  flex: none;
}
.cbf-summary__map-canvas {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 220px;
  border: 1px solid var(--color-border-default);
  border-radius: var(--radius-200);
  background:
    repeating-linear-gradient(
      0deg,
      transparent 0 23px,
      color-mix(in srgb, var(--color-background-brand) 6%, transparent) 23px 24px
    ),
    repeating-linear-gradient(
      90deg,
      transparent 0 23px,
      color-mix(in srgb, var(--color-background-brand) 6%, transparent) 23px 24px
    ),
    color-mix(
      in srgb,
      var(--color-content-utility-success, #15803d) 8%,
      var(--color-background-elevation-raised)
    );
}
.cbf-summary__map-cap {
  margin: var(--spacing-200) 0 0;
  font-style: italic;
  color: var(--color-content-default-tertiary);
}
.cbf-summary .cbf-doc-link {
  color: var(--color-content-link);
  text-decoration: underline;
}
.cbf-details {
  margin: 0;
}
.cbf-details__row {
  padding-block: var(--spacing-200);
  border-block-end: 1px solid var(--color-border-default-subtle, var(--color-border-default));
}
.cbf-details__row:first-child {
  padding-block-start: 0;
}
.cbf-details dt {
  color: var(--color-content-default-secondary);
}
.cbf-details dd {
  margin: 0;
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
.typography-label-sm {
  font-family: var(--typography-label-sm-font-family);
  font-size: var(--typography-label-sm-font-size);
  font-weight: var(--typography-label-sm-font-weight);
  line-height: var(--typography-label-sm-line-height);
  letter-spacing: var(--typography-label-sm-letter-spacing);
}
.typography-microcopy-xs {
  font-family: var(--typography-microcopy-xs-font-family);
  font-size: var(--typography-microcopy-xs-font-size);
  font-weight: var(--typography-microcopy-xs-font-weight);
  line-height: var(--typography-microcopy-xs-line-height);
  letter-spacing: var(--typography-microcopy-xs-letter-spacing);
}
.typography-meta {
  font-family: var(--typography-meta-font-family);
  font-size: var(--typography-meta-font-size);
  font-weight: var(--typography-meta-font-weight);
  line-height: var(--typography-meta-line-height);
  letter-spacing: var(--typography-meta-letter-spacing);
}
.cbf-ov-section {
  padding-block-end: var(--spacing-600);
  border-block-end: 1px solid var(--color-border-default);
}
.cbf-ov-section:last-child {
  padding-block-end: 0;
  border-block-end: 0;
}
.esa-nav-dropdown .esa-button__native > .esa-icon:last-child {
  transition: transform 0.15s ease;
}
.esa-nav-dropdown[open] .esa-button__native > .esa-icon:last-child {
  transform: rotate(180deg);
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
```

## Tokens

| Token | Value | Tier |
|---|---|---|
| `--border-width-default` | `1px` | semantic |
| `--button-chrome-bg-hover` | `color-mix(in srgb, currentColor 14%, transparent)` | component |
| `--button-radius-md` | `.5rem` | component |
| `--button-radius-sm` | `.25rem` | component |
| `--color-background-brand` | `#1e5386` | semantic |
| `--color-background-brand-hover` | `#1a4570` | semantic |
| `--color-background-brand-muted` | `#2770b2` | semantic |
| `--color-background-brand-muted-hover` | `#1e5386` | semantic |
| `--color-background-elevation-raised` | `#fcfcfc` | semantic |
| `--color-background-elevation-sunken` | `#f3f7fc` | semantic |
| `--color-border-default` | `#dcdcdc` | semantic |
| `--color-border-default-strong` | `#bdbdbd` | semantic |
| `--color-border-default-subtle` | `#efefef` | semantic |
| `--color-content-brand` | `#1e5386` | semantic |
| `--color-content-default` | `#3d3d3d` | semantic |
| `--color-content-default-knockout` | `#fcfcfc` | semantic |
| `--color-content-default-secondary` | `#525252` | semantic |
| `--color-content-default-tertiary` | `#656565` | semantic |
| `--color-content-link` | `#1e5386` | semantic |
| `--color-content-on-brand-muted` | `#203c25` | semantic |
| `--color-content-utility-success` | `#218358` | semantic |
| `--focus-ring-color` | `#3e9b4f` | component |
| `--focus-ring-offset` | `2px` | component |
| `--focus-ring-width` | `2px` | component |
| `--font-size-150` | `clamp(.6875rem, .61rem + .38vw, .875rem)` | primitive |
| `--gap` | `.75rem` | component |
| `--radius-200` | `.5rem` | primitive |
| `--spacing-200` | `.5rem` | primitive |
| `--spacing-250` | `.625rem` | primitive |
| `--spacing-300` | `.75rem` | primitive |
| `--spacing-400` | `1rem` | primitive |
| `--spacing-500` | `1.5rem` | primitive |
| `--spacing-600` | `2rem` | primitive |
| `--transition-fast` | `.15s ease` | semantic |
| `--typography-body-md-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-body-md-font-size` | `clamp(.75rem, .66rem + .44vw, .9375rem)` | semantic |
| `--typography-body-md-font-weight` | `400` | semantic |
| `--typography-body-md-letter-spacing` | `.01em` | semantic |
| `--typography-body-md-line-height` | `1.6` | semantic |
| `--typography-font-weight-medium` | `500` | semantic |
| `--typography-font-weight-semibold` | `600` | semantic |
| `--typography-heading-md-font-family` | `"IBM Plex Sans Condensed", "IBM Plex Sans", sans-serif` | semantic |
| `--typography-heading-md-font-size` | `clamp(1.125rem, .98rem + .72vw, 1.5rem)` | semantic |
| `--typography-heading-md-font-weight` | `600` | semantic |
| `--typography-heading-md-letter-spacing` | `-.01em` | semantic |
| `--typography-heading-md-line-height` | `1.3` | semantic |
| `--typography-label-sm-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-label-sm-font-size` | `clamp(.6875rem, .61rem + .38vw, .875rem)` | semantic |
| `--typography-label-sm-font-weight` | `500` | semantic |
| `--typography-label-sm-letter-spacing` | `.01em` | semantic |
| `--typography-label-sm-line-height` | `1.6` | semantic |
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
