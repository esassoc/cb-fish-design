// lib-spreadsheet-store — the state and the table renderer behind /lib-entry-spreadsheet.
//
// The page has three surfaces (the page head, the table, the side peek)
// and they all show the same budget. Each is its own Astro component with its own
// client script, so the budget lives HERE, in a module all three import: one copy
// of the lines, one pricing pass, one subscribe(). No document events, and no
// surface holding a stale copy of a line another surface just changed.
//
// The table's HTML is built here too, as a pure function of (lines, view state),
// for the reason src/lib/lib-entry-view.ts exists: the component server-renders
// the table and the browser repaints it after every edit, and two copies of a
// renderer drift. The frontmatter and the client script call the same tableHtml().
//
// Pricing, gates and every line rule stay in src/data/lib-entry.mjs. Nothing here
// re-decides what a line costs.
import {
  SHAPES, categories, categoryOf, contract, costLines, indirectConfig, priceLines,
  syncFringeLines, submitChecksFor, advisoriesFor, positionKey, isSalaryLine, isDerivedFringe,
  isScheduleRated, effectiveRate, workElements, weShort, trips, tripOf, tripLabel,
  createTrip, removeTrip, NO_TRIP, TRAVEL_KINDS, VEHICLE_KINDS, MEETING_KINDS, OTHER_KINDS,
  EQUIPMENT_CLASSES, travelKind, vehicleKind, kindOfLine,
  seedCountFor, travelLocality, acctCodeOf, fringePctOf, pct,
  TIME_UNITS, effectiveQty, gsaKeyForVehicle, qtyFmt,
  fringeDefaults, fringeMode, setFringeMode, seedBenefitLines,
  indirectTreatmentOf, indirectOverrideOf, TREATMENT_BASIS, blockOf, indirectChoicesFor, indirectChoiceOf, treatmentShortText,
  subcontractSheets, blankSubSheet, subCategories, subIndirectCfg, subLineAmount, subLineProblem, budgetRules,
  untitledPositionLines, unlocatedTravel, undescribedLines, untypedVehicles,
} from '../data/lib-entry.mjs';
import { loadReview, seedReview, flagFor, isAddressed, isIssued, marksLive, severityMeta, reasonLabel, vendorLockWhy } from '../data/lib-review.mjs';
import * as V from './lib-entry-view';

export { workElements, contract, trips, tripLabel };
export type Line = any;
export type ViewKey = 'category' | 'we' | 'code' | 'all';
export interface ViewState {
  view: ViewKey;
  filter: 'all' | 'attention' | 'marked';
  sort: 'manual' | 'amount' | 'name';
  search: string;
  collapsed: Record<string, boolean>;
  closedTrips: Record<string, boolean>;
}
export const defaultView = (): ViewState => ({
  view: 'category', filter: 'all', sort: 'manual', search: '', collapsed: {}, closedTrips: {},
});

/** The work-element breakdown (the column, the "By work element" view, and the
    shares on a line's page) is hidden, not removed: lines keep their allocations
    and everything that draws them is still here. Set to true to bring it back. */
export const SHOW_WE = false;

export const VIEWS = ([
  { key: 'category', label: 'By category' },
  { key: 'we', label: 'By work element' },
  { key: 'code', label: 'By accounting code' },
  { key: 'all', label: 'All line items' },
] as { key: ViewKey; label: string }[]).filter((v) => SHOW_WE || v.key !== 'we');

/* ── State ─────────────────────────────────────────────────────────────────── */
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

export const store = {
  lines: clone(costLines) as Line[],
  cfg: indirectConfig as any,
  /** Comments on a line's page, by line id. Mock: two are seeded. */
  comments: {
    'trv-4': [{ who: contract.bpaCor, when: 'Jul 30', text: 'This is above the published Boise rate. Is there a quote for the conference block?' }],
    'sal-4': [{ who: contract.bpaCor, when: 'Jul 30', text: 'Which work element does this position support?' }],
  } as Record<string, { who: string; when: string; text: string }[]>,
  /** Set while a subcontract's own budget is the one on screen. */
  sub: null as null | { sheet: any; parentId: string; name: string },
};

/* ── A subcontract is a budget inside a line ───────────────────────────────────
   One line on the contract's budget, and behind it a budget of its own with the
   same sections and the same form (less Subcontracts, indirect and lump sums).
   Opening one swaps what the store holds: its lines, its trips, its sections.
   The page head, the table and the line page all read the store, so the same
   three surfaces now show the subcontract. Closing it puts the contract's budget
   back and writes the subcontract's total onto its line, which is never typed.

   The pricing engine keeps trips and sections in module arrays, so those are
   swapped in place and restored, the way its own activateBudget() does. */
const outer = { lines: [] as Line[], trips: [] as any[], categories: [...categories], cfg: null as any, rules: { ...budgetRules } };

export const sheetOf = (l: Line) => (l?.sheet ? (subcontractSheets as any)[l.sheet] : null);
/** A subcontract line's amount is its budget's total. */
const syncSubAmount = (l: Line) => { const sh = sheetOf(l); if (sh) l.amount = subLineAmount(sh, sh.lines); };

export function enterSub(id: string) {
  const l = byId(id);
  if (!l || l.category !== 'subcontracts' || store.sub) return;
  if (!sheetOf(l)) {
    l.sheet = `sheet-${l.id}`;
    (subcontractSheets as any)[l.sheet] = blankSubSheet(l.sheet, l.id);
  }
  const sheet = sheetOf(l);
  outer.lines = store.lines;
  outer.trips = [...trips];
  outer.cfg = store.cfg;
  store.sub = { sheet, parentId: l.id, name: l.label || 'Untitled subcontract' };
  store.lines = sheet.lines;
  trips.splice(0, trips.length, ...sheet.trips);
  categories.splice(0, categories.length, ...subCategories(sheet.trips));
  store.cfg = subIndirectCfg();
  Object.assign(budgetRules, { kind: 'subcontract', lumps: false, indirect: false, sheetId: sheet.id });
  touch();
}

export function exitSub() {
  const sub = store.sub;
  if (!sub) return;
  sub.sheet.trips.splice(0, sub.sheet.trips.length, ...trips);
  trips.splice(0, trips.length, ...outer.trips);
  categories.splice(0, categories.length, ...outer.categories);
  Object.assign(budgetRules, outer.rules);
  store.lines = outer.lines;
  store.cfg = outer.cfg;
  store.sub = null;
  const parent = byId(sub.parentId);
  if (parent) syncSubAmount(parent);
  touch();
}

/** The indirect rate block (cbf-lib-indirect-config) owns the rate and what it
    applies to; this takes what it broadcasts. While a subcontract's budget is on
    screen the change is the main budget's, so it waits there. */
export function setIndirect(cfg: any) {
  if (!cfg) return;
  if (store.sub) { outer.cfg = cfg; return; }
  store.cfg = cfg;
  touch();
}

/** How many costs a subcontract's budget holds, not counting calculated fringe. */
export const subCount = (l: Line) => (sheetOf(l)?.lines ?? []).filter((x: Line) => !isDerivedFringe(x)).length;

let pricedCache: any = null;
export const priced = () => (pricedCache ??= priceLines(store.lines, store.cfg));
/** The checks the page head lists for a subcontract's budget. The contract's own
    gate is the reconciliation rail's (see reconciliation()). Inside a subcontract
    the contract's own two (its indirect rate, its ceiling) do not apply, and BPA's
    rule for subcontracts does: every cost itemized, no lump sums, no contingency. */
export function checks() {
  /* Only what can go wrong on this page and be put right on it. A line item
     without a name, a travel cost without a destination and a vehicle without a
     type are not in the list: the store refuses each (see `holes`). The engine's
     wording is the grid's ("line"); this version says "line item". */
  const words = (t: string) => t.replace(/\b(personnel|travel|vehicle) lines?\b/g, (m) => m.replace(/line/, 'line item'))
    .replace(/\b(\d+) lines?\b/g, (_, n) => `${n} line item${n === '1' ? '' : 's'}`).replace(/\bEvery line\b/, 'Every line item');
  const engine = (submitChecksFor(store.lines, store.cfg) as any[]).map((c) => ({ ...c, detail: words(c.detail) }));
  const by = (key: string) => engine.find((c) => c.key === key);
  const list = [
    { ...by('months'), label: 'No one is budgeted past the contract period' },
    { ...by('nonzero'), label: 'No line item is $0' },
    by('ceiling'),
  ];
  if (!store.sub) return list;
  const bad = store.lines.filter((l) => subLineProblem(l)).length;
  return [
    ...list.filter((c) => c.key !== 'ceiling'),
    { key: 'sub-itemized', label: 'Every line item has a quantity and a rate', pass: bad === 0,
      detail: bad ? `${bad} ${bad === 1 ? 'line item is' : 'line items are'} a lump sum or contingency` : 'No lump sums and no contingency' },
  ];
}

/* ── The COR's review ──────────────────────────────────────────────────────────
   The review is /lib-entry's (src/data/lib-review.mjs): marks anchored to line
   ids, a status, and the vendor's "addressed" ticks, kept in sessionStorage and
   announced on the document as 'cbf-lib:review'. The table takes that event and
   hands the review here, so the three surfaces read one copy of it, like the
   lines. Who is looking (vendor or COR) is the page's role lens. */
let review: any = typeof window === 'undefined' ? seedReview() : loadReview();
export const reviewNow = () => review;
export function setReview(r: any) {
  /* The review panel changes its one object in place and sends it again, so the
     same object is still news. */
  if (!r) return;
  review = r;
  touch();
}
export const role = (): 'vendor' | 'cor' =>
  (typeof document !== 'undefined' && document.documentElement.dataset.cbfRole === 'cor' ? 'cor' : 'vendor');
/** Repaint every surface: the role lens changed, and with it what is shown. */
export const refresh = () => touch();
/** The scope lens (cbf-scope-switch). In MVP scope, what is beyond the first
    release is not built into the table: accounting codes and a line's own
    indirect treatment (docs/lib-mvp-scope.md). */
/** The "MVP+" tag as markup, handed over by the table component (it is esa-badge,
    which only a component can render). Empty until then, and in MVP scope. */
let plusTagHtml = '';
export const setPlusTag = (html: string) => { plusTagHtml = html; };
export const plusTag = () => (mvp() ? '' : plusTagHtml);
export const mvp = () => typeof document !== 'undefined' && document.documentElement.dataset.cbfScope === 'mvp';

/** Who can type in the budget, and when (decision 40). The vendor in Draft and
    Returned. The COR while BPA has it: Submitted (in review) and COR approved,
    when the contracting officer may still want something changed. Once it is
    approved, or while it is back with the vendor, the COR reads. */
