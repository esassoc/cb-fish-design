// lib-entry-view — the LIB grid's view derivations, in ONE place.
//
// ── Why this module exists ──────────────────────────────────────────────────
// An Astro component that server-renders a grid AND keeps it live in the browser
// has two execution scopes: the frontmatter (SSR) and the client <script>. They
// share no bindings, so every helper used by both was WRITTEN TWICE — 77 of them
// in cbf-lib-cost-table.astro alone, 54 in the sheet's table. Then three more
// surfaces (the sheet, the line editor, the wizard) copied the same helpers a
// third and fourth time.
//
// That is not a tidiness problem, it is a correctness one, and it had already
// produced bugs:
//   · qtyFactText lost its travel branch in the client copy only, so the COR lens
//     server-rendered "2 trips × 2 rooms × 1 night" and then degraded to a bare
//     quantity the moment any edit repainted the row.
//   · the second-quantity control was suppressed for personnel in the client copy
//     but not in the SSR markup, so a personnel line shipped with an affordance
//     that vanished on first repaint.
//   · a position-label change fixed in the main grid propagated into the sheet's
//     line editor by copy-paste, bug included.
//
// Every function here is PURE and takes what it needs explicitly — no closure
// over `lines`, `priced` or `cfg`. That is the whole trick: the frontmatter binds
// them to its static `priceLines()` result, the client binds them to its live
// mutable state, and both run the same body. A surface can no longer drift from
// itself, because there is only one copy to drift from.
//
// Consumers bind rather than re-implement:
//     import * as V from '../../lib/lib-entry-view';
//     const displayLabel = (l: any) => V.displayLabel(l, lines);
//     const capPass      = (l: any) => V.capPass(l, priced.amounts);
// which keeps every existing call site unchanged.

import {
  SHAPES,
  categories,
  indirectScopes,
  categoryFixedUnit,
  effectiveQty,
  baseLabelFor,
  gsaRate,
  gsaRatesFor,
  gsaRatesForVehicleKind,
  isScheduleRated,
  weLabel,
  contract,
  contractMonths,
  rosterFor,
  tripOf,
  tripLabel,
  personnelTypeLabel,
  TIME_UNITS,
  timeUnit,
  isSalaryLine,
  timeInMonths,
  periodProblem,
  travelKind,
  travelChain,
  travelLabel,
  FISCAL_YEARS,
  hasStandardRate,
  standardNeedsLocality,
  resolveLocality,
  perDiemFor,
  standardOn,
  standardRateOn,
  standardSourceText,
  typedRateText,
  fringeLabel,
  fringePctOf,
  fringeOnLine,
  isDerivedFringe,
  TRAVEL_KINDS,
  VEHICLE_KINDS,
  VEHICLE_TYPES,
  MEETING_KINDS,
  OTHER_KINDS,
  vehicleKind,
  vehicleTypeLabel,
  gsaCompareRate,
  kindOfLine,
  isVendorDefined,
  isFringeOverride,
  fringeDefaults,
  DEFAULT_FRINGE_PCT,
  personnelSplit,
  staffOf,
  acctCodeOf,
  needsSeason,
  seasonLabel,
  tripFullCost,
  trips,
  perItemCost,
  onThreshold,
  thresholdTargetFor,
  isClassOverride,
  canOverrideThreshold,
  thresholdTested,
  filingConsequence,
  equipmentClassLabel,
  countOf,
  usd,
  pct,
  qtyFmt,
} from '../data/lib-entry.mjs';

type Line = any;
type Amounts = Record<string, number>;

/* ── Money / quantity text ─────────────────────────────────────────────────── */
export const cents = (n: number) => Math.abs((n ?? 0) % 1) > 0.0001;
export const money = (n: number) => usd(n, { cents: cents(n) });
/* Field values keep thousands separators (parsed back out on edit) and are never
   rewritten while the vendor types, so the caret can't jump. */
export const numText = (n: number | null | undefined) =>
  n == null ? '' : cents(n) ? String(n) : n.toLocaleString('en-US');

