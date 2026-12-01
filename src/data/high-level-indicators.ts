// High level indicators: CBFish's /HighLevelIndicator.mvc/Index page, one
// indicator at a time, as a yearly series of actual (reported) and planned
// values by fiscal year. Behind the "View … data" link on the homepage results.
//
// Values are copied from CBFish production screenshots (High Level
// Indicators, late Nov 2026, "Planned/In-Progress for Active years only").
// Each indicator's yearly actuals sum to its "Total Actual Value" there, so
// the transcription checks; where chart labels overlapped, the comment on that
// indicator says which years are best readings. The live page's "Download raw"
// CSV is the source to switch to once this is wired to data.

export interface IndicatorYear {
  fy: number;
  /** Reported value for the year. Absent for a planned-only year. */
  actual?: number;
  /** Planned / in-progress value for the year. */
  planned?: number;
}

export interface Indicator {
  id: string;
  /** Picker group: Land, Habitat or Water. */
  group: 'Land' | 'Habitat' | 'Water';
  /** CBFish's indicator name, sentence case. */
  name: string;
  /** What the number counts, as CBFish describes it. */
  description: string;
  unit: string;
  measures: number[];
  workElements: number[];
  /** CBFish's "Total Actual Value"; equals the sum of `actual`. */
  totalActual: number;
  years: IndicatorYear[];
}

/** The current fiscal year (FY27 began 1 October 2026): its figures are in
    progress or planned. The year before is preliminary, still taking
    post-year submissions. */
export const CURRENT_FY = 2027;