export const corCanEdit = () => role() === 'cor' && (review.status === 'in-review' || review.status === 'cor-approved');
/* What is said over the table. To the vendor: why it can't be typed in. To the
   COR in review: what they can do here, since both are open to them. */
export function lockedWhy(): string {
  if (role() !== 'cor') return vendorLockWhy(review);
  if (review.status === 'in-review') return 'You can change this budget while you review it. To mark a line item for the vendor, select the flag on its row.';
  if (review.status === 'cor-approved') return 'You can still change this budget until the contracting officer signs off.';
  return '';
}
export const locked = () => (role() === 'cor' ? !corCanEdit() : !!vendorLockWhy(review));

/** The mark on a line, if whoever is looking may see it: the COR always, the
    vendor only once the review has been returned or approved. */
export function markOf(l: Line) {
  /* No marks on a draft or on an approved budget (decision 49). */
  if (!marksLive(review)) return null;
  const f = l ? flagFor(review, l.id) : null;
  return f && (role() === 'cor' || isIssued(review)) ? f : null;
}
export const markDone = (l: Line) => isAddressed(review, l.id);
/** While the COR is reviewing, every row has a flag button, marked or not: it
 *  opens the line's side sheet at the review, where a mark is made or changed.
 *  The side sheet is where everything about a line is done. */
export const markQuick = () => role() === 'cor' && review.status === 'in-review';
export const markText = (l: Line) => {
  const f = markOf(l);
  return f ? `${(severityMeta as any)[f.severity]?.label ?? 'Marked'}: ${reasonLabel(f.reason)}${markDone(l) ? '. Addressed' : ''}` : '';
};

const subs = new Set<() => void>();
export const subscribe = (fn: () => void) => { subs.add(fn); return () => subs.delete(fn); };
function touch() {
  syncFringeLines(store.lines);
  pricedCache = null;
  subs.forEach((fn) => fn());
}

/** The accounting code a line is booked to. A subcontract has none: it is a budget
    of its own, and its costs are coded in there, line by line. */
export const hasCode = (l: Line) => l?.category !== 'subcontracts';
export const codeOf = (l: Line): string => (hasCode(l) ? acctCodeOf(l, store.lines) : '');

export const byId = (id: string): Line | undefined => store.lines.find((l) => l.id === id);
export const amountOf = (l: Line): number => priced().amounts[l.id] ?? 0;

/* ── Actions ───────────────────────────────────────────────────────────────── */
/* ── A line always says what it is ─────────────────────────────────────────
   A position has its title, a travel cost its destination, a vehicle its type,
   a line the vendor named its description. Nothing here can take that away: an
   edit that would leave a line without it is refused, and a line started without
   it is discarded if it is left that way. So there is no check for any of it at
   submit; there is nothing to find. */
const holes = (ls: Line[]) =>
  untitledPositionLines(ls).length + unlocatedTravel(ls).length + undescribedLines(ls).length + untypedVehicles(ls).length
  + ls.filter((l) => !isDerivedFringe(l) && !nameOf(l).trim()).length
  + ls.filter((l) => isCustomVehicle(l) && !(l.desc ?? '').trim()).length;
const refuse = (what: string) => {
  if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('cbf-libss:refused', { detail: { what } }));
  return false;
};
/* ── Starting the budget (cbf-lib-start, from the Not started stage) ─────────
   The seeded budget stands in for the copy of the previous contract's. Starting
   empty clears it; starting from the copy puts it back if it was cleared. */
const seedLines = clone(costLines) as Line[];
const seedTrips = clone(trips) as any[];
export function startBudget(how: 'copy' | 'blank') {
  if (store.sub) return;
  if (how === 'blank') { store.lines = []; trips.splice(0, trips.length); }
  else if (!store.lines.length) { store.lines = clone(seedLines); trips.splice(0, trips.length, ...clone(seedTrips)); }
  touch();
}

/** A vehicle line whose kind needs a type and has none yet. */
export const needsVehicleType = (l: Line) => !!l && untypedVehicles([l]).length > 0;
/** Drop a line that was started and left without what it is. Returns whether it went. */
export function discardHollow(id: string): boolean {
  const index = store.lines.findIndex((l) => l.id === id);
  const l = store.lines[index];
  if (!l || !l.pending || !holes([l])) return false;
  store.lines.splice(index, 1);
  touch();
  return true;
}
/** Drop a trip that was started and left without where it goes. */
export function discardBlankTrip(key: string): boolean {
  const t = tripOf(key);
  if (!t || (t.locality ?? '').trim() || store.lines.some((l) => l.trip === key)) return false;
  removeTrip(key);
  touch();
  return true;
}

export function patch(id: string, p: Record<string, unknown>): boolean {
  if (locked()) return false;
  const l = byId(id);
  if (!l || isDerivedFringe(l)) return false;
  const before = holes([l]);
  const prev = Object.fromEntries(Object.keys(p).map((k) => [k, [k in l, (l as any)[k]]]));
  Object.assign(l, p);
  if (holes([l]) > before) {
    for (const [k, [had, v]] of Object.entries(prev) as [string, [boolean, unknown]][]) { if (had) (l as any)[k] = v; else delete (l as any)[k]; }
    return refuse('line');
  }
  if (l.pending && !holes([l])) delete l.pending;
  if ('qty' in p) settle(l, 'qty');
  if ('acctCode' in p) settle(l, 'acct');
  /* A position is keyed by its title: that key is what its fringe line and any
     line that follows its months find it by. */
  if (isSalaryLine(l) && 'label' in p) l.staffKey = positionKey(l.label);
  touch();
  return true;
}

export function patchTrip(key: string, p: Record<string, unknown>): boolean {
  if (locked()) return false;
  const t = tripOf(key);
  if (!t) return false;
  /* A trip that has said where it goes keeps a destination. */
  if ('locality' in p && !String(p.locality ?? '').trim() && (t.locality ?? '').trim()) return refuse('trip');
  Object.assign(t, p);
  touch();
  return true;
}

let seq = 0;
const newId = () => `n-${++seq}-${Date.now().toString(36)}`;

/** What a new line of each category starts as. `seed` carries the name the vendor
    typed, the kind they picked, or the trip the line was added under. */
/** A value the table filled in and the vendor has not yet looked at: 12 months on
    a lease, a code copied from the line above. Usually right, so it is kept; shown
    as unconfirmed until its cell is edited or entered, so it is not mistaken for
    something they typed. */
const assume = (seed: Record<string, any>, col: string) => (col in seed ? {} : { assumed: [col] });
export const isAssumed = (l: Line, col: string) => !!l?.assumed?.includes(col);
const settle = (l: Line, col: string) => { if (l.assumed) l.assumed = l.assumed.filter((c: string) => c !== col); };
export function confirm(id: string, col: string) {
  const l = byId(id);
  if (!l || !isAssumed(l, col)) return;
  settle(l, col);
  touch();
}

export function blankLine(category: string, seed: Record<string, any> = {}): Line {
  const base = { id: newId(), category, allocations: {}, label: '' };
  switch (category) {
    case 'personnel-salary':
      return { ...base, shape: SHAPES.QTY_RATE, block: 'technical', qty: 0, timeUnit: 'month', qtyUnit: 'months', rate: 0, ...seed,
        staffKey: positionKey(seed.label ?? '') };
    case 'travel': {
      const kind = seed.travelKind ?? 'lodging';
      const trip = seed.trip ?? null;
      return { ...base, shape: SHAPES.TRAVEL, trip, block: trip || NO_TRIP, travelKind: kind,
        /* Nights, days and miles start empty: no number is usually right, and an
           empty one keeps the line item at $0 and flagged until it is typed. */
        count: seedCountFor(trip, kind, store.lines), duration: travelKind(kind)?.durationLabel ? 0 : undefined, rate: 0, ...seed };
    }
    case 'vehicles': {
      const k = vehicleKind(seed.vehicleKind ?? 'fuel');
      return { ...base, shape: k?.shape ?? SHAPES.QTY_RATE, vehicleKind: k?.key, vehicleType: '', label: k?.label ?? '',
        qty: 12, qtyUnit: k?.unit ?? 'months', rate: 0, ...assume(seed, 'qty'),
        /* Miles start empty, not at a guess: an empty one keeps the line item at $0
           and flagged, where 1 mile a month priced it at cents and passed. */
        ...((k as any)?.secondUnit ? { qty2: 0, qty2Unit: (k as any).secondUnit } : {}), ...seed };
    }
    case 'meetings': {
      const k = MEETING_KINDS.find((x: any) => x.key === (seed.meetingKind ?? 'registration')) as any;
      return { ...base, shape: SHAPES.QTY_RATE, meetingKind: k.key, qty: 1, qtyUnit: k.unit ?? 'units',
        ...(k.secondUnit ? { qty2: 1, qty2Unit: k.secondUnit } : {}), rate: 0, ...seed };
    }
    case 'other': {
      const k = OTHER_KINDS.find((x: any) => x.key === (seed.otherKind ?? 'other')) as any;
      return { ...base, shape: SHAPES.QTY_RATE, otherKind: k.key, qty: 1, qtyUnit: k.unit ?? 'units', rate: 0, ...seed };
    }
    case 'personnel-fringe':
      /* Only reached when fringe is budgeted by benefit category: one typed total. */
      return { ...base, shape: SHAPES.LUMP, benefit: 'custom', amount: 0, ...seed };
    case 'supplies':
      return seed.shape === SHAPES.LUMP
        ? { ...base, shape: SHAPES.LUMP, block: 'expensed', amount: 0, ...seed }
        : { ...base, shape: SHAPES.QTY_RATE, block: 'expensed', qty: 0, qtyUnit: 'units', rate: 0, ...seed };
    case 'rent-utilities':
      return { ...base, shape: SHAPES.QTY_RATE, qty: 12, qtyUnit: 'months', rate: 0, ...assume(seed, 'qty'), ...seed };
    case 'subcontracts':
      return { ...base, shape: SHAPES.LUMP, amount: 0, ...seed };
    default:
      return { ...base, shape: SHAPES.QTY_RATE, qty: 1, qtyUnit: 'units', rate: 0, ...seed };
  }
}