/* ── The GSA reference — VEHICLES only, and a NOTE rather than a gate ──────────
   Travel used to live here too: its rate came off the schedule and the vendor
   could override it, so the gate asked whether the override cleared the ceiling.
   Travel has since inverted — the typed rate is the default and claiming a
   published one is an explicit act (see the standard-rate helpers below) — so a
   travel line can no longer be "over ceiling": it either IS the published rate
   or makes no claim on it. What is left under this heading is the vehicle lines,
   read against the GSA Fleet rate for their TYPE.

   Above the GSA rate is no longer a failure. CORs asked for the flexibility to
   support vendors who do not pay GSA rates, so an override above it — or a
   commercial or motor-pool rate above it — is stated on the row and noted for
   the COR (see advisoriesFor), and blocks nothing. */
export const gsaOf = (l: Line) => gsaRate(l.gsaKey);
export const overridden = (l: Line) => isScheduleRated(l) && l.rateOverride != null;
export const gsaOver = (l: Line) => {
  const g = gsaOf(l);
  return !!(g && l.rateOverride != null && l.rateOverride > g.ceiling);
};
export const gsaSrcText = (l: Line) => {
  const g = gsaOf(l);
  /* Says where the number comes from: the vehicle TYPE looks the row up. */
  if (!g && (l as any).vehicleType === 'custom') return 'GSA has no rate for a type that isn’t on the list. Enter yours.';
  if (!g) return 'Pick a vehicle type to look up its GSA rate.';
  return overridden(l)
    ? `GSA rate for this type: ${money(g.rate)}.`
    : `GSA Fleet rate for ${g.season}.`;
};
/** The note an above-GSA rate carries — information for the COR, not an error. */
export const gsaErrText = (l: Line) => {
  const g = gsaOf(l);
  if (l.shape !== SHAPES.AUTHORITY) {
    const cmp = gsaCompareRate(l);
    if (cmp == null) return '';
    return `${money((l.rate ?? 0) - cmp)} more than the ${money(cmp)} GSA rate for this type.`;
  }
  if (!g || l.rateOverride == null) return '';
  return `${money(l.rateOverride - g.ceiling)} more than the ${money(g.ceiling)} GSA rate for this type.`;
};
export const gsaLabel = (l: Line) => {
  const g = gsaOf(l);
  return g ? `${g.location} · ${g.kind} · ${g.season}` : 'Select a schedule row';
};
/** A non-GSA vehicle line (commercial lease, motor pool) above the GSA rate. */
export const compareAbove = (l: Line) => {
  const cmp = gsaCompareRate(l);
  return cmp != null && (l.rate ?? 0) > cmp;
};
/** What the GSA rate for the same type is, beside a typed vehicle rate. */
export const compareText = (l: Line) => {
  const cmp = gsaCompareRate(l);
  if (cmp == null) return '';
  return `GSA rate for this type: ${money(cmp)}/month.`;
};
/** Any vehicle line priced above GSA, whichever way it got there. */
export const aboveGsa = (l: Line) => gsaOver(l) || compareAbove(l);

/* ── The standard rate, as a CLAIM a travel line makes ──────────────────────
   A travel rate is typed. Three kinds have a published standard the vendor may
   claim instead, and claiming it takes two answers — which locality, which
   fiscal year — because those are exactly what make the claim checkable later.
   The claim supersedes the typed number without erasing it, so dropping the
   claim restores what they had.

   Everything here is a view derivation over `line.standard`; the resolution
   itself lives in the data module, where the published table does. */
export const claimsStandard = (l: Line) => !!standardOn(l);
export const canClaimStandard = (l: Line) => hasStandardRate(l?.travelKind);
export const standardNeedsWhere = (l: Line) => standardNeedsLocality(l?.travelKind);
export const standardSrcText = (l: Line) => standardSourceText(l);
export const typedSrcText = (l: Line) => typedRateText(l);
/** The number a claim resolves to, for the row to print beside the claim. */
export const standardAmountText = (l: Line) => {
  if (!claimsStandard(l)) return '';
  const r = standardRateOn(l);
  /* A claim that resolves to nothing is a real state, not an error to hide: the
     location is unlisted for that year, or the year has no table. Saying so is
     what stops the line quietly pricing at zero without explanation. */
  return r == null ? 'No published rate for that location and year' : money(r);
};
/** The typed rate kept underneath a claim — what dropping it would restore. */
export const supersededText = (l: Line) =>
  l?.rate == null ? '' : `Your rate of ${money(l.rate)} returns if you drop the claim.`;
