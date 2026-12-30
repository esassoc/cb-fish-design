/**
 * Generates a minimal valid .xlsx workbook client-side — the spreadsheet
 * counterpart to placeholder-pdf.ts, for prototype downloads with no real file
 * behind them. Extracted from cbf-invoice-processor.astro when
 * cbf-crs-commitment-documents.astro became a second consumer.
 */
// A download named .xlsx has to be a real Excel WORKBOOK (e.g. a Line Item Budget).
// Handing a demo a file Excel refuses to open is worse than the wrong extension, so
// this writes a real (minimal) xlsx: a STORED-entry zip around the five parts
// OOXML requires. Stored rather than deflated keeps it to a CRC and a header —
// no compressor needed for a few hundred bytes of placeholder.
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function makeZip(entries: { name: string; text: string }[]): Blob {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const u32 = (v: number) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  const u16 = (v: number) => [v & 255, (v >>> 8) & 255];
  entries.forEach(({ name, text }) => {
    const nameBytes = enc.encode(name);
    const data = enc.encode(text);
    const crc = crc32(data);
    const local = Uint8Array.from([
      ...u32(0x04034b50), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0),
      ...u32(crc), ...u32(data.length), ...u32(data.length),
      ...u16(nameBytes.length), ...u16(0), ...nameBytes,
    ]);
    chunks.push(local, data);
    central.push(Uint8Array.from([
      ...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0),
      ...u32(crc), ...u32(data.length), ...u32(data.length),
      ...u16(nameBytes.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0),
      ...u32(offset), ...nameBytes,
    ]));
    offset += local.length + data.length;
  });
  const centralSize = central.reduce((n, c) => n + c.length, 0);
  const end = Uint8Array.from([
    ...u32(0x06054b50), ...u16(0), ...u16(0),
    ...u16(entries.length), ...u16(entries.length),
    ...u32(centralSize), ...u32(offset), ...u16(0),
  ]);
  // Flattened into one ArrayBuffer-backed view: a bare Uint8Array is typed over
  // ArrayBufferLike (which admits SharedArrayBuffer) and isn't a valid BlobPart.
  const total = [...chunks, ...central, end];
  const out = new Uint8Array(total.reduce((n, c) => n + c.length, 0));
  let at = 0;
  total.forEach((c) => { out.set(c, at); at += c.length; });
  return new Blob([out.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
export function makePlaceholderXlsx(sheetName: string, rows: string[][]): Blob {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const sheet = rows.map((cells, r) =>
    `<row r="${r + 1}">${cells.map((v, c) =>
      `<c r="${String.fromCharCode(65 + c)}${r + 1}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`).join('')}</row>`,
  ).join('');
  const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  return makeZip([
    { name: '[Content_Types].xml', text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>` },
    { name: '_rels/.rels', text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="${NS}" xmlns:r="${REL}"><sheets><sheet name="${esc(sheetName).slice(0, 31)}" sheetId="1" r:id="rId1"/></sheets></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>` },
    { name: 'xl/worksheets/sheet1.xml', text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="${NS}"><sheetData>${sheet}</sheetData></worksheet>` },
  ]);
}

// ── A workbook with several sheets, numbers, formulas and a little style ──────
// What the line item budget hands the contracting officer (WB-1 to WB-9): real
// numbers Excel can sum, totals as formulas, money formatted as money.
export type WbCell = string | number | null | {
  v?: string | number; f?: string; bold?: boolean; money?: boolean;
  /** A percentage, stored as a fraction. */
  pct?: boolean;
  /** The template's legend: blue is a value written from the budget, green a formula that reads another sheet. */
  color?: 'blue' | 'green';
  /** A header's fill: grey is on every file, yellow is an optional column. */
  fill?: 'grey' | 'yellow';
  wrap?: boolean;
};
export interface WbSheet { name: string; rows: WbCell[][]; widths?: number[] }

const colName = (i: number) => (i < 26 ? String.fromCharCode(65 + i) : String.fromCharCode(64 + Math.floor(i / 26)) + String.fromCharCode(65 + (i % 26)));
const xmlEsc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function makeWorkbook(sheets: WbSheet[]): Blob {
  const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const PKG = 'http://schemas.openxmlformats.org/package/2006';
  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  /* Styles are made as cells ask for them: a font (bold, colour), a fill and a
     number format each. Style 0 is the plain cell. */
  const COLORS = ['', 'blue', 'green'];
  const FILLS = ['', 'grey', 'yellow'];
  const xfs: string[] = ['0|0|0|0'];
  const styleOf = (o: any) => {
    const font = (o.bold ? 1 : 0) + 2 * Math.max(0, COLORS.indexOf(o.color ?? ''));
    const fill = Math.max(0, FILLS.indexOf(o.fill ?? ''));
    const fmt = o.money ? 164 : o.pct ? 10 : 0;
    const key = `${font}|${fill ? fill + 1 : 0}|${fmt}|${o.wrap ? 1 : 0}`;
    const at = xfs.indexOf(key);
    return at >= 0 ? at : xfs.push(key) - 1;
  };
  const cellXml = (cell: WbCell, r: number, c: number) => {
    if (cell === null || cell === '') return '';
    const ref = `${colName(c)}${r + 1}`;
    const o = typeof cell === 'object' ? cell : { v: cell };
    const st = styleOf(o);
    const s = st ? ` s="${st}"` : '';
    if (o.f) return `<c r="${ref}"${s}${typeof o.v === 'string' ? ' t="str"' : ''}><f>${xmlEsc(o.f)}</f>${o.v !== undefined && o.v !== '' ? `<v>${typeof o.v === 'number' ? o.v : xmlEsc(o.v)}</v>` : ''}</c>`;
    if (typeof o.v === 'number') return `<c r="${ref}"${s}><v>${o.v}</v></c>`;
    if (o.v === undefined || o.v === '') return st ? `<c r="${ref}"${s}/>` : '';
    return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xmlEsc(String(o.v))}</t></is></c>`;
  };
  const sheetXml = (sh: WbSheet) => {
    const cols = sh.widths?.length
      ? `<cols>${sh.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
      : '';
    const rows = sh.rows.map((cells, r) => `<row r="${r + 1}">${cells.map((cell, c) => cellXml(cell, r, c)).join('')}</row>`).join('');
    return `${HEAD}<worksheet xmlns="${NS}">${cols}<sheetData>${rows}</sheetData></worksheet>`;
  };
  /* The sheets first: writing them is what collects the styles. */
  const sheetParts = sheets.map((sh, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, text: sheetXml(sh) }));
  const fontXml = (i: number) => `<font>${i % 2 ? '<b/>' : ''}<sz val="11"/>${i >= 4 ? '<color rgb="FF008000"/>' : i >= 2 ? '<color rgb="FF0000FF"/>' : ''}<name val="Arial"/></font>`;
  const solid = (rgb: string) => `<fill><patternFill patternType="solid"><fgColor rgb="${rgb}"/><bgColor indexed="64"/></patternFill></fill>`;
  const styles = `${HEAD}<styleSheet xmlns="${NS}">`
    + '<numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00"/></numFmts>'
    + `<fonts count="6">${[0, 1, 2, 3, 4, 5].map(fontXml).join('')}</fonts>`
    + `<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${solid('FFE7E6E6')}${solid('FFFFF2CC')}</fills>`
    + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + `<cellXfs count="${xfs.length}">`
    + xfs.map((k) => {
      const [font, fill, fmt, wrap] = k.split('|').map(Number);
      return `<xf numFmtId="${fmt}" fontId="${font}" fillId="${fill}" borderId="0" xfId="0"${fmt ? ' applyNumberFormat="1"' : ''}${font ? ' applyFont="1"' : ''}${fill ? ' applyFill="1"' : ''}${wrap ? ' applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>' : '/>'}`;
    }).join('')
    + '</cellXfs></styleSheet>';
  const names = sheets.map((sh) => xmlEsc(sh.name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31)));
  return makeZip([
    { name: '[Content_Types].xml', text: `${HEAD}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
    { name: '_rels/.rels', text: `${HEAD}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', text: `${HEAD}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>${names.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><calcPr fullCalcOnLoad="1"/></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', text: `${HEAD}<Relationships xmlns="${PKG}/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', text: styles },
    ...sheetParts,
  ]);
}