/** Add a line at the end of its category (or of its trip). Returns its id. */
export function add(category: string, seed: Record<string, any> = {}): string {
  const line = blankLine(category, seed);
  const same = (l: Line) => l.category === category && (category !== 'travel' || (l.trip || null) === (line.trip || null));
  let at = store.lines.map(same).lastIndexOf(true);
  if (at < 0) at = store.lines.map((l) => l.category === category).lastIndexOf(true);
  if (at < 0) {
    /* First line of its category: after the last line of the nearest category above it. */
    const order = categories.map((c: any) => c.key);
    const before = new Set(order.slice(0, order.indexOf(category)));
    at = store.lines.map((l) => before.has(l.category)).lastIndexOf(true);
  }
  /* A new line takes the accounting code of the line it lands under: lines that
     sit together are usually booked together, and it is one cell to change. */
  /* The nearest one above that HAS a code: a section whose last line was left
     uncoded still has a code every other line in it shares. */
  if (hasCode(line) && !line.acctCode) {
    for (let i = at; i >= 0 && store.lines[i].category === category; i--) {
      const code = codeOf(store.lines[i]);
      if (code) { line.acctCode = code; line.assumed = [...(line.assumed ?? []), 'acct']; break; }
    }
  }
  /* Started without what it is (its name cell opens next): it stays only once it has it. */
  if (holes([line])) line.pending = true;
  store.lines.splice(at + 1, 0, line);
  touch();
  return line.id;
}

export function addTrip(): string {
  const t = createTrip({ purpose: '' });
  touch();
  return t.key;
}

/** A trip can go once nothing is filed under it. Returns whether it went. */
export function removeEmptyTrip(key: string): boolean {
  if (store.lines.some((l) => l.trip === key)) return false;
  removeTrip(key);
  touch();
  return true;
}

/** A trip goes with everything filed under it. What is returned puts all of it
    back where it was. */
export interface RemovedTrip { trip: any; tripAt: number; block: any; blockAt: number; lines: { line: Line; index: number }[] }
export function removeTripAll(key: string): RemovedTrip | null {
  const tripAt = trips.findIndex((t: any) => t.key === key);
  if (tripAt < 0) return null;
  const blocks = (categories.find((c: any) => c.key === 'travel') as any)?.blocks ?? [];
  const blockAt = blocks.findIndex((b: any) => b.key === key);
  const removed: RemovedTrip = { trip: trips[tripAt], tripAt, block: blocks[blockAt] ?? null, blockAt, lines: [] };
  store.lines.forEach((line, index) => { if (line.trip === key) removed.lines.push({ line, index }); });
  store.lines = store.lines.filter((l) => l.trip !== key);
  removeTrip(key);
  touch();
  return removed;
}
export function restoreTrip(r: RemovedTrip) {
  trips.splice(Math.min(r.tripAt, trips.length), 0, r.trip);
  const blocks = (categories.find((c: any) => c.key === 'travel') as any)?.blocks;
  if (blocks && r.block) blocks.splice(Math.min(Math.max(r.blockAt, 0), blocks.length), 0, r.block);
  /* In ascending order, each line returns to the index it was taken from. */
  for (const { line, index } of r.lines) store.lines.splice(Math.min(index, store.lines.length), 0, line);
  touch();
}
/** What deleting a trip would take with it. */
export function tripContents(key: string) {
  const kids = store.lines.filter((l) => l.trip === key);
  return { name: tripLabel(tripOf(key)), count: kids.length, total: V.money(Math.round(kids.reduce((a, l) => a + amountOf(l), 0) * 100) / 100) };
}

export function remove(id: string): { line: Line; index: number } | null {
  const index = store.lines.findIndex((l) => l.id === id);
  if (index < 0 || isDerivedFringe(store.lines[index])) return null;
  const [line] = store.lines.splice(index, 1);
  touch();
  return { line, index };
}

export function restore(removed: { line: Line; index: number }) {
  store.lines.splice(Math.min(removed.index, store.lines.length), 0, removed.line);
  touch();
}

export function duplicate(id: string): string | null {
  const index = store.lines.findIndex((l) => l.id === id);
  const src = store.lines[index];
  if (!src || isDerivedFringe(src)) return null;
  const copy = { ...clone(src), id: newId() };
  delete copy.assumed;
  /* A copied subcontract gets a budget of its own, with the same costs. */
  if (sheetOf(src)) {
    copy.sheet = `sheet-${copy.id}`;
    (subcontractSheets as any)[copy.sheet] = { ...clone(sheetOf(src)), id: copy.sheet, parentLine: copy.id };
  }
  /* The copy keeps its name as it is, except a position: two salary lines with one
     title are one position and would share a fringe line, so that copy says so. */
  if (isSalaryLine(copy)) { copy.label = `${src.label} (copy)`; copy.staffKey = positionKey(copy.label); }
  store.lines.splice(index + 1, 0, copy);
  touch();
  return copy.id;
}

/** Move a line one place among the lines it sits with (its category, and its trip). */
export function move(id: string, dir: -1 | 1) {
  const l = byId(id);
  if (!l) return;
  const peers = store.lines.filter((x) => x.category === l.category && !isDerivedFringe(x) && (x.trip || null) === (l.trip || null));
  const other = peers[peers.indexOf(l) + dir];
  if (!other) return;
  const a = store.lines.indexOf(l);
  const b = store.lines.indexOf(other);
  [store.lines[a], store.lines[b]] = [store.lines[b], store.lines[a]];
  touch();
}

/** Whether a dragged line may land beside another: within its own category, and
    among the lines it sits with. A travel cost may also land in another trip. */
export function canDrop(id: string, targetId: string): boolean {
  const a = byId(id);
  const b = byId(targetId);
  if (!a || !b || a === b || isDerivedFringe(a) || isDerivedFringe(b) || a.category !== b.category) return false;
  return a.category === 'travel' || (a.trip || null) === (b.trip || null);
}

/** Put a line just before or just after another. Dropped among another trip's
    costs, a travel cost joins that trip. */
export function moveTo(id: string, targetId: string, after: boolean) {
  if (!canDrop(id, targetId)) return;
  const l = byId(id)!;
  const target = byId(targetId)!;
  store.lines.splice(store.lines.indexOf(l), 1);
  if (l.category === 'travel') { l.trip = target.trip || null; l.block = target.trip || NO_TRIP; }
  store.lines.splice(store.lines.indexOf(target) + (after ? 1 : 0), 0, l);
  touch();
}

/** Put a travel line item in a trip, or take it out of its trip (no key). It lands
    after the line items already there. */
export function moveToTrip(id: string, key: string | null) {
  const l = byId(id);
  if (!l || l.category !== 'travel' || (l.trip || null) === (key || null)) return;
  const from = store.lines.indexOf(l);
  store.lines.splice(from, 1);
  l.trip = key || null;
  l.block = key || NO_TRIP;
  const peers = store.lines.filter((x) => x.category === 'travel' && (x.trip || null) === (key || null));
  const at = peers.length ? store.lines.indexOf(peers[peers.length - 1]) + 1 : from;
  store.lines.splice(at, 0, l);
  touch();
}

/** Whether a dragged line may be dropped on a trip's own row, to join that trip. */
export const canJoinTrip = (id: string, key: string): boolean => {
  const l = byId(id);
  return !!l && l.category === 'travel' && l.trip !== key;
};

/* ── Budget settings (cbf-lib-settings, the panel the grid version uses) ───── */
export const fringeModeNow = (): string => fringeMode.mode;

/** The figures the settings panel saves: the default fringe rate (a percentage)
    and the capitalization threshold (dollars). */
export function applySettings(p: { fringeDefault?: number | null; threshold?: number | null }) {
  if (p.fringeDefault != null) fringeDefaults.pct = Math.max(0, p.fringeDefault) / 100;
  if (p.threshold != null) contract.capitalizationThreshold = Math.max(0, p.threshold);
  touch();
}

/** How fringe is budgeted. Changing it replaces the fringe lines: a percent per
    position generates them, benefit categories are typed totals (the sample
    budget's arrive with it), and no fringe is no lines. */
export function setFringe(mode: string) {
  if (mode === fringeMode.mode) return;
  setFringeMode(mode);
  for (let i = store.lines.length - 1; i >= 0; i -= 1) {
    if (store.lines[i].category === 'personnel-fringe') store.lines.splice(i, 1);
  }
  if (fringeMode.mode === 'categories' && store.lines.some(isSalaryLine)) {
    const at = store.lines.map((l) => l.category).lastIndexOf('personnel-salary');
    store.lines.splice(at + 1, 0, ...clone(seedBenefitLines()));
  }
  touch();
}

/** Tick or untick a work element. The ticked elements share the line evenly; exact
    shares are set on the line's page. */
export function toggleWe(id: string, we: string) {
  const l = byId(id);
  if (!l || isDerivedFringe(l)) return;
  const keys = Object.keys(l.allocations ?? {});
  const next = keys.includes(we) ? keys.filter((k) => k !== we) : [...keys, we];
  const each = next.length ? Math.floor(100 / next.length) : 0;
  l.allocations = Object.fromEntries(next.map((k, i) => [k, each + (i === 0 ? 100 - each * next.length : 0)]));
  touch();
}

export function setShare(id: string, we: string, share: number) {
  const l = byId(id);
  if (!l || isDerivedFringe(l)) return;
  const a = { ...(l.allocations ?? {}) };
  if (share > 0) a[we] = share;
  else delete a[we];
  l.allocations = a;
  touch();
}

export function addComment(id: string, text: string) {
  (store.comments[id] ??= []).push({ who: contract.sponsor, when: 'Just now', text });
  subs.forEach((fn) => fn());
}

/* ── What a line is, said for the table ────────────────────────────────────── */
/** A vehicle that is not on the type list: the vendor's own words for it stand
    where the type would. */
export const isCustomVehicle = (l: Line) => l?.category === 'vehicles' && l.vehicleType === 'custom';
const customVehicle = (l: Line) => (l.desc ?? '').trim();
export const nameOf = (l: Line) => (isCustomVehicle(l)
  ? [(kindOfLine(l) as any)?.label ?? l.label, customVehicle(l)].filter(Boolean).join(' — ')
  : V.displayLabel(l, store.lines));

/** Whether the name is typed (a position, a description) or resolved from the
    line's kind and place (travel, vehicles, fringe). */
export const nameTyped = (l: Line) => ['label', 'position'].includes(V.identOf(l));

