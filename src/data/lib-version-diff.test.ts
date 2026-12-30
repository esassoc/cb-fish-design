import { describe, expect, it } from 'vitest';
// @ts-expect-error plain module
import { diffVersions, fieldsOf, sampleEarlier, settingsOf, summaryOf } from './lib-version-diff.mjs';
// @ts-expect-error plain module
import { costLines, categoryOf } from './lib-entry.mjs';

/** The seeded budget as a version would remember it, at a made-up price. */
const picture = () => {
  const lines: Record<string, any> = {};
  costLines.forEach((l: any, i: number) => {
    lines[l.id] = { label: l.label, category: categoryOf(l.category)?.label ?? l.category, amount: 1000 + i * 10, f: fieldsOf(l) };
  });
  const sum = Object.values(lines).reduce((a: number, l: any) => a + l.amount, 0);
  return { total: sum + 5000, indirect: 5000, value: 312500, lines, settings: settingsOf({ indirectRate: 0.242, indirectBase: 'MTDC', fringeDefault: 0.351, contractValue: 312500 }) };
};

describe('diffVersions', () => {
  it('finds nothing between a version and itself', () => {
    const now = picture();
    const d = diffVersions(now, now);
    expect(d.counts).toMatchObject({ changed: 0, added: 0, removed: 0, moved: 0 });
    expect(d.settings).toEqual([]);
  });

  it('the sample earlier version differs in every way a budget can', () => {
    const now = picture();
    const d = diffVersions(sampleEarlier(now), now);
    expect(d.counts.added).toBe(1);
    expect(d.counts.removed).toBe(1);
    expect(d.counts.moved).toBe(1);
    const changed = d.categories.flatMap((c: any) => c.lines).filter((l: any) => l.kind === 'changed');
    const fields = new Set(changed.flatMap((l: any) => l.changes.map((c: any) => c.label)));
    ['Rate', 'Quantity', 'Staff', 'Name', 'Accounting code', 'Note', 'Type', 'Indirect'].forEach((f) => expect(fields, f).toContain(f));
    /* A fringe line moved with its salary line and nothing on it changed. */
    expect(changed.some((l: any) => l.follows)).toBe(true);
    expect(d.settings.map((s: any) => s.label)).toEqual(expect.arrayContaining(['Contract value', 'Indirect rate']));
    expect(d.total.was).not.toBe(d.total.now);
    expect(d.indirect.was).toBeLessThan(d.indirect.now);
  });

  it('category subtotals add up to the lines', () => {
    const now = picture();
    const was = sampleEarlier(now);
    const d = diffVersions(was, now);
    const sumNow = d.categories.reduce((a: number, c: any) => a + c.now, 0);
    expect(Math.round(sumNow + now.indirect)).toBe(Math.round(now.total));
    const sumWas = d.categories.reduce((a: number, c: any) => a + c.was, 0);
    expect(Math.round(sumWas + was.indirect)).toBe(Math.round(was.total));
  });

  it('says a line in one sentence', () => {
    expect(summaryOf({ kind: 'added', changes: [] }, 1, 2)).toBe('New in version 2');
    expect(summaryOf({ kind: 'changed', changes: [{ key: 'rate', label: 'Rate', was: '$4,180', now: '$4,750' }], was: 43890, now: 49875 }, 1, 2))
      .toBe('Rate was $4,180 · $43,890 in version 1');
    expect(summaryOf({ kind: 'moved', from: 'Supplies', changes: [], was: 5, now: 5 }, 1, 2)).toBe('Moved from Supplies');
    /* What is marked in its own cell is not repeated on the name. */
    expect(summaryOf({ kind: 'changed', changes: [{ key: 'rate', label: 'Rate', was: '$4,180' }, { key: 'staff', label: 'Staff', was: '3' }], was: 1, now: 2 }, 1, 2, ['rate', 'amount']))
      .toBe('Staff was 3');
  });
});
