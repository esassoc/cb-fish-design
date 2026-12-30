/**
 * lib-version-diff — what differs between two versions of a line item budget.
 *
 * A version is a picture of the budget when it came into force: every line with
 * what it showed, the settings it was priced with, and the totals. Comparing two
 * pictures answers, for a reviewer, "what exactly changed?", in every way a
 * budget can change:
 *
 *   a line   added · removed · moved to another cost category · changed
 *   a field  any property of a line: its name, type, quantity, unit, staff,
 *            rate, what the rate is per, fringe rate, accounting code, how
 *            indirect treats it, its trip, location, purpose, note …
 *   amounts  a line's amount, each category's subtotal, indirect, the total
 *   settings the indirect rate and base, the default fringe rate, the
 *            contract value
 *
 * Pure data: no DOM. cbf-lib-change-request draws it; lib-version-diff.test.ts
 * holds it to every kind above.
 */

/* Whole dollars read as whole dollars; anything else shows its cents in full. */
const usd = (n) => { const v = Math.round(Number(n) * 100) / 100; return `$${v.toLocaleString('en-US', Number.isInteger(v) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; };
const pct = (n) => `${Math.round(Number(n) * 1000) / 10}%`;
const words = (s) => {
  const t = String(s ?? '').replace(/[-_]+/g, ' ').trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
};
const round2 = (n) => Math.round(Number(n) * 100) / 100;

/**
 * Every property of a line a version remembers, in the order a reader meets
 * them. `of` reads it from the live line; `show` says it in words.
 */
export const LINE_FIELDS = [
  { key: 'label', label: 'Name', of: (l) => l.label || l.desc || '' },
  { key: 'type', label: 'Type', of: (l) => l.travelKind ?? l.meetingKind ?? l.vehicleKind ?? l.otherKind ?? l.block ?? '', show: words },
  { key: 'staff', label: 'Staff', of: (l) => l.staff ?? '' },
  { key: 'qty', label: 'Quantity', of: (l) => l.qty ?? '' },
  { key: 'qtyUnit', label: 'Unit', of: (l) => l.qtyUnit ?? '' },
  { key: 'qty2', label: 'Second quantity', of: (l) => l.qty2 ?? '' },
  { key: 'qty2Unit', label: 'Second unit', of: (l) => l.qty2Unit ?? '' },
  { key: 'count', label: 'Times', of: (l) => l.count ?? '' },
  { key: 'duration', label: 'Duration', of: (l) => l.duration ?? '' },
  { key: 'rate', label: 'Rate', of: (l) => l.rate ?? '', show: usd },
  { key: 'per', label: 'Rate is per', of: (l) => l.timeUnit ?? '', show: words },
  { key: 'entered', label: 'Amount entered', of: (l) => l.amount ?? '', show: usd },
  { key: 'fringe', label: 'Fringe rate', of: (l) => l.fringePct ?? l.pct ?? '', show: pct },
  { key: 'code', label: 'Accounting code', of: (l) => l.acctCode ?? '' },
  { key: 'indirect', label: 'Indirect', of: (l) => l.indirectOverride?.mode ?? '', show: (v) => `${words(v)}, this line only`, none: 'Category default' },
  { key: 'indirectWhy', label: 'Reason for indirect', of: (l) => l.indirectOverride?.reason ?? '' },
  { key: 'trip', label: 'Trip', of: (l) => l.trip ?? '', show: words },
  { key: 'place', label: 'Location', of: (l) => l.standard?.locality ?? l.locality ?? '' },
  { key: 'vehicle', label: 'Vehicle', of: (l) => l.vehicleType ?? '', show: words },
  { key: 'purpose', label: 'Purpose', of: (l) => l.purpose ?? '' },
  { key: 'note', label: 'Note', of: (l) => l.note ?? '' },
];
const FIELD = Object.fromEntries(LINE_FIELDS.map((f) => [f.key, f]));

/** What a version remembers of one line. */
export const fieldsOf = (line) => {
  const f = {};
  LINE_FIELDS.forEach((d) => { const v = d.of(line); if (v !== '' && v !== null && v !== undefined) f[d.key] = v; });
  return f;
};
const say = (key, v) => {
  const d = FIELD[key];
  if (v === '' || v === null || v === undefined) return d?.none ?? 'Not set';
  return d?.show ? d.show(v) : String(v);
};

/** The settings a version was priced with, as label → words. */
export const settingsOf = ({ indirectRate, indirectBase, fringeDefault, contractValue }) => ({
  ...(typeof contractValue === 'number' ? { 'Contract value': usd(contractValue) } : {}),
  ...(typeof indirectRate === 'number' ? { 'Indirect rate': pct(indirectRate) } : {}),
  ...(indirectBase ? { 'Indirect base': String(indirectBase) } : {}),
  ...(typeof fringeDefault === 'number' ? { 'Default fringe rate': pct(fringeDefault) } : {}),
});

/**
 * Compare two versions, older first.
 * @returns {{
 *   total: { was: number, now: number },
 *   indirect: { was: number|null, now: number|null },
 *   settings: { label: string, was: string, now: string }[],
 *   categories: { name: string, was: number, now: number, lines: any[], same: number }[],
 *   counts: { changed: number, added: number, removed: number, moved: number, same: number },
 * }}
 */
export function diffVersions(base, cur) {
  const lines = [];
  const seen = new Set();
  Object.entries(cur.lines ?? {}).forEach(([id, n]) => {
    seen.add(id);
    const w = base.lines?.[id];
    if (!w) { lines.push({ id, kind: 'added', label: n.label, category: n.category, was: null, now: n.amount, changes: [] }); return; }
    const changes = [];
    const keys = new Set([...Object.keys(w.f ?? {}), ...Object.keys(n.f ?? {})]);
    /* In the order a reader meets them, not the order they were stored. */
    LINE_FIELDS.forEach(({ key, label }) => {
      if (!keys.has(key)) return;
      const a = w.f?.[key]; const b = n.f?.[key];
      if (String(a ?? '') !== String(b ?? '')) changes.push({ key, label, was: say(key, a), now: say(key, b) });
    });
    /* A picture taken before fields were remembered still knows its name. */
    if (!w.f && !n.f && w.label !== n.label) changes.push({ key: 'label', label: 'Name', was: w.label, now: n.label });
    const moved = w.category !== n.category;
    const amount = w.amount !== n.amount;
    const kind = moved ? 'moved' : changes.length || amount ? 'changed' : 'same';
    lines.push({
      id, kind, label: n.label, category: n.category, from: moved ? w.category : '',
      was: w.amount, now: n.amount, changes,
      /* The amount moved and nothing on the line did: it follows something else. */
      follows: amount && !changes.length,
    });
  });
  Object.entries(base.lines ?? {}).forEach(([id, w]) => {
    if (!seen.has(id)) lines.push({ id, kind: 'removed', label: w.label, category: w.category, was: w.amount, now: null, changes: [] });
  });

  /* Categories in the newer version's order, then any only the older one had. */
  const order = [];
  Object.values(cur.lines ?? {}).forEach((l) => { if (!order.includes(l.category)) order.push(l.category); });
  Object.values(base.lines ?? {}).forEach((l) => { if (!order.includes(l.category)) order.push(l.category); });
  const sum = (v, name) => round2(Object.values(v.lines ?? {}).filter((l) => l.category === name).reduce((a, l) => a + l.amount, 0));
  const categories = order.map((name) => {
    const mine = lines.filter((l) => l.category === name);
    return { name, was: sum(base, name), now: sum(cur, name), lines: mine.filter((l) => l.kind !== 'same'), same: mine.filter((l) => l.kind === 'same').length };
  });

  const s0 = base.settings ?? {}; const s1 = cur.settings ?? {};
  const settings = [...new Set([...Object.keys(s0), ...Object.keys(s1)])]
    .filter((k) => (s0[k] ?? '') !== (s1[k] ?? ''))
    .map((label) => ({ label, was: s0[label] ?? 'Not set', now: s1[label] ?? 'Not set' }));

  const count = (k) => lines.filter((l) => l.kind === k).length;
  return {
    total: { was: base.total, now: cur.total },
    indirect: { was: base.indirect ?? null, now: cur.indirect ?? null },
    settings,
    categories,
    counts: { changed: count('changed'), added: count('added'), removed: count('removed'), moved: count('moved'), same: count('same') },
  };
}

/** One line of a comparison, in a sentence: for a tag on the line itself. */
/**
 * The same, leaving out what is already said beside the value it concerns:
 * `shown` names the field keys marked in their own cells ('amount' for the amount).
 */
export function summaryOf(line, wasN, nowN, shown = [], words = null) {
  /* `words` names the earlier side when it is not a numbered version: a budget
     as it was returned, held against what was resubmitted. */
  if (line.kind === 'added') return words ? words.added : `New in version ${nowN}`;
  if (line.kind === 'removed') return words ? words.removed : `Removed in version ${nowN}`;
  const parts = [];
  if (line.kind === 'moved') parts.push(`Moved from ${line.from}`);
  const rest = line.changes.filter((c) => !shown.includes(c.key));
  rest.forEach((c) => parts.push(`${c.label} was ${c.was}`));
  if (line.was !== line.now && !shown.includes('amount')) parts.push(`${usd(line.was)} ${words ? words.inPrev : `in version ${wasN}`}`);
  if (line.follows) parts.push('Follows its salary line or a setting');
  return parts.join(' · ');
}

/**
 * A sample earlier version, made from the budget as it stands, so that the two
 * differ in EVERY way a budget can: the prototype's "Amended" sample. Each step
 * names the kind of change it stages. Amounts stay honest: a line whose rate,
 * quantity or staff differed is priced at what it differed by.
 */
export function sampleEarlier(now) {
  const lines = {};
  Object.entries(now.lines).forEach(([id, l]) => { lines[id] = { ...l, f: { ...(l.f ?? {}) } }; });
  const ids = Object.keys(lines);
  const used = new Set();
  const pick = (test) => { const id = ids.find((i) => !used.has(i) && lines[i] && test(lines[i], i)); if (id) used.add(id); return id; };
  const scale = (id, k) => { lines[id].amount = round2(lines[id].amount * k); };
  const derived = (l) => /fringe/i.test(l.category);
  const cats = [...new Set(ids.map((i) => lines[i].category))];
  const direct = (l) => !derived(l) && l.amount > 0;

  /* 0. Type changed: a position filed under the other kind of staff. */
  const g = pick((l) => ['technical', 'administrative'].includes(l.f.type));
  if (g) lines[g].f.type = lines[g].f.type === 'technical' ? 'administrative' : 'technical';
  /* 1. Rate changed: the first line with a rate was 12% cheaper. Its fringe follows. */
  const a = pick((l) => direct(l) && typeof l.f.rate === 'number');
  if (a) {
    lines[a].f.rate = round2(lines[a].f.rate * 0.88); scale(a, 0.88);
    const fr = ids.find((i) => derived(lines[i]) && lines[i].label.includes(lines[a].label));
    if (fr) { used.add(fr); scale(fr, 0.88); }
  }
  /* 2. Quantity and unit changed. */
  const b = pick((l) => direct(l) && typeof l.f.qty === 'number' && l.f.qty > 2);
  if (b) { const q = lines[b].f.qty; lines[b].f.qty = q - 2; scale(b, (q - 2) / q); if (lines[b].f.per) lines[b].f.per = lines[b].f.per === 'month' ? 'pay-period' : 'month'; }
  /* 3. Staff changed: one person fewer or more. */
  const c = pick((l) => direct(l) && typeof l.f.rate === 'number' && typeof l.f.qty === 'number');
  if (c) { const s = Number(lines[c].f.staff ?? 1); lines[c].f.staff = s + 1; scale(c, (s + 1) / s); }
  /* 5. Renamed only: the amount is the same. */
  const d = pick((l) => direct(l) && !/salary/i.test(l.category));
  if (d) { lines[d].f.label = `${lines[d].label} (draft name)`; lines[d].label = lines[d].f.label; }
  /* 6. Accounting code and note changed. */
  const e = pick((l) => direct(l) && l.f.code);
  if (e) { lines[e].f.code = `${String(lines[e].f.code).split('-')[0]}-99`; lines[e].f.note = 'Quote pending from the supplier.'; }
  /* 7. Indirect treatment changed: it followed its category's default before. */
  const h = pick((l) => l.f.indirect);
  if (h) { delete lines[h].f.indirect; delete lines[h].f.indirectWhy; }
  /* 8. Moved: it sat in another cost category. */
  const other = cats.find((x) => /other/i.test(x));
  const m = pick((l) => direct(l) && /suppl/i.test(l.category)) ?? pick((l) => direct(l) && !/salary|fringe|subcontract/i.test(l.category));
  if (m) lines[m].category = other && other !== lines[m].category ? other : cats.find((x) => x !== lines[m].category && !/salary|fringe|subcontract/i.test(x)) ?? lines[m].category;
  /* 9. Added: the last line did not exist. */
  const z = [...ids].reverse().find((i) => !used.has(i) && direct(lines[i]));
  if (z) delete lines[z];
  /* 10. Removed: a line the earlier version had and this one dropped. */
  const home = cats.find((x) => /suppl/i.test(x)) ?? cats[cats.length - 1];
  lines['sample-removed'] = {
    label: 'Replacement PIT tag antenna', category: home, amount: 3400,
    f: { label: 'Replacement PIT tag antenna', qty: 2, qtyUnit: 'each', rate: 1700, code: '5400-20' },
    qty: 2, unit: 'each', rate: 1700, per: '', code: '5400-20', note: '',
  };

  /* 11. Settings changed: a lower indirect rate and contract value. Indirect follows. */
  const k = 0.92;
  const indirect = typeof now.indirect === 'number' ? round2(now.indirect * k) : null;
  const settings = { ...(now.settings ?? {}) };
  if (settings['Indirect rate']) settings['Indirect rate'] = `${Math.round(parseFloat(settings['Indirect rate']) * k * 10) / 10}%`;
  const value = typeof now.value === 'number' ? Math.round((now.value * 0.94) / 500) * 500 : now.value;
  if (typeof value === 'number') settings['Contract value'] = usd(value);
  const lineSum = round2(Object.values(lines).reduce((s, l) => s + l.amount, 0));
  const rest = typeof now.indirect === 'number' ? indirect : round2((now.total - Object.values(now.lines).reduce((s, l) => s + l.amount, 0)) * k);
  return { total: round2(lineSum + (rest ?? 0)), lines, indirect, value, settings };
}