/** How many type colors there are: the theme's categorical ramp. */
export const TYPE_TONES = 8;
export interface TypeSpec { label: string; field?: string; options?: { value: string; label: string }[] }
const SUPPLIES_LUMP = 'lump';
/** The "Type" select: what kind of line this is within its category. */
export function typeOf(l: Line): TypeSpec {
  const opts = (list: any[]) => list.map((x) => ({ value: x.key, label: x.label }));
  if (isDerivedFringe(l)) return { label: 'Calculated' };
  /* A position has no type here: technical against administrative is not asked.
     The line keeps the `block` it was seeded with, which the pricing still reads. */
  if (isSalaryLine(l)) return { label: '' };
  if (l.category === 'supplies') {
    /* Lump sum is a type like the others, picked in the same cell and changed
       there. It is supplies only, and BPA takes none on a subcontract's budget. */
    const lump = { value: SUPPLIES_LUMP, label: 'Supplies lump sum' };
    const options = opts(EQUIPMENT_CLASSES).flatMap((o) => (o.value === 'expensed' && (!store.sub || l.shape === SHAPES.LUMP) ? [o, lump] : [o]));
    return { label: l.shape === SHAPES.LUMP ? lump.label : ((EQUIPMENT_CLASSES.find((c: any) => c.key === l.block) as any)?.label ?? 'Supplies'), field: 'block', options };
  }
  /* Rent or a utility: the type decides how indirect treats the line. */
  if (l.category === 'rent-utilities') {
    const blocks = (categoryOf(l.category) as any)?.blocks ?? [];
    return { label: blocks.find((b: any) => b.key === blockOf(l))?.label ?? '', field: 'block', options: opts(blocks) };
  }
  if (l.category === 'personnel-fringe') return { label: 'Benefit total' };
  if (l.shape === SHAPES.TRAVEL) return { label: travelKind(l.travelKind)?.label ?? '', field: 'travelKind', options: opts(TRAVEL_KINDS) };
  if (l.category === 'vehicles') return { label: vehicleKind(l.vehicleKind)?.label ?? '', field: 'vehicleKind', options: opts(VEHICLE_KINDS) };
  if (l.category === 'meetings') return { label: (kindOfLine(l) as any)?.label ?? '', field: 'meetingKind', options: opts(MEETING_KINDS) };
  if (l.category === 'other') return { label: (kindOfLine(l) as any)?.label ?? '', field: 'otherKind', options: opts(OTHER_KINDS) };
  /* No type on the row. A subcontract's real type (cost reimbursement, fixed
     price not yet bid, fixed price already bid) belongs with its own budget. */
  if (l.category === 'subcontracts') return { label: '' };
  return { label: l.shape === SHAPES.LUMP ? 'Lump sum' : '' };
}

/** The patch a Type pick makes. A kind also fixes the line's unit. */
export function typePatch(l: Line, value: string): Record<string, unknown> {
  const t = typeOf(l);
  if (!t.field) return {};
  if (t.field === 'block' && l.category === 'supplies') {
    const lump = l.shape === SHAPES.LUMP;
    /* To a lump sum: the line's total carries over as the one amount. Back to an
       item: one unit at that amount, so the total does not move either way. */
    if (value === SUPPLIES_LUMP) return lump ? {} : { shape: SHAPES.LUMP, block: 'expensed', amount: amountOf(l), classOverride: undefined };
    return { block: value, classOverride: true, ...(lump ? { shape: SHAPES.QTY_RATE, qty: 1, qtyUnit: l.qtyUnit || 'units', rate: l.amount ?? 0 } : {}) };
  }
  if (t.field === 'block') return { block: value };
  /* Another kind of travel counts different things at a different rate. The count
     carries over (the same people are going); the second number is kept only if
     the new kind has one, and the rate starts again, since a room's rate says
     nothing about a fare. */
  if (t.field === 'travelKind') {
    if (value === l.travelKind) return {};
    const k = travelKind(value) as any;
    return { travelKind: value, label: '', rate: 0, standard: undefined,
      duration: k?.durationLabel ? (l.duration ?? 1) : undefined,
      partialDays: k?.partialRate ? (l.partialDays ?? 0) : undefined };
  }
  /* Another kind of vehicle cost keeps the vehicle and the months, and starts its
     rate again: a published one if the kind has one for this vehicle. */
  if (t.field === 'vehicleKind') {
    if (value === l.vehicleKind) return {};
    const k = vehicleKind(value) as any;
    const authority = k?.shape === SHAPES.AUTHORITY;
    return { vehicleKind: value, label: k?.label ?? '', shape: k?.shape ?? SHAPES.QTY_RATE, qtyUnit: k?.unit ?? l.qtyUnit ?? 'units',
      rate: 0, rateOverride: undefined, gsaKey: authority ? gsaKeyForVehicle(value, l.vehicleType) : undefined,
      ...(k?.secondUnit ? { qty2: l.qty2 ?? 0, qty2Unit: k.secondUnit } : { qty2: undefined, qty2Unit: undefined }) };
  }
  const list = t.field === 'meetingKind' ? MEETING_KINDS : OTHER_KINDS;
  const k = list.find((x: any) => x.key === value) as any;
  return { [t.field]: value, ...(k?.unit ? { qtyUnit: k.unit } : {}),
    ...(k?.secondUnit ? { qty2: l.qty2 ?? 1, qty2Unit: k.secondUnit } : { qty2: undefined, qty2Unit: undefined }) };
}

/** What is wrong with a line, in the words the submit checks use. Null when nothing is. */
export function problemOf(l: Line): string | null {
  if (isDerivedFringe(l)) return null;
  if (isSalaryLine(l) && !(l.label ?? '').trim()) return 'Name the position.';
  if (isCustomVehicle(l) && !customVehicle(l)) return 'Describe the vehicle: it is not on the type list.';
  if (V.monthsOver(l, store.lines)) return V.monthsErrText(l, store.lines);
  if (l.shape === SHAPES.TRAVEL && !travelLocality(l)) return 'Add a destination.';
  if (store.sub && subLineProblem(l)) return subLineProblem(l);
  if (l.category === 'subcontracts' && !amountOf(l)) return 'This subcontract has no line items. Open its budget and add them.';
  if (amountOf(l)) return null;
  /* Say which number is missing where one is: "$0" alone sends people hunting. */
  if (l.category === 'vehicles' && l.qty2 != null && !l.qty2) return 'Enter the miles per month.';
  if (l.shape === SHAPES.TRAVEL) {
    const k = travelKind(l.travelKind) as any;
    if (k?.partialRate && !l.duration && !l.partialDays) return 'Enter the days.';
    if (k?.durationLabel && !k.partialRate && !l.duration) return `Enter the ${k.durationLabel}.`;
  }
  if (l.shape === SHAPES.QTY_RATE && !l.qtyFrom && !l.qty) return 'Enter the quantity.';
  if ((l.shape === SHAPES.QTY_RATE || l.shape === SHAPES.TRAVEL) && !effectiveRate(l)) return 'Enter the rate.';
  return 'This line item is $0. Enter an amount or delete it.';
}

/** How a cell is edited: typed in place, picked from a menu, or opened on the
    line's page. `null` is a calculated or fixed cell. */
export type Edit = 'text' | 'number' | 'select' | 'we' | 'peek' | null;
export function editOf(l: Line, col: string): Edit {
  /* A budget nobody may change still opens: a line's page is where its mark is. */
  if (locked()) return col === 'name' || col === 'calc' ? 'peek' : null;
  if (isDerivedFringe(l)) return col === 'name' || col === 'calc' ? 'peek' : null;
  switch (col) {
    case 'name': return nameTyped(l) ? 'text' : 'peek';
    case 'type': return typeOf(l).options ? 'select' : null;
    case 'rate':
      if (l.shape === SHAPES.LUMP) return null;
      /* A vehicle off the list has no published rate to open: its rate is typed here. */
      return isScheduleRated(l) && !isCustomVehicle(l) ? 'peek' : 'number';
    /* A subcontract's amount is its own budget's total, so it is never typed. */
    case 'amount': return l.shape === SHAPES.LUMP && l.category !== 'subcontracts' ? 'number' : null;
    case 'calc': return 'peek';
    case 'we': return 'we';
    case 'acct': return hasCode(l) ? 'text' : null;
    /* A subcontract's split is the base's arithmetic: shown, never picked. */
    case 'indirect': return l.category === 'subcontracts' ? null : 'select';
    default: return null;
  }
}

/* ── Indirect, line by line ────────────────────────────────────────────────────
   Every line answers for itself: it takes the default for its cost
   group, or a person overrides that with a reason. The answer and
   where it came from are the engine's (indirectTreatmentOf); this only words it
   for a cell. */
export const hasIndirect = () => !store.sub && budgetRules.indirect !== false && (store.cfg?.rate ?? 0) > 0;
export const treatmentOf = (l: Line) => priced().treatments?.[l.id] ?? indirectTreatmentOf(l, amountOf(l), store.cfg);
/** A person's exception that has no reason yet, so it does not count. */
export const indirectPending = (l: Line) => !!l?.indirectOverride?.mode && !indirectOverrideOf(l);
export function indirectText(l: Line): string {
  if (indirectPending(l)) return 'Needs a reason';
  return treatmentShortText(treatmentOf(l));
}
export function indirectWhy(l: Line): string {
  if (indirectPending(l)) return 'Open the line item and give a reason to apply this override.';
  const t = treatmentOf(l);
  return `${(TREATMENT_BASIS as any)[t.basis].label}: ${t.detail}`;
}
/** Is this line treated differently from its cost group? */
export const indirectDiffers = (l: Line) => l.category !== 'subcontracts' && !!l.indirectOverride?.mode;
export const indirectValue = (l: Line): string => indirectChoiceOf(l);
export const indirectOptions = (l: Line): { label: string; value: string }[] => indirectChoicesFor(l, amountOf(l), store.cfg);
export function indirectPatch(l: Line, value: string): Record<string, unknown> {
  if (value.startsWith('o:')) return { indirectOverride: { mode: value.slice(2), reason: l.indirectOverride?.reason ?? '' } };
  return { indirectOverride: undefined };
}

/* ── Factors: the numbers a line multiplies ────────────────────────────────────
   Each one is its own property, so each one is its own cell. A category has its
   own set (a position has staff and time; a room has rooms and nights), which is
   why every category group carries its own column headings: it is its own
   sheet with its own columns. A line fills the slots its category names, in
   order; a slot the line has no value for is null. */
export interface Factor { key: string; text: string; edit: Edit; why?: string }
/** The table keeps five columns for factors: number, unit, number, unit, number.
    A unit is its own column, beside the number it counts, never inside its cell. */
export const FACTOR_SLOTS = 5;

export function factorLabels(category: string): string[] {
  if ((categoryOf(category) as any)?.derived) return [];
  switch (category) {
    case 'personnel-salary': return ['Staff', 'Time budgeted', 'Time unit', 'Unit'];
    case 'travel': return ['Quantity', 'Unit', 'Duration or distance', 'Unit', 'Travel days (75%)'];
    case 'vehicles': return ['Vehicle type', 'Quantity', 'Unit', 'Miles per month'];
    case 'meetings': return ['Quantity', 'Unit', 'Duration', 'Unit'];
    case 'subcontracts': return [];
    default: return ['Quantity', 'Unit'];
  }
}

