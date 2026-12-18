// BiOp annual review — the single source of truth behind the
// /biop-annual-review prototype (HAL dashboard, metric review grid, nearby
// work, measure charts, NOAA report).
//
// WHAT THE REAL PROCESS LOOKS LIKE. Each year the BiOp coordinator pulls the
// "CRS habitat reports" export (Report.mvc/TributaryHabitatAccomplishments),
// an xlsx with a raw WSE-metric tab, a project x population rollup, a
// NOAA-formatted tab and a pivot. The habitat area leads (HALs) use the pivot
// to check planned against actual for their contracts, then the NOAA tab is
// what goes to NOAA. This prototype moves that review into CBFish.
//
// WHAT IS REAL HERE, AND WHAT IS NOT.
//   Kept as-is (public program taxonomy): ESU/DPS, MPG and population names,
//   each population's limiting factors, the six APR measures and their IDs,
//   the BiOp metric type IDs, work element names, and the 2026–2030 five-year
//   measure targets per MPG (read from prod's CRS habitat report measures
//   chart). Future-year planned totals (2027–2030) are prod's chart values too,
//   since they are program-level sums, not records.
//   Invented (anonymized past the usual bar, per the RM&E and CRS datasets'
//   precedent): every person (HALs, coordinator, CORs), every contractor
//   organization, every project and contract number and title, every WSE title
//   (no landowner, tributary or diversion names), every worksite coordinate
//   (placed inside, or for nearby work just outside, the REAL BiOp population
//   boundaries from CBFish's GeoServer — see biop-population-geo.mjs),
//   and every planned and actual value at WSE level. Values are generated from
//   a seeded random stream so the build is deterministic; their magnitudes,
//   blank-actual rate and planned/actual ratios are shaped on the real FY2026
//   export.
//
// TWO REPORTS PER CYCLE. Each annual report (the "2027" one goes to NOAA in
// February 2027) carries a DRAFT of the fiscal year just ended (FY2026) and
// the FINAL of the year before (FY2025), whose draft went in a year earlier.
// Between the two, late actuals arrive, values get corrected and late WSEs
// complete, so the final is reviewed for what changed since its draft. Rows
// carry `fy`; FY2025 rows also carry `draft`, the values NOAA got in the
// draft (null when the WSE was not in it).
//
// ONE WSE METRIC, SEVERAL POPULATIONS. Populations of different ESUs share
// rivers (the Methow is in both Upper Columbia chinook and steelhead), and the
// real report counts the same WSE metric toward each. So a row here is one WSE
// metric with a `mpgs` list; a correction is made once and every rollup that
// counts it moves.

import { placeInPopulation, placeOutsidePopulation } from './biop-population-geo.mjs';

// ---------------------------------------------------------------------------
// Review cycle
// ---------------------------------------------------------------------------

/** The fiscal year whose draft this cycle submits; its final comes next cycle. */
export const REVIEW_FY = 2026;
/** The annual report this cycle produces (named for the year it goes to NOAA). */
export const REPORT_YEAR = 2027;
/**
 * The two submissions in this report. `draftSubmitted` is when the final
 * year's draft went to NOAA; the final is reviewed against it.
 */
export const REPORTS = [
  { fy: 2026, kind: 'draft', label: 'FY2026 draft', lede: 'The first report of FY2026 work. NOAA gets its final in next year\u2019s report.' },
  { fy: 2025, kind: 'final', label: 'FY2025 final', lede: 'Replaces the FY2025 draft NOAA received on February 13, 2026. Review what changed since that draft.', draftSubmitted: 'February 13, 2026' },
];
export const reportByFy = (fy) => REPORTS.find((r) => r.fy === Number(fy)) ?? REPORTS[0];
export const REPORT_KEY = 'cbf-biop-report';
export const TARGET_WINDOW = { start: 2026, end: 2030 };
export const WINDOW_YEARS = [2026, 2027, 2028, 2029, 2030];
/** When HALs are asked to have signed off, and when the report goes to NOAA. */
export const HAL_SIGNOFF_DUE = 'January 15, 2027';
export const NOAA_DUE = 'February 15, 2027';
export const DATA_AS_OF = 'December 4, 2026';

// ---------------------------------------------------------------------------
// People (all invented)
// ---------------------------------------------------------------------------

export const COORDINATOR = { key: 'hale', name: 'Morgan Hale' };

/** Habitat area leads. The coordinator is also a HAL for their own MPGs. */
export const HALS = [
  { key: 'natarajan', name: 'Priya Natarajan', area: 'Upper Columbia' },
  { key: 'reyes', name: 'Tomás Reyes', area: 'Salmon basin' },
  { key: 'brooks', name: 'Elena Brooks', area: 'Lower Snake and Clearwater' },
  { key: 'hale', name: 'Morgan Hale', area: 'Grande Ronde and Imnaha' },
];

export const halName = (key) => HALS.find((h) => h.key === key)?.name ?? 'No HAL';

/** The prototype lens: whose review this is. `all` is the coordinator's global view. */
export const HAL_LENSES = [
  { key: 'all', label: 'Coordinator', who: 'Morgan Hale — BiOp coordinator, every contract', name: 'Morgan Hale' },
  { key: 'natarajan', label: 'P. Natarajan', who: 'Priya Natarajan — HAL, Upper Columbia', name: 'Priya Natarajan' },
  { key: 'reyes', label: 'T. Reyes', who: 'Tomás Reyes — HAL, Salmon basin', name: 'Tomás Reyes' },
  { key: 'brooks', label: 'E. Brooks', who: 'Elena Brooks — HAL, Lower Snake and Clearwater', name: 'Elena Brooks' },
  { key: 'hale', label: 'M. Hale (own)', who: 'Morgan Hale — as HAL, Grande Ronde and Imnaha', name: 'Morgan Hale' },
];
export const HAL_LENS_KEY = 'cbf-biop-hal';

const CORS = [
  'Dana Whitfield', 'Marcus Ilves', 'Renee Castillo', 'Owen Pratt', 'Kiara Doyle',
  'Samuel Ostrander', 'Hannah Vu', 'Jonah Albrecht', 'Lucia Marquez',
];

// ---------------------------------------------------------------------------
// Measures (real APR measure IDs and metric type IDs)
// ---------------------------------------------------------------------------

/**
 * The eight APR measures the review covers. `ceiling` is the expected-range
 * check: the largest single-WSE value of this kind in the last five years of
 * the real export, rounded up. A value above it is almost always a units or
 * decimal slip.
 * The cumulative water measures (84/85) are `cumulative`: every water
 * transaction still protecting water reports again each year, however long
 * ago it was acquired, so most of their rows are older WSEs carried forward.
 * They have no NOAA column (`noaa: null`) and no five-year target.
 */
