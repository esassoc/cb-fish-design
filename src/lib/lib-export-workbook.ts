/**
 * The Excel file the contracting officer receives, laid out as the export
 * template (docs/lib-workbook-requirements.md): Summary, Line items, Indirect,
 * then one sheet per subcontract (a Subcontract budget, or a Bid schedule for
 * one priced as pay items). It is one version as it stands, with no
 * comparison to the version before.
 *
 * Two halves. `lineExport` and `budgetExport` run when a budget is pictured:
 * they keep what a sheet needs and a version's picture would otherwise lose
 * (quantities, the rate's basis, what is in the indirect base, the rate
 * periods, the subcontracts). `exportSheets` turns a picture into sheets, and
 * needs nothing but pictures, so an earlier version exports the same way.
 *
 * Amounts are formulas wherever the formula gives the budget's own figure to
 * the cent. Where it would not (a trip priced over three quantities, fringe
 * blended over two rates), the figure is written as a value, in blue.
 *
 * Kept from the budget, against the template: cents (the template rounds to
 * whole dollars, which is question 1 for the contracting officers), and an
 * "In indirect base" amount on every line, because here a single line can be
 * left out of the base and a category's Y or N cannot say that.
 */
import {
  SHAPES, categories, contract, outsideItems, isSalaryLine, isDerivedFringe, staffOf, timeUnit,
  salaryLinesFor, effectiveQty, effectiveRate, baseAmountFor, travelKind, travelOccurrences,
  travelCount, travelDuration, travelPartialDays, indirectTreatmentOf, resolveIndirect, vendorRate,
  RATE_STATUS, priceLines, subSheetFor, subIndirectCfg, subLayout, subItemized, subTypeOf, subVendor,
  subSharePct, subWinner, taskEstimateOf, categoryOf, acctCodeOf,
} from '../data/lib-entry.mjs';
import type { WbCell, WbSheet } from './placeholder-xlsx';

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const one = (plural: string) => String(plural ?? '').split('/')[0].trim().replace(/ies$/, 'y').replace(/s$/, '');
const usDay = (d: Date) => `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`;

/* ── What a picture keeps of a line ────────────────────────────────────────── */
export interface LineX {
  q2: number | null; u2: string; q1: number | null; u1: string;
  rate: number | null; basis: string; pct?: boolean; more?: string;
  /** Dollars of this line the indirect rate is applied to. */
  base: number;
  /** The key of the subcontract behind this line, in `budgetExport().subs`. */
  sub?: string;
}

export function lineExport(l: any, lines: any[], amounts: Record<string, number>, cfg: any, indirect = true): LineX {
  const amt = amounts[l.id] ?? 0;
  const x: LineX = { q2: null, u2: '', q1: null, u1: '', rate: null, basis: '', base: 0 };
  if (l.shape === SHAPES.LUMP) {
    x.rate = amt; x.basis = 'lump sum';
  } else if (l.shape === SHAPES.TRAVEL) {
    const k: any = travelKind(l.travelKind);
    const occ = travelOccurrences(l);
    const cnt = travelCount(l);
    x.q2 = occ * cnt; x.u2 = k?.countLabel ?? 'units';
    const more: string[] = [];
    if (occ !== 1) more.push(`${occ} trips × ${cnt} ${cnt === 1 ? one(x.u2) : x.u2}`);
    if (k?.durationLabel) {
      x.q1 = travelDuration(l); x.u1 = k.partialRate ? k.durationLabel.replace(/^full /, '') : k.durationLabel;
      if (k.partialRate) more.push(`${l.duration ?? 0} full days + ${travelPartialDays(l)} travel days at ${Math.round(k.partialRate * 100)}%`);
    }
    x.rate = effectiveRate(l);
    x.basis = k?.durationLabel ? `/${one(k.durationLabel.replace(/^full /, ''))}` : 'each';
    if (more.length) x.more = `${more.join('. ')}.`;
  } else if (l.shape === SHAPES.PCT_OF_BASE) {
    const base = isDerivedFringe(l)
      ? r2(salaryLinesFor(l.base.staffKey, lines).reduce((a: number, s: any) => a + (amounts[s.id] ?? 0), 0))
      : r2(baseAmountFor(l, lines, amounts));
    x.q1 = base; x.u1 = isDerivedFringe(l) ? 'salary $' : 'base $';
    x.rate = isDerivedFringe(l) ? (base ? Math.round((amt / base) * 1e6) / 1e6 : 0) : (l.pct ?? 0);
    x.pct = true; x.basis = isDerivedFringe(l) ? '% of salary' : '% of base';
  } else {
    x.q1 = effectiveQty(l, lines); x.u1 = l.qtyUnit ?? '';
    if (isSalaryLine(l)) { x.q2 = staffOf(l); x.u2 = 'staff'; x.basis = `/${String(timeUnit(l).label).toLowerCase()}`; }
    else if (l.qty2 != null) { x.q2 = l.qty2; x.u2 = l.qty2Unit ?? ''; }
    x.rate = effectiveRate(l);
    if (!x.basis) x.basis = x.u2 || x.u1 ? `/${one(x.u2 || x.u1)}` : 'each';
  }
  x.base = indirect ? indirectTreatmentOf(l, amt, cfg).subject : 0;
  if (l.category === 'subcontracts' && l.sheet) x.sub = l.sheet;
  return x;
}