/* Every unit here is a regular plural ("rooms", "full days"), so one of them drops its s. */
const FIXED_UNIT = 'Set by the line type';
const unitFor = (n: unknown, unit?: string | null) => (Number(n) === 1 ? (unit ?? '').replace(/s$/, '') : (unit ?? ''));
const numText = (n: unknown) => qtyFmt(Number(n) || 0);
const timeUnitOf = (l: Line) => (TIME_UNITS.find((u: any) => u.key === (l.timeUnit ?? 'month')) as any);

export function factorsOf(l: Line): (Factor | null)[] {
  if (isDerivedFringe(l) || l.shape === SHAPES.LUMP) return [];
  if (l.shape === SHAPES.TRAVEL) {
    const k = travelKind(l.travelKind) as any;
    return [
      { key: 'count', text: numText(l.count ?? 1), edit: 'number' },
      { key: 'countUnit', text: unitFor(l.count ?? 1, k?.countLabel), edit: null, why: FIXED_UNIT },
      /* Zero full days is a real answer for per diem (two travel days and no more);
         anywhere else an empty duration is a number still owed. */
      k?.durationLabel ? { key: 'duration', text: l.duration || k.partialRate ? numText(l.duration ?? 0) : '', edit: 'number' } : null,
      k?.durationLabel ? { key: 'durationUnit', text: unitFor(l.duration ?? 0, k.durationLabel), edit: null, why: FIXED_UNIT } : null,
      k?.partialRate ? { key: 'partialDays', text: numText(l.partialDays ?? 0), edit: 'number', why: 'The first and last days of the trip, paid at 75% of the daily rate.' } : null,
    ];
  }
  if (isSalaryLine(l)) {
    return [
      { key: 'staff', text: qtyFmt(l.staff ?? 1), edit: 'number' },
      { key: 'qty', text: numText(l.qty ?? 0), edit: 'number' },
      /* Read with the rate beside it: "$4,750" "/month". */
      { key: 'timeUnit', text: `/${(timeUnitOf(l)?.label ?? '').toLowerCase()}`, edit: 'select' },
      /* The number's unit, in its own cell beside it like every other unit in the
         table. It is the time unit again, in the plural, and says "each" on the
         only rows where the number could be taken for the total: a position held
         by more than one person. */
      { key: 'qtyUnit', text: `${unitFor(l.qty ?? 0, timeUnitOf(l)?.plural)}${(l.staff ?? 1) > 1 ? ' each' : ''}`, edit: null, why: 'Follows the time unit' },
    ];
  }
  const qty: Factor = l.qtyFrom
    ? { key: 'qty', text: qtyFmt(effectiveQty(l, store.lines)), edit: 'peek', why: `Follows ${nameOf(byId(l.qtyFrom)) || 'another line'}` }
    : { key: 'qty', text: l.qty ? qtyFmt(l.qty) : '', edit: 'number' };
  const unit: Factor = V.unitLocked(l)
    ? { key: 'qtyUnit', text: V.lockedUnit(l), edit: null, why: 'Set by the line type' }
    : { key: 'qtyUnit', text: l.qtyUnit ?? '', edit: 'text' };
  const second: (Factor | null)[] = l.qty2 != null
    ? [{ key: 'qty2', text: numText(l.qty2), edit: 'number' }, { key: 'qty2Unit', text: unitFor(l.qty2, V.lockedUnit2(l)), edit: null, why: FIXED_UNIT }]
    : [null, null];
  if (l.category === 'vehicles') {
    const type = V.takesVehicleType(l)
      ? { key: 'vehicleType', text: isCustomVehicle(l) ? customVehicle(l) : (V.vehicleTypeOptions().find((o: any) => o.value === l.vehicleType)?.label ?? ''), edit: 'select' as Edit }
      : null;
    /* A mileage line is months × miles a month × rate: the miles get the last
       column, whose heading names their unit. */
    return [type, qty, unit, second[0]];
  }
  return [qty, unit, ...second];
}

/** What a select cell offers, with the current pick marked. */
export function optionsOf(l: Line, col: string): { label: string; value: string; checked: boolean }[] {
  if (col === 'type') {
    const t = typeOf(l);
    return (t.options ?? []).map((o) => ({ ...o, checked: o.label === t.label }));
  }
  if (col === 'indirect') return indirectOptions(l).map((o) => ({ ...o, checked: o.value === indirectValue(l) }));
  if (col === 'timeUnit') return TIME_UNITS.map((u: any) => ({ label: u.label, value: u.key, checked: u.key === (l.timeUnit ?? 'month') }));
  if (col === 'vehicleType') return V.vehicleTypeOptions().map((o: any) => ({ ...o, checked: o.value === l.vehicleType,
    label: o.value === 'custom' && isCustomVehicle(l) && customVehicle(l) ? `Another type: ${customVehicle(l)}` : o.label }));
  return [];
}

/** The patch a select pick makes. */
export function selectPatch(l: Line, col: string, value: string): Record<string, unknown> {
  if (col === 'type') return typePatch(l, value);
  if (col === 'indirect') return indirectPatch(l, value);
  if (col === 'timeUnit') return { timeUnit: value, qtyUnit: (TIME_UNITS.find((u: any) => u.key === value) as any)?.plural ?? 'months' };
  if (col === 'vehicleType') return { vehicleType: value, ...(l.shape === SHAPES.AUTHORITY ? { gsaKey: gsaKeyForVehicle(l.vehicleKind, value) } : {}) };
  return {};
}

/** The value an in-place editor starts from. */
export function rawOf(l: Line, col: string): string {
  if (col === 'rate' && l.shape === SHAPES.AUTHORITY) return String(effectiveRate(l) || '');
  switch (col) {
    case 'name': return l.label ?? '';
    case 'staff': return String(l.staff ?? 1);
    case 'qty': case 'qty2': case 'count': case 'duration': case 'partialDays': case 'rate': case 'amount':
      /* An empty number opens empty, not on a 0 to delete first. */
      return l[col] ? String(l[col]) : '';
    case 'qtyUnit': return l.qtyUnit ?? '';
    case 'acct': return l.acctCode ?? '';
    case 'vehicleDesc': return l.desc ?? '';
    default: return '';
  }
}

export const num = (v: unknown) => {
  const n = parseFloat(String(v ?? '').replace(/[$,%\s]/g, ''));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

/** The patch an in-place edit makes. */
export function cellPatch(col: string, value: string, l?: Line): Record<string, unknown> {
  /* A line priced off a published table keeps its own rate apart from the table's. */
  if (col === 'rate' && l?.shape === SHAPES.AUTHORITY) return { rateOverride: num(value) };
  switch (col) {
    case 'name': return { label: value.trim() };
    case 'staff': return { staff: Math.max(1, Math.round(num(value))) };
    case 'qty': case 'qty2': case 'count': case 'duration': case 'partialDays': case 'rate': case 'amount':
      return { [col]: num(value) };
    case 'qtyUnit': return { qtyUnit: value.trim() };
    case 'acct': return { acctCode: value.trim() };
    /* Describing a vehicle is what makes it "another type": both land together. */
    case 'vehicleDesc': return { desc: value.trim(), ...selectPatch(l, 'vehicleType', 'custom') };
    default: return {};
  }
}

/** A trip's own two cells: where it goes, and how many times it happens. */
export const tripRaw = (key: string, col: string) =>
  col === 'occurrences' ? String(tripOf(key)?.occurrences ?? 1) : (tripOf(key)?.locality ?? '');
export const setTripCell = (key: string, col: string, value: string) =>
  patchTrip(key, col === 'occurrences' ? { occurrences: Math.max(1, Math.round(num(value))) } : { locality: value.trim() });

export function rateText(l: Line): string {
  if (isDerivedFringe(l)) return `${pct(l.pct ?? 0, 1)} of salary`;
  if (l.shape === SHAPES.LUMP) return '';
  /* No "/month" on a position's rate: its time unit is the next cell over. */
  return V.money(effectiveRate(l));
}

/** How the amount was reached, for the line's page. */
export function formulaText(l: Line): string {
  if (isDerivedFringe(l)) return `${pct(l.pct ?? 0, 1)} of this position's salary`;
  if (l.category === 'subcontracts') return `The total of this subcontract’s own budget: ${subCount(l)} ${subCount(l) === 1 ? 'line item' : 'line items'}`;
  if (l.shape === SHAPES.LUMP) return 'Entered as one amount';
  return `${V.qtyFactText(l, store.lines)} × ${V.money(effectiveRate(l))}`;
}

/** The formula behind an Amount cell, worked through to its result. A row in the
    work-element view shows a share of the line, so its formula starts there. */
export function amountFormula(l: Line, share?: number): string {
  const total = V.money(amountOf(l));
  const how = l.shape === SHAPES.LUMP && !isDerivedFringe(l) ? formulaText(l) : `${formulaText(l)} = ${total}`;
  if (share == null) return how;
  const pctShare = amountOf(l) ? Math.round((share / amountOf(l)) * 100) : 0;
  return `${pctShare}% of ${total} = ${V.money(share)}. The line: ${how}`;
}

/* ── Groups ────────────────────────────────────────────────────────────────── */
export interface Row { line?: Line; trip?: any; depth: number; share?: number }
export interface Group {
  key: string; label: string; icon: string; note?: string; rows: Row[]; count: number; sum: number;
  /** What "New" in this group makes: a category key, or '' to ask. */
  category: string; seed: Record<string, any>; addable: boolean;
}

const matches = (l: Line, vs: ViewState) => {
  if (vs.filter === 'attention' && !problemOf(l)) return false;
  if (vs.filter === 'marked' && !markOf(l)) return false;
  const q = vs.search.trim().toLowerCase();
  return !q || nameOf(l).toLowerCase().includes(q) || codeOf(l).toLowerCase().includes(q);
};

const sorted = (ls: Line[], vs: ViewState) =>
  vs.sort === 'amount' ? [...ls].sort((a, b) => amountOf(b) - amountOf(a))
  : vs.sort === 'name' ? [...ls].sort((a, b) => nameOf(a).localeCompare(nameOf(b)))
  : ls;

const sumOf = (rows: Row[]) =>
  Math.round(rows.reduce((a, r) => a + (r.line ? (r.share ?? amountOf(r.line)) : 0), 0) * 100) / 100;

/** What the fringe section says about itself: how it is budgeted, and the rate
    that Budget settings holds. */
const fringeNote = () =>
  fringeMode.mode === 'percent' ? `Calculated from the salary lines. Default rate ${pct(fringeDefaults.pct, 1)}, set in Budget settings.`
  : fringeMode.mode === 'categories' ? 'One total per benefit, for all staff.'
  : '';

export function groupsFor(vs: ViewState): Group[] {
  const lines = store.lines.filter((l) => matches(l, vs));
  const narrowed = vs.filter !== 'all' || !!vs.search.trim();
  const mk = (g: Omit<Group, 'count' | 'sum'>): Group => ({ ...g, count: g.rows.filter((r) => r.line).length, sum: sumOf(g.rows) });

  if (vs.view === 'category') {
    return categories
      .map((c: any) => {
        const own = lines.filter((l) => l.category === c.key);
        let rows: Row[];
        if (c.key === 'travel' && vs.sort === 'manual') {
          /* A trip is a row with its costs nested under it, the way a page holds
             sub-items. Travel that is not part of a trip sits beside the trips. */
          rows = [];
          for (const t of trips) {
            const kids = own.filter((l) => l.trip === t.key);
            if (narrowed && !kids.length) continue;
            rows.push({ trip: t, depth: 0 });
            if (!vs.closedTrips[t.key]) kids.forEach((l) => rows.push({ line: l, depth: 1 }));
          }
          own.filter((l) => !l.trip).forEach((l) => rows.push({ line: l, depth: 0 }));
        } else {
          rows = sorted(own, vs).map((l) => ({ line: l, depth: 0 }));
        }
        const all = store.lines.filter((l) => l.category === c.key);
        return {
          ...mk({ key: c.key, label: c.label, icon: c.key, note: c.derived ? fringeNote() : '',
            rows, category: c.key, seed: {}, addable: (!c.derived || fringeMode.mode === 'categories') && !narrowed }),
          /* Count and sum are the category's, even when its trips are folded. */
          count: narrowed ? own.length : all.length,
          sum: Math.round((narrowed ? own : all).reduce((a, l) => a + amountOf(l), 0) * 100) / 100,
        };
      })
      /* With no fringe budgeted there is no fringe section, not an empty one. */
      .filter((g: Group) => (!narrowed || g.count > 0) && !(g.key === 'personnel-fringe' && fringeMode.mode === 'none'));
  }

  if (vs.view === 'we') {
    const groups = workElements.map((we: any) => {
      const rows = sorted(lines.filter((l) => (l.allocations ?? {})[we.id] > 0), vs)
        .map((l) => ({ line: l, depth: 0, share: Math.round(amountOf(l) * l.allocations[we.id]) / 100 }));
      return mk({ key: `we:${we.id}`, label: `${we.id}. ${we.code} ${we.title}`, icon: 'we', rows, category: '', seed: { allocations: { [we.id]: 100 } }, addable: !narrowed });
    });
    const none = sorted(lines.filter((l) => !Object.keys(l.allocations ?? {}).length), vs).map((l) => ({ line: l, depth: 0 }));
    if (none.length) groups.push(mk({ key: 'we:', label: 'No work element', icon: 'we', rows: none, category: '', seed: {}, addable: false }));
    return groups.filter((g) => !narrowed || g.count > 0);
  }

  if (vs.view === 'code') {
    const codes = [...new Set(lines.map((l) => codeOf(l)))].sort((a, b) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)));
    return codes.map((code) =>
      mk({ key: `code:${code}`, label: code || 'No accounting code', icon: 'code',
        rows: sorted(lines.filter((l) => codeOf(l) === code), vs).map((l) => ({ line: l, depth: 0 })),
        category: '', seed: code ? { acctCode: code } : {}, addable: !narrowed && !!code }));
  }

  return [mk({ key: 'all', label: 'All line items', icon: 'all', rows: sorted(lines, vs).map((l) => ({ line: l, depth: 0 })), category: '', seed: {}, addable: !narrowed })];
}