export const MEASURES = [
  { id: 6, key: 'complexity', name: 'Instream miles improved', unit: 'miles', short: 'mi', metricTypeId: 1387, metricType: '# of miles of stream with improved complexity', noaa: 'Stream Complexity (Miles)', ceiling: 8, decimals: 2 },
  { id: 78, key: 'screens', name: 'Screens installed or addressed', unit: 'screens', short: 'screens', metricTypeId: 1480, metricType: '# of screens addressed', noaa: 'Entrainment Screening (#)', ceiling: 6, decimals: 0 },
  { id: 10, key: 'access', name: 'Stream miles with improved access', unit: 'miles', short: 'mi', metricTypeId: 1441, metricType: '# of miles of habitat accessed to the next upstream barrier(s) or likely limit of habitable range', noaa: 'Habitat Access (Miles)', ceiling: 60, decimals: 2 },
  { id: 16, key: 'acreFeet', name: 'Acre-feet protected', unit: 'acre-feet/year', short: 'acre-ft/yr', metricTypeId: 1452, metricType: 'Amount of water secured in acre-feet/year', noaa: 'Flow Enhanced (Acre Feet)', ceiling: 6000, decimals: 1 },
  { id: 17, key: 'cfs', name: 'CFS protected', unit: 'cubic feet per second', short: 'cfs', metricTypeId: 1453, metricType: 'Flow of water returned to the stream in cubic-feet per second (cfs)', noaa: 'Flow Protected (Cfs)', ceiling: 40, decimals: 2 },
  { id: 83, key: 'riparian', name: 'Riparian acres improved', unit: 'acres', short: 'acres', metricTypeId: 1517, metricType: '# of acres of riparian non-wetland habitat treated', noaa: 'Riparian Habitat Improved (Acres)', ceiling: 250, decimals: 2 },
  { id: 84, key: 'acreFeetCum', name: 'Acre-feet protected (cumulative)', unit: 'acre-feet/year', short: 'acre-ft/yr', metricTypeId: 1452, metricType: 'Amount of water secured in acre-feet/year, every transaction still in effect', noaa: null, cumulative: true, ceiling: 9000, decimals: 1 },
  { id: 85, key: 'cfsCum', name: 'CFS protected (cumulative)', unit: 'cubic feet per second', short: 'cfs', metricTypeId: 1453, metricType: 'Flow of water returned to the stream in cfs, every transaction still in effect', noaa: null, cumulative: true, ceiling: 40, decimals: 2 },
];
export const measureById = (id) => MEASURES.find((m) => m.id === id);

/** The NOAA tab's column order (it differs from the measure order above; the cumulative measures have no NOAA column). */
export const NOAA_MEASURE_ORDER = [17, 16, 78, 10, 6, 83];

// ---------------------------------------------------------------------------
// ESU / MPG / population (real taxonomy)
// ---------------------------------------------------------------------------

const LF = {
  barriers: ['1.1: Habitat Quantity: Anthropogenic Barriers', '1.2: Habitat Quantity: Natural Barriers', '2.1: Injury and Mortality: Predation'],
  water: ['8.1: Water Quality: Temperature', '9.2: Water Quantity: Decreased Water Quantity', '9.3: Water Quantity: Altered Flow Timing'],
  complexity: ['1.3: Habitat Quantity: HQ-Competition', '3.3: Food: Altered Prey Species Composition and Diversity', '6.2: Channel Structure and Form: Instream Structural Complexity', '7.1: Sediment Conditions: Decreased Sediment Quantity'],
  riparian: ['1.3: Habitat Quantity: HQ-Competition', '3.1: Food: Altered Primary Productivity', '4.1: Riparian Condition: Riparian Vegetation', '4.2: Riparian Condition: LWD Recruitment'],
};

/**
 * MPGs in prod's chart order. `targets` and `planned` (2027–2030) are keyed
 * by measure id and come from prod's chart; Imnaha steelhead is not charted in
 * prod (no targets) but is still a NOAA report row.
 * Population `lat`/`lon` are rough centroids; worksites are placed in the
 * real population shapes (biop-population-geo.mjs).
 */