/* ── What a picture keeps of the budget ────────────────────────────────────── */
export function budgetExport(d: { lines: any[]; amounts: Record<string, number>; config: any }) {
  const res: any = resolveIndirect(d.config);
  const segments = (res.segments ?? []).map((sg: any) => {
    const rec: any = sg.rateId ? vendorRate(sg.rateId) : null;
    const status = !sg.rateId ? 'No rate on file'
      : sg.carried ? 'Placeholder, carried forward'
        : rec ? ((RATE_STATUS as any)[rec.status]?.label ?? 'Approved') : 'Entered by the vendor';
    return {
      label: sg.label || 'No rate',
      start: usDay(sg.from),
      end: usDay(new Date(sg.to.getFullYear(), sg.to.getMonth() + 1, 0)),
      rate: sg.rate, months: sg.months, status,
    };
  });
  const subs: Record<string, any> = {};
  d.lines.filter((l) => l.category === 'subcontracts' && l.sheet).forEach((l) => {
    const sh: any = subSheetFor(l);
    if (!sh || sh.parentLine == null && !sh.lines?.length && !sh.payItems?.length) return;
    const layout = subItemized(sh) ? subLayout(sh) : 'bids';
    const vendor: any = subVendor(sh.vendor);
    const priced = priceLines(sh.lines ?? [], subIndirectCfg());
    const est: any = taskEstimateOf(sh);
    subs[l.sheet] = {
      title: l.label || l.desc || 'Subcontract',
      vendor: vendor?.key ? vendor.label : 'To be selected',
      type: subTypeOf(sh.type).label,
      basis: [sh.estimator?.name, sh.estimator?.basis].filter(Boolean).join(', '),
      supports: sh.supports ?? '',
      layout,
      share: subSharePct(sh),
      shareFixed: sh.costShare?.on && subSharePct(sh) == null ? Number(sh.costShare.bpaShare) || 0 : null,
      lines: layout === 'categories' ? (sh.lines ?? []).map((sl: any) => ({
        category: categoryOf(sl.category)?.label ?? '',
        label: sl.label || sl.desc || 'Untitled line',
        amount: priced.amounts[sl.id] ?? 0,
        x: lineExport(sl, sh.lines, priced.amounts, subIndirectCfg(), false),
      })) : [],
      est: layout === 'tasks' && est ? {
        classes: est.classes.map((c: any) => ({ key: c.key, label: c.label, rate: Number(c.rate) || 0 })),
        travel: { mile: Number(est.travel?.mile) || 0, night: Number(est.travel?.night) || 0, mealDay: Number(est.travel?.mealDay) || 0 },
        phases: est.phases.map((ph: any) => ({ label: ph.label, tasks: (ph.tasks ?? []).map((t: any) => ({
          label: t.label, hours: t.hours ?? {}, miles: Number(t.miles) || 0, nights: Number(t.nights) || 0,
          mealDays: Number(t.mealDays) || 0, supplies: Number(t.supplies) || 0,
        })) })),
      } : null,
      payItems: layout === 'pay-items' ? (sh.payItems ?? []).map((p: any) => ({ desc: p.desc, qty: Number(p.qty) || 0, unit: p.unit, price: Number(p.price) || 0 })) : [],
      bids: layout === 'bids' ? {
        estimate: sh.bids?.engineerEstimate ?? null,
        entries: (sh.bids?.entries ?? []).map((b: any) => ({ bidder: b.bidder, amount: Number(b.amount) || 0, won: b.id === sh.bids?.winner })),
        winner: subWinner(sh)?.bidder ?? '', reason: sh.bids?.reason ?? '',
      } : null,
    };
  });
  return {
    segments,
    months: res.totalMonths ?? 0,
    outside: outsideItems.filter((i: any) => Number(i.amount) > 0).map((i: any) => ({ label: i.label || i.name || 'Item funded outside this budget', amount: Number(i.amount) })),
    budgetNo: contract.vendorBudgetNo || '',
    subs,
  };
}