/* ── What a claimed row SHOWS, and what it does not ─────────────────────────
   A claimed rate cell used to carry six things: the disabled typed box, the
   resolved amount, the source sentence, the superseded sentence, a location
   field and a year select. Five of them were the CLAIM'S OWN PARAMETERS — the
   things you answer while making the claim, still sitting on the row long after
   it was made, in the narrowest column of the grid.
   Down a column, only two facts are worth reading: what the rate IS, and that it
   is the published one for a stated year. The year is on the badge because a
   claim on FY2026 and a claim on FY2027 are different numbers, and a row scanned
   in October has to show which. Everything else is answered — and re-answered —
   in the dialog where the claim is made. */
/** The indicator itself: that this rate is the standard, and whose year it is. */
export const standardBadgeText = (l: Line) => {
  const ref = standardOn(l);
  return ref ? `Standard rate · FY${ref.year}` : '';
};
/** WHERE the claim was made — off the row, but on its title and in the dialog. */
export const standardWhereText = (l: Line) => {
  const ref = standardOn(l);
  if (!ref) return '';
  return standardNeedsLocality(l?.travelKind) ? resolveLocality(ref.locality) : 'National rate';
};
/** The locality rows a claim may be made against, for the dialog's picker. */
export const localityOptions = (year: number | string) =>
  perDiemFor(year).map((r: any) => ({ label: r.locality, value: r.locality }));
/** Year options, newest first — a claim must say which schedule it is claiming. */
export const fiscalYearOptions = () =>
  FISCAL_YEARS.map((y: number) => ({ label: `FY${y}`, value: String(y) }));

/* ── Capitalization threshold — a SUGGESTION, and a move the vendor owns ─────
   The per-item cost files a new item; the cell shows the division that was done
   and the CONSEQUENCE of the side it landed on, because crossing the threshold
   takes the item out of the indirect base and onto Property Inventory. Any line
   can be moved to the other side by hand, and a hand placement against the
   threshold is noted for the COR rather than refused. */
export const perItem = (l: Line, a: Amounts) => perItemCost(l, a);
export const capOverride = (l: Line) => isClassOverride(l);
/* A lump is only suspicious once it is big enough to be hiding a capitalizable
   item; below the threshold it cannot be, and says nothing. */
export const capLumpOpen = (l: Line, a: Amounts) =>
  onThreshold(l) && l.shape === SHAPES.LUMP && l.block !== 'capital' && (a[l.id] ?? 0) >= contract.capitalizationThreshold;
/** Whether an itemized line sits where its per-item cost would put it. */
export const capAgainst = (l: Line, a: Amounts) =>
  thresholdTested(l) && l.block !== (perItem(l, a) >= contract.capitalizationThreshold ? 'capital' : 'expensed');
export const capPass = (l: Line, a: Amounts) => !capAgainst(l, a) && !capLumpOpen(l, a);
export const capFiledText = (l: Line, a: Amounts) =>
  `${money(perItem(l, a))} per item, filed as ${equipmentClassLabel(l.block)}.`;
export const capWhyText = (l: Line, cfg: any) => filingConsequence(l, cfg);
export const capOverrideText = (l: Line, a: Amounts) =>
  capAgainst(l, a)
    ? `At ${money(perItem(l, a))} per item, the ${usd(contract.capitalizationThreshold)} threshold suggests ${equipmentClassLabel(thresholdTargetFor(l))}.`
    : `Moved to ${equipmentClassLabel(l.block)} by hand. The threshold agrees.`;
export const capLumpText = (l: Line, a: Amounts) =>
  `At ${money(a[l.id] ?? 0)}, this lump sum could include a capital item. Itemize it if it does.`;