export const MPGS = [
  {
    key: 'uc-chinook-nc', esu: 'Salmon, Chinook (Upper Columbia River spring-run ESU)', short: 'UC spring chinook — North Cascades',
    name: 'Upper Columbia River spring chinook ESU - North Cascades', hal: 'natarajan',
    populations: [
      { name: 'Entiat River', lf: LF.complexity, lat: 47.8, lon: -120.4 },
      { name: 'Methow River', lf: [...LF.riparian, ...LF.water], lat: 48.36, lon: -120.12 },
      { name: 'Wenatchee River', lf: [...LF.riparian, ...LF.water], lat: 47.7, lon: -120.7 },
    ],
    targets: { 6: 8, 78: 5, 10: 5, 16: 5309, 17: 29, 83: 68 },
    planned: { 6: { 2027: 4.34, 2028: 7.12, 2029: 1.5 }, 78: {}, 10: { 2027: 30.06, 2028: 0.33, 2029: 0.2 }, 16: { 2028: 2500 }, 17: { 2028: 9.7 }, 83: { 2027: 180.82, 2028: 21.43, 2029: 40.3 } },
  },
  {
    key: 'uc-steelhead-nc', esu: 'Steelhead (Upper Columbia River DPS)', short: 'UC steelhead — North Cascades',
    name: 'Upper Columbia River steelhead DPS - North Cascades', hal: 'natarajan',
    populations: [
      { name: 'Entiat River', lf: LF.complexity, lat: 47.8, lon: -120.4 },
      { name: 'Methow River', lf: [...LF.riparian, ...LF.water], lat: 48.36, lon: -120.12 },
      { name: 'Okanogan River', lf: LF.riparian, lat: 48.4, lon: -119.55 },
      { name: 'Wenatchee River', lf: [...LF.riparian, ...LF.water], lat: 47.7, lon: -120.7 },
    ],
    targets: { 6: 9, 78: 10, 10: 35, 16: 8254, 17: 42, 83: 109 },
    planned: { 6: { 2027: 4.34, 2028: 8.32, 2029: 1.5 }, 78: {}, 10: { 2027: 30.06, 2028: 0.33, 2029: 0.2 }, 16: { 2028: 2500 }, 17: { 2028: 9.7 }, 83: { 2027: 181.82, 2028: 23.46, 2029: 83.3 } },
  },
  {
    key: 'sr-chinook-lower-snake', esu: 'Salmon, Chinook (Snake River spring/summer-run ESU)', short: 'SR spring/summer chinook — Lower Snake',
    name: 'Snake River spring/summer Chinook ESU - Lower Snake', hal: 'brooks',
    populations: [{ name: 'Tucannon River', lf: LF.riparian, lat: 46.3, lon: -117.7 }],
    targets: { 6: 10, 78: 0, 10: 3, 16: 0, 17: 0, 83: 156 },
    planned: { 6: { 2027: 0.5 }, 78: {}, 10: {}, 16: {}, 17: {}, 83: { 2027: 8.3, 2028: 10 } },
  },
  {
    key: 'sr-steelhead-lower-snake', esu: 'Steelhead (Snake River Basin DPS)', short: 'SR steelhead — Lower Snake',
    name: 'Snake River Steelhead DPS - Lower Snake', hal: 'brooks',
    populations: [
      { name: 'Asotin Creek', lf: LF.complexity, lat: 46.3, lon: -117.2 },
      { name: 'Tucannon River', lf: LF.riparian, lat: 46.3, lon: -117.7 },
    ],
    targets: { 6: 10, 78: 0, 10: 3, 16: 0, 17: 0, 83: 116 },
    planned: { 6: { 2027: 2.12 }, 78: {}, 10: {}, 16: {}, 17: {}, 83: { 2027: 58.3, 2028: 25 } },
  },
  {
    key: 'sr-steelhead-clearwater', esu: 'Steelhead (Snake River Basin DPS)', short: 'SR steelhead — Clearwater',
    name: 'Snake River Steelhead DPS - Clearwater', hal: 'brooks',
    populations: [
      { name: 'Clearwater River Lower Mainstem', lf: LF.barriers, lat: 46.45, lon: -116.5 },
      { name: 'Lochsa River', lf: LF.riparian, lat: 46.45, lon: -115.1 },
      { name: 'Lolo Creek', lf: LF.barriers, lat: 46.35, lon: -115.9 },
      { name: 'Selway River', lf: LF.barriers, lat: 46.0, lon: -115.4 },
      { name: 'South Fork Clearwater River', lf: LF.barriers, lat: 45.85, lon: -115.8 },
    ],
    targets: { 6: 6, 78: 0, 10: 17, 16: 0, 17: 0, 83: 419 },
    planned: { 6: { 2027: 2.49, 2028: 1.5, 2029: 14.5 }, 78: {}, 10: { 2027: 18.05, 2028: 8.06, 2029: 152.05 }, 16: {}, 17: {}, 83: { 2027: 201.72, 2028: 19.3, 2029: 398 } },
  },
  {
    key: 'sr-steelhead-grande-ronde', esu: 'Steelhead (Snake River Basin DPS)', short: 'SR steelhead — Grande Ronde',
    name: 'Snake River Steelhead DPS - Grande Ronde', hal: 'hale',
    populations: [
      { name: 'Grande Ronde River Lower Mainstem', lf: [], lat: 46.0, lon: -117.2 },
      { name: 'Grande Ronde River Upper Mainstem', lf: LF.barriers, lat: 45.3, lon: -118.1 },
      { name: 'Joseph Creek', lf: [], lat: 45.85, lon: -117.15 },
      { name: 'Wallowa River', lf: LF.water, lat: 45.5, lon: -117.4 },
    ],
    targets: { 6: 10, 78: 0, 10: 54, 16: 6893, 17: 79, 83: 356 },
    planned: { 6: { 2027: 3, 2028: 2.3 }, 78: { 2027: 4 }, 10: { 2027: 70.9 }, 16: {}, 17: {}, 83: { 2027: 244.6, 2028: 17.4, 2029: 2 } },
  },
  {
    key: 'sr-steelhead-salmon', esu: 'Steelhead (Snake River Basin DPS)', short: 'SR steelhead — Salmon',
    name: 'Snake River Steelhead DPS - Salmon', hal: 'reyes',
    populations: [
      { name: 'Chamberlain Creek', lf: [], lat: 45.45, lon: -115.2 },
      { name: 'East Fork Salmon River', lf: LF.water, lat: 44.15, lon: -114.35 },
      { name: 'Lemhi River', lf: [...LF.barriers, ...LF.water], lat: 44.9, lon: -113.6 },
      { name: 'Little Salmon River', lf: LF.riparian, lat: 45.2, lon: -116.3 },
      { name: 'Middle Fork Salmon River Lower Mainstem', lf: LF.barriers, lat: 45.0, lon: -114.7 },
      { name: 'Middle Fork Salmon River Upper Mainstem', lf: LF.water, lat: 44.6, lon: -115.1 },
      { name: 'North Fork Salmon River', lf: [], lat: 45.5, lon: -114.0 },
      { name: 'Pahsimeroi River', lf: [...LF.barriers, ...LF.water], lat: 44.55, lon: -113.95 },
      { name: 'Panther Creek', lf: LF.riparian, lat: 45.1, lon: -114.3 },
      { name: 'Salmon River Upper Mainstem', lf: [...LF.barriers, ...LF.water], lat: 44.05, lon: -114.75 },
      { name: 'Secesh River', lf: [], lat: 45.2, lon: -115.85 },
      { name: 'South Fork Salmon River', lf: LF.riparian, lat: 44.85, lon: -115.7 },
    ],
    targets: { 6: 6, 78: 25, 10: 30, 16: 6360, 17: 76, 83: 326 },
    planned: { 6: { 2027: 7.75, 2028: 1.4 }, 78: { 2027: 14 }, 10: { 2027: 9.7, 2028: 8.62, 2029: 11.96 }, 16: { 2027: 1902.2, 2028: 5200, 2029: 1902.2 }, 17: { 2027: 19.4, 2028: 12.5, 2029: 19.4 }, 83: { 2027: 108.63, 2028: 289.9, 2029: 5.56 } },
  },
  {
    key: 'sr-chinook-gr-imnaha', esu: 'Salmon, Chinook (Snake River spring/summer-run ESU)', short: 'SR spring/summer chinook — Grande Ronde/Imnaha',
    name: 'Snake River spring/summer Chinook ESU - Grande Ronde/Imnaha', hal: 'hale',
    populations: [
      { name: 'Catherine Creek', lf: [...LF.barriers, ...LF.water], lat: 45.2, lon: -117.8 },
      { name: 'Grande Ronde River Upper Mainstem', lf: LF.barriers, lat: 45.3, lon: -118.1 },
      { name: 'Imnaha River Mainstem', lf: [], lat: 45.35, lon: -116.85 },
      { name: 'Minam River', lf: [], lat: 45.4, lon: -117.65 },
      { name: 'Wallowa/Lostine Rivers', lf: LF.water, lat: 45.45, lon: -117.45 },
      { name: 'Wenaha River', lf: [], lat: 45.95, lon: -117.7 },
    ],
    targets: { 6: 8, 78: 0, 10: 49, 16: 6893, 17: 79, 83: 140 },
    planned: { 6: {}, 78: { 2027: 4 }, 10: { 2027: 59.9 }, 16: {}, 17: {}, 83: {} },
  },
  {
    key: 'sr-chinook-upper-salmon', esu: 'Salmon, Chinook (Snake River spring/summer-run ESU)', short: 'SR spring/summer chinook — Upper Salmon',
    name: 'Snake River spring/summer Chinook ESU - Upper Salmon', hal: 'reyes',
    populations: [
      { name: 'East Fork Salmon River', lf: LF.water, lat: 44.15, lon: -114.35 },
      { name: 'Lemhi River', lf: [...LF.barriers, ...LF.water], lat: 44.9, lon: -113.6 },
      { name: 'North Fork Salmon River', lf: [], lat: 45.5, lon: -114.0 },
      { name: 'Pahsimeroi River', lf: LF.riparian, lat: 44.55, lon: -113.95 },
      { name: 'Salmon River Lower Mainstem', lf: LF.barriers, lat: 45.3, lon: -114.4 },
      { name: 'Salmon River Upper Mainstem', lf: LF.water, lat: 44.05, lon: -114.75 },
      { name: 'Valley Creek', lf: LF.water, lat: 44.3, lon: -115.0 },
      { name: 'Yankee Fork', lf: LF.barriers, lat: 44.4, lon: -114.7 },
    ],
    targets: { 6: 6, 78: 24, 10: 16, 16: 9680, 17: 76, 83: 36 },
    planned: { 6: { 2027: 6.2, 2028: 1.4 }, 78: { 2027: 13 }, 10: { 2027: 7.6, 2028: 8.62 }, 16: { 2027: 1902.2, 2028: 5200, 2029: 1902.2 }, 17: { 2027: 19.4, 2028: 12.5, 2029: 19.4 }, 83: { 2027: 38.57, 2028: 289.9 } },
  },
  {
    key: 'sr-steelhead-imnaha', esu: 'Steelhead (Snake River Basin DPS)', short: 'SR steelhead — Imnaha',
    name: 'Snake River Steelhead DPS - Imnaha', hal: 'hale', uncharted: true,
    populations: [{ name: 'Imnaha River', lf: [], lat: 45.35, lon: -116.85 }],
    targets: {}, planned: {},
  },
];
export const mpgByKey = (key) => MPGS.find((m) => m.key === key);

