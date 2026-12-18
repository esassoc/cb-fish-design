# Sign-off by MPG

BiOp annual review · source prototype: https://esassoc.github.io/cb-fish-design/biop-annual-review/

![Sign-off by MPG, desktop](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/sign-off-by-mpg.desktop.png)

Phone width: https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/sign-off-by-mpg.phone.png

The spine of the workflow. The unit of sign-off is one HAL’s share of one MPG: the metrics on contracts where they are the contract HAL that count toward that MPG. Each row shows progress, a status, and Sign off / Reopen / Open / Remind.

## Key decisions

- A share is ready once every metric is confirmed or corrected and none is waiting on follow-up; only that HAL can sign it off.
- The coordinator sees every share and can remind a HAL; a HAL sees only their own shares.
- Rows are a four-column grid with fixed tracks so progress, status and actions line up whichever buttons a row shows.

## Gotchas

- One MPG can have several shares (one per contract HAL with metrics in it); the NOAA report counts an MPG signed off only when every share is.

## Done when

- As E. Brooks, FY2026 draft, fresh storage: SR spring/summer chinook — Lower Snake is Signed off (Dec 2, 2026).

## Components

- `cbf-biop-signoff` (spoke) · `src\components\biop-annual-review\cbf-biop-signoff-board.astro`
- `esa-badge` (hub) · `packages\ecology\src\components\esa-badge.astro`
- `esa-button` (hub) · `packages\ecology\src\components\esa-badge.astro`
- `esa-card` (hub) · `packages\ecology\src\components\esa-card.astro`
- `esa-progress-bar` (hub) · `packages\ecology\src\components\esa-progress-bar.astro`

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

- `src/components/biop-annual-review/cbf-biop-signoff-board.astro`

## Markup

_40 repeated elements are collapsed in the markup below; the comments say where._

