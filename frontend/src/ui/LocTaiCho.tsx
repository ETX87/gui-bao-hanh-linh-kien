import { useMemo, useState, type CSSProperties, type ReactNode, type ThHTMLAttributes } from "react";
import { ColHeader, colActive, type ColFilter, type FilterCol } from "./ColumnFilter";
import { NONE, type ListFilters } from "./FilterBar";
import { normalizeVi } from "../lib/normalizeVi";

// 08/12/2026 (v1.217) - "các table thiếu chức năng filter" -> "Làm hết 15 bảng": bo loc + sap xep kieu Excel TAI CHO (tren du lieu da tai
// ve may, khong goi server) cho cac bang dung tay (popup, bao cao, quan tri). Dung lai nguyen ColHeader / FilterPopover cua bang server
// (ui/ColumnFilter.tsx) bang cach tao 1 doi tuong ListFilters gia: values / sort / loc (lua chon lay tu chinh cac dong).
//   const L = useLocTaiCho(rows, [{ key: "case", label: "Mã case", kieu: "text", get: (r) => r.case_id }, ...]);
//   <th className={L.act("case")}><ColHeader col={L.col("case")} flt={L.flt} /></th>  ->  {L.rows.map(...)}  + <DongLoc L={L} />
// Kieu: text = tim theo tu (khong dau, khong phan biet hoa thuong, moi tu deu phai co) · multi = tich chon nhieu (HOAC) · date = 1 ngay /
// khoang / moc nhanh · number = khoang tu - den. Cac cot khac nhau = VA.

export type KieuLoc = "text" | "multi" | "date" | "number";
export interface CotLoc<T> {
  key: string;
  label: string;
  kieu: KieuLoc;
  get: (row: T) => string | number | null | undefined;
  nhan?: (v: string) => string; // nhan hien thi cho gia tri (kieu multi)
  sapXep?: (row: T) => string | number | null | undefined; // gia tri rieng de sap xep (VD so buoc thay vi ten buoc); khong co = get
  khongSapXep?: boolean;
}

// Phan khong phu thuoc kieu dong - ThLoc / DongLoc nhan kieu nay (dung duoc khi 1 bang doi giua 2 bo loc khac kieu dong).
export interface LocCoBan {
  flt: ListFilters;
  rows: readonly unknown[];
  tong: number;
  dangLoc: boolean;
  col: (key: string) => FilterCol;
  act: (key: string) => string; // class "act" cho th khi cot dang loc
  xoa: () => void;
}
export interface LocTaiCho<T> extends LocCoBan {
  rows: T[];
}

const homNay = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const congNgay = (ymd: string, n: number) => new Date(Date.parse(ymd + "T00:00:00Z") + n * 86400e3).toISOString().slice(0, 10);

// Chuan hoa ve YYYY-MM-DD: "2026-12-08 10:00", "2026-12-08T..", "10:00 08/12/2026", "08/12/2026".
export function ngayCua(v: unknown): string {
  const s = String(v ?? "");
  const iso = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const vn = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (vn) return `${vn[3]}-${vn[2].padStart(2, "0")}-${vn[1].padStart(2, "0")}`;
  return "";
}

function khopNgay(v: unknown, loc: string): boolean {
  const d = ngayCua(v);
  if (!d) return false;
  const nay = homNay();
  if (loc.startsWith("tu:")) {
    const [, tu = "", den = ""] = loc.split(":");
    return (!tu || d >= tu) && (!den || d <= den);
  }
  if (loc === "hom_nay") return d === nay;
  if (loc === "7n") return d >= congNgay(nay, -6) && d <= nay;
  if (loc === "30n") return d >= congNgay(nay, -29) && d <= nay;
  if (loc === "cu_hon_30n") return d < congNgay(nay, -29);
  if (loc === "thang_nay") return d.slice(0, 7) === nay.slice(0, 7);
  if (loc === "thang_truoc") {
    const [y, m] = nay.split("-").map(Number);
    const t = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
    return d.slice(0, 7) === t;
  }
  return true;
}

const chuoi = (v: unknown) => (v === null || v === undefined ? "" : String(v));