/** A line as a picture holds it, with what the Excel file needs. */
export const lineCode = (l: any, lines: any[]) => acctCodeOf(l, lines) || '';

/* ── Cells ─────────────────────────────────────────────────────────────────── */
const B = (v: string, fill: 'grey' | 'yellow' | undefined = undefined): WbCell => ({ v, bold: true, ...(fill ? { fill, wrap: true } : {}) });
const blue = (v: string | number | null | undefined, extra: any = {}): WbCell => (v === null || v === undefined || v === '' ? null : { v, color: 'blue', ...extra });
const money = (v: number, extra: any = {}): WbCell => ({ v: r2(v), money: true, ...extra });
const F = (f: string, v: number | string | undefined, extra: any = {}): WbCell => ({ f, v: typeof v === 'number' ? r2(v) : v, ...extra });
const q = (name: string) => (/[^A-Za-z0-9_]/.test(name) ? `'${name.replace(/'/g, "''")}'` : name);

export interface ExportMeta {
  contractor: string; project: string; projectTitle: string; contractNumber: string;
  periodStart: string; periodEnd: string; prepared: string;
  /** "In force from 08/05/2026", or what it is waiting for. */
  status: [string, string];
}

/**
 * One version, as it stands. The file says nothing of the version before it:
 * the contracting officer reads the budget that was submitted, and what changed
 * is CBFish's to show (the Versions list), not the file's.
 */