/* Any equipment line, either direction, itemized or lump. */
export const capCanOverride = (l: Line, _a?: Amounts) => canOverrideThreshold(l);
/* The move names its DESTINATION, because that is the decision being made. */
export const capToggleText = (l: Line) =>
  `Move to ${equipmentClassLabel(thresholdTargetFor(l)).toLowerCase()}`;
/* Handing a hand-placed line back to the sort. */
export const capResetText = (l: Line) => (capOverride(l) && thresholdTested(l) ? 'File by threshold' : '');

/* ── The period guard, on the axis every time unit shares ───────────────────
   Converting the line's time to months FIRST makes one rule cover every unit:
   one individual cannot be budgeted for more time than the contract runs. A
   personnel line carries no dates — the rate covers the contract period. */
export const monthsTested = (l: Line) => isSalaryLine(l);
export const monthsOver = (l: Line, lines: Line[]) => periodProblem(l, lines) != null;
export const timeText = (l: Line, lines: Line[]) =>
  countOf(effectiveQty(l, lines), timeUnit(l).plural);
const perPerson = (l: Line) => (staffOf(l) > 1 ? ' each' : '');
export const monthsText = (l: Line, lines: Line[]) =>
  timeUnit(l).key === 'month'
    ? `${timeText(l, lines)}${perPerson(l)} of the ${contractMonths}-month contract period`
    : `${timeText(l, lines)}${perPerson(l)} ≈ ${countOf(timeInMonths(l, lines), 'months')} of the ${contractMonths}-month contract period`;
export const monthsErrText = (l: Line, lines: Line[]) =>
  timeUnit(l).key === 'month'
    ? `${timeText(l, lines)} per person is past the ${contractMonths}-month contract period. Shorten it to fit.`
    : `${timeText(l, lines)} per person is ${qtyFmt(timeInMonths(l, lines))} months, past the ${contractMonths}-month contract period. Shorten it to fit.`;

/* The unit decides what the number beside it MEANS, so it captions the rate. */
export const rateLabelOf = (l: Line) => (isSalaryLine(l) ? timeUnit(l).rateLabel : 'Cost per unit');
/* In a grid the unit rides the rate box itself — "$4,750 /month" — rather than a
   caption underneath it. The caption sat below the number it qualified, so the
   unit read as a second fact about the row instead of part of the rate. */
export const rateSuffixOf = (l: Line) => (isSalaryLine(l) ? `/${timeUnit(l).label.toLowerCase()}` : '');

/* ── Fringe: typed on the salary row, read in its own section ──────────────── */
export const fringePctText = (l: Line) => (fringePctOf(l) * 100).toFixed(1);
/* The dollars the rate just generated, as a bare amount. In the grid it sits
   BESIDE the percentage rather than under it, so the row reads left to right —
   rate, the dollars it produces, then the line's own amount in the next column.
   Stacked under the field it read as a sentence about the row instead of as the
   second number in a row of numbers.

   Rounded like the Amount column it is read against, not to the cent: two money
   numbers side by side that round differently read as two different kinds of
   number. The cents still live in the priced total. */
export const fringeAmtText = (l: Line, lines: Line[], a: Amounts) =>
  usd(fringeOnLine(l, lines, a));
export const fringeFactText = (l: Line) =>
  `${fringePctText(l)}% fringe${isFringeOverride(l) ? ', overrides the default' : ''}`;
/** Whether this salary line follows the budget default, for the reset control. */
export const fringeOverridden = (l: Line) => isFringeOverride(l);
/** The default, as the field and the reset control state it. */
export const fringeDefaultText = () => (fringeDefaults.pct * 100).toFixed(1);
export const fringeResetText = () => `Use the ${fringeDefaultText()}% default`;

/* There is deliberately no fringeOffText() any more. It printed a justification
   for any rate that differed from the house rate ("Seasonal rate — no retirement
   contribution"), sourced from a `fringeNote` field with no input anywhere on the
   form — so it read as a claim the vendor had made and could not see, edit, or
   account for. The rate itself is on the row, in a column built to be read down;
   an outlier is visible without a sentence explaining it. */

