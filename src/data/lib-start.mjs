// How a line item budget BEGINS, and how an approved one CHANGES.
//
// ── The four ways in ────────────────────────────────────────────────────────
// A vendor reaches the LIB in one of four situations, and they are not four
// choices on one menu. Three of them start a budget that does not exist yet:
//
//   COPY     a renewal. Last year's contract on the same project already holds
//            most of this year's lines, so the whole budget comes across and the
//            vendor edits the differences. The system knows which contract came
//            before this one, so it names it instead of asking.
//   IMPORT   the vendor keeps the budget in Excel and uploads it.
//   BLANK    a new project with nothing to reuse.
//
// The fourth is not a start at all:
//
//   CHANGE   a contract change request (CCR). The budget exists and BPA approved
//            it; the vendor proposes a new version. It begins from the approved
//            budget, never from the start screen, and everything about it is a
//            comparison: what was approved, what is proposed, the difference.
//
// ── One comparison, two baselines ───────────────────────────────────────────
// A renewal and a change request are the same question asked of two different
// baselines: "what is different from the budget we already agreed to?" For a
// change request the baseline is this contract's approved version. For a renewal
// it is last year's budget. So the comparison is built once (diffBudget below,
// rendered by cbf-lib-change-panel) and both paths use it.
//
// INVENTED, NOT DERIVED. The change request number comes from the contract
// header's CCR stage (contract-nav-v4.mjs); its dates, types and the approved
// version below are mock. CCR and line item transfer flows are still out of
// discovery scope (docs/lib-discovery-requirements.md, 3.4), so the three change
// types are a proposal to take to that session, not a finding from it.

import { SHAPES, contract, categories, priceLines, gsaKeyForVehicle, isDerivedFringe, usd, qtyFmt } from './lib-entry.mjs';
import { ORG_CONTRACTS, copyRecordOf } from './lib-org-contracts.mjs';

// ── Starting a budget ───────────────────────────────────────────────────────

/** The contract this one renews: the organization's previous contract on the same project. */
export const predecessor = () => ORG_CONTRACTS.find((c) => c.project === contract.project) ?? null;

/** Prefix of a baseline line id; a copied line carries it as `baseId`. */
const BASE = 'base-';

/**
 * Another contract's budget as a baseline: its lines priced on their own, with
 * no indirect (the rate is this contract's to set, so only direct costs compare).
 */
export function budgetOf(source) {
  const lines = source.lines.map((l, i) => {
    const rec = { ...copyRecordOf(l), id: `${BASE}${i}` };
    if (rec.shape === SHAPES.AUTHORITY) rec.gsaKey = gsaKeyForVehicle(rec.vehicleKind, rec.vehicleType);
    return rec;
  });
  const amounts = priceLines(lines, { appliesTo: [], rate: 0 }).amounts;
  const direct = lines.reduce((sum, l) => sum + (amounts[l.id] ?? 0), 0);
  return { lines, amounts, total: direct };
}

/** The line and section counts and the direct total a start card states. */
export function budgetSummary(source) {
  const b = budgetOf(source);
  return {
    lines: b.lines.length,
    sections: new Set(b.lines.map((l) => l.category)).size,
    direct: b.total,
  };
}

/** A source line as the grid's import door takes it, tied back to its baseline line. */
export const copyRecordWithBase = (line, index) => ({ ...copyRecordOf(line), baseId: `${BASE}${index}` });

// ── How this budget shows fringe ────────────────────────────────────────────
// A setup choice the vendor makes once, and not on the start screen: it means
// nothing until there is a salary line, and a copied budget already made it.
// So Budget settings (cbf-lib-settings) opens once when the first salary line
// arrives on a new budget, the choice comes across with a whole-budget copy, and
// it is changed afterward in Budget settings like every other setting. In the prototype the
// setting IS the "Fringe shown as" lens, so choosing sets the lens the way the
// lens sets itself and the grid follows.