export function exportSheets(v: any, meta: ExportMeta): WbSheet[] {
  const ex = v.ex ?? null;
  const all = Object.values((v.lines ?? {}) as Record<string, any>);
  const catOrder: string[] = categories.map((c: any) => c.label);
  all.forEach((l) => { if (l.category && !catOrder.includes(l.category)) catOrder.push(l.category); });
  const catNo = (c: string) => catOrder.indexOf(c) + 1;

  /* Subcontract sheets are named first: the line items point at them. */
  const subKeys = Object.keys(ex?.subs ?? {});
  const subName: Record<string, string> = {};
  const nameSet = (keys: string[], word: string) => keys.forEach((k, i) => { subName[k] = keys.length > 1 ? `${word} ${i + 1}` : word; });
  nameSet(subKeys.filter((k) => ex.subs[k].layout !== 'pay-items'), 'Subcontract');
  nameSet(subKeys.filter((k) => ex.subs[k].layout === 'pay-items'), 'Bid schedule');
  /** Where on its sheet a subcontract's amount for the parent line is, and that amount. */
  const subCell: Record<string, { ref: string; amount: number }> = {};
  const subSheets: WbSheet[] = subKeys.map((k) => subSheet(ex.subs[k], subName[k], (ref, amount) => { subCell[k] = { ref, amount }; }));

  /* ── Line items ── */
  const HEAD_ROW = 4;
  const li: WbCell[][] = [
    [B('Line items')],
    [`${meta.contractor} · Project ${meta.project} · Contract ${meta.contractNumber}`],
    [],
    [B('Item', 'grey'), B('Category', 'grey'), B('Contractor code (optional)', 'yellow'), B('Description', 'grey'), B('Qty 2', 'grey'), B('Unit', 'grey'),
      B('Qty 1', 'grey'), B('Unit', 'grey'), B('Rate', 'grey'), B('Basis', 'grey'), B('Amount', 'grey'), B('Notes', 'grey'), B('In indirect base', 'grey')],
  ];
  const perCat: Record<string, number> = {};
  let anyBaseMissing = false;
  [...all].sort((a, b) => catNo(a.category) - catNo(b.category)).forEach((l) => {
    const r = li.length + 1;
    const n = (perCat[l.category] = (perCat[l.category] ?? 0) + 1);
    const x: LineX | null = l.x ?? null;
    const amount = l.amount;
    /* Old pictures hold one quantity; new ones hold what the template shows. */
    const q2 = x ? x.q2 : null;
    const q1 = x ? x.q1 : (l.qty ?? null);
    const rate = x ? x.rate : (typeof l.rate === 'number' ? l.rate : null);
    const sub = x?.sub ? subCell[x.sub] : null;
    const fromSub = !!sub && Math.abs(sub.amount - amount) < 0.005;
    const product = rate === null ? null : r2((q2 ?? 1) * (q1 ?? 1) * rate);
    const exact = product !== null && Math.abs(product - amount) < 0.005;
    const calc = `IF(I${r}="","",ROUND(IF(E${r}="",1,E${r})*IF(G${r}="",1,G${r})*I${r},2))`;
    const rateCell: WbCell = fromSub ? F(`${q(subName[x!.sub!])}!${sub!.ref}`, amount, { money: true, color: 'green' })
      : rate === null ? null : blue(rate, x?.pct ? { pct: true } : { money: true });
    const notes = [l.note, x?.more, fromSub ? `See the ${subName[x!.sub!]} sheet.` : ''].filter(Boolean).join(' ');
    li.push([
      `${catNo(l.category)}.${n}`, l.category, blue(l.code), blue(l.label),
      fromSub ? null : blue(q2), fromSub ? null : blue(q2 === null ? '' : (x?.u2 ?? '')),
      fromSub ? null : blue(q1), fromSub ? null : blue(q1 === null ? '' : (x ? x.u1 : (l.unit ?? ''))),
      rateCell, blue(fromSub ? 'lump sum' : (x ? x.basis : (l.per ? `/${l.per}` : ''))),
      exact || fromSub ? F(calc, amount, { money: true }) : blue(r2(amount), { money: true }),
      blue(notes, { wrap: true }),
      !x ? null : Math.abs(x.base - amount) < 0.005 ? F(`K${r}`, amount, { money: true }) : blue(r2(x.base), { money: true }),
    ]);
    if (!x) anyBaseMissing = true;
  });
  const FIRST = HEAD_ROW + 1;
  const LAST = Math.max(li.length, FIRST);
  const liRange = (col: string) => `'Line items'!$${col}$${FIRST}:$${col}$${LAST}`;

  /* ── Summary ── */
  const sm: WbCell[][] = [[B('Line item budget')], []];
  const head: [string, string | null][] = [
    ['Contractor', meta.contractor], ['Project number', meta.project], ['Project title', meta.projectTitle],
    ['Contract number', meta.contractNumber], ['Performance period start', meta.periodStart], ['Performance period end', meta.periodEnd],
    ['Contractor budget number (optional)', ex?.budgetNo || null], ['Version', `Version ${v.n}`], meta.status,
    ['Date prepared', meta.prepared],
  ];
  head.filter(([, t]) => t).forEach(([k, t]) => sm.push([k, blue(t)]));
  sm.push([], []);
  sm.push([B('Item', 'grey'), B('Category', 'grey'), B('Contractor code (optional)', 'yellow'), B('In indirect base (Y/N)', 'grey'), B('Amount', 'grey')]);
  const catFirst = sm.length + 1;
  let direct = 0;
  catOrder.forEach((c) => {
    const r = sm.length + 1;
    const mine = all.filter((l) => l.category === c);
    const now = r2(mine.reduce((a, l) => a + l.amount, 0));
    direct += now;
    const inBase = mine.filter((l) => l.x).reduce((a, l) => a + l.x.base, 0);
    const yn = !mine.length || mine.some((l) => !l.x) ? '' : Math.abs(inBase - now) < 0.005 ? 'Y' : inBase < 0.005 ? 'N' : 'Part';
    const codes = [...new Set(mine.map((l) => l.code).filter(Boolean))];
    sm.push([catNo(c), c, blue(codes.length === 1 ? codes[0] : ''), blue(yn),
      F(`SUMIFS(${liRange('K')},${liRange('B')},B${r})`, now, { money: true, color: 'green' })]);
  });
  const catLast = sm.length;
  const subtotalRow = sm.length + 1;
  sm.push([null, B('Direct cost subtotal'), null, null, F(`SUM(E${catFirst}:E${catLast})`, direct, { money: true, bold: true })]);
  const indirectNow = r2(typeof v.indirect === 'number' ? v.indirect : v.total - direct);
  const segs: any[] = ex?.segments ?? [];
  const IND_FIRST = 8;
  const indTotalRow = IND_FIRST + Math.max(segs.length, 1) + 1;
  const indirectRow = sm.length + 1;
  sm.push([catOrder.length + 1, 'Indirect (see Indirect sheet)', null, null, F(`Indirect!I${indTotalRow}`, indirectNow, { money: true, color: 'green' })]);
  const totalRow = sm.length + 1;
  sm.push([null, B('Contract period budget total'), null, null, F(`E${subtotalRow}+E${indirectRow}`, direct + indirectNow, { money: true, bold: true })]);
  sm.push([]);
  sm.push(['Reconciliation to contract value']);
  const value = v.value ?? 0;
  const valueRow = sm.length + 1;
  sm.push([null, 'Contract value', null, null, blue(value, { money: true })]);
  const outside: any[] = ex?.outside ?? [];
  outside.forEach((o) => sm.push([null, `Less: ${o.label}`, null, null, blue(o.amount, { money: true })]));
  const outsideSum = outside.reduce((a, o) => a + o.amount, 0);
  let ceilingRow = valueRow;
  if (outside.length) {
    ceilingRow = sm.length + 1;
    sm.push([null, 'Budget ceiling', null, null, F(`E${valueRow}-SUM(E${valueRow + 1}:E${ceilingRow - 1})`, value - outsideSum, { money: true })]);
  }
  sm.push([null, B(outside.length ? 'Remaining (ceiling less budget total)' : 'Remaining (contract value less budget total)'), null, null,
    F(`E${ceilingRow}-E${totalRow}`, value - outsideSum - direct - indirectNow, { money: true, bold: true })]);
  sm.push([]);
  const baseRow = sm.length + 1;
  const baseNow = r2(all.reduce((a, l) => a + (l.x?.base ?? 0), 0));
  sm.push([null, 'Indirect base (the In indirect base column of the Line items sheet)', null, null,
    anyBaseMissing ? null : F(`SUM(${liRange('M')})`, baseNow, { money: true, color: 'green' })]);

  /* ── Indirect ── */
  const months = segs.reduce((a, s) => a + s.months, 0);
  const ind: WbCell[][] = [
    [B('Indirect')], [],
    ['Indirect base', null, anyBaseMissing ? null : F(`Summary!E${baseRow}`, baseNow, { money: true, color: 'green' })],
    ['Months in performance period', null, segs.length ? F(`SUM(F${IND_FIRST}:F${IND_FIRST + segs.length - 1})`, months) : null],
    ['Each rate applies to its share of the months in the performance period. The base is the In indirect base column of the Line items sheet.'],
    [],
    [B('Rate', 'grey'), B('Rate label', 'grey'), B('Start date', 'grey'), B('End date', 'grey'), B('Rate %', 'grey'), B('Months in period', 'grey'),
      B('Share of period', 'grey'), B('Status', 'grey'), B('Amount', 'grey')],
  ];
  let byPeriod = 0;
  segs.forEach((s, i) => {
    const r = ind.length + 1;
    const amt = months ? r2(baseNow * (s.months / months) * s.rate) : 0;
    byPeriod += amt;
    ind.push([i + 1, blue(s.label), blue(s.start), blue(s.end), blue(s.rate, { pct: true }), blue(s.months),
      F(`IF($C$4=0,0,F${r}/$C$4)`, months ? s.months / months : 0, { pct: true }), blue(s.status),
      F(`ROUND($C$3*G${r}*E${r},2)`, amt, { money: true })]);
  });
  /* A picture with no rate periods (an older version) carries its indirect as one figure. */
  if (!segs.length) ind.push([1, 'Indirect as approved', null, null, null, null, null, null, blue(indirectNow, { money: true })]);
  /* The periods are each rounded, the budget's figure is rounded once: the row
     between them is the cents that differ, so the total is the budget's own. */
  const drift = segs.length && !anyBaseMissing ? r2(indirectNow - byPeriod) : 0;
  const lastRateRow = ind.length;
  ind.push(Math.abs(drift) >= 0.005 ? [null, 'Rounding to the budget’s indirect', null, null, null, null, null, null, blue(drift, { money: true })] : []);
  ind.push([null, null, null, null, null, null, null, B('Total indirect'), F(`SUM(I${IND_FIRST}:I${lastRateRow + 1})`, indirectNow, { money: true, bold: true })]);

  return [
    { name: 'Summary', rows: sm, widths: [34, 62, 16, 14, 16] },
    { name: 'Line items', rows: li, widths: [7, 30, 14, 46, 8, 12, 10, 14, 12, 12, 15, 40, 15] },
    { name: 'Indirect', rows: ind, widths: [8, 34, 13, 13, 10, 12, 12, 28, 16] },
    ...subSheets,
  ];
}

