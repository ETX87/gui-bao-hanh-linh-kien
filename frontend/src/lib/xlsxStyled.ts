// 03/12/2026 (v1.192) - Ghi .xlsx CO DINH DANG (to mau nen, mau chu, vien, can le, dinh dang so, dong bang tieu de, bo loc tu dong,
// mau tab) - dung cho BC KPIs thang. Khong them thu vien: XML tu sinh, zip nen deflate bang CompressionStream cua trinh duyet
// (khong ho tro -> luu "stored" khong nen). lib/xlsx.ts (ban toi gian, dong bo) giu nguyen cho cac man khac.

const enc = new TextEncoder();

export interface XStyle {
  b?: boolean; // dam
  i?: boolean; // nghieng
  sz?: number; // co chu
  color?: string; // mau chu RRGGBB
  fill?: string; // mau nen RRGGBB
  border?: "thin" | "medium" | "none";
  borderColor?: string;
  h?: "left" | "center" | "right";
  v?: "top" | "center" | "bottom";
  wrap?: boolean;
  fmt?: string; // dinh dang so, vd "0.0%", "#,##0", "0.0"
}
export type XCell = string | number | null | undefined | { v: string | number | null | undefined; s?: XStyle };
export interface XSheet {
  name: string;
  rows: XCell[][];
  widths?: number[];
  merges?: string[];
  heights?: Record<number, number>;
  freeze?: { row: number; col: number }; // so dong / cot dong bang
  autoFilter?: string; // vd "A3:AX500"
  tabColor?: string;
  rowStyle?: (r: number) => XStyle | undefined; // kieu mac dinh ca dong (o khong co kieu rieng)
  gridlines?: boolean; // false = an luoi o (giao dien bao cao)
  dataBars?: { ref: string; color: string }[]; // thanh du lieu trong o (dinh dang co dieu kien)
  print?: { landscape?: boolean; fitWidth?: boolean; titleRows?: [number, number] }; // trang in: ngang, vua 1 trang ngang, lap dong tieu de (1-based)
}

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(d: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
async function deflate(d: Uint8Array): Promise<Uint8Array | null> {
  try {
    if (typeof CompressionStream === "undefined") return null;
    const s = new Blob([d as BlobPart]).stream().pipeThrough(new CompressionStream("deflate-raw" as CompressionFormat));
    return new Uint8Array(await new Response(s).arrayBuffer());
  } catch {
    return null;
  }
}
async function zip(files: { name: string; data: Uint8Array }[]): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const crc = crc32(f.data);
    const z = await deflate(f.data);
    const body = z ?? f.data;
    const method = z ? 8 : 0;
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(8, method, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, body.length, true);
    local.setUint32(22, f.data.length, true);
    local.setUint16(26, name.length, true);
    parts.push(new Uint8Array(local.buffer), name, body);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint16(8, 0x0800, true);
    cen.setUint16(10, method, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, body.length, true);
    cen.setUint32(24, f.data.length, true);
    cen.setUint16(28, name.length, true);
    cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), name);
    offset += 30 + name.length + body.length;
  }
  const cenSize = central.reduce((s, p) => s + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, cenSize, true);
  end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((s, p) => s + p.length, 0));
  let p = 0;
  for (const a of all) {
    out.set(a, p);
    p += a.length;
  }
  return out;
}