/** Every MPG whose population list has this river: a WSE there counts toward each. */
const mpgsForPopulation = (pop) => MPGS.filter((m) => m.populations.some((p) => p.name === pop)).map((m) => m.key);

// ---------------------------------------------------------------------------
// Seeded random stream (mulberry32) — deterministic builds
// ---------------------------------------------------------------------------

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const R = rng(20261204);
const pick = (arr) => arr[Math.floor(R() * arr.length)];
const between = (lo, hi) => lo + R() * (hi - lo);
const round = (v, d) => Math.round(v * 10 ** d) / 10 ** d;

// ---------------------------------------------------------------------------
// Contracts (invented)
// ---------------------------------------------------------------------------

/**
 * Contract templates. `kind` decides which work elements and measures its WSEs
 * carry; `pops` are the populations its worksites fall in. `hal` is the
 * CONTRACT habitat area lead (the lens filters on this) — usually the MPG's HAL,
 * but a few differ on purpose, and three are unassigned, which is what the
 * real export looks like for most contracts today.
 */
const CONTRACT_TEMPLATES = [
  // Upper Columbia — Natarajan
  { org: 'Cascade Flow Trust', project: 'Upper Columbia Instream Flow Program', kind: 'water', pops: ['Methow River', 'Wenatchee River', 'Entiat River'], hal: 'natarajan', n: 8 },
  { org: 'Cascade Flow Trust', project: 'Upper Columbia Instream Flow Program', kind: 'water', pops: ['Methow River'], hal: 'natarajan', n: 4 },
  { org: 'North Cascades Habitat Partners', project: 'Upper Columbia Habitat Restoration', kind: 'complexity', pops: ['Methow River', 'Entiat River'], hal: 'natarajan', n: 6 },
  { org: 'North Cascades Habitat Partners', project: 'Upper Columbia Habitat Restoration', kind: 'riparian', pops: ['Wenatchee River', 'Methow River'], hal: 'natarajan', n: 6 },
  { org: 'Chelan Basin Conservation District', project: 'Upper Columbia Programmatic Habitat', kind: 'complexity', pops: ['Wenatchee River'], hal: 'natarajan', n: 5 },
  { org: 'Chelan Basin Conservation District', project: 'Upper Columbia Programmatic Habitat', kind: 'access', pops: ['Entiat River', 'Wenatchee River'], hal: null, n: 3 },
  { org: 'Okanogan Valley Restoration Council', project: 'Okanogan Riparian Recovery', kind: 'riparian', pops: ['Okanogan River'], hal: 'natarajan', n: 4 },
  { org: 'Upper Basin Land and Water Trust', project: 'Upper Columbia Land and Water Acquisition', kind: 'water', pops: ['Wenatchee River'], hal: 'natarajan', n: 3 },
  // Salmon basin — Reyes
  { org: 'Columbia Water Transactions Fund', project: 'Basinwide Water Transactions', kind: 'water', pops: ['Lemhi River', 'Pahsimeroi River'], hal: 'reyes', n: 7 },
  { org: 'Columbia Water Transactions Fund', project: 'Basinwide Water Transactions', kind: 'water', pops: ['Salmon River Upper Mainstem', 'East Fork Salmon River'], hal: 'reyes', n: 5 },
  { org: 'Lemhi Basin Conservation District', project: 'Lemhi Basin Habitat Restoration', kind: 'riparian', pops: ['Lemhi River'], hal: 'reyes', n: 6 },
  { org: 'Lemhi Basin Conservation District', project: 'Lemhi Basin Habitat Restoration', kind: 'complexity', pops: ['Lemhi River', 'Pahsimeroi River'], hal: 'reyes', n: 5 },
  { org: 'Salmon River Restoration Alliance', project: 'Upper Salmon Screens and Passage', kind: 'screens', pops: ['Lemhi River', 'Pahsimeroi River', 'East Fork Salmon River'], hal: 'reyes', n: 6 },
  { org: 'Salmon River Restoration Alliance', project: 'Upper Salmon Screens and Passage', kind: 'access', pops: ['Yankee Fork', 'Valley Creek'], hal: 'reyes', n: 3 },
  { org: 'Sawtooth Fisheries Cooperative', project: 'Upper Salmon Floodplain Reconnection', kind: 'complexity', pops: ['Salmon River Upper Mainstem', 'Yankee Fork'], hal: 'reyes', n: 4 },
  { org: 'Central Idaho Riparian Coalition', project: 'Salmon Basin Riparian Enhancement', kind: 'riparian', pops: ['Little Salmon River', 'Panther Creek', 'North Fork Salmon River'], hal: null, n: 4 },
  { org: 'Sawtooth Fisheries Cooperative', project: 'South Fork Salmon Habitat Actions', kind: 'complexity', pops: ['South Fork Salmon River'], hal: 'brooks', n: 3 },
  // Lower Snake and Clearwater — Brooks
  { org: 'Blue Mountain Fisheries Cooperative', project: 'Tucannon Watershed Restoration', kind: 'complexity', pops: ['Tucannon River'], hal: 'brooks', n: 5 },
  { org: 'Blue Mountain Fisheries Cooperative', project: 'Tucannon Watershed Restoration', kind: 'riparian', pops: ['Tucannon River', 'Asotin Creek'], hal: 'brooks', n: 4 },
  { org: 'Asotin Basin Habitat Group', project: 'Asotin Creek Intensively Monitored Restoration', kind: 'complexity', pops: ['Asotin Creek'], hal: 'brooks', n: 3 },
  { org: 'Clearwater Basin Restoration Group', project: 'Clearwater Passage Improvements', kind: 'access', pops: ['Lolo Creek', 'South Fork Clearwater River'], hal: 'brooks', n: 4 },
  { org: 'Clearwater Basin Restoration Group', project: 'Clearwater Riparian and Floodplain', kind: 'riparian', pops: ['South Fork Clearwater River', 'Lochsa River', 'Selway River'], hal: 'brooks', n: 5 },
  // Grande Ronde and Imnaha — Hale
  { org: 'Grande Ronde Watershed Partners', project: 'Grande Ronde Habitat Restoration', kind: 'complexity', pops: ['Grande Ronde River Upper Mainstem', 'Catherine Creek'], hal: 'hale', n: 6 },
  { org: 'Grande Ronde Watershed Partners', project: 'Grande Ronde Habitat Restoration', kind: 'access', pops: ['Catherine Creek', 'Grande Ronde River Upper Mainstem'], hal: 'hale', n: 3 },
  { org: 'Wallowa Resource Partners', project: 'Wallowa Instream Flow Restoration', kind: 'water', pops: ['Wallowa/Lostine Rivers', 'Wallowa River'], hal: 'hale', n: 4 },
  { org: 'Wallowa Resource Partners', project: 'Wallowa Riparian Enhancement', kind: 'riparian', pops: ['Wallowa River', 'Wallowa/Lostine Rivers', 'Minam River'], hal: null, n: 3 },
  { org: 'Hells Canyon Fish Habitat Trust', project: 'Imnaha Passage and Screens', kind: 'screens', pops: ['Imnaha River Mainstem', 'Imnaha River'], hal: 'hale', n: 2 },
  { org: 'Snake River Habitat Collaborative', project: 'Joseph Creek Riparian Recovery', kind: 'riparian', pops: ['Joseph Creek', 'Grande Ronde River Lower Mainstem'], hal: 'natarajan', n: 2 },
];