/** sessionStorage: the lens's own key, and whether the vendor has chosen. */
const FRINGE_KEY = 'cbf-lib-fringe';
const FRINGE_CHOSEN_KEY = 'cbf-lib-fringe-chosen';

export const fringeChosen = () => {
  try { return window.sessionStorage?.getItem(FRINGE_CHOSEN_KEY) === '1'; } catch { return false; }
};

/** Set how the budget shows fringe, and remember that it was a choice. */
export function chooseFringe(value) {
  const html = document.documentElement;
  try {
    window.sessionStorage?.setItem(FRINGE_CHOSEN_KEY, '1');
    window.sessionStorage?.setItem(FRINGE_KEY, value);
  } catch {
    /* no storage: the choice still holds for this page */
  }
  if (html.dataset.cbfFringe === value) return;
  html.dataset.cbfFringe = value;
  document.dispatchEvent(new CustomEvent('cbf-fringe:change', { detail: { value, switched: true } }));
}

// ── Changing an approved budget ─────────────────────────────────────────────

/** The stage of the contract header's lens in which a change request is open. */
export const CHANGE_STAGE = 'change';
/** The stage in which the budget is approved and nothing is open on it. */
export const APPROVED_STAGE = 'issued';

/** sessionStorage: the details the vendor gave when starting the change request. */
export const CHANGE_KEY = 'cbf-lib-change';

export const CHANGE_TYPES = [
  {
    key: 'value',
    label: 'Budget increase or decrease',
    help: 'The contract value changes, and the budget total changes with it.',
  },
  {
    key: 'transfer',
    label: 'Line item transfer',
    help: 'Money moves between lines. The budget total stays the same.',
  },
  {
    key: 'rate',
    label: 'New indirect rate',
    help: 'A newly approved rate applies from a date. Update the indirect block under the budget.',
  },
];
export const changeType = (key) => CHANGE_TYPES.find((t) => t.key === key) ?? CHANGE_TYPES[0];

export const changeRequest = {
  number: 'CCR-61204',
  /** The version being drafted, and the approved one it is compared with. */
  version: 2,
  baseVersion: 1,
  approvedOn: '04/14/2026',
  startedOn: '07/21/2026',
  type: 'value',
  reason:
    'Adds the September hatchery practices workshop in Boise and raises the juvenile tagging target, '
    + 'so PIT tags and the genetics laboratory analysis both go up.',
};

/** The change request details: the seed, with whatever the vendor typed over it. */
export function loadChange() {
  try {
    const stored = JSON.parse(window.sessionStorage?.getItem(CHANGE_KEY) ?? 'null');
    return { ...changeRequest, ...(stored ?? {}) };
  } catch {
    return { ...changeRequest };
  }
}
export function saveChange(patch) {
  try {
    window.sessionStorage?.setItem(CHANGE_KEY, JSON.stringify(patch));
  } catch {
    /* no storage: the seeded details stay on screen */
  }
}

/**
 * The APPROVED version, rebuilt from the live budget by undoing the seeded
 * change request. Derived from the grid's own lines (not from costLines) so the
 * lines the grid generates, the fringe rows above all, are in both versions and
 * never read as a change.
 *
 * What version 2 did, each visible in the grid and tied to the seeded review:
 *   · added the Boise workshop trip (the COR's required mark sits on its lodging)
 *   · raised PIT tags from 2,000 to 2,400 (the COR's question asks which change did)
 *   · raised the genetics laboratory lump from $26,500 to $28,000
 *   · office rent went from $875 to $900 a month
 *   · dropped a conference registration
 */
const SEED_ADDED_TRIP = 'workshop';
const SEED_WAS = {
  'sup-f2': { qty: 2_000 },
  'sub-1': { amount: 26_500 },
  'rnt-1': { rate: 875 },
};
const SEED_REMOVED = [
  {
    id: 'mtg-0', category: 'meetings', shape: SHAPES.QTY_RATE, kind: 'registration', meetingKind: 'registration',
    label: 'Regional hatchery managers conference, registration', qty: 2, qtyUnit: 'registrations', rate: 450,
    acctCode: '5300', allocations: {},
  },
];

