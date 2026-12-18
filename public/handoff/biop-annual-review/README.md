# BiOp annual review

Source prototype: https://esassoc.github.io/cb-fish-design/biop-annual-review/

The yearly review of BiOp annual report metrics, moved out of the export spreadsheet: a HAL dashboard with sign-off by MPG, an editable grid for correcting metrics, a review map over the real BiOp population boundaries, flags for missing and out-of-range actuals, work just outside population boundaries, measure charts against targets, and the NOAA report.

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

| Section | What it is | Spec | Screenshots |
|---|---|---|---|
| Report switch | Which submission of this cycle’s annual report is being reviewed: the FY2026 draft or the FY2025 final. | [report-switch.md](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/report-switch.md) 8.6 KB | [desktop](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/report-switch.desktop.png) · [phone](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/report-switch.phone.png) |
| Status summary | How much is left, and of what kind, for whoever is reviewing: not reviewed, missing actuals, far from planned, outside expected range, then changed since draft… | [status-summary.md](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/status-summary.md) 23 KB | [desktop](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/status-summary.desktop.png) · [phone](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/status-summary.phone.png) |
| Sign-off by MPG | The spine of the workflow. | [sign-off-by-mpg.md](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/sign-off-by-mpg.md) 37 KB | [desktop](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/sign-off-by-mpg.desktop.png) · [phone](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/sign-off-by-mpg.phone.png) |
| Needs attention | The open queue: every metric in scope that trips a check or is waiting on follow-up and is not yet confirmed or corrected, worst first. | [needs-attention.md](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/needs-attention.md) 11 KB, 3 parts | [desktop](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/needs-attention.desktop.png) · [phone](https://esassoc.github.io/cb-fish-design/handoff/biop-annual-review/claude/needs-attention.phone.png) |