```html
<div data-biop-signoff="">
  <div class="esa-card">
    <div class="esa-card__header">
      <div class="esa-card__header-content">
        <div class="esa-card__titles">
          <h3 class="esa-card__title typography-title-sm-strong">Sign-off by MPG</h3>
          <p class="esa-card__subtitle typography-body-sm">
            Each HAL signs off their share of an MPG once every metric in it is confirmed or
            corrected.
          </p>
        </div>
      </div>
    </div>
    <div class="esa-card__body typography-body-md">
      <ul class="cbf-biop-signoff stack" data-gap="none" role="list">
        <li
          class="cbf-biop-signoff__row"
          data-pair="natarajan|uc-chinook-nc"
          data-hal="natarajan"
          data-mpg="uc-chinook-nc"
        >
          <div class="stack cbf-biop-signoff__who" data-gap="3xs">
            <span class="typography-label-lg">UC spring chinook — North Cascades</span>
            <span class="typography-body-sm cbf-biop-signoff__muted"
              >Priya Natarajan · <span data-flags="">20 flagged, 2 awaiting follow-up</span></span
            >
          </div>
          <div class="cbf-biop-signoff__progress" data-progress="">
            <div
              class="esa-progress-bar esa-progress-bar--sm esa-progress-bar--primary"
              role="progressbar"
              aria-valuenow="59"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-label="Reviewed"
            >
              <div class="esa-progress-bar__header typography-body-xs">
                <span class="esa-progress-bar__label typography-label-xs">62 of 105 reviewed</span>
                <span class="esa-progress-bar__value">59%</span>
              </div>
              <div class="esa-progress-bar__track">
                <div class="esa-progress-bar__fill" style="width: 59%"></div>
              </div>
            </div>
          </div>
          <div class="cbf-biop-signoff__status" data-status="">
            <span data-state="signed" hidden=""
              ><span
                class="esa-badge esa-badge--success esa-badge--sm typography-microcopy-xs-strong"
              >
                <span class="esa-badge__text">Signed off</span>
              </span>
            </span>
            <span data-state="ready" hidden=""
              ><span class="esa-badge esa-badge--info esa-badge--sm typography-microcopy-xs-strong">
                <span class="esa-badge__text">Ready to sign off</span>
              </span>
            </span>
            <span data-state="review"
              ><span
                class="esa-badge esa-badge--neutral esa-badge--sm typography-microcopy-xs-strong"
              >
                <span class="esa-badge__text">In review</span>
              </span>
            </span>
            <span class="typography-body-sm cbf-biop-signoff__muted" data-signed-line=""></span>
          </div>
          <div class="cluster cbf-biop-signoff__actions" data-gap="xs">
            <span
              class="esa-button esa-button--variant-primary esa-button--appearance-fill esa-button--sm esa-button--disabled"
              ><button
                class="esa-button__native typography-microcopy-xs"
                type="button"
                data-act="signoff"
                hidden=""
                disabled=""
                aria-disabled="true"
                title="Confirm or correct every metric first"
              >
                <span class="esa-button__label">Sign off</span>
              </button></span
            >
            <span
              class="esa-button esa-button--variant-secondary esa-button--appearance-outline esa-button--sm"
              ><button
                class="esa-button__native typography-microcopy-xs"
                type="button"
                data-act="reopen"
                hidden=""
              >
                <span class="esa-button__label">Reopen</span>
              </button></span
            >
            <span
              class="esa-button esa-button--variant-secondary esa-button--appearance-ghost esa-button--sm"
              ><button
                class="esa-button__native typography-microcopy-xs"
                type="button"
                data-act="remind"
              >
                <span class="esa-button__label">Remind</span>
              </button></span
            ><!-- …and 1 more like this (<span class="esa-button esa-button--variant-primary esa-button--appearance-fill esa-button--sm esa-button--disabled">) -->
          </div>
        </li>
        <li
          class="cbf-biop-signoff__row"
          data-pair="reyes|uc-chinook-nc"
          data-hal="reyes"
          data-mpg="uc-chinook-nc"
          hidden=""
        >
          <div class="stack cbf-biop-signoff__who" data-gap="3xs">
            <span class="typography-label-lg">UC spring chinook — North Cascades</span>
            <span class="typography-body-sm cbf-biop-signoff__muted"
              >Tomás Reyes · <span data-flags=""></span
            ></span>
          </div>
          <div class="cbf-biop-signoff__progress" data-progress="">
            <div
              class="esa-progress-bar esa-progress-bar--sm esa-progress-bar--primary"
              role="progressbar"
              aria-valuenow="0"
              aria-valuemin="0"
              aria-valuemax="100"
              aria-label="Reviewed"
            >
              <div class="esa-progress-bar__header typography-body-xs">
                <span class="esa-progress-bar__label typography-label-xs">Reviewed</span>
                <span class="esa-progress-bar__value">0%</span>
              </div>
              <div class="esa-progress-bar__track">
                <div class="esa-progress-bar__fill" style="width: 0%"></div>
              </div>
            </div>
          </div>
          <div class="cbf-biop-signoff__status" data-status="">
            <span data-state="signed"
              ><span
                class="esa-badge esa-badge--success esa-badge--sm typography-microcopy-xs-strong"
              >
                <span class="esa-badge__text">Signed off</span>
              </span>
            </span>
            <span data-state="ready"
              ><span class="esa-badge esa-badge--info esa-badge--sm typography-microcopy-xs-strong">
                <span class="esa-badge__text">Ready to sign off</span>
              </span>
            </span>
            <span data-state="review"
              ><span
                class="esa-badge esa-badge--neutral esa-badge--sm typography-microcopy-xs-strong"
              >
                <span class="esa-badge__text">In review</span>
              </span>
            </span>
            <span class="typography-body-sm cbf-biop-signoff__muted" data-signed-line=""></span>
          </div>
          <div class="cluster cbf-biop-signoff__actions" data-gap="xs">
            <span
              class="esa-button esa-button--variant-primary esa-button--appearance-fill esa-button--sm"
              ><button
                class="esa-button__native typography-microcopy-xs"
                type="button"
                data-act="signoff"
              >
                <span class="esa-button__label">Sign off</span>
              </button></span
            >
            <span
              class="esa-button esa-button--variant-secondary esa-button--appearance-outline esa-button--sm"
              ><button
                class="esa-button__native typography-microcopy-xs"
                type="button"
                data-act="reopen"
              >
                <span class="esa-button__label">Reopen</span>
              </button></span
            >
            <span
              class="esa-button esa-button--variant-secondary esa-button--appearance-ghost esa-button--sm"
              ><button
                class="esa-button__native typography-microcopy-xs"
                type="button"
                data-act="remind"
              >
                <span class="esa-button__label">Remind</span>
              </button></span
            ><!-- …and 1 more like this (<span class="esa-button esa-button--variant-primary esa-button--appearance-fill esa-button--sm">) -->
          </div>
        </li>
        <!-- …and 38 more like this (<li class="cbf-biop-signoff__row">) -->
      </ul>
      <p class="typography-body-md cbf-biop-signoff__muted" data-empty="" hidden="">
        No contracts are assigned to you this year.
      </p>
    </div>
  </div>
</div>
```