/* ── One subcontract ───────────────────────────────────────────────────────── */
function subSheet(s: any, name: string, place: (ref: string, amount: number) => void): WbSheet {
  const top = (title: string): WbCell[][] => [
    [B(title)], [],
    ['Subcontract title', blue(s.title)],
    ['Subcontractor', blue(s.vendor)],
    ['Procurement basis', blue(s.type)],
    ['Estimate basis', blue(s.basis)],
    [],
  ];
  /** BPA's part of a total, under it: a percentage, a fixed amount, or all of it. */
  const share = (rows: WbCell[][], col: string, totalRow: number, total: number) => {
    if (s.share != null) {
      const pr = rows.length + 1;
      rows.push([null, null, null, null, null, 'BPA share of cost', blue(s.share, { pct: true })].slice(0, 7));
      rows.push([null, null, null, null, null, B('BPA share'), F(`ROUND(${col}${totalRow}*${col}${pr},2)`, total * s.share, { money: true, bold: true })]);
      place(`${col}${pr + 1}`, r2(total * s.share));
    } else if (s.shareFixed != null) {
      rows.push([null, null, null, null, null, B('BPA share'), blue(s.shareFixed, { money: true, bold: true })]);
      place(`${col}${rows.length}`, r2(s.shareFixed));
    } else place(`${col}${totalRow}`, r2(total));
  };

  if (s.layout === 'pay-items') {
    const rows = top('Construction bid schedule');
    rows[4] = ['Procurement basis', blue(s.type)];
    rows.splice(6, 0, ['BPA share of cost', blue(s.share ?? (s.shareFixed != null ? null : 1), { pct: true })]);
    const shareRef = '$B$7';
    rows.push([B('Item', 'grey'), B('Description', 'grey'), B('Quantity', 'grey'), B('Unit', 'grey'), B('Unit price', 'grey'), B('Extended price', 'grey'),
      B('BPA share', 'grey'), B('Other funder share', 'grey')]);
    const first = rows.length + 1;
    const pct = s.share ?? (s.shareFixed != null ? 0 : 1);
    let total = 0;
    s.payItems.forEach((p: any, i: number) => {
      const r = rows.length + 1;
      const ext = r2(p.qty * p.price);
      total += ext;
      rows.push([String(i + 1).padStart(3, '0'), blue(p.desc), blue(p.qty), blue(p.unit), blue(p.price, { money: true }), F(`C${r}*E${r}`, ext, { money: true }),
        F(`ROUND(F${r}*${shareRef},2)`, ext * pct, { money: true }), F(`F${r}-G${r}`, ext - r2(ext * pct), { money: true })]);
    });
    const last = Math.max(rows.length, first);
    const tr = rows.length + 1;
    const bpa = r2(s.payItems.reduce((a: number, p: any) => a + r2(r2(p.qty * p.price) * pct), 0));
    rows.push([null, null, null, null, B('Total'), F(`SUM(F${first}:F${last})`, total, { money: true, bold: true }),
      F(`SUM(G${first}:G${last})`, bpa, { money: true, bold: true }), F(`SUM(H${first}:H${last})`, total - bpa, { money: true, bold: true })]);
    rows.push([], ['Only the BPA share is carried to the Line items sheet.']);
    if (s.shareFixed != null) { rows.push(['BPA share, as one amount', null, null, null, null, null, blue(s.shareFixed, { money: true })]); place(`G${rows.length}`, r2(s.shareFixed)); }
    else place(`G${tr}`, bpa);
    return { name, rows, widths: [22, 44, 12, 8, 14, 16, 16, 18] };
  }

  if (s.layout === 'bids') {
    const rows = top('Subcontract, already bid out');
    if (s.bids.estimate != null) rows.push(['Engineer’s estimate', blue(Number(s.bids.estimate), { money: true })], []);
    rows.push([B('Bidder', 'grey'), B('Bid', 'grey'), B('Selected', 'grey')]);
    let wonRow = 0; let won = 0;
    s.bids.entries.forEach((b: any) => { rows.push([blue(b.bidder), blue(b.amount, { money: true }), blue(b.won ? 'Yes' : '')]); if (b.won) { wonRow = rows.length; won = b.amount; } });
    if (s.bids.reason) rows.push([], ['Why this bidder was selected', blue(s.bids.reason, { wrap: true })]);
    if (wonRow) place(`B${wonRow}`, r2(won));
    return { name, rows, widths: [40, 30, 12] };
  }

  const rows = top('Subcontract budget');
  rows.push([B('Item', 'grey'), B('Category', 'grey'), B('Description', 'grey'), B('Qty', 'grey'), B('Unit', 'grey'), B('Rate', 'grey'), B('Amount', 'grey')]);
  const first = rows.length + 1;
  let total = 0;

  if (s.layout === 'tasks' && s.est) {
    const est = s.est;
    const n = est.classes.length;
    const tasks = est.phases.flatMap((ph: any) => ph.tasks);
    /* The budget is a fixed number of rows, so the estimate's place is known before it is written. */
    const budgetRows = n + 4;
    const estHead = first + budgetRows + 6;          // the column headings
    const rateRow = estHead + 1;
    const taskFirst = rateRow + 1;
    const taskLast = taskFirst + tasks.length + est.phases.length - 1;
    const totRow = taskLast + 1;
    const col = (i: number) => String.fromCharCode(66 + i);   // B, C, …
    const cLabor = col(n); const cMiles = col(n + 1); const cNights = col(n + 2); const cMeals = col(n + 3);
    const cSup = col(n + 4); const cDirect = col(n + 5); const cTask = col(n + 6);
    const hoursOf = (key: string) => tasks.reduce((a: number, t: any) => a + (Number(t.hours?.[key]) || 0), 0);
    const sumOf = (k: string) => tasks.reduce((a: number, t: any) => a + (Number(t[k]) || 0), 0);
    const line = (cat: string, desc: string, unit: string, qRef: string, qVal: number, rRef: string, rVal: number) => {
      const r = rows.length + 1;
      const amt = r2(qVal * rVal);
      total += amt;
      rows.push([rows.length - first + 2, cat, desc, F(qRef, qVal), unit, F(rRef, rVal, { money: true }), F(`ROUND(D${r}*F${r},2)`, amt, { money: true })]);
    };
    est.classes.forEach((c: any, i: number) => line('Personnel', c.label, 'hrs', `${col(i)}${totRow}`, hoursOf(c.key), `${col(i)}${rateRow}`, c.rate));
    line('Travel', 'Mileage', 'miles', `${cMiles}${totRow}`, sumOf('miles'), `${cMiles}${rateRow}`, est.travel.mile);
    line('Per diem', 'Lodging', 'nights', `${cNights}${totRow}`, sumOf('nights'), `${cNights}${rateRow}`, est.travel.night);
    line('Per diem', 'Meals and incidentals', 'days', `${cMeals}${totRow}`, sumOf('mealDays'), `${cMeals}${rateRow}`, est.travel.mealDay);
    { const r = rows.length + 1; const amt = r2(sumOf('supplies')); total += amt;
      rows.push([rows.length - first + 2, 'Supplies and other direct costs', 'Supplies and other direct costs, by task', 1, 'lump sum', F(`${cSup}${totRow}`, amt, { money: true }), F(`ROUND(D${r}*F${r},2)`, amt, { money: true })]); }
    const last = rows.length;
    const tr = rows.length + 1;
    rows.push([null, null, null, null, null, B('Subcontract total'), F(`SUM(G${first}:G${last})`, total, { money: true, bold: true })]);
    share(rows, 'G', tr, total);
    while (rows.length < estHead - 3) rows.push([]);
    rows.push([B('Estimate by task')], ['Hours by labor class and direct costs per task']);
    rows.push([B('Task', 'grey'), ...est.classes.map((c: any) => B(`${c.label} (hrs)`, 'grey')), B('Labor cost', 'grey'), B('Miles', 'grey'), B('Lodging (nights)', 'grey'),
      B('Meals (days)', 'grey'), B('Supplies ($)', 'grey'), B('Direct cost', 'grey'), B('Task total', 'grey')]);
    rows.push(['Rate', ...est.classes.map((c: any) => blue(c.rate, { money: true })), null, blue(est.travel.mile, { money: true }), blue(est.travel.night, { money: true }), blue(est.travel.mealDay, { money: true })]);
    est.phases.forEach((ph: any) => {
      rows.push([B(ph.label)]);
      ph.tasks.forEach((t: any) => {
        const r = rows.length + 1;
        const labor = r2(est.classes.reduce((a: number, c: any) => a + (Number(t.hours?.[c.key]) || 0) * c.rate, 0));
        const dir = r2(t.miles * est.travel.mile + t.nights * est.travel.night + t.mealDays * est.travel.mealDay + t.supplies);
        rows.push([blue(t.label), ...est.classes.map((c: any) => blue(Number(t.hours?.[c.key]) || 0)),
          F(`SUMPRODUCT($B$${rateRow}:$${col(n - 1)}$${rateRow},B${r}:${col(n - 1)}${r})`, labor, { money: true }),
          blue(t.miles), blue(t.nights), blue(t.mealDays), blue(t.supplies, { money: true }),
          F(`${cMiles}${r}*$${cMiles}$${rateRow}+${cNights}${r}*$${cNights}$${rateRow}+${cMeals}${r}*$${cMeals}$${rateRow}+${cSup}${r}`, dir, { money: true }),
          F(`${cLabor}${r}+${cDirect}${r}`, labor + dir, { money: true })]);
      });
    });
    const colSum = (c: string, val: number, moneyCell = false) => F(`SUM(${c}${taskFirst}:${c}${taskLast})`, val, { bold: true, ...(moneyCell ? { money: true } : {}) });
    const laborAll = r2(tasks.reduce((a: number, t: any) => a + est.classes.reduce((b: number, c: any) => b + (Number(t.hours?.[c.key]) || 0) * c.rate, 0), 0));
    const dirAll = r2(tasks.reduce((a: number, t: any) => a + t.miles * est.travel.mile + t.nights * est.travel.night + t.mealDays * est.travel.mealDay + t.supplies, 0));
    rows.push([B('Total'), ...est.classes.map((c: any, i: number) => colSum(col(i), hoursOf(c.key))), colSum(cLabor, laborAll, true), colSum(cMiles, sumOf('miles')),
      colSum(cNights, sumOf('nights')), colSum(cMeals, sumOf('mealDays')), colSum(cSup, sumOf('supplies'), true), colSum(cDirect, dirAll, true), colSum(cTask, laborAll + dirAll, true)]);
    return { name, rows, widths: [40, 16, 16, 12, 16, 16, 14, 12, 14, 14, 14, 14, 14] };
  }

  s.lines.forEach((l: any, i: number) => {
    const r = rows.length + 1;
    const x: LineX = l.x;
    const qty = (x.q2 ?? 1) * (x.q1 ?? 1);
    const unit = [x.q2 !== null && x.q2 !== 1 ? x.u2 : '', x.q1 !== null ? x.u1 : ''].filter(Boolean).join(' × ') || (x.basis === 'lump sum' ? 'lump sum' : '');
    const exact = x.rate !== null && Math.abs(r2(qty * x.rate) - l.amount) < 0.005;
    total += l.amount;
    rows.push([i + 1, l.category, blue(l.label), blue(qty), blue(unit), blue(x.rate, x.pct ? { pct: true } : { money: true }),
      exact ? F(`ROUND(D${r}*F${r},2)`, l.amount, { money: true }) : blue(r2(l.amount), { money: true })]);
  });
  const last = Math.max(rows.length, first);
  const tr = rows.length + 1;
  rows.push([null, null, null, null, null, B('Subcontract total'), F(`SUM(G${first}:G${last})`, total, { money: true, bold: true })]);
  share(rows, 'G', tr, total);
  return { name, rows, widths: [8, 30, 44, 10, 18, 14, 16] };
}