export function approvedFrom(liveLines) {
  const lines = liveLines
    .filter((l) => l.trip !== SEED_ADDED_TRIP)
    .map((l) => ({ ...l, ...(SEED_WAS[l.id] ?? {}) }));
  return [...lines, ...SEED_REMOVED.map((l) => ({ ...l }))];
}

// ── The comparison ──────────────────────────────────────────────────────────

/** The typed values a line can differ in, in the order a reader checks them. */
const FIELDS = [
  ['staff', 'Staff', qtyFmt],
  ['count', 'Count', qtyFmt],
  ['qty', 'Quantity', qtyFmt],
  ['duration', 'Duration', qtyFmt],
  ['rate', 'Rate', (n) => usd(n, { cents: true })],
  ['amount', 'Amount', (n) => usd(n)],
];

const cents = (n) => Math.round((n ?? 0) * 100);
const categoryRank = (key) => {
  const i = categories.findIndex((c) => c.key === key);
  return i < 0 ? categories.length : i;
};

/**
 * Every difference between two versions of a budget.
 *
 * `base` and `now` are { lines, amounts }. A line in `now` is matched to the
 * baseline by `baseId` when it carries one (a copied or restored line), else by
 * its own id. Returns one entry per line that was added, changed or removed, in
 * section order:
 *   { id, kind, category, line, was, now, delta, facts: [text] }
 * `id` is the LIVE line's id for added and changed lines, and the baseline
 * line's id for a removed one (it has no live line).
 *
 * `skip(line)` leaves a line out of the comparison on both sides.
 */
export function diffBudget(base, now, skip = () => false) {
  const keyOf = (l) => l.baseId ?? l.id;
  const baseById = new Map(base.lines.map((l) => [l.id, l]));
  const live = new Set(now.lines.map(keyOf));
  const out = [];

  now.lines.forEach((l) => {
    if (skip(l)) return;
    const b = baseById.get(keyOf(l));
    const amount = now.amounts[l.id] ?? 0;
    if (!b) {
      out.push({ id: l.id, kind: 'added', category: l.category, line: l, was: null, now: amount, delta: amount, facts: [] });
      return;
    }
    const was = base.amounts[b.id] ?? 0;
    /* A derived line (fringe) has no typed values of its own; only its amount moves. */
    const facts = isDerivedFringe(l)
      ? []
      : /* Only a value the baseline actually typed can have changed. The grid
           fills defaults into a line it adds (one staff member, a generated
           name), and a default arriving is not an edit. */
        FIELDS.filter(([f]) => b[f] != null && b[f] !== (l[f] ?? null))
          .map(([f, label, fmt]) => `${label} ${fmt(b[f] ?? 0)} → ${fmt(l[f] ?? 0)}`);
    if (b.label && b.label !== (l.label ?? '') && !isDerivedFringe(l)) facts.push('Description edited');
    if (cents(amount) === cents(was) && !facts.length) return;
    out.push({ id: l.id, kind: 'changed', category: l.category, line: l, was, now: amount, delta: amount - was, facts });
  });

  base.lines.forEach((b) => {
    if (skip(b) || live.has(b.id)) return;
    const was = base.amounts[b.id] ?? 0;
    out.push({ id: b.id, kind: 'removed', category: b.category, line: b, was, now: null, delta: -was, facts: [] });
  });

  return out.sort((a, b) => categoryRank(a.category) - categoryRank(b.category));
}

/** A signed dollar difference: "+$940", "−$900", "$0". */
export const signedUsd = (n) => {
  const c = cents(n);
  if (c === 0) return usd(0);
  return `${c > 0 ? '+' : '−'}${usd(Math.abs(n))}`;
};