/* ── The Fringe section: derived rows, nothing to type into them ───────────── */
export const derivedRow = (l: Line) => isDerivedFringe(l);
export const fringeSrcText = (l: Line, lines: Line[]) =>
  `The rate is set on the ${baseLabelFor(l, lines)} salary line. Change it there.`;
/* One position at two rates blends to a rate on neither line, so the row says
   which it is rather than printing a number nothing typed. */
export const fringeBlended = (l: Line, lines: Line[]) => {
  const sal = lines.filter((s: Line) => isSalaryLine(s) && s.staffKey === l.base?.staffKey);
  return new Set(sal.map((s: Line) => fringePctOf(s))).size > 1;
};
export const fringeRateText = (l: Line, lines: Line[]) =>
  `${((l.pct ?? 0) * 100).toFixed(1)}%${fringeBlended(l, lines) ? ' blended' : ''}`;
/* A derived row cannot be allocated on its own, so the error names the row that
   CAN fix it. */
export const derivedAllocErrText = (l: Line, lines: Line[]) =>
  `Allocate the ${baseLabelFor(l, lines)} salary lines. This fringe line takes their split.`;

/* ── Line identity: which control NAMES this line ───────────────────────────
   Four categories know their own line's name better than the vendor does, so
   they replace the free-text description with the thing that decides it. */
export const identOf = (l: Line): string =>
  l.category === 'personnel-salary' ? 'position'
  : isDerivedFringe(l) ? 'derived'
  : l.shape === SHAPES.TRAVEL ? 'travel-kind'
  : l.category === 'vehicles' ? 'vehicle-kind'
  : 'label';
/** What the line is CALLED, whether that was typed or resolved. */
export const displayLabel = (l: Line, lines: Line[]): string =>
  l.shape === SHAPES.TRAVEL ? travelLabel(l)
  : isDerivedFringe(l) ? fringeLabel(l, lines)
  : l.category === 'vehicles' ? vehicleLabel(l)
  : l.label ?? '';
/** A vehicle line names its kind and its type — "GSA lease — ½-ton pickup 4x4,
    crew cab" — because the type is what a COR checks against the work. A
    vendor-defined one names what the vendor said it is. */
export const vehicleLabel = (l: Line): string => {
  const k = vehicleKind(l.vehicleKind);
  if (!k) return l.label ?? '';
  const name = k.vendorDefined ? ((l.desc ?? '').trim() || k.label) : k.label;
  const type = vehicleTypeLabel(l.vehicleType);
  return type ? `${name} — ${type}` : name;
};
/** WHERE the line sits — the section that owns it, as one line of text.
    A name alone does not identify a line ("Mileage" appears under three trips),
    so every surface that addresses a line away from the grid — the line editor's
    subheading, the allocation sheet's subject — states the scope beside it. */
export const scopeOf = (l: Line): string => {
  const cat = categories.find((c: any) => c.key === l.category);
  if (!cat) return '';
  if (l.category === 'travel') {
    /* A line with no trip has a scope too — "Not part of a trip", not a trip
       whose destination nobody has set yet. */
    const trip = tripOf(l.trip);
    return [cat.label, trip ? tripLabel(trip) : 'Not part of a trip'].filter(Boolean).join(' · ');
  }
  if (l.category === 'personnel-salary') {
    return [cat.label, personnelTypeLabel(l.block === 'admin' ? 'admin' : 'technical')]
      .filter(Boolean).join(' · ');
  }
  const b = ((cat as any).blocks ?? []).find((x: any) => x.key === l.block);
  return [cat.label, b?.label].filter(Boolean).join(' · ');
};

/* There is deliberately no kindNote() any more. One slot under the identity
   control was printing two unrelated things — a KIND's rule on travel and
   vehicle lines, and a line's free-text `detail` on every other line — so the
   same position on screen meant "a rule you cannot change" on some rows and "a
   note you may not type" on others, and nothing at all on the rest. The rule now
   lives where it is decided (the kind picker's help text) and the free text is
   gone. Restoring this means answering which of the two it is. */