const esc = (s: string) =>
  s
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
export function colName(i: number): string {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

// Bang kieu: gom font / nen / vien / dinh dang so trung nhau, tra ve chi so cellXfs.
class StyleBook {
  fonts = ['<font><sz val="10"/><name val="Arial"/></font>'];
  fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
  borders = ["<border/>"];
  numFmts: string[] = [];
  xfs = ['<xf fontId="0" fillId="0" borderId="0" numFmtId="0"/>'];
  private cache = new Map<string, number>();
  private idx(list: string[], x: string): number {
    const i = list.indexOf(x);
    if (i >= 0) return i;
    list.push(x);
    return list.length - 1;
  }
  get(s: XStyle | undefined): number {
    if (!s) return 0;
    const key = JSON.stringify(s);
    const c = this.cache.get(key);
    if (c != null) return c;
    const font = this.idx(
      this.fonts,
      `<font>${s.b ? "<b/>" : ""}${s.i ? "<i/>" : ""}<sz val="${s.sz ?? 10}"/>${s.color ? `<color rgb="FF${s.color}"/>` : ""}<name val="Arial"/></font>`,
    );
    const fill = s.fill ? this.idx(this.fills, `<fill><patternFill patternType="solid"><fgColor rgb="FF${s.fill}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
    const bs = s.border && s.border !== "none" ? s.border : null;
    const bc = `<color rgb="FF${s.borderColor ?? "BFBFBF"}"/>`;
    const border = bs ? this.idx(this.borders, `<border><left style="${bs}">${bc}</left><right style="${bs}">${bc}</right><top style="${bs}">${bc}</top><bottom style="${bs}">${bc}</bottom><diagonal/></border>`) : 0;
    let numFmt = 0;
    if (s.fmt) {
      const builtin: Record<string, number> = { "0": 1, "0.00": 2, "#,##0": 3, "#,##0.00": 4, "0%": 9, "0.00%": 10 };
      numFmt = builtin[s.fmt] ?? 164 + this.idx(this.numFmts, s.fmt);
    }
    const al = s.h || s.v || s.wrap ? `<alignment${s.h ? ` horizontal="${s.h}"` : ""}${s.v ? ` vertical="${s.v}"` : ""}${s.wrap ? ' wrapText="1"' : ""}/>` : "";
    const xf = `<xf fontId="${font}" fillId="${fill}" borderId="${border}" numFmtId="${numFmt}" applyFont="1"${fill ? ' applyFill="1"' : ""}${border ? ' applyBorder="1"' : ""}${numFmt ? ' applyNumberFormat="1"' : ""}${al ? ' applyAlignment="1"' : ""}>${al}</xf>`;
    const i = this.idx(this.xfs, xf);
    this.cache.set(key, i);
    return i;
  }
  xml(): string {
    const nf = this.numFmts.length ? `<numFmts count="${this.numFmts.length}">${this.numFmts.map((f, i) => `<numFmt numFmtId="${164 + i}" formatCode="${esc(f)}"/>`).join("")}</numFmts>` : "";
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${nf}<fonts count="${this.fonts.length}">${this.fonts.join("")}</fonts><fills count="${this.fills.length}">${this.fills.join("")}</fills><borders count="${this.borders.length}">${this.borders.join("")}</borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="${this.xfs.length}">${this.xfs.join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  }
}

function sheetXml(s: XSheet, book: StyleBook): string {
  const fit = s.print?.fitWidth;
  const pr = s.tabColor || fit ? `<sheetPr>${s.tabColor ? `<tabColor rgb="FF${s.tabColor}"/>` : ""}${fit ? '<pageSetUpPr fitToPage="1"/>' : ""}</sheetPr>` : "";
  const gl = s.gridlines === false ? ' showGridLines="0"' : "";
  const fz = s.freeze && (s.freeze.row || s.freeze.col)
    ? `<sheetViews><sheetView${gl} workbookViewId="0"><pane${s.freeze.col ? ` xSplit="${s.freeze.col}"` : ""}${s.freeze.row ? ` ySplit="${s.freeze.row}"` : ""} topLeftCell="${colName(s.freeze.col)}${s.freeze.row + 1}" activePane="${s.freeze.row && s.freeze.col ? "bottomRight" : s.freeze.row ? "bottomLeft" : "topRight"}" state="frozen"/></sheetView></sheetViews>`
    : `<sheetViews><sheetView${gl} workbookViewId="0"/></sheetViews>`;
  const cols = s.widths?.length ? `<cols>${s.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>` : "";
  const parts: string[] = [];
  s.rows.forEach((r, ri) => {
    const ht = s.heights?.[ri] ? ` ht="${s.heights[ri]}" customHeight="1"` : "";
    const rs = s.rowStyle?.(ri);
    let cells = "";
    r.forEach((cell, ci) => {
      const isObj = cell != null && typeof cell === "object";
      const v = isObj ? (cell as { v: unknown }).v : cell;
      const st = book.get(isObj ? ((cell as { s?: XStyle }).s ?? rs) : rs);
      const sa = st ? ` s="${st}"` : "";
      const ref = `${colName(ci)}${ri + 1}`;
      if (v == null || v === "") {
        if (st) cells += `<c r="${ref}"${sa}/>`;
      } else if (typeof v === "number" && Number.isFinite(v)) cells += `<c r="${ref}"${sa}><v>${v}</v></c>`;
      else cells += `<c r="${ref}" t="inlineStr"${sa}><is><t xml:space="preserve">${esc(String(v))}</t></is></c>`;
    });
    parts.push(`<row r="${ri + 1}"${ht}>${cells}</row>`);
  });
  const af = s.autoFilter ? `<autoFilter ref="${s.autoFilter}"/>` : "";
  const mg = s.merges?.length ? `<mergeCells count="${s.merges.length}">${s.merges.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>` : "";
  const cf = (s.dataBars ?? [])
    .map(
      (d, i) =>
        `<conditionalFormatting sqref="${d.ref}"><cfRule type="dataBar" priority="${i + 1}"><dataBar><cfvo type="num" val="0"/><cfvo type="max"/><color rgb="FF${d.color}"/></dataBar></cfRule></conditionalFormatting>`,
    )
    .join("");
  const pg = s.print
    ? `<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9"${s.print.landscape ? ' orientation="landscape"' : ""}${fit ? ' fitToWidth="1" fitToHeight="0"' : ""}/>`
    : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${pr}${fz}${cols}<sheetData>${parts.join("")}</sheetData>${af}${mg}${cf}${pg}</worksheet>`;
}

export async function buildXlsxStyled(sheets: XSheet[]): Promise<Blob> {
  const book = new StyleBook();
  const sheetFiles = sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, xml: sheetXml(s, book) }));
  const defNames = sheets
    .map((s, i) => {
      let out = "";
      if (s.autoFilter) {
        const [a, b] = s.autoFilter.split(":");
        const abs = (x: string) => x.replace(/^([A-Z]+)(\d+)$/, "$$$1$$$2");
        out += `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${esc(s.name)}'!${abs(a)}:${abs(b)}</definedName>`;
      }
      const t = s.print?.titleRows;
      if (t) out += `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${esc(s.name)}'!$${t[0]}:$${t[1]}</definedName>`;
      return out;
    })
    .join("");
  const files = [
    {
      name: "[Content_Types].xml",
      xml: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets
        .map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
        .join("")}</Types>`,
    },
    {
      name: "_rels/.rels",
      xml: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    },
    {
      name: "xl/workbook.xml",
      xml: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets
        .map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
        .join("")}</sheets>${defNames ? `<definedNames>${defNames}</definedNames>` : ""}</workbook>`,
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      xml: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets
        .map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`)
        .join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    },
    ...sheetFiles,
    { name: "xl/styles.xml", xml: book.xml() },
  ];
  const bytes = await zip(files.map((f) => ({ name: f.name, data: enc.encode(f.xml) })));
  return new Blob([bytes.buffer as ArrayBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