/** What a "New" menu offers for a category: its line types, each with the seed that makes one. */
export function templatesFor(category: string, { inTrip = false } = {}): { label: string; hint?: string; seed: Record<string, any> | null; trip?: boolean }[] {
  switch (category) {
    case 'travel':
      return [
        ...(inTrip ? [] : [{ label: 'Trip', hint: 'A journey. Its line items go under it.', seed: null, trip: true }]),
        /* A travel cost belongs to a trip, which is where it says where it goes:
           outside one, the only thing to add is the trip. */
        ...(inTrip ? TRAVEL_KINDS.map((k: any) => ({ label: k.label, hint: [k.countLabel, k.durationLabel].filter(Boolean).join(' × '), seed: { travelKind: k.key } })) : []),
      ];
    case 'vehicles':
      return VEHICLE_KINDS.map((k: any) => ({ label: k.label, hint: k.gsaKind ? 'GSA rate' : '', seed: { vehicleKind: k.key } }));
    case 'meetings':
      return MEETING_KINDS.map((k: any) => ({ label: k.label, hint: k.unit ?? '', seed: { meetingKind: k.key } }));
    case 'other':
      return OTHER_KINDS.map((k: any) => ({ label: k.label, hint: k.unit ?? '', seed: { otherKind: k.key } }));
    case 'supplies':
      return [
        { label: 'Item', hint: 'quantity × cost per unit', seed: {} },
      ];
    case 'personnel-salary':
      return [{ label: 'Position', hint: 'time × staff × rate', seed: {} }];
    case 'subcontracts':
      return [{ label: 'Subcontract', hint: 'a budget of its own', seed: {} }];
    default:
      return [{ label: 'Line item', hint: 'quantity × cost', seed: {} }];
  }
}

/** Categories whose lines are named by their type (lodging, fuel), not by typed
    text: what is typed into a new line's first cell picks the type. */
export const namedByType = (category: string) => ['travel', 'vehicles'].includes(category);
export const addableCategories = () => categories.filter((c: any) => !c.derived).map((c: any) => ({ key: c.key, label: c.label }));

/* ── HTML ──────────────────────────────────────────────────────────────────── */
export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const P: Record<string, string> = {
  chevron: '<path d="m9 18 6-6-6-6"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  grip: '<circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/>',
  text: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
  hash: '<path d="M4 9h16"/><path d="M4 15h16"/><path d="M10 3 8 21"/><path d="M16 3l-2 18"/>',
  dollar: '<path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  sigma: '<path d="M18 7V4H6l6 8-6 8h12v-3"/>',
  select: '<circle cx="12" cy="12" r="10"/><path d="m8 10 4 4 4-4"/>',
  list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.46 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  open: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  link: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  'file-text': '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  table: '<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>',
};
export const ico = (name: string, size = 14) =>
  `<svg class="cbf-libss-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] ?? ''}</svg>`;

