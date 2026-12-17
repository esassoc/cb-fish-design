// Client-side state for the BiOp annual review prototype.
//
// The site is static, so review work (status changes, corrected values, HAL
// assignments, sign-offs, nearby-work decisions, the NOAA lock) is kept in
// localStorage on top of SEED_STATE. Every page of the review reads the same
// store, so a value corrected on the metrics grid moves the dashboard, the
// charts and the NOAA report. "Reset demo" in the prototype controls clears it.
//
// The HAL lens (who is reviewing) is read from <html data-cbf-biop-hal>, set
// by cbf-lens-switch. The report being reviewed (this cycle's FY2026 draft or
// FY2025 final) is read from <html data-cbf-biop-report>, set by
// cbf-biop-report-switch. Components re-render on either one's change event
// and on this module's `biop-review:change` event.
import {
  SEED_STATE,
  METRIC_ROWS,
  applyState,
  flagsFor,
  inScope,
  halName,
  HAL_LENSES,
  NEARBY_WORK,
  contractByKey,
  REPORTS,
  REVIEW_FY,
} from '../data/biop-annual-review.mjs';

const KEY = 'cbf-biop-review-v2';
export const CHANGE = 'biop-review:change';
export const LENS_CHANGE = 'cbf-biop-hal:change';
export const REPORT_CHANGE = 'cbf-biop-report:change';

export type ReviewState = typeof SEED_STATE;

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}

export function loadState(): ReviewState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...clone(SEED_STATE), ...JSON.parse(raw) };
  } catch {
    /* no storage — the seed still works */
  }
  return clone(SEED_STATE);
}

export function saveState(state: ReviewState, detail: Record<string, unknown> = {}): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  document.dispatchEvent(new CustomEvent(CHANGE, { detail }));
}

/** Change the stored state with a mutator, then tell every component. */
export function updateState(mutate: (s: ReviewState) => void, detail: Record<string, unknown> = {}): ReviewState {
  const s = loadState();
  mutate(s);
  saveState(s, detail);
  return s;
}

export function resetState(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  document.dispatchEvent(new CustomEvent(CHANGE, { detail: { reset: true } }));
}

export function currentLens(): string {
  const v = document.documentElement.getAttribute('data-cbf-biop-hal');
  return HAL_LENSES.some((l) => l.key === v) ? (v as string) : 'all';
}

/** The person acting under the current lens (the coordinator for `all`). */
export function actingAs(): string {
  return HAL_LENSES.find((l) => l.key === currentLens())?.name ?? 'Morgan Hale';
}

/** The fiscal year of the report being reviewed: this cycle's draft year, or the final year before it. */
export function currentFy(): number {
  const v = Number(document.documentElement.getAttribute('data-cbf-biop-report'));
  return REPORTS.some((r) => r.fy === v) ? v : REVIEW_FY;
}

export type ReviewRow = ReturnType<typeof applyState> & { flags: string[] };

/** One report's rows with state applied and flags computed, optionally scoped to the lens. */
export function reviewRows(state: ReviewState = loadState(), lens: string | null = currentLens(), fy: number = currentFy()): ReviewRow[] {
  return METRIC_ROWS.filter((r) => r.fy === fy)
    .map((r) => {
      const row = applyState(r, state);
      return { ...row, flags: flagsFor(row) };
    })
    .filter((r) => (lens ? inScope(r, lens) : true));
}

/** Re-run `render` whenever the lens, the report or the review state changes. */
export function onReviewChange(render: () => void): void {
  document.addEventListener(CHANGE, render);
  document.addEventListener(LENS_CHANGE, render);
  document.addEventListener(REPORT_CHANGE, render);
}

/** Sign-off key: a HAL's share of an MPG, in one report. */
export const signoffKey = (hal: string, mpg: string, fy: number = currentFy()) => `${fy}|${hal}|${mpg}`;

export { halName };

export function today(): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date());
}

/** Shows a confirmation in the page's snackbar host, if there is one. */
export function toast(message: string, kind: 'success' | 'info' | 'warning' = 'success'): void {
  const sb = document.querySelector<HTMLElement & Record<string, (m: string, c?: unknown) => void>>('[data-snackbar]');
  sb?.[kind]?.(message, { duration: 4000 });
}

/**
 * The rows a report counts: every reviewed WSE metric (state applied), plus,
 * in the draft year, the nearby WSEs the coordinator chose to count, placed
 * in their nearest population. Used by the measure charts and the NOAA report.
 */
export function countedRows(state: ReviewState = loadState(), lens: string | null = null, fy: number = currentFy()): ReviewRow[] {
  const base = reviewRows(state, lens, fy);
  if (fy !== REVIEW_FY) return base;
  const extra = NEARBY_WORK.filter((n) => state.nearby[n.id] === 'include').flatMap((n) => {
    const c = contractByKey(n.contract);
    const hal = n.contract in state.hal ? state.hal[n.contract] : c.hal;
    if (lens && lens !== 'all' && hal !== lens) return [];
    return n.metrics.map((m) => ({
      id: `${n.id}-${m.measureId}`,
      metricId: `${n.id}-${m.measureId}`,
      fy: REVIEW_FY,
      draft: undefined,
      wseId: n.wseId,
      wseTitle: n.wseTitle,
      workElement: n.workElement,
      contract: n.contract,
      measureId: m.measureId,
      population: n.nearestPopulation,
      mpgs: n.mpgs,
      planned: m.planned,
      actual: m.actual,
      comment: '',
      completed: '',
      lat: n.lat,
      lon: n.lon,
      original: { planned: m.planned, actual: m.actual },
      edited: false,
      editedBy: undefined,
      status: 'confirmed',
      statusBy: undefined,
      note: 'Counted by coordinator exception (worksite outside population).',
      hal,
      contractNumber: c.number,
      contractTitle: c.title,
      org: c.org,
      cor: c.cor,
      projectNumber: c.projectNumber,
      projectTitle: c.projectTitle,
      flags: [] as string[],
    })) as ReviewRow[];
  });
  return [...base, ...extra];
}