/* ── A kind, a time unit, or the CATEGORY locks the unit, so it stops being an
   input ─────────────────────────────────────────────────────────────────────
   Salary joins vehicles here, and meetings and rent-utilities join both. The
   unit was free text over arithmetic that assumed months, and because the
   generic second-quantity control is offered wherever the unit is open, a
   personnel line could grow a "× 3" that multiplied the money while the gate
   read only the first number. Locking retires both.

   The category case is the same failure one step earlier: those two columns are
   captioned "Registrations" and "Months", so the open box asked the vendor to
   name a unit the heading had already named — and nothing kept the two agreeing.
   Neither category has a second dimension either (a line is one course, or one
   space), so locking is also what stops "3 registrations × 2 ?" being offered. */
/* A KIND fixes the unit in four categories now — vehicles, meetings & training
   and other direct costs, each through its own kind list — except where the kind
   is vendor-defined, which names its own unit. */
const kindUnit = (l: Line) => (l.shape === SHAPES.TRAVEL ? null : (kindOfLine(l) as any)?.unit ?? null);
export const unitLocked = (l: Line) =>
  !!kindUnit(l) ||
  isSalaryLine(l) ||
  !!categoryFixedUnit(l.category);
export const lockedUnit = (l: Line) =>
  isSalaryLine(l)
    ? timeUnit(l).plural
    : (categoryFixedUnit(l.category) ?? kindUnit(l) ?? l.qtyUnit ?? '');
export const lockedUnit2 = (l: Line) => (kindOfLine(l) as any)?.secondUnit ?? l.qty2Unit ?? '';
/* Three renderings of the unit cell, exactly one live: an open text box, a
   time-unit SELECT on a personnel line, or a value a vehicle kind already fixed. */
export const unitPicked = (l: Line) => isSalaryLine(l);
export const unitStatic = (l: Line) => unitLocked(l) && !unitPicked(l);

/* ── Work-element allocation ───────────────────────────────────────────────── */
export const allocEntries = (l: Line): [string, number][] =>
  (Object.entries(l.allocations ?? {}) as [string, number][]).sort((a, b) => b[1] - a[1]);
export const allocSum = (l: Line) => allocEntries(l).reduce((a, [, p]) => a + p, 0);
export const allocSummary = (l: Line) => {
  const e = allocEntries(l);
  if (!e.length) return 'Not allocated';
  return e.length === 1 ? `${e[0][0]} · ${e[0][1]}%` : `${e[0][0]} · ${e[0][1]}% +${e.length - 1}`;
};
export const allocTitle = (l: Line) => {
  const e = allocEntries(l);
  return e.length ? e.map(([id, p]) => `${weLabel(id)} — ${p}%`).join('\n') : 'No work element assigned';
};
export const allocErrText = (l: Line, lines: Line[]) => {
  const s = allocSum(l);
  /* A derived row is not the place to fix its own split. */
  if (derivedRow(l)) return derivedAllocErrText(l, lines);
  return s === 0
    ? 'No work element assigned. Allocations must total 100%.'
    : `Allocated ${s}%. Allocations must total 100%.`;
};

/* ── Read-only mirrors, for the COR lens ────────────────────────────────────
   A reviewer does not type into someone else's budget, so every entry control is
   replaced by the VALUE it holds — as facts, not disabled inputs. */
export const qtyFactText = (l: Line, lines: Line[]) => {
  if (l.shape === SHAPES.TRAVEL) return travelChain(l);
  const one = `${qtyFmt(effectiveQty(l, lines))} ${lockedUnit(l) || l.qtyUnit || ''}`.trim();
  /* A personnel line's second multiplicand is its staff count, and only when
     there is more than one person. */
  if (isSalaryLine(l)) return staffOf(l) > 1 ? `${one} × ${staffOf(l)} staff` : one;
  return l.qty2 != null ? `${one} × ${countOf(l.qty2, lockedUnit2(l) || l.qty2Unit || '')}`.trim() : one;
};
export const allocFactText = (l: Line) => {
  const e = allocEntries(l);
  return e.length ? e.map(([id, p]) => `${id} ${p}%`).join(' · ') : 'Not allocated';
};

