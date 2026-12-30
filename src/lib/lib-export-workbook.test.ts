import { describe, expect, it } from 'vitest';
// @ts-expect-error plain module
import { costLines, indirectConfig, priceLines, categoryOf, withResolvedIndirect, contract } from '../data/lib-entry.mjs';
import { lineExport, budgetExport, exportSheets } from './lib-export-workbook';

const cfg = withResolvedIndirect ? (withResolvedIndirect(indirectConfig) ?? indirectConfig) : indirectConfig;
const picture = (n = 1) => {
  const p = priceLines(costLines, cfg);
  const lines: Record<string, any> = {};
  costLines.forEach((l: any) => {
    lines[l.id] = { label: l.label || l.desc, category: categoryOf(l.category)?.label ?? '', amount: p.amounts[l.id], code: l.acctCode ?? '', note: l.note ?? '',
      x: lineExport(l, costLines, p.amounts, cfg) };
  });
  return { n, total: p.totals.total, indirect: p.totals.indirect, value: contract.contractValue, lines,
    ex: budgetExport({ lines: costLines, amounts: p.amounts, config: cfg }), p };
};
const meta: any = { contractor: 'C', project: 'P', projectTitle: 'T', contractNumber: 'N', periodStart: 'a', periodEnd: 'b', prepared: 'c', status: ['In force from', 'd'] };
const val = (c: any) => (c && typeof c === 'object' ? c.v : c);
const find = (rows: any[][], col: number, text: string) => rows.find((r) => val(r[col]) === text)!;

describe('exportSheets', () => {
  const v = picture();
  const sheets = exportSheets(v, meta);
  const by = (name: string) => sheets.find((s) => s.name === name)!;

  it('has the template’s sheets, and one for the subcontract', () => {
    expect(sheets.map((s) => s.name)).toEqual(['Summary', 'Line items', 'Indirect', 'Subcontract']);
  });
  it('the summary reaches the budget’s own total', () => {
    const rows = by('Summary').rows as any[][];
    expect(val(find(rows, 1, 'Contract period budget total')[4])).toBeCloseTo(v.total, 2);
    expect(val(find(rows, 1, 'Direct cost subtotal')[4])).toBeCloseTo(v.p.totals.direct, 2);
  });
  it('the indirect sheet reaches the budget’s own indirect and base', () => {
    const rows = by('Indirect').rows as any[][];
    expect(val(find(rows, 7, 'Total indirect')[8])).toBeCloseTo(v.indirect, 2);
    expect(val(rows[2][2])).toBeCloseTo(v.p.totals.indirectBase, 2);
  });
  it('every line has its own item number and an amount', () => {
    const rows = (by('Line items').rows as any[][]).slice(4);
    expect(rows.length).toBe(costLines.length);
    expect(new Set(rows.map((r) => val(r[0]))).size).toBe(rows.length);
    expect(rows.every((r) => typeof val(r[10]) === 'number')).toBe(true);
  });
  it('says nothing of an earlier version', () => {
    const text = JSON.stringify(sheets);
    expect(text).not.toMatch(/Original amount|"Change"|What changed/);
  });
});