## Styles

```css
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
.typography-label-xs {
  font-family: var(--typography-label-xs-font-family);
  font-size: var(--typography-label-xs-font-size);
  font-weight: var(--typography-label-xs-font-weight);
  line-height: var(--typography-label-xs-line-height);
  letter-spacing: var(--typography-label-xs-letter-spacing);
}
.typography-label-lg {
  font-family: var(--typography-label-lg-font-family);
  font-size: var(--typography-label-lg-font-size);
  font-weight: var(--typography-label-lg-font-weight);
  line-height: var(--typography-label-lg-line-height);
  letter-spacing: var(--typography-label-lg-letter-spacing);
}
.typography-microcopy-xs {
  font-family: var(--typography-microcopy-xs-font-family);
  font-size: var(--typography-microcopy-xs-font-size);
  font-weight: var(--typography-microcopy-xs-font-weight);
  line-height: var(--typography-microcopy-xs-line-height);
  letter-spacing: var(--typography-microcopy-xs-letter-spacing);
}
.typography-microcopy-xs-strong {
  font-family: var(--typography-microcopy-xs-strong-font-family);
  font-size: var(--typography-microcopy-xs-strong-font-size);
  font-weight: var(--typography-microcopy-xs-strong-font-weight);
  line-height: var(--typography-microcopy-xs-strong-line-height);
  letter-spacing: var(--typography-microcopy-xs-strong-letter-spacing);
}
.typography-title-sm-strong {
  font-family: var(--typography-title-sm-strong-font-family);
  font-size: var(--typography-title-sm-strong-font-size);
  font-weight: var(--typography-title-sm-strong-font-weight);
  line-height: var(--typography-title-sm-strong-line-height);
  letter-spacing: var(--typography-title-sm-strong-letter-spacing);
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
.esa-button--variant-primary {
  --_accent-text: var(--color-content-brand);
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
.esa-button--disabled {
  opacity: 0.5;
  cursor: not-allowed;
  pointer-events: none;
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
.typography-label-xs {
  font-family: var(--typography-label-xs-font-family);
  font-size: var(--typography-label-xs-font-size);
  font-weight: var(--typography-label-xs-font-weight);
  line-height: var(--typography-label-xs-line-height);
  letter-spacing: var(--typography-label-xs-letter-spacing);
}
.typography-label-lg {
  font-family: var(--typography-label-lg-font-family);
  font-size: var(--typography-label-lg-font-size);
  font-weight: var(--typography-label-lg-font-weight);
  line-height: var(--typography-label-lg-line-height);
  letter-spacing: var(--typography-label-lg-letter-spacing);
}
.typography-microcopy-xs {
  font-family: var(--typography-microcopy-xs-font-family);
  font-size: var(--typography-microcopy-xs-font-size);
  font-weight: var(--typography-microcopy-xs-font-weight);
  line-height: var(--typography-microcopy-xs-line-height);
  letter-spacing: var(--typography-microcopy-xs-letter-spacing);
}
.typography-microcopy-xs-strong {
  font-family: var(--typography-microcopy-xs-strong-font-family);
  font-size: var(--typography-microcopy-xs-strong-font-size);
  font-weight: var(--typography-microcopy-xs-strong-font-weight);
  line-height: var(--typography-microcopy-xs-strong-line-height);
  letter-spacing: var(--typography-microcopy-xs-strong-letter-spacing);
}
.typography-title-sm-strong {
  font-family: var(--typography-title-sm-strong-font-family);
  font-size: var(--typography-title-sm-strong-font-size);
  font-weight: var(--typography-title-sm-strong-font-weight);
  line-height: var(--typography-title-sm-strong-line-height);
  letter-spacing: var(--typography-title-sm-strong-letter-spacing);
}
.esa-card {
  --_card-bg: var(--card-bg, var(--color-background-elevation-raised, #fcfcfc));
  --_card-border: var(--card-border-color, var(--color-border-default, #cecece));
  --_card-radius: var(--radius-md, 0.5rem);
  --_card-padding: var(--spacing-500, 1.5rem);
  --_card-header-bg: var(--card-header-bg, transparent);
  --_card-header-color: var(--color-content-default, #202020);
  --_card-header-border: var(--color-border-default-subtle, #d9d9d9);
  --_card-meta-label-color: var(--color-content-default-secondary, #646464);
  --_card-meta-label-size: var(--typography-label-sm-font-size, 0.875rem);
  --_card-meta-value-size: var(--typography-label-md-font-size, 0.9375rem);
  display: block;
  background: var(--_card-bg);
  border: var(--border-width-default, 1px) solid var(--_card-border);
  border-radius: var(--_card-radius);
  overflow: hidden;
}
.esa-card--header-primary .esa-card__header {
  --_card-header-bg: var(--color-background-brand, #46a758);
  --_card-header-color: var(--color-content-default-knockout, #fcfcfc);
}
.esa-card--header-muted .esa-card__header {
  --_card-header-bg: var(--color-background-elevation-sunken, #f0f0f0);
}
.esa-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-400, 1rem) var(--_card-padding);
  background: var(--_card-header-bg);
  color: var(--_card-header-color);
  border-bottom: var(--border-width-default, 1px) solid var(--_card-header-border);
  min-height: 56px;
}
.esa-card__header-content {
  display: flex;
  align-items: center;
  gap: var(--spacing-300, 0.75rem);
}
.esa-card__titles {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-050, 0.125rem);
}
.esa-card__title {
  margin: 0;
  color: inherit;
}
.esa-card__subtitle {
  color: var(--color-content-default-secondary, #646464);
  margin: 0;
}
.esa-card--header-primary .esa-card__subtitle {
  color: var(--color-content-on-brand, rgba(255, 255, 255, 0.8));
}
.esa-card__body {
  padding: var(--_card-padding);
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
.esa-progress-bar__label {
  color: var(--color-content-default, #202020);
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
.cbf-biop-signoff {
  margin: 0;
  padding: 0;
}
.cbf-biop-signoff__row {
  display: grid;
  grid-template-columns: minmax(14rem, 1fr) 12rem 14rem 13rem;
  column-gap: var(--spacing-600);
  row-gap: var(--spacing-200);
  align-items: center;
  padding-block: var(--spacing-300);
  border-top: 1px solid var(--color-border-default);
}
@media (max-width: 64rem) {
  .cbf-biop-signoff__row {
    grid-template-columns: 12rem minmax(10rem, 1fr) auto;
  }
}
@media (max-width: 64rem) {
  .cbf-biop-signoff__who {
    grid-column: 1 / -1;
  }
}
.cbf-biop-signoff__row:first-of-type {
  border-top: 0;
}
.cbf-biop-signoff__row[hidden] {
  display: none;
}
.cbf-biop-signoff__who {
  min-width: 0;
}
.cbf-biop-signoff__status {
  display: grid;
  gap: var(--spacing-100);
  justify-items: start;
}
.cbf-biop-signoff__actions {
  justify-content: flex-start;
}
.cbf-biop-signoff__muted {
  margin: 0;
  color: var(--color-content-default-secondary);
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
.esa-badge--success {
  --_badge-bg: var(--color-background-utility-success-muted, #e6f6eb);
  --_badge-text: var(--color-content-utility-success, #218358);
  --_badge-border: var(--color-border-utility-success, #adddc0);
}
.esa-badge--info {
  --_badge-bg: var(--color-background-utility-info-muted, #e6f4fe);
  --_badge-text: var(--color-content-utility-info, #0d74ce);
  --_badge-border: var(--color-border-utility-info, #acd8fc);
}
.esa-badge--neutral:not(.esa-badge--dot),
.esa-badge--success:not(.esa-badge--dot),
.esa-badge--warning:not(.esa-badge--dot),
.esa-badge--danger:not(.esa-badge--dot),
.esa-badge--info:not(.esa-badge--dot) {
  border: 1px solid var(--_badge-border, transparent);
}
.esa-badge--dot.esa-badge--neutral {
  --_badge-bg: var(--color-content-default-secondary, #646464);
}
.esa-badge--dot.esa-badge--success {
  --_badge-bg: var(--color-background-utility-success-hover, #2b9a66);
}
.esa-badge--dot.esa-badge--info {
  --_badge-bg: var(--color-background-utility-info-hover, #0588f0);
}
@media (forced-colors: active) {
  .esa-badge {
    border: 1px solid CanvasText;
  }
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
| `--animation-indeterminate` | `1.5s ease-in-out infinite` | semantic |
| `--badge-bg` | `#fcfcfc` | component |
| `--badge-border-color` | `#dcdcdc` | component |
| `--badge-text-color` | `#525252` | component |
| `--border-width-default` | `1px` | semantic |
| `--button-chrome-bg-hover` | `color-mix(in srgb, currentColor 14%, transparent)` | component |
| `--button-radius-md` | `.5rem` | component |
| `--button-radius-sm` | `.25rem` | component |
| `--card-bg` | `#fcfcfc` | component |
| `--card-border-color` | `#dcdcdc` | component |
| `--card-header-bg` | `transparent` | component |
| `--color-background-brand` | `#1e5386` | semantic |
| `--color-background-brand-hover` | `#1a4570` | semantic |
| `--color-background-brand-muted` | `#2770b2` | semantic |
| `--color-background-brand-muted-hover` | `#1e5386` | semantic |
| `--color-background-elevation-raised` | `#fcfcfc` | semantic |
| `--color-background-elevation-sunken` | `#f3f7fc` | semantic |
| `--color-background-utility-info-hover` | `#113264` | semantic |
| `--color-background-utility-info-muted` | `#e6f4fe` | semantic |
| `--color-background-utility-success-hover` | `#193b2d` | semantic |
| `--color-background-utility-success-muted` | `#e6f6eb` | semantic |
| `--color-border-default` | `#dcdcdc` | semantic |
| `--color-border-default-strong` | `#bdbdbd` | semantic |
| `--color-border-default-subtle` | `#efefef` | semantic |
| `--color-border-utility-info` | `#c6dcf1` | semantic |
| `--color-border-utility-success` | `#adddc0` | semantic |
| `--color-content-brand` | `#1e5386` | semantic |
| `--color-content-default` | `#3d3d3d` | semantic |
| `--color-content-default-knockout` | `#fcfcfc` | semantic |
| `--color-content-default-secondary` | `#525252` | semantic |
| `--color-content-on-brand` | `#fcfcfc` | semantic |
| `--color-content-on-brand-muted` | `#203c25` | semantic |
| `--color-content-utility-info` | `#0d74ce` | semantic |
| `--color-content-utility-success` | `#218358` | semantic |
| `--focus-ring-color` | `#3e9b4f` | component |
| `--focus-ring-offset` | `2px` | component |
| `--focus-ring-width` | `2px` | component |
| `--progress-bar-height-md` | `8px` | component |
| `--progress-bar-height-sm` | `4px` | component |
| `--radius-chip` | `.25rem` | semantic |
| `--radius-md` | `.5rem` | semantic |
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
| `--spacing-600` | `2rem` | primitive |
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
| `--typography-body-xs-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-body-xs-font-size` | `clamp(.625rem, .56rem + .32vw, .75rem)` | semantic |
| `--typography-body-xs-font-weight` | `400` | semantic |
| `--typography-body-xs-letter-spacing` | `.01em` | semantic |
| `--typography-body-xs-line-height` | `1.6` | semantic |
| `--typography-label-lg-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-label-lg-font-size` | `clamp(.875rem, .77rem + .52vw, 1.125rem)` | semantic |
| `--typography-label-lg-font-weight` | `500` | semantic |
| `--typography-label-lg-letter-spacing` | `.01em` | semantic |
| `--typography-label-lg-line-height` | `1.6` | semantic |
| `--typography-label-md-font-size` | `clamp(.75rem, .66rem + .44vw, .9375rem)` | semantic |
| `--typography-label-sm-font-size` | `clamp(.6875rem, .61rem + .38vw, .875rem)` | semantic |
| `--typography-label-xs-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-label-xs-font-size` | `clamp(.625rem, .56rem + .32vw, .75rem)` | semantic |
| `--typography-label-xs-font-weight` | `500` | semantic |
| `--typography-label-xs-letter-spacing` | `.01em` | semantic |
| `--typography-label-xs-line-height` | `1.6` | semantic |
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
| `--typography-title-sm-strong-font-family` | `"IBM Plex Sans", sans-serif` | semantic |
| `--typography-title-sm-strong-font-size` | `clamp(.8125rem, .71rem + .5vw, 1.0625rem)` | semantic |
| `--typography-title-sm-strong-font-weight` | `600` | semantic |
| `--typography-title-sm-strong-letter-spacing` | `.01em` | semantic |
| `--typography-title-sm-strong-line-height` | `1.6` | semantic |