export const INDICATORS: Indicator[] = [
  {
    id: 'land-acres',
    group: 'Land',
    name: 'Land acres',
    description: 'Acres protected by purchase, fencing or lease.',
    unit: 'acres',
    measures: [19, 74],
    workElements: [5, 40, 92],
    totalActual: 1529183.64,
    years: [
      { fy: 2005, actual: 134273 },
      { fy: 2006, actual: 161130.9 },
      { fy: 2007, actual: 130197.6 },
      { fy: 2008, actual: 121379.2 },
      { fy: 2009, actual: 106808.1 },
      { fy: 2010, actual: 57763.69 },
      { fy: 2011, actual: 33254.45 },
      { fy: 2012, actual: 58885.59 },
      { fy: 2013, actual: 57335.99 },
      { fy: 2014, actual: 28968.14 },
      { fy: 2015, actual: 57997.54 },
      { fy: 2016, actual: 64905.9 },
      { fy: 2017, actual: 25156.03 },
      { fy: 2018, actual: 71281.05 },
      { fy: 2019, actual: 89716.76 },
      { fy: 2020, actual: 36394.16 },
      { fy: 2021, actual: 54782.15 },
      { fy: 2022, actual: 47696.22 },
      { fy: 2023, actual: 53888.58 },
      { fy: 2024, actual: 51923.13 },
      { fy: 2025, actual: 44326.48 },
      { fy: 2026, actual: 41022.07 },
      { fy: 2027, actual: 96.91, planned: 75004.9 },
    ],
  },
  {
    id: 'land-miles',
    group: 'Land',
    name: 'Land miles',
    description: 'Riparian miles protected due to land purchase or lease.',
    unit: 'miles',
    measures: [18],
    workElements: [5, 92],
    totalActual: 2132.96,
    years: [
      { fy: 2005, actual: 65.5 },
      { fy: 2006, actual: 146.36 },
      { fy: 2007, actual: 174.81 },
      { fy: 2008, actual: 198.29 },
      { fy: 2009, actual: 131.82 },
      { fy: 2010, actual: 97.47 },
      { fy: 2011, actual: 101.85 },
      { fy: 2012, actual: 73.42 },
      { fy: 2013, actual: 149.3 },
      { fy: 2014, actual: 50.16 },
      { fy: 2015, actual: 58.15 },
      { fy: 2016, actual: 140.51 },
      { fy: 2017, actual: 33.12 },
      { fy: 2018, actual: 172.1 },
      { fy: 2019, actual: 60.71 },
      { fy: 2020, actual: 77.25 },
      { fy: 2021, actual: 75.79 },
      { fy: 2022, actual: 55.81 },
      { fy: 2023, actual: 58.6 },
      { fy: 2024, actual: 120.46 },
      { fy: 2025, actual: 60.17 },
      { fy: 2026, actual: 31.31 },
      { fy: 2027, planned: 117.1 },
    ],
  },
  {
    // FY06, FY10, FY11, FY20, FY21, FY24 and FY25 overlap on the CBFish chart; these readings sum exactly to the total.
    id: 'habitat-acres',
    group: 'Habitat',
    name: 'Habitat acres',
    description: 'Acres improved by various means via channel work, controlled burns, planting, removing invasives, restoring wetlands and floodplains, controlling erosion, no-till farming, etc.',
    unit: 'acres',
    measures: [2, 71, 72],
    workElements: [30, 31, 47, 48, 52, 53, 55, 180, 181, 197, 198, 199],
    totalActual: 939277.06,
    years: [
      { fy: 2005, actual: 9360.7 },
      { fy: 2006, actual: 25622.51 },
      { fy: 2007, actual: 27014.8 },
      { fy: 2008, actual: 20190.9 },
      { fy: 2009, actual: 22789.8 },
      { fy: 2010, actual: 34848.85 },
      { fy: 2011, actual: 34932.04 },
      { fy: 2012, actual: 44508.15 },
      { fy: 2013, actual: 46802.68 },
      { fy: 2014, actual: 56796.01 },
      { fy: 2015, actual: 84251.08 },
      { fy: 2016, actual: 63945.56 },
      { fy: 2017, actual: 61273.21 },
      { fy: 2018, actual: 73038.9 },
      { fy: 2019, actual: 64800.65 },
      { fy: 2020, actual: 47304.69 },
      { fy: 2021, actual: 48578.58 },
      { fy: 2022, actual: 43537.24 },
      { fy: 2023, actual: 47539.6 },
      { fy: 2024, actual: 27361.01 },
      { fy: 2025, actual: 27587.21 },
      { fy: 2026, actual: 26710.89 },
      { fy: 2027, actual: 482, planned: 31861.1 },
    ],
  },
  {
    id: 'habitat-miles',
    group: 'Habitat',
    name: 'Habitat miles',
    description: 'Miles of channels added, instream complexity improved, fenced, planted, noxious/invasive weeds removed.',
    unit: 'miles',
    measures: [1, 6, 54, 73],
    workElements: [29, 30, 40, 44, 47, 53, 197, 198, 199],
    totalActual: 12529.62,
    years: [
      { fy: 2005, actual: 51.64 },
      { fy: 2006, actual: 206.78 },
      { fy: 2007, actual: 335.05 },
      { fy: 2008, actual: 208.13 },
      { fy: 2009, actual: 274.51 },
      { fy: 2010, actual: 322.95 },
      { fy: 2011, actual: 582.24 },
      { fy: 2012, actual: 596.73 },
      { fy: 2013, actual: 476.43 },
      { fy: 2014, actual: 548.82 },
      { fy: 2015, actual: 913.16 },
      { fy: 2016, actual: 1141.98 },
      { fy: 2017, actual: 931.38 },
      { fy: 2018, actual: 862.05 },
      { fy: 2019, actual: 756.62 },
      { fy: 2020, actual: 703.31 },
      { fy: 2021, actual: 900.17 },
      { fy: 2022, actual: 704.77 },
      { fy: 2023, actual: 732.18 },
      { fy: 2024, actual: 378.88 },
      { fy: 2025, actual: 528.78 },
      { fy: 2026, actual: 368.19 },
      { fy: 2027, actual: 4.87, planned: 590.15 },
    ],
  },
  {
    id: 'passage-barriers',
    group: 'Habitat',
    name: 'Passage barriers',
    description: 'Miles of habitat accessed due to instream passage improvements via removing diversions, dams, mine tailings, and installing fish passage structures.',
    unit: 'miles',
    measures: [10],
    workElements: [52, 84, 85, 180, 184],
    totalActual: 5614.27,
    years: [
      { fy: 2005, actual: 65.1 },
      { fy: 2006, actual: 254.75 },
      { fy: 2007, actual: 258.7 },
      { fy: 2008, actual: 286.4 },
      { fy: 2009, actual: 220.94 },
      { fy: 2010, actual: 468.95 },
      { fy: 2011, actual: 220.47 },
      { fy: 2012, actual: 677.69 },
      { fy: 2013, actual: 252.23 },
      { fy: 2014, actual: 449.84 },
      { fy: 2015, actual: 524.78 },
      { fy: 2016, actual: 286.55 },
      { fy: 2017, actual: 156 },
      { fy: 2018, actual: 222.63 },
      { fy: 2019, actual: 315.32 },
      { fy: 2020, actual: 134.77 },
      { fy: 2021, actual: 134.49 },
      { fy: 2022, actual: 238.5 },
      { fy: 2023, actual: 93.73 },
      { fy: 2024, actual: 44.13 },
      { fy: 2025, actual: 140.83 },
      { fy: 2026, actual: 167.47 },
      { fy: 2027, planned: 211.72 },
    ],
  },
  {
    // FY16, FY17, FY19, FY21 and FY22 overlap on the CBFish chart; these readings sum exactly to the total.
    id: 'water-acre-feet',
    group: 'Water',
    name: 'Water acre-feet',
    description: 'Acre-feet improved due to protection and conservation via acquiring land and water, installing wells, pipelines, sprinklers, etc.',
    unit: 'acre-feet',
    measures: [55],
    workElements: [5, 82, 92, 149, 150, 151, 164, 203],
    totalActual: 997239.5,
    years: [
      { fy: 2005, actual: 49819.2 },
      { fy: 2006, actual: 67749 },
      { fy: 2007, actual: 52368.4 },
      { fy: 2008, actual: 49242.2 },
      { fy: 2009, actual: 28500.7 },
      { fy: 2010, actual: 38226.7 },
      { fy: 2011, actual: 72098.8 },
      { fy: 2012, actual: 41324.6 },
      { fy: 2013, actual: 90077.7 },
      { fy: 2014, actual: 45819.3 },
      { fy: 2015, actual: 89067.1 },
      { fy: 2016, actual: 41957.1 },
      { fy: 2017, actual: 42789.7 },
      { fy: 2018, actual: 40832.7 },
      { fy: 2019, actual: 43971.3 },
      { fy: 2020, actual: 42793.1 },
      { fy: 2021, actual: 29680 },
      { fy: 2022, actual: 29195.3 },
      { fy: 2023, actual: 33376.6 },
      { fy: 2024, actual: 44209.6 },
      { fy: 2025, actual: 20470.6 },
      { fy: 2026, actual: 3669.8 },
      { fy: 2027, planned: 1902.2 },
    ],
  },
  {
    id: 'water-miles',
    group: 'Water',
    name: 'Water miles',
    description: 'Miles improved due to protection and conservation via acquiring land and water, installing wells, pipelines, sprinklers, etc.',
    unit: 'miles',
    measures: [20],
    workElements: [82, 149, 150, 151, 164, 203],
    totalActual: 11875.71,
    years: [
      { fy: 2005, actual: 378.7 },
      { fy: 2006, actual: 606.5 },
      { fy: 2007, actual: 416.9 },
      { fy: 2008, actual: 781.2 },
      { fy: 2009, actual: 634.61 },
      { fy: 2010, actual: 436.5 },
      { fy: 2011, actual: 651.6 },
      { fy: 2012, actual: 690.3 },
      { fy: 2013, actual: 909.2 },
      { fy: 2014, actual: 557.5 },
      { fy: 2015, actual: 368.4 },
      { fy: 2016, actual: 458.2 },
      { fy: 2017, actual: 516.1 },
      { fy: 2018, actual: 473.4 },
      { fy: 2019, actual: 764.4 },
      { fy: 2020, actual: 794.5 },
      { fy: 2021, actual: 609.4 },
      { fy: 2022, actual: 433.8 },
      { fy: 2023, actual: 439.2 },
      { fy: 2024, actual: 544.8 },
      { fy: 2025, actual: 387.4 },
      { fy: 2026, actual: 23.1 },
      { fy: 2027, planned: 24.7 },
    ],
  },
  {
    id: 'screens',
    group: 'Water',
    name: 'Screens',
    description: 'Acre-feet per year of water protected due to installing fish screens.',
    unit: 'acre-feet/year',
    measures: [12],
    workElements: [69],
    totalActual: 311601.91,
    years: [
      { fy: 2005, actual: 389.56 },
      { fy: 2006, actual: 5955.35 },
      { fy: 2007, actual: 341.1 },
      { fy: 2008, actual: 1200.6 },
      { fy: 2009, actual: 66543.7 },
      { fy: 2010, actual: 24207.2 },
      { fy: 2011, actual: 26495 },
      { fy: 2012, actual: 26048.9 },
      { fy: 2013, actual: 42599.3 },
      { fy: 2014, actual: 15895.1 },
      { fy: 2015, actual: 26204.9 },
      { fy: 2016, actual: 9578.5 },
      { fy: 2017, actual: 1831.4 },
      { fy: 2018, actual: 39944.6 },
      { fy: 2019, actual: 3325 },
      { fy: 2020, actual: 2487.4 },
      { fy: 2021, actual: 18396.3 },
      { fy: 2022, actual: 158 },
    ],
  },
];

/** "FY05", "FY27". */
export const fyLabel = (fy: number) => `FY${String(fy).slice(-2)}`;

/** "1,528,801.73", "5,522.72", "65.1" — the precision CBFish reports. */
export const formatValue = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