const KIND = {
  water: { we: 'Acquire Water Instream', measures: [16, 17, 84, 85], titles: ['Instream lease, irrigation season', 'Permanent water right acquisition', 'Split-season lease', 'Instream lease renewal', 'Source switch to groundwater'] },
  complexity: { we: 'Increase Aquatic and/or Floodplain Complexity', measures: [6], titles: ['Install large wood structures', 'Reconnect side channel', 'Place boulder clusters and wood', 'Floodplain grading and wood placement'] },
  riparian: { we: 'Plant Vegetation', measures: [83], titles: ['Plant riparian buffer', 'Riparian fencing and planting', 'Invasive removal and replanting', 'Floodplain revegetation'] },
  access: { we: 'Remove/Breach Fish Passage Barrier', measures: [10], titles: ['Replace undersized culvert', 'Remove push-up dam', 'Replace road crossing with bridge'] },
  screens: { we: 'Install Fish Passage Structure', measures: [78], titles: ['Install fish screen on diversion', 'Upgrade diversion screen', 'Consolidate diversions and screen'] },
};

const COMMENTS = {
  partial: [
    'Planting delayed by late snowpack; remaining acres scheduled for spring 2027.',
    'Lease covered part of the season; landowner resumed irrigation in August.',
    'Contractor unavailable; second phase moved to the 2027 work window.',
    'One structure lost in the spring freshet and will be rebuilt.',
  ],
  over: [
    'Actual reflects the final as-built survey, which measured a longer treated reach.',
    'Additional acres treated under the same mobilization.',
  ],
  ok: ['Completed as planned.', '', '', '', '', 'Final metric from as-built report.'],
};

// ---------------------------------------------------------------------------
// Build contracts and WSE metric rows
// ---------------------------------------------------------------------------

/** @typedef {{ key:string; number:string; title:string; org:string; projectNumber:string; projectTitle:string; cor:string; hal:string|null; mpgs:string[] }} Contract */

/** @type {Contract[]} */
export const CONTRACTS = [];

/**
 * @typedef {{
 *   id: string; metricId: string; wseId: number; wseTitle: string; workElement: string;
 *   contract: string; measureId: number; population: string; mpgs: string[];
 *   planned: number; actual: number|null; comment: string;
 *   completed: string; lat: number; lon: number;
 * }} MetricRow
 */

/** @type {MetricRow[]} */
export const METRIC_ROWS = [];

let wseSeq = 412000;
let contractSeq = 0;
const projectNumbers = new Map();

for (const t of CONTRACT_TEMPLATES) {
  contractSeq += 1;
  if (!projectNumbers.has(t.project)) {
    const y = 2003 + Math.floor(R() * 18);
    projectNumbers.set(t.project, `${y}-${String(100 + Math.floor(R() * 800)).padStart(3, '0')}-00`);
  }
  const mpgs = [...new Set(t.pops.flatMap(mpgsForPopulation))];
  const number = String(70000 + contractSeq * 977 + Math.floor(R() * 600));
  const contract = {
    key: `c${contractSeq}`,
    number: R() < 0.3 ? `${number} REL ${1 + Math.floor(R() * 40)}` : number,
    title: `${t.project} FY${String(REVIEW_FY).slice(2)}`,
    org: t.org,
    projectNumber: projectNumbers.get(t.project),
    projectTitle: t.project,
    cor: pick(CORS),
    hal: t.hal,
    mpgs,
  };
  CONTRACTS.push(contract);

  const k = KIND[t.kind];
  for (let i = 0; i < t.n; i++) {
    wseSeq += 1 + Math.floor(R() * 40);
    const population = pick(t.pops);
    const letter = String.fromCharCode(65 + (i % 26));
    const wseTitle = `${letter}: ${pick(k.titles)}, ${population.replace(/ Rivers| River| Creek/g, '')} reach ${1 + Math.floor(R() * 12)}`;
    const month = pick(['10/31', '12/15', '3/30', '6/30', '8/29', '9/30', '9/30', '9/30']);
    const year = Number(month.split('/')[0]) >= 10 ? REVIEW_FY - 1 : REVIEW_FY;
    // Inside the real population shape (two draws, as before, so nothing else shifts).
    const [lat, lon] = placeInPopulation(population, R(), R());

    // Water WSEs report acre-feet AND cfs from one transaction, so the two
    // values are tied (a season-long lease runs ~300 acre-feet per cfs).
    let af = 0;
    if (t.kind === 'water') af = round(Math.exp(between(Math.log(10), Math.log(520))), 1);

    for (const measureId of k.measures) {
      // A water transaction completed this year also starts counting toward
      // the cumulative measures, with the same values as its 16/17 rows.
      if (measureId === 84 || measureId === 85) {
        const base = METRIC_ROWS.find((r) => r.id === `${wseSeq}-${measureId - 68}`);
        if (base) METRIC_ROWS.push({ ...base, id: `${wseSeq}-${measureId}`, measureId, metricId: base.id });
        continue;
      }
      const m = measureById(measureId);
      let planned;
      if (measureId === 16) planned = af;
      else if (measureId === 17) planned = round(af / between(260, 340), 2);
      else if (measureId === 6) planned = round(between(0.2, 2.6), 2);
      else if (measureId === 83) planned = round(R() < 0.85 ? between(0.5, 40) : between(60, 160), 2);
      else if (measureId === 10) planned = round(R() < 0.8 ? between(0.4, 6) : between(10, 38), 2);
      else planned = R() < 0.8 ? 1 : 2;

      // Most actuals land on planned; the rest drift, fall short, overshoot,
      // or are blank — in roughly the real export's proportions.
      const roll = R();
      let actual = planned;
      let comment = pick(COMMENTS.ok);
      if (roll < 0.08) {
        actual = null;
        comment = '';
      } else if (roll < 0.13) {
        actual = round(planned * between(0.05, 0.45), m.decimals);
        comment = pick(COMMENTS.partial);
      } else if (roll < 0.16) {
        actual = round(planned * between(2.2, 3.5), m.decimals);
        comment = pick(COMMENTS.over);
      } else if (roll < 0.32) {
        actual = round(planned * between(0.9, 1.1), m.decimals);
      }
      METRIC_ROWS.push({
        id: `${wseSeq}-${measureId}`,
        metricId: `${wseSeq}-${measureId}`,
        wseId: wseSeq,
        wseTitle,
        workElement: k.we,
        contract: contract.key,
        measureId,
        population,
        mpgs: mpgsForPopulation(population),
        planned,
        actual,
        comment,
        completed: `${month}/${year}`,
        lat,
        lon,
      });
    }
  }
}

