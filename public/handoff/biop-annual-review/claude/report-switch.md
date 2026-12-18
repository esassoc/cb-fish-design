# Report switch

BiOp annual review · source prototype: https://esassoc.github.io/cb-fish-design/biop-annual-review/

![Report switch, desktop](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/report-switch.desktop.png)

Phone width: https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/report-switch.phone.png

Which submission of this cycle’s annual report is being reviewed: the FY2026 draft or the FY2025 final. Both go to NOAA by February 15, 2027. Every review page (dashboard, metrics, NOAA report) follows it.

## Key decisions

- Product UI, not a prototype control: the coordinator and HALs really do review both submissions in one cycle.
- Review status, sign-off and the generated report are kept per submission; signing off an MPG for the draft does not sign it off for the final.
- Nearby work and the measures chart stay on FY2026: the final’s worksite questions were settled in last year’s review, and FY2026 opens the 2026–2030 target window.

## Gotchas

- Set at parse time on <html data-cbf-biop-report> so a reload never flashes the other report; ?report=2025 wins on load.

## Done when

- Switching to FY2025 final shows the Changed since draft stat, view and In draft column; switching back hides them.

## Components

- `cbf-biop-report-switch` (spoke) · `src\components\biop-annual-review\cbf-biop-report-switch.astro`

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

- `src/components/biop-annual-review/cbf-biop-report-switch.astro`
- `src/lib/biop-review.ts`

## Markup

```html
<section
  class="cbf-biop-report-switch cluster"
  data-gap="lg"
  aria-label="Report being reviewed"
  data-biop-report-switch=""
  data-reports='[{"fy":2026,"kind":"draft","label":"FY2026 draft","lede":"The first report of FY2026 work. NOAA gets its final in next year’s report."},{"fy":2025,"kind":"final","label":"FY2025 final","lede":"Replaces the FY2025 draft NOAA received on February 13, 2026. Review what changed since that draft.","draftSubmitted":"February 13, 2026"}]'
>
  <esa-button-toggle
    size="sm"
    label="2027 report to NOAA"
    data-report-control="true"
  ></esa-button-toggle>
  <div class="stack cbf-biop-report-switch__text" data-gap="3xs">
    <p class="typography-body-md cbf-biop-report-switch__lede" data-report-lede="">
      The first report of FY2026 work. NOAA gets its final in next year’s report.
    </p>
    <p class="typography-body-sm cbf-biop-report-switch__note">
      Both go to NOAA by February 15, 2027.
    </p>
  </div>
</section>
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
.cbf-biop-report-switch {
  --align: flex-end;
}
.cbf-biop-report-switch__text {
  flex: 1 1 20rem;
}
.cbf-biop-report-switch__lede,
.cbf-biop-report-switch__note {
  margin: 0;
}
.cbf-biop-report-switch__note {
  color: var(--color-content-default-secondary);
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
| `--align` | `flex-end` | component |
| `--color-content-default-secondary` | `#525252` | semantic |
| `--gap` | `1.5rem` | component |
| `--justify` | `flex-start` | component |
| `--spacing-300` | `.75rem` | primitive |
| `--spacing-400` | `1rem` | primitive |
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