/** Row state carried as an inline background tint — never a colored left border.
 *  Only BLOCKING states tint a row. An above-GSA rate or a hand-placed item is
 *  the vendor's to choose, so it is stated in its cell and noted for the COR,
 *  not painted as a problem. */
/* `allocate: false` on a subcontract LIB — the parent line carries the split. */
export const rowFlag = (l: Line, lines: Line[], _a?: Amounts, { allocate = false }: { allocate?: boolean } = {}) =>
  allocate && allocSum(l) !== 100 ? 'alloc'
  : monthsOver(l, lines) ? 'months'
  : null;

/* ── Indirect scope, spelled out so re-scoping is legible ───────────────────── */
/* Counted in SCOPES, not categories: Supplies & equipment is two scopes (its
   supplies are in the base, its capital equipment is not), so counting
   categories said "Supplies & equipment excluded" about a section half of which
   the rate reaches. */
export const excludedLabels = (cfg: any) =>
  indirectScopes.filter((x: any) => !cfg.appliesTo.includes(x.key)).map((x: any) => x.label);
const listText = (xs: string[]) =>
  xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
export const scopeText = (cfg: any) => {
  const out = excludedLabels(cfg);
  const inScope = indirectScopes.filter((x: any) => cfg.appliesTo.includes(x.key)).length;
  return out.length
    ? `${inScope} of ${indirectScopes.length} cost groups in scope, excluding ${listText(out)}`
    : `All ${indirectScopes.length} cost groups in scope`;
};