// sapMacDinh: sap xep ban dau (VD bang tong hop dang mac dinh "Chưa trả" giam dan); Xoa loc tra ve khong sap xep.
export function useLocTaiCho<T>(rows: T[], cots: CotLoc<T>[], sapMacDinh?: { k: string; d: "asc" | "desc" }): LocTaiCho<T> {
  const [values, setValues] = useState<Record<string, string>>({});
  const [sortSt, setSortSt] = useState<{ k: string; d: "asc" | "desc" }>(sapMacDinh ?? { k: "", d: "asc" });
  const byKey = useMemo(() => Object.fromEntries(cots.map((c) => [c.key, c])), [cots]);

  // Lua chon cho o tich chon = cac gia tri co trong du lieu (ca dong dang bi cot khac loc - giong Excel don gian).
  const loc = useMemo(() => {
    const out: Record<string, string[]> = {};
    for (const c of cots) if (c.kieu === "multi") out[c.key] = [...new Set(rows.map((r) => chuoi(c.get(r))))];
    return out;
  }, [rows, cots]);

  const ketQua = useMemo(() => {
    const dang = cots.filter((c) => (c.kieu === "number" ? values[`${c.key}_tu`] || values[`${c.key}_den`] : values[c.key]));
    let out = dang.length
      ? rows.filter((r) =>
          dang.every((c) => {
            const v = c.get(r);
            if (c.kieu === "text") {
              const s = normalizeVi(chuoi(v));
              return normalizeVi(values[c.key]).split(/\s+/).filter(Boolean).every((w) => s.includes(w));
            }
            if (c.kieu === "multi") {
              const chon = values[c.key].split(",").filter(Boolean);
              const s = chuoi(v);
              return chon.some((x) => (x === NONE ? s === "" : x === s));
            }
            if (c.kieu === "number") {
              const n = typeof v === "number" ? v : parseFloat(chuoi(v));
              const tu = values[`${c.key}_tu`];
              const den = values[`${c.key}_den`];
              if (!Number.isFinite(n)) return false;
              return (!tu || n >= parseFloat(tu)) && (!den || n <= parseFloat(den));
            }
            return khopNgay(v, values[c.key]);
          }),
        )
      : rows;
    const sc = sortSt.k ? byKey[sortSt.k] : null;
    if (sc) {
      const dau = sortSt.d === "asc" ? 1 : -1;
      out = [...out].sort((a, b) => {
        const g = sc.sapXep ?? sc.get;
        const va = g(a);
        const vb = g(b);
        const ra = va === null || va === undefined || va === "";
        const rb = vb === null || vb === undefined || vb === "";
        if (ra || rb) return ra === rb ? 0 : ra ? 1 : -1; // o trong luon xuong cuoi
        if (sc.kieu === "date") return ngayCua(va).localeCompare(ngayCua(vb)) * dau || chuoi(va).localeCompare(chuoi(vb)) * dau;
        const na = typeof va === "number" ? va : sc.kieu === "number" ? parseFloat(chuoi(va)) : NaN;
        const nb = typeof vb === "number" ? vb : sc.kieu === "number" ? parseFloat(chuoi(vb)) : NaN;
        if (Number.isFinite(na) && Number.isFinite(nb)) return (na - nb) * dau;
        return chuoi(va).localeCompare(chuoi(vb), "vi", { numeric: true }) * dau;
      });
    }
    return out;
  }, [rows, cots, values, sortSt, byKey]);

  const active = Object.values(values).filter(Boolean).length;
  const flt: ListFilters = {
    q: "",
    setQ: () => {},
    qInput: "",
    values,
    set: (k, v) => setValues((s) => ({ ...s, [k]: v })),
    clear: () => {
      setValues({});
      setSortSt({ k: "", d: "asc" });
    },
    active,
    query: "",
    loc,
    reloadLoc: () => {},
    sort: sortSt.k,
    dir: sortSt.d,
    setSort: (k, dir) =>
      setSortSt((s) => {
        if (dir === "") return { k: "", d: "asc" };
        if (dir) return { k, d: dir };
        if (s.k !== k) return { k, d: "asc" };
        return s.d === "asc" ? { k, d: "desc" } : { k: "", d: "asc" };
      }),
    setMany: (v) => setValues((s) => ({ ...s, ...v })),
  };

  const col = (key: string): FilterCol => {
    const c = byKey[key];
    if (!c) return { key, label: key };
    const filter: ColFilter =
      c.kieu === "multi"
        ? { type: "multi", def: { key: c.key, label: c.label, fmt: c.nhan, noneLabel: "(Trống)" } }
        : c.kieu === "text"
          ? { type: "text", key: c.key, placeholder: `Tìm trong ${c.label.toLowerCase()}…` }
          : { type: c.kieu, key: c.key };
    return { key: c.key, label: c.label, filter, sortKey: c.khongSapXep ? undefined : c.key };
  };

  return {
    flt,
    rows: ketQua,
    tong: rows.length,
    dangLoc: active > 0,
    col,
    act: (key) => {
      const c = byKey[key];
      return c && colActive(flt, col(key).filter!) ? "act" : "";
    },
    xoa: flt.clear,
  };
}

// Tieu de cot co loc: <ThLoc L={L} k="case" className="..." />. Khong co cot trong cau hinh -> chi ve nhan.
// v1.235: thProps = thuoc tinh them cho <th> (vd keo tha doi vi tri cot - ui/CotBang).
export function ThLoc({ L, k, className, children, style, thProps }: { L: LocCoBan; k: string; className?: string; children?: ReactNode; style?: CSSProperties; thProps?: ThHTMLAttributes<HTMLTableCellElement> }) {
  return (
    <th {...thProps} className={[className, L.act(k), thProps?.className].filter(Boolean).join(" ")} style={style}>
      <ColHeader col={L.col(k)} flt={L.flt}>
        {children}
      </ColHeader>
    </th>
  );
}

// Dong trang thai duoi / tren bang: "Đang lọc: 12 / 40 dòng · × Xoá lọc" (chi hien khi dang loc hoac dang sap xep).
export function DongLoc({ L, donVi = "dòng", className }: { L: LocCoBan; donVi?: string; className?: string }) {
  if (!L.dangLoc && !L.flt.sort) return null;
  return (
    <div className={`flex flex-wrap items-center gap-2 text-xs text-[var(--ink-soft)] ${className ?? "my-1.5"}`}>
      {L.dangLoc && (
        <span className="rounded-full bg-[var(--amber-50,#fff7ed)] px-2 py-0.5 font-semibold text-[var(--amber-800,#9a3412)]">
          Đang lọc: {L.rows.length} / {L.tong} {donVi}
        </span>
      )}
      <button type="button" className="font-semibold text-[var(--accent-ink)] hover:underline" onClick={L.xoa}>
        × Xoá lọc{L.flt.sort ? " & sắp xếp" : ""}
      </button>
    </div>
  );
}