// Older water transactions still protecting water: they report again every
// year under the cumulative measures (84/85) only. In the real export they are
// most of the cumulative rows, completed anywhere from 2006 on. A quarter
// report less than they were acquired for (a lease that ran short this year),
// and a few have no actual yet. Own RNG, so the rows above don't shift.
{
  const C = rng(8485);
  const cpick = (a) => a[Math.floor(C() * a.length)];
  const LEGACY_TITLES = ['Permanent water right acquisition', 'Long-term instream lease', 'Conserved water transfer', 'Diversion reduction agreement'];
  let legacySeq = 150000;
  CONTRACT_TEMPLATES.forEach((t, ti) => {
    if (t.kind !== 'water') return;
    const contract = CONTRACTS[ti];
    for (let i = 0; i < Math.ceil(t.n * 0.8); i++) {
      legacySeq += 400 + Math.floor(C() * 9000);
      const population = cpick(t.pops);
      const acquired = 2006 + Math.floor(C() * 19);
      const af = round(Math.exp(Math.log(15) + C() * (Math.log(3200) - Math.log(15))), 1);
      const cfs = round(af / (260 + C() * 80), 2);
      const roll = C();
      const short = roll < 0.25 ? 0.3 + C() * 0.6 : 1;
      const blank = roll > 0.95;
      const title = `${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(65 + ((i * 7 + ti) % 26))}: ${cpick(LEGACY_TITLES)}, ${population.replace(/ Rivers| River| Creek/g, '')} (${acquired})`;
      const [lat, lon] = placeInPopulation(population, C(), C());
      const comment = blank ? '' : short < 1 ? 'Water user exercised part of the right this season; the rest is protected again next year.' : '';
      for (const [measureId, planned] of [[84, af], [85, cfs]]) {
        METRIC_ROWS.push({
          id: `${legacySeq}-${measureId}`,
          metricId: `${legacySeq}-${measureId}`,
          wseId: legacySeq,
          wseTitle: title,
          workElement: 'Acquire Water Instream',
          contract: contract.key,
          measureId,
          population,
          mpgs: mpgsForPopulation(population),
          planned,
          actual: blank ? null : short < 1 ? round(planned * short, measureById(measureId).decimals) : planned,
          comment,
          completed: `9/30/${acquired}`,
          lat,
          lon,
        });
      }
    }
  });
}

// Three entry slips the expected-range check is there to catch, placed on
// specific rows so the demo always has them: a cfs value entered as
// acre-feet, a riparian acreage with a dropped decimal point, and an access
// mileage with an extra digit.
{
  const slip = (measureId, nth, mutate) => {
    const row = METRIC_ROWS.filter((r) => r.measureId === measureId && r.actual !== null)[nth];
    if (row) mutate(row);
  };
  slip(17, 3, (r) => { r.actual = round(r.planned * 300, 1); r.comment = ''; });
  slip(83, 5, (r) => { r.planned = 24.6; r.actual = 2460; r.comment = 'Completed as planned.'; });
  slip(10, 2, (r) => { r.planned = 3.1; r.actual = 310; r.comment = ''; });
  // A cumulative row reports the same metric as its annual twin; keep them equal.
  for (const r of METRIC_ROWS) {
    if (r.metricId === r.id) continue;
    const base = METRIC_ROWS.find((b) => b.id === r.metricId);
    if (base) Object.assign(r, { planned: base.planned, actual: base.actual, comment: base.comment });
  }
  for (const r of METRIC_ROWS) r.fy = REVIEW_FY;
}

// FY2025, for its final. Same contracts and populations a year earlier, on
// their own RNG so FY2026 above doesn't shift. Most rows went into last
// year's draft as they stand now; the rest are what a year of follow-up
// changes: an actual that was blank in the draft and has since come in, a
// value corrected after the draft, a WSE that completed too late to be in
// it, and a few actuals still missing.
{
  const F = rng(2025);
  const fbetween = (lo, hi) => lo + F() * (hi - lo);
  const fpick = (a) => a[Math.floor(F() * a.length)];
  const fy26 = METRIC_ROWS.filter((r) => r.fy === REVIEW_FY);
  const wses = [...new Set(fy26.map((r) => r.wseId))];
  let seq = 395000;
  const rows25 = [];
  for (const wseId of wses) {
    const group = fy26.filter((r) => r.wseId === wseId);
    const first = group[0];
    const legacy = first.wseId < 395000;
    if (legacy) {
      // A water right acquired before FY2025 reported under the cumulative measures then too.
      if (Number(first.completed.split('/')[2]) > 2024) continue;
    } else if (F() < 0.2) continue;
    seq += 1 + Math.floor(F() * 30);
    const newId = legacy ? wseId : seq;
    const scale = legacy ? 1 : fbetween(0.6, 1.4);
    const lateWse = !legacy && F() < 0.07;
    const [mo, d, y] = first.completed.split('/');
    const completed = legacy ? first.completed : lateWse ? `11/${d}/${REVIEW_FY - 1}` : `${mo}/${d}/${Number(y) - 1}`;
    const byMetric = new Map();
    for (const r of group) {
      const m = measureById(r.measureId);
      const twinOf = r.metricId !== r.id ? byMetric.get(r.metricId) : null;
      let row;
      if (twinOf) {
        row = { ...twinOf, id: `${newId}-${r.measureId}-25`, measureId: r.measureId, metricId: twinOf.id };
      } else {
        const planned = round(r.planned * scale, m.decimals) || r.planned;
        const roll = F();
        let actual = roll < 0.7 ? planned : roll < 0.86 ? round(planned * fbetween(0.85, 1.15), m.decimals) : roll < 0.93 ? round(planned * fbetween(0.3, 0.7), m.decimals) : planned;
        let draft = { planned, actual };
        let comment = actual === planned ? fpick(COMMENTS.ok) : '';
        if (lateWse) {
          draft = null;
          comment = 'WSE marked complete after the draft report went out.';
        } else {
          const change = F();
          if (change < 0.09) { draft = { planned, actual: null }; comment = 'Final metric entered after the draft report.'; }
          else if (change < 0.13) { draft = { planned, actual: round(actual * fbetween(0.4, 0.8), m.decimals) }; comment = 'Corrected after the draft: the as-built survey replaced the field estimate.'; }
          else if (change < 0.16) { actual = null; draft = { planned, actual: null }; comment = ''; }
        }
        row = {
          ...r,
          id: `${newId}-${r.measureId}-25`,
          metricId: `${newId}-${r.measureId}-25`,
          wseId: newId,
          wseTitle: legacy ? r.wseTitle : r.wseTitle.replace(/^[A-Z]+:/, (l) => `${String.fromCharCode(((l.charCodeAt(0) - 65 + 7) % 26) + 65)}:`),
          planned,
          actual,
          comment,
          completed,
          draft,
        };
      }
      row.fy = REVIEW_FY - 1;
      byMetric.set(r.id, row);
      rows25.push(row);
    }
  }
  METRIC_ROWS.push(...rows25);
}