/** The foot's note on what the rate does not reach, by where each answer came from. */
export const excludedText = (t: any) => {
  const by = t?.excludedBy ?? {};
  const parts = [
    by.rule ? `${usd(by.rule)} by default` : '',
    by.person ? `${usd(by.person)} by override` : '',
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'No excluded costs';
};

/* ── Option lists for the pickers ───────────────────────────────────────────
   Positions are defined BY the LIB (see rosterFor), so their options come from
   the lines rather than a constant. `positionOptionsFor` adds the create row:
   esa-combobox only commits values present in `options`, so "create" has to BE
   an option — its label contains the term, so it survives the combobox's own
   label filter. */
export const NEW_POS = '__new-position__:';
export const positionOptions = (lines: Line[]) =>
  rosterFor(lines).map((p: any) => ({ label: p.title, value: p.key }));
export const positionOptionsFor = (lines: Line[], term: string) => {
  const opts = positionOptions(lines);
  const t = (term ?? '').trim();
  if (!t) return opts;
  const exists = opts.some((o) => o.label.toLowerCase() === t.toLowerCase());
  return exists ? opts : [{ label: `Use “${t}”`, value: NEW_POS + t }, ...opts];
};
export const timeUnitOptions = () => TIME_UNITS.map((u: any) => ({ label: u.plural, value: u.key }));
export const travelKindOptions = () => TRAVEL_KINDS.map((k: any) => ({ label: k.label, value: k.key }));
export const vehicleKindOptions = () => VEHICLE_KINDS.map((k: any) => ({ label: k.label, value: k.key }));
/** The schedule rows a line may reference — scoped by its kind, then its category. */
/* Travel is deliberately absent: a travel line does not pick a schedule ROW any
   more, it states a location and a year and the table answers. What is left is
   the fleet schedule, scoped to the vehicle kind. */
export const gsaOptionsFor = (l: Line) => {
  const rows =
    l.category === 'vehicles' && l.vehicleKind
      ? gsaRatesForVehicleKind(l.vehicleKind)
      : gsaRatesFor(l.category);
  return rows.map((g: any) => ({ label: `${g.location} · ${g.kind} · ${g.season}`, value: g.key }));
};

/* ── Accounting code — the vendor's own, on every line ─────────────────────── */
export const acctText = (l: Line, lines: Line[]) => acctCodeOf(l, lines);
export const acctFactText = (l: Line, lines: Line[]) => {
  const c = acctCodeOf(l, lines);
  return c ? `Code ${c}` : 'No accounting code';
};

/* ── Staff on a personnel line ─────────────────────────────────────────────── */
export const staffText = (l: Line) => String(staffOf(l));

/* ── Kinds the vendor picks, per category ───────────────────────────────────── */
/* Alphabetical, for the type-ahead; the catch-all stays last (SME review, 3.7). */
export const vehicleTypeOptions = () => [...VEHICLE_TYPES]
  .sort((a: any, b: any) => (a.custom ? 1 : 0) - (b.custom ? 1 : 0) || a.label.localeCompare(b.label, 'en', { numeric: true }))
  .map((t: any) => ({ label: t.label, value: t.key }));
export const meetingKindOptions = () => MEETING_KINDS.map((k: any) => ({ label: k.label, value: k.key }));
export const otherKindOptions = () => OTHER_KINDS.map((k: any) => ({ label: k.label, value: k.key }));
/** Whether this line names itself with a typed DESCRIPTION beside its kind. */
export const takesDesc = (l: Line) =>
  isVendorDefined(l) && (l.shape === SHAPES.TRAVEL || l.category === 'vehicles');
/** Whether a vehicle line shows the vehicle type picker — every kind but "other". */
export const takesVehicleType = (l: Line) =>
  l.category === 'vehicles' && !!vehicleKind(l.vehicleKind) && !vehicleKind(l.vehicleKind)?.vendorDefined;
export const vendorDefined = (l: Line) => isVendorDefined(l);

/* ── Linking a meeting to the trip that gets there ─────────────────────────── */
export const tripLinkOptions = () => [
  { label: 'Not linked to a trip', value: '' },
  ...trips.map((t: any) => ({ label: `${tripLabel(t)} trip`, value: t.key })),
];
/** The trip head's full-cost line: travel, plus what is linked to it. */
export const tripCostText = (tripKey: string, lines: Line[], a: Amounts) => {
  const c = tripFullCost(tripKey, lines, a);
  if (!c.linked.length) return '';
  const n = c.linked.length;
  return `Full trip: ${usd(c.total)}. ${usd(c.travel)} travel + ${usd(c.meetings)} ${n === 1 ? 'linked meeting' : `for ${n} linked meetings`}`;
};

/* ── A lodging claim's season, said on the row ─────────────────────────────── */
export const seasonText = (l: Line) => {
  const ref = standardOn(l);
  if (!ref || !needsSeason(l.travelKind, ref.locality, ref.year)) return '';
  return seasonLabel(ref.locality, ref.season, ref.year) || 'Season not chosen';
};

/* ── M&IE partial days ─────────────────────────────────────────────────────── */
export const hasPartialDays = (l: Line) => !!travelKind(l?.travelKind)?.partialRate;
export const partialLabelOf = (l: Line) => travelKind(l?.travelKind)?.partialLabel ?? '';

/* ── The fringe default, as a sentence for the category head ───────────────── */
export const fringeDefaultNote = (lines: Line[]) => {
  const n = lines.filter((x: Line) => isFringeOverride(x)).length;
  return n
    ? `Applies to every position without its own rate. ${n} ${n === 1 ? 'line has' : 'lines have'} one.`
    : 'Applies to every position without its own rate.';
};
export const pctText = (f: number) => pct(f, 1);

/* ── Section settings, summarised on the section head ─────────────────────
   The settings themselves live in the section's three-dot menu; the head keeps
   one quiet line saying what they are set to, so a reviewer reading down the
   budget never has to open a menu to learn the rate in force. */
/** The Personnel head's badge — only when the budget's default fringe differs
    from the system default; null otherwise. */
export const fringeBadge = () =>
  Math.abs(fringeDefaults.pct - DEFAULT_FRINGE_PCT) > 1e-9 ? `Fringe: ${(fringeDefaults.pct * 100).toFixed(2)}%` : null;
export const sectionHasSettings = (catKey: string) => catKey === 'personnel-salary' || catKey === 'supplies';
export const sectionSummary = (catKey: string, lines: Line[]) => {
  /* Personnel has no summary line: the split shows itself (the Technical and
     Administrative headings are there or they are not), and the default fringe
     only needs saying when it is NOT the system default — see fringeBadge. */
  if (catKey === 'supplies') return `Capitalization threshold ${usd(contract.capitalizationThreshold)} per item`;
  return '';
};