/** A group's icon: the category's own glyph, or a plain one for the other groupings. */
export function groupIco(key: string, size = 16) {
  const c = categoryOf(key) as any;
  if (!c) return ico(key === 'we' ? 'list' : key === 'code' ? 'hash' : 'table', size);
  const inner = c.iconPaths ?? P[c.icon] ?? '';
  return `<svg class="cbf-libss-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

/** The factor columns that hold words. Every other factor column holds a number,
    and a number is set flush right, heading included, so digits line up. */
const TEXT_FACTORS = new Set(['Time unit', 'Vehicle type', 'Unit']);
const NUMBER_FACTORS = new Set(['count', 'duration', 'partialDays', 'staff', 'qty', 'qty2']);

export interface Col { key: string; label: string; icon: string; num?: boolean; span?: number; slot?: number;
  /** The name cell IS the type picker: the line's name is only its type. */
  kind?: boolean;
  /** A heading too long for its own column runs over the next one too (`over`),
      and that next column then has no heading of its own (`under`). */
  over?: number; under?: boolean;
  /** Beyond the first release: the heading carries the MVP+ tag. */
  plus?: boolean }

/* The name and rate headings are the category's own, the same words the grid
   shows: a price is a "Cost per unit", a published or pay rate a "Rate". Only a
   fringe line's name differs, since here it is named for its position. */
const colsOf = (category: string) => (categories.find((c: any) => c.key === category) as any)?.columns ?? {};
const nameLabel = (category: string) => (category === 'personnel-fringe' ? 'Benefit' : colsOf(category).line);

/** The columns of a group. Grouped by category, a group shows its own factor
    columns. The other views mix categories, so they show what every line shares
    and state the multiplication as one calculated cell. */
export function columnsFor(vs: ViewState, category = ''): Col[] {
  const tail: Col[] = [
    { key: 'amount', label: 'Amount', icon: 'sigma', num: true },
    ...(SHOW_WE ? [{ key: 'we', label: 'Work elements', icon: 'list' }] : []),
    ...(mvp() ? [] : [{ key: 'acct', label: 'Accounting code', icon: 'text', plus: true }]),
    /* Whether the indirect rate reaches this line. A subcontract's own budget
       carries no indirect, so it has no such column. */
    ...(hasIndirect() ? [{ key: 'indirect', label: 'Indirect', icon: 'select' }] : []),
  ];
  const head: Col[] = [
    /* "Benefit" only when fringe is typed by benefit category; a calculated fringe
       line is named for its position. */
    { key: 'name', label: (category === 'personnel-fringe' && fringeMode.mode !== 'categories' ? '' : nameLabel(category)) || 'Line item', icon: 'text' },
    { key: 'type', label: 'Type', icon: 'select' },
  ];
  if (vs.view !== 'category') return [...head, { key: 'calc', label: 'Calculation', icon: 'sigma' }, ...tail];
  const labels = factorLabels(category);
  /* How the factors sit on the five columns. The last one takes what is left; a
     vehicle type is a long name and takes two. */
  const spans = category === 'vehicles' ? [2, 1, 1, 1] : labels.map((_, i) => (i === labels.length - 1 ? FACTOR_SLOTS - labels.length + 1 : 1));
  const slots: Col[] = labels.length
    ? labels.map((label, i) => ({ key: `f${i}`, label, icon: '', num: !TEXT_FACTORS.has(label), slot: i, span: spans[i] }))
    : [{ key: 'f0', label: '', icon: 'hash', slot: 0, span: FACTOR_SLOTS }];
  const rate: Col = { key: 'rate', label: colsOf(category).rate || 'Rate', icon: 'dollar', num: true };
  /* A position is read pay first: what it is paid, per what, for how long (the
     time sits beside the unit it is counted in), and last how many people, the
     multiplier that is usually 1. */
  /* It has no Type column either, so its name takes that column's room. */
  /* "Time budgeted" heads the number and its unit together, as "Duration or
     distance" does on a travel line item. */
  /* Five cells sit on the six shared factor columns, so one takes two. It is the
     time unit ("/pay period"), not Staff: Staff is a one-digit number and was
     18rem wide when it took the spare. */
  if (category === 'personnel-salary') return [{ ...head[0], span: 2 }, rate, { ...slots[2], span: 2 }, { ...slots[1], span: 1, over: 2 }, { ...slots[3], span: 1, under: true }, { ...slots[0], span: 1 }, ...tail];
  /* A subcontract has no type or rate on its row: the name, then the door into its
     own budget across everything up to the amount. */
  if (category === 'subcontracts') return [{ ...head[0], span: 2 }, { ...slots[0], span: FACTOR_SLOTS + 1 }, ...tail.map((c) => (c.key === 'acct' ? { ...c, label: '' } : c))];
  /* Travel and vehicle line items are named by their type and nothing else, so one
     cell does both jobs: it shows the type and picks it. A second column saying
     the same word, and a name repeating the trip's destination, are dropped. */
  /* "Duration or distance" does not fit a number's column, so it heads the number
     and its unit together; a second "Unit" heading beside it added nothing. */
  const fit = category === 'travel' ? slots.map((c, i) => (i === 2 ? { ...c, over: 2 } : i === 3 ? { ...c, under: true } : c)) : slots;
  if (namedByType(category)) return [{ ...head[0], span: 2, kind: true }, ...fit, rate, ...tail];
  return [...head, ...slots, rate, ...tail];
}
const gridOf = (vs: ViewState) =>
  (vs.view === 'category' ? ['name', 'type', 'fn', 'fu', 'fn', 'fu', 'fl', 'rate', 'amount', 'we', 'acct'] : ['name', 'type', 'calc', 'amount', 'we', 'acct'])
    .filter((k) => SHOW_WE || k !== 'we')
    .filter((k) => !mvp() || k !== 'acct')
    .concat(hasIndirect() ? ['indirect'] : []);

const weTags = (l: Line) =>
  V.allocEntries(l).map(([id, share]) => `<span class="cbf-libss__tag" data-we="${esc(id)}" title="${esc(weShort(id))}">${esc(id)} <span class="cbf-libss__tag-share">${share}%</span></span>`).join('');

/* esa-tooltip sets its own label type on what it wraps, so the cell's content
   sits in a span that restores the table's. */
const TIP_OPEN = '<span class="cbf-libss__tipbody typography-body-sm">';

/** One cell. Editable cells are buttons, so the table is walked with the keyboard
    and a cell says how it is edited; calculated cells are plain text. */
function td(l: Line, o: { col: string; label: string; inner: string; edit: Edit; num?: boolean; span?: number; empty?: string; why?: string; tip?: string; assumed?: boolean; need?: boolean }): string {
  if (o.tip) {
    /* A tooltip, not a title: it opens at once and is styled. Its text is also in
       the cell for a screen reader, which a hover never reaches. */
    const { tip, ...rest } = o;
    const plain = td(l, { ...rest, inner: `${o.inner}<span class="visually-hidden">. ${esc(tip)}</span>` });
    const open = plain.indexOf('>') + 1;
    return `${plain.slice(0, open)}<esa-tooltip class="cbf-libss__tip" position="left" text="${esc(tip)}">${TIP_OPEN}${plain.slice(open, -5)}</span></esa-tooltip></td>`;
  }
  if (o.assumed) o = { ...o, why: 'Filled in for you. Check it, then type over it or press Enter to keep it.', inner: `${o.inner}<span class="visually-hidden"> (filled in for you, not confirmed)</span>` };
  /* Shaded = you cannot type in it. That is also true of a value that is looked
     up or follows another line (a GSA lodging or per diem rate, the mileage
     rate, a quantity tied to another line): clicking it opens the line, where
     the place or the schedule it comes from is chosen, but the number itself is
     not typed. So it takes the locked shade too; only the name stays plain. */
  const fixed = !o.edit || (o.edit === 'peek' && o.col !== 'name');
  const attrs = `class="cbf-libss__cell${o.num ? ' cbf-libss__cell--num' : ''}${fixed ? ' cbf-libss__cell--ro' : ''}${o.assumed ? ' cbf-libss__cell--assumed' : ''}" data-col="${o.col}"${(o.span ?? 1) > 1 ? ` colspan="${o.span}"` : ''}`;
  if (!o.edit) return `<td ${attrs}><span class="cbf-libss__ro"${o.why ? ` title="${esc(o.why)}"` : ''}>${o.inner}</span></td>`;
  const label = `${o.label}, ${nameOf(l) || 'untitled line item'}`;
  return `<td ${attrs}><button type="button" class="cbf-libss__cellbtn" data-cell data-id="${esc(l.id)}" data-col="${o.col}" data-edit="${o.edit}" aria-label="${esc(label)}"${o.why ? ` title="${esc(o.why)}"` : ''}>${o.inner || (o.empty ? `<span class="cbf-libss__empty${o.need ? ' cbf-libss__empty--need' : ''}">${o.empty}</span>` : '')}</button></td>`;
}

function cell(l: Line, c: Col, row: Row, slot: number): string {
  if (c.key.startsWith('f') && l.category === 'subcontracts') {
    /* Where another line has its quantities, a subcontract has a whole budget. */
    const n = subCount(l);
    return `<td class="cbf-libss__cell" data-col="sub" colspan="${c.span ?? 1}"><button type="button" class="cbf-libss__cellbtn cbf-libss__subbtn" data-cell data-id="${esc(l.id)}" data-col="sub" data-edit="sub" aria-label="Open the budget of ${esc(nameOf(l) || 'this subcontract')}">${ico('table')}<span>${n ? `${n} ${n === 1 ? 'line item' : 'line items'} in its own budget` : 'No line items yet'}</span><span class="cbf-libss__subgo">Open budget${ico('chevron')}</span></button></td>`;
  }
  if (c.key.startsWith('f')) {
    const f = factorsOf(l)[slot] ?? null;
    if (!f) return `<td class="cbf-libss__cell cbf-libss__cell--ro" data-col="${c.key}"${(c.span ?? 1) > 1 ? ` colspan="${c.span}"` : ''}></td>`;
    return td(l, { col: f.key, label: c.label, inner: esc(f.text), edit: locked() ? null : f.edit, span: c.span, why: f.why, num: NUMBER_FACTORS.has(f.key),
      assumed: isAssumed(l, f.key), need: NUMBER_FACTORS.has(f.key),
      empty: NUMBER_FACTORS.has(f.key) ? 'Enter' : f.key === 'qtyUnit' ? 'Add a unit' : f.key === 'vehicleType' ? (isCustomVehicle(l) ? 'Describe the vehicle' : 'Pick a type') : '' });
  }
  const edit = editOf(l, c.key);
  const base = { col: c.key, label: c.label, edit, num: c.num };
  switch (c.key) {
    case 'type': {
      const spec = typeOf(l);
      const t = spec.label;
      /* A type's color is its place in its category's own list, so the same type
         is the same color on every line item and a new line item changes none. A
         type nobody picked (calculated, a benefit total) stays neutral. */
      const at = spec.options?.findIndex((o) => o.label === t) ?? -1;
      const tone = at >= 0 ? ` data-tone="${(at % TYPE_TONES) + 1}"` : '';
      return td(l, { ...base, inner: t ? `<span class="cbf-libss__tag" data-kind="type"${tone}>${esc(t)}</span>` : '' });
    }
    case 'rate': return td(l, { ...base, inner: esc(rateText(l)), why: isDerivedFringe(l) ? 'Calculated from the salary lines' : isScheduleRated(l) && !isCustomVehicle(l) ? 'A published rate. Open the line item to change it.' : '' });
    case 'calc': return td(l, { ...base, inner: esc(formulaText(l)), why: 'Open the line item to change these numbers' });
    case 'amount': return td(l, { ...base, inner: esc(V.money(row.share ?? amountOf(l))), tip: amountFormula(l, row.share) });
    case 'we': return td(l, { ...base, inner: weTags(l) });
    case 'acct': return td(l, { ...base, inner: esc(codeOf(l)), empty: 'Add a code', assumed: isAssumed(l, 'acct') });
    /* A line that differs from its group says so in words. It used to be drawn
       as a chip, which read as an inconsistency: nothing said what the chip meant. */
    case 'indirect': {
      const text = esc(indirectText(l));
      return td(l, { ...base, inner: indirectDiffers(l) ? `${text} · this line only` : text, why: indirectWhy(l) });
    }
    default: return '';
  }
}

function lineRow(row: Row, cols: Col[]): string {
  const l = row.line!;
  const name = nameOf(l);
  const problem = problemOf(l);
  const notes = store.comments[l.id]?.length ?? 0;
  const derived = isDerivedFringe(l);
  const edit = editOf(l, 'name');
  /* The type as the name: just the type under a trip, which states the place; with
     the place where no trip row does (a travel line item on its own). */
  const kind = cols[0].kind && !!typeOf(l).options;
  /* Locked, the type is shown and not picked: the cell opens the line instead. */
  const pick = kind && !locked();
  const mark = markOf(l);
  const shown = !kind ? name : l.shape === SHAPES.TRAVEL && !l.trip ? name : typeOf(l).label;
  const nameCell = `
    <td class="cbf-libss__cell cbf-libss__cell--name" data-col="name" data-depth="${row.depth}"${(cols[0].span ?? 1) > 1 ? ` colspan="${cols[0].span}"` : ''}>
      <span class="cbf-libss__name">
        <button type="button" class="cbf-libss__cellbtn" data-cell data-id="${esc(l.id)}" data-col="${pick ? 'type' : 'name'}" data-edit="${pick ? 'select' : edit}" aria-label="${pick ? 'Type' : esc(cols[0].label || 'Line item')}, ${esc(name || 'untitled line item')}">
          ${shown ? esc(shown) : '<span class="cbf-libss__empty">Untitled</span>'}
        </button>
        ${problem ? `<span class="cbf-libss__flag" title="${esc(problem)}">${ico('alert')}<span class="visually-hidden">${esc(problem)}</span></span>` : ''}
        ${/* bcn-lego-checked: the COR's mark is a row control like "Open" beside it, repainted in the browser with the row, so it is a button here and not the server-rendered esa-icon-button. */''}
        ${mark ? `<button type="button" class="cbf-libss__mark" data-open="${esc(l.id)}" data-focus="mark" data-sev="${esc(mark.severity)}"${markDone(l) ? ' data-done' : ''} title="${esc(markText(l))}">${ico(markDone(l) ? 'check' : 'flag')}<span class="cbf-libss__mark-hit" aria-hidden="true"></span><span class="visually-hidden">BPA review. ${esc(markText(l))}. ${markQuick() ? 'Open the line item to change the mark.' : 'Open the line item.'}</span></button>`
          : markQuick() ? `<button type="button" class="cbf-libss__mark cbf-libss__mark--add" data-open="${esc(l.id)}" data-focus="mark" title="Mark this line item">${ico('flag')}<span class="cbf-libss__mark-hit" aria-hidden="true"></span><span class="visually-hidden">Mark ${esc(name || 'this line item')} for the vendor</span></button>` : ''}
        ${notes ? `<span class="cbf-libss__notes" data-mvp-plus title="${notes} comment${notes === 1 ? '' : 's'}">${ico('message')}${notes}</span>` : ''}
        <button type="button" class="cbf-libss__open" data-open="${esc(l.id)}" aria-label="Open ${esc(name || 'untitled line item')}">${ico('open')}Open</button>
      </span>
    </td>`;
  return `
    <tr class="cbf-libss__row" data-id="${esc(l.id)}"${derived ? ' data-derived' : ''}${problem ? ' data-problem' : ''}${mark ? ' data-marked' : ''}>
      <td class="cbf-libss__gutter">${derived || locked() ? '' : `<button type="button" class="cbf-libss__handle" data-row-menu="${esc(l.id)}" draggable="true" aria-haspopup="menu" title="Drag to move. Click for actions." aria-label="Actions for ${esc(name || 'untitled line item')}">${ico('grip')}</button>`}</td>
      ${nameCell}
      ${cols.slice(1).map((c) => cell(l, c, row, c.slot ?? 0)).join('')}
    </tr>`;
}

/** A trip, in the travel group. How many times it happens multiplies every cost
    under it, so that number is a cell of the trip's own. */
function tripRow(t: any, vs: ViewState, span: number): [string, string] {
  const open = !vs.closedTrips[t.key];
  const kids = store.lines.filter((l) => l.trip === t.key);
  const total = Math.round(kids.reduce((a, l) => a + amountOf(l), 0) * 100) / 100;
  const n = t.occurrences ?? 1;
  const head = `
    <tr class="cbf-libss__row cbf-libss__row--trip" data-trip="${esc(t.key)}">
      <td class="cbf-libss__gutter"></td>
      <td class="cbf-libss__cell cbf-libss__cell--name" data-col="name" colspan="2">
        <span class="cbf-libss__name">
          <button type="button" class="cbf-libss__caret" data-toggle-trip="${esc(t.key)}" aria-expanded="${open}" aria-label="${open ? 'Hide' : 'Show'} the line items of the trip to ${esc(tripLabel(t))}">${ico('chevron')}</button>
          <button type="button" class="cbf-libss__cellbtn" data-cell data-trip-cell="${esc(t.key)}" data-col="name" data-edit="text" aria-label="Destination of the trip, ${esc(tripLabel(t))}">
            ${ico('pin')}<span class="cbf-libss__trip-name">${esc(tripLabel(t))}</span>${t.purpose ? `<span class="cbf-libss__sub">${esc(t.purpose)}</span>` : ''}
          </button>
          <button type="button" class="cbf-libss__open" data-open-trip="${esc(t.key)}" aria-label="Open the trip to ${esc(tripLabel(t))}">${ico('open')}Open</button>
        </span>
      </td>
      <td class="cbf-libss__cell cbf-libss__cell--num${locked() ? ' cbf-libss__cell--ro' : ''}" data-col="occurrences"><button type="button" class="cbf-libss__cellbtn" data-cell data-trip-cell="${esc(t.key)}" data-col="occurrences" data-edit="number" aria-label="Times the trip to ${esc(tripLabel(t))} happens" title="Every line item under this trip repeats this many times">${n}</button></td>
      <td class="cbf-libss__cell cbf-libss__cell--ro"><span class="cbf-libss__ro">${n === 1 ? 'time' : 'times'}</span></td>
      <td class="cbf-libss__cell cbf-libss__cell--ro" colspan="${FACTOR_SLOTS - 2}"><span class="cbf-libss__ro">${kids.length} line item${kids.length === 1 ? '' : 's'}</span></td>
      <td class="cbf-libss__cell cbf-libss__cell--ro" data-col="rate"></td>
      <td class="cbf-libss__cell cbf-libss__cell--num cbf-libss__cell--ro" data-col="amount"><esa-tooltip class="cbf-libss__tip" position="left" text="${esc(kids.length ? `${kids.map((l) => V.money(amountOf(l))).join(' + ')} = ${V.money(total)}` : 'The sum of this trip’s line items')}">${TIP_OPEN}<span class="cbf-libss__ro">${esc(V.money(total))}<span class="visually-hidden">. The sum of this trip’s line items</span></span></span></esa-tooltip></td>
      ${SHOW_WE ? '<td class="cbf-libss__cell cbf-libss__cell--ro" data-col="we"></td>' : ''}
      <td class="cbf-libss__cell cbf-libss__cell--ro" data-col="acct"></td>
    </tr>`;
  const add = open && !locked() ? `<tr class="cbf-libss__new cbf-libss__new--sub"><td class="cbf-libss__gutter"></td><td data-depth="1"><button type="button" class="cbf-libss__newbtn" data-new="travel" data-new-trip="${esc(t.key)}">${ico('plus')}New line item for this trip</button></td><td colspan="${span - 1}"></td></tr>` : '';
  return [head, add];
}

/** Trip rows are followed by their "new cost" row, which belongs AFTER the trip's
    costs, so a trip's block is assembled rather than mapped row by row. */
function rowsHtml(g: Group, vs: ViewState, cols: Col[], span: number): string {
  let out = '';
  let pendingNew = '';
  for (const r of g.rows) {
    if (r.trip) {
      out += pendingNew;
      const [head, add] = tripRow(r.trip, vs, span);
      out += head;
      pendingNew = add;
    } else {
      if (r.depth === 0) { out += pendingNew; pendingNew = ''; }
      out += lineRow(r, cols);
    }
  }
  return out + pendingNew;
}

const headRow = (cols: Col[]) => `
  <tr class="cbf-libss__heads">
    <th class="cbf-libss__gutter" aria-hidden="true"></th>
    ${cols.filter((c) => !c.under).map((c) => `<th scope="col" class="cbf-libss__th${c.num && !c.over ? ' cbf-libss__th--num' : ''}" data-col="${c.key}"${(c.over ?? c.span ?? 1) > 1 ? ` colspan="${c.over ?? c.span}"` : ''}>${c.label ? `${c.icon ? ico(c.icon) : ''}<span>${c.label}</span>${c.plus && plusTag() ? `&ensp;${plusTag()}` : ''}` : ''}</th>`).join('')}
  </tr>`;

export function tableHtml(vs: ViewState): string {
  const groups = groupsFor(vs);
  const grid = gridOf(vs);
  const span = grid.length;
  const byCategory = vs.view === 'category';
  /* Widths hang on <col>, because with a heading row per group no single row
     speaks for the whole table. */
  const head = `<colgroup><col data-col="gutter">${grid.map((k) => `<col data-col="${k}">`).join('')}</colgroup>${byCategory ? '' : `<thead>${headRow(columnsFor(vs))}</thead>`}`;
  /* An empty budget (a new subcontract's) still shows its sections, each with its
     "New line"; only a search or filter that matches nothing replaces the table. */
  if (!groups.some((g) => g.count) && (vs.filter !== 'all' || vs.search.trim())) {
    const why = vs.search.trim() ? `No line items match "${esc(vs.search.trim())}".` : vs.filter === 'attention' ? 'No line items need attention.' : 'No line items yet.';
    return `${head}<tbody><tr><td colspan="${span + 1}" class="cbf-libss__none">${why}</td></tr></tbody>`;
  }
  const single = vs.view === 'all';
  const body = groups.map((g) => {
    const open = !vs.collapsed[g.key];
    const cols = columnsFor(vs, g.category);
    const header = single ? '' : `
      <tr class="cbf-libss__group">
        <th colspan="${span + 1}" scope="colgroup">
          <span class="cbf-libss__grouphead">
            <button type="button" class="cbf-libss__toggle" data-toggle-group="${esc(g.key)}" aria-expanded="${open}">
              ${ico('chevron')}${groupIco(g.icon === 'we' || g.icon === 'code' || g.icon === 'all' ? g.icon : g.key)}<span class="cbf-libss__grouplabel">${esc(g.label)}</span>
            </button>
            <span class="cbf-libss__count">${g.count}</span>
            ${open ? '' : `<span class="cbf-libss__groupsum">${esc(V.money(g.sum))}</span>`}
            ${open && g.note ? `<span class="cbf-libss__groupnote">${esc(g.note)}</span>` : ''}
          </span>
        </th>
      </tr>`;
    if (!open) return `<tbody data-group="${esc(g.key)}">${header}</tbody>`;
    const add = g.addable && !locked() ? `
      <tr class="cbf-libss__new">
        <td class="cbf-libss__gutter"></td>
        <td><button type="button" class="cbf-libss__newbtn" data-new="${esc(g.category)}" data-new-group="${esc(g.key)}">${ico('plus')}New line item</button></td>
        <td colspan="${span - 1}"></td>
      </tr>` : '';
    const before = grid.indexOf('amount');
    const calc = `
      <tr class="cbf-libss__calc">
        <td class="cbf-libss__gutter"></td>
        <td colspan="${before}"><span class="cbf-libss__calclabel">Count</span> ${g.count}</td>
        <td class="cbf-libss__cell--num"><span class="cbf-libss__calclabel">Sum</span> ${esc(V.money(g.sum))}</td>
        <td colspan="${span - before - 1}"></td>
      </tr>`;
    return `<tbody data-group="${esc(g.key)}">${header}${byCategory ? headRow(cols) : ''}${rowsHtml(g, vs, cols, span)}${add}${calc}</tbody>`;
  }).join('');
  return head + body;
}

/* ── What the reconciliation rail is told ────────────────────────────────────
   cbf-lib-reconcile-rail is /lib-entry's, and it listens for the grid's
   'cbf-lib:totals'. This is that event's detail, from this store's lines: the
   money, and the engine's whole gate and COR notes, so the rail reads the same
   here as beside the grid. The contract's budget only: a subcontract's has no
   ceiling and no submit. */
export function reconciliation() {
  const p = priced();
  const t = p.totals;
  return {
    lines: store.lines,
    amounts: p.amounts,
    config: store.cfg,
    total: t.total,
    direct: t.direct,
    indirect: t.indirect,
    indirectBase: t.indirectBase,
    excluded: t.excluded,
    excludedBy: t.excludedBy,
    remaining: t.remaining,
    pctOfValue: t.pctOfValue,
    checks: submitChecksFor(store.lines, store.cfg),
    advisories: advisoriesFor(store.lines, store.cfg),
  };
}

/* ── The page's own rollups ────────────────────────────────────────────────── */
export function rollups() {
  const t = priced().totals;
  return {
    sub: store.sub?.name ?? '',
    direct: V.money(t.direct),
    total: V.money(t.total),
  };
}
