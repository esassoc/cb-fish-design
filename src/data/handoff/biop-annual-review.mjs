// Handoff spec for /biop-annual-review (registry slug biop-annual-review): the
// review dashboard, home of the BiOp annual review prototype — six pages
// under /biop-annual-review that move the yearly BiOp annual report review
// out of the CRS habitat reports export (Report.mvc/TributaryHabitatAccomplishments)
// and into CBFish. Consumed only by the hub handoff CLI at build time.
//
// Every page is client-rendered from a localStorage-backed review store seeded
// from SEED_STATE, so capture (fresh storage, no lens) sees the coordinator's
// view of the FY2026 draft as the demo opens.

/** @type {{ data: object, sections: import('./search.mjs').HandoffSection[] }} */
export default {
  data: {
    fixture: 'src/data/biop-annual-review.mjs',
    store: 'src/lib/biop-review.ts',
    fields: {
      row: 'one WSE metric for one APR measure in one fiscal year: id, metricId, wseId, contract, measureId, population, mpgs[], planned, actual (null = missing), fy',
      metricId: 'the reported value a row shows. A water WSE reports the same metric under 16 and 84 (and 17 and 85), so the cumulative row shares its annual row’s metricId and one correction moves both',
      mpgs: 'every MPG the row counts toward: populations of different ESUs share rivers, and the real report counts the same metric in each',
      draft: 'final-year rows only: { planned, actual } as NOAA received them in that year’s draft, or null when the WSE was not in the draft',
      hal: 'the CONTRACT habitat area lead (lens scope). The MPG HAL is a separate field on the MPG',
      signoffs: 'keyed fy|hal|mpg: one HAL’s share of one MPG, in one report',
      noaaLocked: 'keyed by fy: the generated, frozen NOAA submission ({ by, at, rows })',
    },
    enums: {
      report: ['FY2026 draft', 'FY2025 final'],
      status: ['Not reviewed', 'Confirmed', 'Needs follow-up'],
      flag: ['Outside expected range', 'Missing actual', 'Far from planned', 'Changed since draft'],
      measure: ['6 Instream miles improved', '78 Screens installed or addressed', '10 Stream miles with improved access', '16 Acre-feet protected', '17 CFS protected', '83 Riparian acres improved', '84 Acre-feet protected (cumulative)', '85 CFS protected (cumulative)'],
      nearbyDecision: ['Not reviewed', 'Fix worksite order', 'Count it (coordinator exception)', 'Does not count'],
    },
    notes: [
      'Screens: /biop-annual-review (dashboard), /metrics (MPG rollup + editable grid), /map (every WSE at its first worksite, coloured by review state, over the BiOp population boundaries; confirm or flag a WSE, decide nearby work), /nearby (work just outside a population), /measures (chart against the 2026–2030 targets), /noaa-report (readiness, generate, download).',
      'Each annual report is named for the year it goes to NOAA (the 2027 report, due February 15, 2027) and carries two submissions: a draft of the fiscal year just ended (FY2026) and the final of the year before (FY2025), which replaces the draft NOAA got a year earlier.',
      'Taxonomy is real (ESU, MPG, population names, limiting factors, APR measure and metric type IDs, the 2026–2030 targets read from prod’s CRS habitat report measures chart). People, organizations, contract and project numbers, WSE titles, coordinates and every WSE-level value are invented, from a seeded RNG.',
      'In the real FY2026 export the contract HAL is blank on most rows (58 of 746); scoping by it only works once contracts are assigned, which is why the coordinator can assign one in the grid.',
      'The real report places a WSE in a population by its FIRST worksite only. Nearby work is the set of WSEs whose first worksite falls outside but within 15 km of a boundary.',
      'Population boundaries on the map are real: CBFish GeoServer TaurusGeoWorkspace:pop where IsAprRelevant (dbo.vMapPopulation), one shape per MPG, simplified by scripts/build-biop-population-shapes.mjs. The invented worksites are placed inside them, and nearby work just outside, at the distance each reports.',
      'The HAL lens ("Reviewing as") is prototype-only and stands in for whoever signs in.',
    ],
  },
  sections: [
    {
      label: 'Report switch',
      selector: '[data-biop-report-switch]',
      intent:
        'Which submission of this cycle’s annual report is being reviewed: the FY2026 draft or the FY2025 final. Both go to NOAA by February 15, 2027. Every review page (dashboard, metrics, NOAA report) follows it.',
      decisions: [
        'Product UI, not a prototype control: the coordinator and HALs really do review both submissions in one cycle.',
        'Review status, sign-off and the generated report are kept per submission; signing off an MPG for the draft does not sign it off for the final.',
        'Nearby work and the measures chart stay on FY2026: the final’s worksite questions were settled in last year’s review, and FY2026 opens the 2026–2030 target window.',
      ],
      gotchas: ['Set at parse time on <html data-cbf-biop-report> so a reload never flashes the other report; ?report=2025 wins on load.'],
      acceptance: ['Switching to FY2025 final shows the Changed since draft stat, view and In draft column; switching back hides them.'],
      js: ['src/components/biop-annual-review/cbf-biop-report-switch.astro', 'src/lib/biop-review.ts'],
    },
    {
      label: 'Status summary',
      selector: '[data-biop-summary]',
      intent:
        'How much is left, and of what kind, for whoever is reviewing: not reviewed, missing actuals, far from planned, outside expected range, then changed since draft (final) or nearby work (draft), and contracts with no HAL (coordinator only).',
      decisions: [
        'A flagged metric stops counting once it is confirmed or corrected.',
        'Far from planned is an actual under half or over double planned. Outside expected range is above the largest single-WSE value of that measure in five years of the real export (e.g. 8 miles for 6, 6000 acre-feet for 16): nearly always a units or decimal slip.',
        'Alarm counts (missing, range) turn danger only when above zero.',
      ],
      acceptance: ['Coordinator, FY2026 draft, fresh storage: the missing, variance and range counts match the Needs attention list below.'],
    },
    {
      label: 'Sign-off by MPG',
      selector: '[data-biop-signoff]',
      intent:
        'The spine of the workflow. The unit of sign-off is one HAL’s share of one MPG: the metrics on contracts where they are the contract HAL that count toward that MPG. Each row shows progress, a status, and Sign off / Reopen / Open / Remind.',
      decisions: [
        'A share is ready once every metric is confirmed or corrected and none is waiting on follow-up; only that HAL can sign it off.',
        'The coordinator sees every share and can remind a HAL; a HAL sees only their own shares.',
        'Rows are a four-column grid with fixed tracks so progress, status and actions line up whichever buttons a row shows.',
      ],
      gotchas: ['One MPG can have several shares (one per contract HAL with metrics in it); the NOAA report counts an MPG signed off only when every share is.'],
      acceptance: ['As E. Brooks, FY2026 draft, fresh storage: SR spring/summer chinook — Lower Snake is Signed off (Dec 2, 2026).'],
      js: ['src/components/biop-annual-review/cbf-biop-signoff-board.astro'],
    },
    {
      label: 'Needs attention',
      selector: '[data-biop-attention]',
      intent:
        'The open queue: every metric in scope that trips a check or is waiting on follow-up and is not yet confirmed or corrected, worst first. Each row opens that metric in the review grid.',
      decisions: [
        'One badge per cell, the most severe flag, plus a neutral +N for the rest; every flag is in the tooltip and accessible name.',
        'Correcting a value in the grid keeps the reported value (shown in a tooltip), confirms the row, and notifies the COR; in production that needs an audit trail.',
      ],
      acceptance: ['Opening a row lands on /biop-annual-review/metrics?row=<id> with that row selected and in view.'],
      js: ['src/components/biop-annual-review/cbf-biop-attention-list.astro', 'src/components/biop-annual-review/biop-grid.ts'],
    },
  ],
};