export const contractByKey = (key) => CONTRACTS.find((c) => c.key === key);

// ---------------------------------------------------------------------------
// Review state the demo opens with (later changes live in localStorage)
// ---------------------------------------------------------------------------

/**
 * Some review work is already done when the demo opens: about two-thirds of
 * Natarajan's and Brooks's clean rows are confirmed, a few rows are flagged
 * for follow-up, and Brooks has signed off Lower Snake chinook.
 * Sign-off is per HAL per MPG: a HAL signs off the part of an MPG their
 * contracts cover.
 */
export const SEED_STATE = (() => {
  const status = {};
  const S = rng(77);
  // FY2025: every row NOAA got in the draft unchanged was confirmed last
  // year, so the final's review is only what changed since.
  for (const r of METRIC_ROWS) {
    if (r.fy === REVIEW_FY) continue;
    const c = contractByKey(r.contract);
    if (!changedSinceDraft(r) && r.actual !== null) {
      status[r.id] = { status: 'confirmed', by: c.hal ? halName(c.hal) : COORDINATOR.name };
    }
  }
  for (const r of METRIC_ROWS) {
    if (r.fy !== REVIEW_FY) continue;
    const c = contractByKey(r.contract);
    const clean = r.actual !== null && r.planned > 0 && r.actual / r.planned >= 0.5 && r.actual / r.planned <= 2;
    if (c.hal === 'brooks' && clean && S() < 0.9) status[r.id] = { status: 'confirmed', by: 'Elena Brooks' };
    else if (c.hal === 'natarajan' && clean && S() < 0.65) status[r.id] = { status: 'confirmed', by: 'Priya Natarajan' };
    else if (c.hal === 'reyes' && clean && S() < 0.2) status[r.id] = { status: 'confirmed', by: 'Tomás Reyes' };
  }
  // Brooks finished Lower Snake chinook: every row of hers there is confirmed.
  for (const r of METRIC_ROWS) {
    const c = contractByKey(r.contract);
    if (r.fy === REVIEW_FY && c.hal === 'brooks' && r.mpgs.includes('sr-chinook-lower-snake')) {
      status[r.id] = { status: 'confirmed', by: 'Elena Brooks' };
    }
  }
  const followUp = METRIC_ROWS.filter((r) => r.fy === REVIEW_FY && r.actual === null && contractByKey(r.contract).hal === 'natarajan').slice(0, 2);
  for (const r of followUp) status[r.id] = { status: 'follow-up', by: 'Priya Natarajan', note: 'Asked the COR whether this lease went ahead.' };
  return {
    status,
    edits: {},
    hal: {},
    /** Keyed `fy|hal|mpg`: a HAL signs off their share of an MPG, once per report. */
    signoffs: { '2026|brooks|sr-chinook-lower-snake': { by: 'Elena Brooks', at: 'Dec 2, 2026' } },
    nearby: {},
    /** Keyed by fy: the generated, frozen NOAA submission. */
    noaaLocked: {},
  };
})();

// ---------------------------------------------------------------------------
// Nearby work — WSEs left out because their first worksite is outside every
// BiOp population boundary, but close enough that they may belong
// ---------------------------------------------------------------------------

/**
 * The report only counts a WSE when its FIRST worksite falls inside a BiOp
 * population's shape. These are WSEs completed in the review year with BiOp
 * measures whose first worksite is outside, within 15 km of a boundary.
 * `insideSites` is how many of the WSE's other worksites ARE inside: when it is
 * more than zero, reordering the worksites is usually the whole fix.
 */
export const NEARBY_WORK = (() => {
  const N = rng(4242);
  const candidates = [
    { pop: 'Lemhi River', kind: 'riparian', why: 'downstream of the boundary, on the mainstem' },
    { pop: 'Lemhi River', kind: 'water', why: 'diversion point is outside; the reach it waters is inside' },
    { pop: 'Methow River', kind: 'complexity', why: 'upstream of the boundary on a headwater tributary' },
    { pop: 'Methow River', kind: 'water', why: 'diversion point is outside; the reach it waters is inside' },
    { pop: 'Wenatchee River', kind: 'riparian', why: 'worksite placed at the landowner’s address, not the stream' },
    { pop: 'Tucannon River', kind: 'complexity', why: 'downstream of the boundary' },
    { pop: 'Catherine Creek', kind: 'access', why: 'culvert sits on a tributary just outside the shape' },
    { pop: 'Grande Ronde River Upper Mainstem', kind: 'riparian', why: 'upstream of the boundary' },
    { pop: 'Pahsimeroi River', kind: 'screens', why: 'diversion headgate is outside; the screened ditch returns inside' },
    { pop: 'Salmon River Upper Mainstem', kind: 'water', why: 'diversion point is outside; the reach it waters is inside' },
    { pop: 'Lolo Creek', kind: 'access', why: 'road crossing just outside the shape' },
    { pop: 'Wallowa/Lostine Rivers', kind: 'water', why: 'worksite placed at the irrigation district office' },
    { pop: 'Okanogan River', kind: 'riparian', why: 'downstream of the boundary' },
    { pop: 'Asotin Creek', kind: 'complexity', why: 'upstream of the boundary on a headwater tributary' },
    { pop: 'South Fork Clearwater River', kind: 'riparian', why: 'worksite on the ridge road used for access' },
    { pop: 'East Fork Salmon River', kind: 'screens', why: 'diversion headgate is outside; the screened ditch returns inside' },
    { pop: 'Entiat River', kind: 'complexity', why: 'downstream of the boundary' },
    { pop: 'Little Salmon River', kind: 'riparian', why: 'downstream of the boundary' },
  ];
  return candidates.map((c, i) => {
    const contract = CONTRACTS.find((k) => k.mpgs.some((m) => mpgsForPopulation(c.pop).includes(m)) && CONTRACT_TEMPLATES[Number(k.key.slice(1)) - 1].kind === c.kind)
      ?? CONTRACTS.find((k) => k.mpgs.some((m) => mpgsForPopulation(c.pop).includes(m)));
    const k = KIND[c.kind];
    const distanceKm = round(c.why.includes('address') || c.why.includes('office') || c.why.includes('ridge') ? 4 + N() * 9 : 0.2 + N() * 4.5, 1);
    const totalSites = 1 + Math.floor(N() * 4);
    const insideSites = c.why.includes('inside') ? Math.max(1, totalSites - 1) : N() < 0.3 ? 1 : 0;
    const af = round(40 + N() * 900, 1);
    const metrics = k.measures.map((measureId) => {
      const v = measureId === 16 ? af
        : measureId === 17 ? round(af / 300, 2)
        : measureId === 6 ? round(0.3 + N() * 1.8, 2)
        : measureId === 83 ? round(1 + N() * 30, 2)
        : measureId === 10 ? round(0.5 + N() * 8, 2)
        : 1;
      return { measureId, planned: v, actual: N() < 0.85 ? v : round(v * 0.6, 2) };
    });
    // Water work also counts toward the cumulative measures, at the same values.
    for (const base of metrics.filter((x) => x.measureId === 16 || x.measureId === 17)) {
      metrics.push({ ...base, measureId: base.measureId + 68 });
    }
    // Just outside the real population shape, inside no other; the distance
    // reported is the one measured from the shape.
    const [lat, lon, km] = placeOutsidePopulation(c.pop, insideSites > 0 ? Math.min(distanceKm, 2.5) : distanceKm, N(), N());
    return {
      id: `n${i + 1}`,
      wseId: 431000 + i * 37,
      wseTitle: `${String.fromCharCode(65 + (i % 26))}: ${pick(k.titles)}, near ${c.pop.replace(/ Rivers| River| Creek/g, '')}`,
      workElement: k.we,
      contract: contract.key,
      nearestPopulation: c.pop,
      mpgs: mpgsForPopulation(c.pop),
      distanceKm: km,
      why: c.why,
      totalSites: Math.max(totalSites, insideSites + 1),
      insideSites,
      metrics,
      lat,
      lon,
    };
  });
})();

/** What a reviewer can decide about a nearby WSE. */
export const NEARBY_DISPOSITIONS = [
  { key: 'open', label: 'Not reviewed' },
  { key: 'move-site', label: 'Fix worksite order' },
  { key: 'include', label: 'Count it (coordinator exception)' },
  { key: 'exclude', label: 'Does not count' },
];

// ---------------------------------------------------------------------------
// Pure helpers — shared by the server render and every client script
// ---------------------------------------------------------------------------

/** Row with the reviewer's corrections applied. */
/**
 * A row's measure, metric and WSE are one reported value; `metricId` names it.
 * A water transaction completed this year reports the SAME metric under 16
 * and 84 (and under 17 and 85), so its cumulative row shares the metricId of
 * its annual row, and a correction to either one moves both.
 */
export function applyState(row, state) {
  const e = state.edits[row.metricId];
  const s = state.status[row.id];
  const c = contractByKey(row.contract);
  const hal = row.contract in (state.hal ?? {}) ? state.hal[row.contract] : c.hal;
  return {
    ...row,
    planned: e && 'planned' in e ? e.planned : row.planned,
    actual: e && 'actual' in e ? e.actual : row.actual,
    original: { planned: row.planned, actual: row.actual },
    edited: !!e,
    editedBy: e?.by,
    status: s?.status ?? 'unreviewed',
    statusBy: s?.by,
    note: s?.note ?? '',
    hal,
    contractNumber: c.number,
    contractTitle: c.title.replace(/FY\d\d$/, `FY${String(row.fy).slice(2)}`),
    org: c.org,
    cor: c.cor,
    projectNumber: c.projectNumber,
    projectTitle: c.projectTitle,
  };
}

/** The checks a row can trip. A row may trip more than one. */
export function flagsFor(row) {
  const m = measureById(row.measureId);
  const flags = [];
  if (row.actual === null || row.actual === undefined || row.actual === '') flags.push('missing');
  else {
    if (row.actual > m.ceiling) flags.push('range');
    if (row.planned > 0 && (row.actual / row.planned < 0.5 || row.actual / row.planned > 2)) flags.push('variance');
  }
  if (changedSinceDraft(row)) flags.push('changed');
  return flags;
}

/** A final-year row whose values differ from what NOAA got in the draft, or that wasn't in it. */
export function changedSinceDraft(row) {
  if (row.draft === undefined) return false;
  if (row.draft === null) return true;
  return row.draft.planned !== row.planned || (row.draft.actual ?? null) !== (row.actual ?? null);
}

export const FLAG_LABELS = {
  missing: 'Missing actual',
  variance: 'Far from planned',
  range: 'Outside expected range',
  changed: 'Changed since draft',
};

export const STATUS_LABELS = {
  unreviewed: 'Not reviewed',
  confirmed: 'Confirmed',
  'follow-up': 'Needs follow-up',
};

/** Rows in scope for a lens: `all` is everything; a HAL key is that HAL's contracts. */
export function inScope(row, lens) {
  return lens === 'all' || row.hal === lens;
}

/** Planned and actual per MPG per measure for a set of rows (rows count in every MPG they map to). */
export function rollup(rows) {
  const out = {};
  for (const mpg of MPGS) {
    out[mpg.key] = {};
    for (const m of MEASURES) out[mpg.key][m.id] = { planned: 0, actual: 0, rows: 0 };
  }
  for (const r of rows) {
    for (const k of r.mpgs) {
      const cell = out[k][r.measureId];
      cell.planned += r.planned || 0;
      cell.actual += r.actual || 0;
      cell.rows += 1;
    }
  }
  return out;
}

/**
 * One NOAA-format line per project per population, plus a line for every
 * population with nothing that year — the NOAA tab lists every population.
 * Values are ACTUALS only.
 */
export function noaaRows(rows) {
  const lines = [];
  for (const mpg of MPGS) {
    for (const pop of mpg.populations) {
      const here = rows.filter((r) => r.population === pop.name && r.mpgs.includes(mpg.key));
      const byProject = new Map();
      for (const r of here) {
        const key = r.projectTitle;
        if (!byProject.has(key)) byProject.set(key, []);
        byProject.get(key).push(r);
      }
      if (byProject.size === 0) {
        lines.push({ esu: mpg.esu, mpg: mpg.name, population: pop.name, limitingFactors: pop.lf.join('; '), projectTitle: '', workElements: '', org: '', latLon: '', agreements: '', ...Object.fromEntries(NOAA_MEASURE_ORDER.map((id) => [`m${id}`, 0])) });
        continue;
      }
      for (const [projectTitle, list] of byProject) {
        const sums = Object.fromEntries(NOAA_MEASURE_ORDER.map((id) => [`m${id}`, round(list.filter((r) => r.measureId === id).reduce((a, r) => a + (r.actual || 0), 0), 2)]));
        lines.push({
          esu: mpg.esu,
          mpg: mpg.name,
          population: pop.name,
          limitingFactors: pop.lf.join('; '),
          projectTitle,
          workElements: [...new Set(list.map((r) => r.workElement))].join('; '),
          org: [...new Set(list.map((r) => r.org))].join('; '),
          latLon: [...new Set(list.map((r) => `${r.lat}, ${r.lon}`))].slice(0, 4).join('; '),
          agreements: [...new Set(list.map((r) => r.contractNumber))].join(', '),
          ...sums,
        });
      }
    }
  }
  return lines;
}

export const NOAA_COLUMNS = [
  { key: 'esu', label: 'Evolutionarily Significant Unit' },
  { key: 'mpg', label: 'Major Population Group Name' },
  { key: 'population', label: 'Population' },
  { key: 'limitingFactors', label: 'Limiting Factors List' },
  { key: 'projectTitle', label: 'Project Title' },
  { key: 'workElements', label: 'Work Element' },
  { key: 'org', label: 'Proponent Organization' },
  { key: 'latLon', label: 'Latitude, Longitude' },
  { key: 'agreements', label: 'Agreement Numbers' },
  ...NOAA_MEASURE_ORDER.map((id) => ({ key: `m${id}`, label: measureById(id).noaa, numeric: true })),
];
