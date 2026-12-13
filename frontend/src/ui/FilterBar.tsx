import { useEffect, useId, useMemo, useState } from "react";
import { api } from "../lib/api";
import { Input, Select } from "./primitives";
import { SearchableSelect } from "./SearchableSelect";
import { displayName, useUserNames } from "../hooks/useUserNames";
import { useLkName } from "../hooks/useLinhKien";
import { useIsMobile } from "../hooks/useIsMobile";
import { useRoute } from "../router/Router";
import { TamTruot, useChiemTb, useMayTinh, useOTimBang } from "../gd/ThanhTren";
import { createPortal } from "react-dom";
import { useTrongPopup } from "./Modal";
import { ChonNhieuLoc } from "./ChonNhieuLoc";
import { setUrlKtv } from "../layout/KtvMenu";

// Thanh loc dung chung cho moi bang danh sach (21/10/2026: "tất cả các giao diện có table danh sách đơn,
// phiếu... đều phải bổ sung các filter phù hợp ... + công cụ tìm kiếm. lựa chọn filter nhiều hơn 5 lựa chọn
// phải có tìm kiếm theo danh sách"). Moi o loc > 5 lua chon tu chuyen sang SearchableSelect (go de tim).
// Lua chon lay tu chinh du lieu dang co cua danh sach (backend: ?loc_only=1 -> {loc: {key: string[]}}).

export const NONE = "__none__";

export type LocKind = "person" | "lk" | "map" | "text";
export interface FilterDef {
  key: string; // ten tham so query gui len backend
  label: string;
  kind?: LocKind; // cach hien nhan cho gia tri lay tu backend
  labels?: Record<string, string>; // kind = "map"
  static?: { value: string; label: string }[]; // lua chon co dinh (khong lay tu backend)
  noneLabel?: string; // nhan cho gia tri rong (mac dinh "(Chưa có)")
  fmt?: (v: string) => string; // nhan tuy bien (uu tien hon kind)
  // 16/11/2026: o loc ngay dang "tu ngay - den ngay" (gia tri "tu:YYYY-MM-DD:YYYY-MM-DD", backend timeFilter(param=key)).
  range?: boolean;
  // v1.228: lua chon co dinh (static) nhung cho tick CHON NHIEU (vd Bước đang dừng, Nhóm đối tác trong ≡ Bộ lọc).
  nhieu?: boolean;
}

// 31/10/2026 ("bổ sung thêm các công cụ filter theo các dạng trạng thái, cảnh báo, thời gian, linh kiện A, B,
// C..."): cac o loc dung chung cho moi danh sach. Backend: lib/filters.ts slaFilter / timeFilter.
// 18/11/2026: thoi gian ton cua thung (backend tonFilter, ?ton=).
export const TON_DEF: FilterDef = {
  key: "ton",
  label: "Thời gian tồn",
  static: [
    { value: "lt1", label: "🟢 Dưới 1 ngày" },
    { value: "d1_2", label: "🟡 1–2 ngày" },
    { value: "d2_3", label: "🟠 2–3 ngày" },
    { value: "gt3", label: "🔴 Trên 3 ngày" },
    { value: "gt5", label: "🔴 Quá 5 ngày" },
    { value: "gt7", label: "⛔ Quá 7 ngày" },
  ],
};

export const CANH_BAO_DEF: FilterDef = {
  key: "canh_bao",
  label: "Cảnh báo",
  static: [
    { value: "trong_han", label: "🟢 Trong hạn 24h" },
    { value: "qua_han", label: "🟡 Quá hạn 24h" },
    { value: "qua_han_24_72", label: "🟠 Quá 24–72h" },
    { value: "nguy_hiem", label: "🔴 Quá 72h (nguy hiểm)" },
  ],
};
export const KHOANG_DEF: FilterDef = {
  key: "khoang",
  label: "Thời gian tạo",
  static: [
    { value: "hom_nay", label: "Hôm nay" },
    { value: "7n", label: "7 ngày qua" },
    { value: "30n", label: "30 ngày qua" },
    { value: "thang_nay", label: "Tháng này" },
    { value: "thang_truoc", label: "Tháng trước" },
    { value: "cu_hon_30n", label: "Cũ hơn 30 ngày" },
    { value: "tu::", label: "📅 Chọn khoảng ngày…" },
  ],
};

// 01/11/2026 ("cho chọn khoảng thời gian filter"): khoang tu chon ma hoa "tu:<tu ngay>:<den ngay>" trong chinh
// gia tri o loc (backend lib/filters.ts timeFilter). Chon "Chọn khoảng ngày…" -> hien 2 o ngay.
export function KhoangSelect({ label, value, onChange, rangeOnly }: { label: string; value: string; onChange: (v: string) => void; rangeOnly?: boolean }) {
  const custom = value.startsWith("tu:");
  if (rangeOnly) {
    const [, t1 = "", d1 = ""] = custom ? value.split(":") : [];
    const set = (a: string, b: string) => onChange(a || b ? `tu:${a}:${b}` : "");
    return (
      <div className="min-w-0">
        <span className="block text-[11px] font-semibold text-[var(--ink-soft)] mb-0.5">{label}</span>
        <div className="flex items-center gap-1">
          <input type="date" aria-label={`${label} từ ngày`} value={t1} max={d1 || undefined} onChange={(e) => set(e.target.value, d1)} className="min-w-0 flex-1 rounded-md border border-[var(--field-border)] bg-[var(--field-bg)] px-1.5 py-1 text-xs" />
          <span className="text-xs text-[var(--ink-soft)]">→</span>
          <input type="date" aria-label={`${label} đến ngày`} value={d1} min={t1 || undefined} onChange={(e) => set(t1, e.target.value)} className="min-w-0 flex-1 rounded-md border border-[var(--field-border)] bg-[var(--field-bg)] px-1.5 py-1 text-xs" />
        </div>
      </div>
    );
  }
  const [, tu = "", den = ""] = custom ? value.split(":") : [];
  const sel = custom ? "tu::" : value;
  const opts = (KHOANG_DEF.static || []).map((o) => (o.value === "tu::" && custom && (tu || den) ? { ...o, label: `📅 ${tu ? fmtNgay(tu) : "…"} → ${den ? fmtNgay(den) : "…"}` } : o));
  return (
    <div className="min-w-0">
      <FilterSelect label={label} value={sel} onChange={(v) => onChange(v === "tu::" ? (custom ? value : "tu::") : v)} options={opts} />
      {custom && (
        <div className="mt-1 flex items-center gap-1">
          <input type="date" aria-label="Từ ngày" value={tu} max={den || undefined} onChange={(e) => onChange(`tu:${e.target.value}:${den}`)} className="min-w-0 flex-1 rounded-md border border-[var(--field-border)] bg-[var(--field-bg)] px-1.5 py-1 text-xs" />
          <span className="text-xs text-[var(--ink-soft)]">→</span>
          <input type="date" aria-label="Đến ngày" value={den} min={tu || undefined} onChange={(e) => onChange(`tu:${tu}:${e.target.value}`)} className="min-w-0 flex-1 rounded-md border border-[var(--field-border)] bg-[var(--field-bg)] px-1.5 py-1 text-xs" />
        </div>
      )}
    </div>
  );
}
function fmtNgay(d: string): string {
  const [y, m, dd] = d.split("-");
  return `${dd}/${m}/${y.slice(2)}`;
}
// Linh kien A = KTV chon, B = thuc te gui ve (Admin xac nhan), C = doi moi (lk = C, khong co thi B, A).
export const LK_A_DEF: FilterDef = { key: "lk_a", label: "LK KTV chọn (A)", kind: "lk" };
export const LK_B_DEF: FilterDef = { key: "lk_b", label: "LK gửi về (B)", kind: "lk" };
export const LK_C_DEF: FilterDef = { key: "lk", label: "LK đổi mới (C)", kind: "lk" };
export const LK_ABC_DEFS: FilterDef[] = [LK_A_DEF, LK_B_DEF, LK_C_DEF];

export interface ListFilters {
  q: string;
  setQ: (v: string) => void;
  qInput: string;
  values: Record<string, string>;
  set: (k: string, v: string) => void;
  clear: () => void;
  active: number;
  query: string; // "a=b&c=d" (khong co dau ? dau)
  loc: Record<string, string[]>;
  reloadLoc: () => void;
  // 13/11/2026 (bang kieu Excel): sap xep tren tieu de cot - gui len server ?sort=&dir=.
  sort: string;
  dir: "asc" | "desc";
  setSort: (k: string, dir?: "asc" | "desc" | "") => void;
  setMany: (v: Record<string, string>) => void;
}

// locPath: duong dan API danh sach (co the kem query co dinh, vd "/phieu-tra?trang_thai=nhap").
// init (30/11/2026): gia tri loc ban dau - VD bam 1 con so o man Kiem soat xac mo danh sach da loc san.
export function useListFilters(locPath: string | null, keys: string[], init?: Record<string, string>): ListFilters {
  // v1.206: ?q= tren URL (tim nhanh thanh tren -> "Xem tat ca ket qua") dien san o tim.
  const rq = useRoute().query;
  const [qInput, setQInput] = useState(() => rq.get("q") || "");
  const [q, setQ] = useState(() => (rq.get("q") || "").trim());
  // 04/11/2026: o loc "ktv" dong bo voi tham so ?ktv= tren URL (menu 2 danh sach KTV ben canh sidebar).
  const urlKtv = rq.get("ktv") || "";
  const hasKtv = keys.includes("ktv");
  const [values, setValues] = useState<Record<string, string>>(() => ({ ...(init || {}), ...(hasKtv && urlKtv ? { ktv: urlKtv } : {}) }));
  const [loc, setLoc] = useState<Record<string, string[]>>({});
  const [sortSt, setSortSt] = useState<{ k: string; d: "asc" | "desc" }>({ k: "", d: "asc" });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (hasKtv) setValues((s) => (s.ktv === urlKtv || (!s.ktv && !urlKtv) ? s : { ...s, ktv: urlKtv }));
  }, [urlKtv, hasKtv]);
  useEffect(() => {
    const t = setTimeout(() => setQ(qInput.trim()), 400);
    return () => clearTimeout(t);
  }, [qInput]);
  useEffect(() => {
    if (!locPath) return;
    const sep = locPath.includes("?") ? "&" : "?";
    let alive = true;
    api
      .get<{ loc?: Record<string, string[]> }>(`${locPath}${sep}loc_only=1&limit=1`)
      .then((r) => alive && setLoc(r.loc || {}))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [locPath, tick]);
  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    for (const k of keys) if (values[k]) p.set(k, values[k]);
    if (sortSt.k) {
      p.set("sort", sortSt.k);
      p.set("dir", sortSt.d);
    }
    return p.toString();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, values, keys.join(","), sortSt]);
  return {
    q,
    setQ: setQInput,
    qInput,
    values,
    set: (k, v) => {
      setValues((s) => ({ ...s, [k]: v }));
      if (k === "ktv" && hasKtv) setUrlKtv(v);
    },
    clear: () => {
      setValues({});
      if (hasKtv && urlKtv) setUrlKtv("");
      setQInput("");
      setQ("");
    },
    active: Object.values(values).filter(Boolean).length + (q ? 1 : 0),
    query,
    loc,
    reloadLoc: () => setTick((t) => t + 1),
    sort: sortSt.k,
    dir: sortSt.d,
    // Khong truyen dir: bam lan luot tang -> giam -> bo sap xep (nhu Excel). dir = "" -> bo sap xep.
    setSort: (k, dir) =>
      setSortSt((s) => {
        if (dir === "") return { k: "", d: "asc" };
        if (dir) return { k, d: dir };
        if (s.k !== k) return { k, d: "asc" };
        return s.d === "asc" ? { k, d: "desc" } : { k: "", d: "asc" };
      }),
    setMany: (v) => {
      setValues((s) => ({ ...s, ...v }));
      if (hasKtv && "ktv" in v) setUrlKtv(v.ktv);
    },
  };
}

// Ghep path + query loc.
export function withQuery(path: string, query: string): string {
  if (!query) return path;
  return path + (path.includes("?") ? "&" : "?") + query;
}

// v1.207: o loc theo du lieu (khong co danh sach co dinh / khoang) -> CHON NHIEU (backend eqFilters nhan "a,b" -> IN). O khoang thoi gian,
// moc ton / canh bao (danh sach co dinh, backend chi nhan 1 gia tri) giu chon 1 (ngoai le "che do / ky" cua luat loc chon nhieu).
export const locChonNhieu = (d: FilterDef) => !!d.nhieu || (!d.static && !d.range && d.key !== "khoang");
export function FilterSelect({ label, value, onChange, options, multi }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string; hint?: string }[]; multi?: boolean }) {
  return (
    <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-1.5 min-w-0 [&>*:last-child]:flex-1 [&>*:last-child]:min-w-0">
      <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[.05em] text-[var(--ink-faint)] whitespace-nowrap">{label}</span>
      {multi ? (
        <ChonNhieuLoc value={value} onChange={onChange} options={options} title={label} />
      ) : options.length > 5 ? (
        <SearchableSelect options={options} value={value} onChange={onChange} placeholder="Tất cả" />
      ) : (
        <Select value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">Tất cả</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      )}
    </div>
  );
}

// collapsible (30/10/2026, UX mobile KTV): o loc thu vao 1 nut "Lọc" canh o tim (KTV it don, bo loc kieu
// may tinh chiem nua man hinh dau). Dang co loc thi tu mo de thay dang loc gi.
// v1.208 (V4): `total` / `unit` / `tieuDe` -> bang chinh dua "ten bang + x dong" + nut Excel (extra) len thanh tren cua khung (skill khung-giao-dien-3t:
// "moi man deu co tieu de bang + so dong o tren").
export function FilterBar({ f, defs, placeholder, extra, collapsible, total, unit = "dòng", tieuDe }: { f: ListFilters; defs: FilterDef[]; placeholder: string; extra?: React.ReactNode; collapsible?: boolean; total?: number; unit?: string; tieuDe?: string }) {
  const [open, setOpen] = useState(false);
  // 31/10/2026: tren dien thoai moi thanh loc deu thu vao nut "Lọc" (o loc chiem nua man hinh dau).
  const isMobile = useIsMobile();
  collapsible = collapsible || isMobile;
  const optsOf = useOptsOf(f);
  const visible = defs.filter((d) => d.static || (f.loc[d.key] || []).length > 0 || f.values[d.key]);
  return <FilterBarView f={f} defs={visible} optsOf={optsOf} placeholder={placeholder} extra={extra} collapsible={collapsible} open={open} setOpen={setOpen} total={total} unit={unit} tieuDe={tieuDe} />;
}

// Lua chon cua 1 o loc (static hoac lay tu backend) - dung chung cho thanh loc va bo loc tieu de cot.
export function useOptsOf(f: ListFilters) {
  useUserNames();
  const { nameOf } = useLkName();
  return (d: FilterDef): { value: string; label: string }[] => {
    if (d.static) return d.static;
    const cur = f.values[d.key];
    // Gia tri dang loc (vd ?ktv= tu menu KTV) khong co trong du lieu -> van hien dung ten thay vi "Tất cả".
    // v1.207: gia tri dang loc co the la nhieu gia tri noi dau phay -> them tung gia tri chua co trong du lieu.
    const co = f.loc[d.key] || [];
    const thieu = (cur || "").split(",").map((x) => x.trim()).filter((x) => x && x !== NONE && !co.includes(x));
    const raw = thieu.length ? [...co, ...thieu] : co;
    return raw
      .map((v) => {
        if (!v) return { value: NONE, label: d.noneLabel || "(Chưa có)" };
        const label = d.fmt ? d.fmt(v) : d.kind === "person" ? displayName(v) : d.kind === "lk" ? nameOf(v) : d.kind === "map" ? d.labels?.[v] || v : v;
        return { value: v, label }; // 03/11/2026: chi hien ten (van tim duoc theo email vi value nam trong chi muc tim)
      })
      .sort((a, b) => (a.value === NONE ? 1 : b.value === NONE ? -1 : a.label.localeCompare(b.label, "vi")));
  };
}

function FilterBarView({ f, defs: visible, optsOf, placeholder, extra, collapsible, open, setOpen, total, unit, tieuDe }: { f: ListFilters; defs: FilterDef[]; optsOf: (d: FilterDef) => { value: string; label: string }[]; placeholder: string; extra?: React.ReactNode; collapsible: boolean; open: boolean; setOpen: (fn: (v: boolean) => boolean) => void; total?: number; unit?: string; tieuDe?: string }) {
  // v1.206 (skill khung-giao-dien-3t "tim / loc o TREN"): thanh loc cua bang CHINH trang -> o tim nam tren thanh tren cua khung,
  // cac o loc mo bang nut ≡ BO LOC (tam truot); tai cho chi con chip "Đang lọc … · Xoá lọc". Thanh loc trong popup giu nguyen.
  const id = useId();
  const trongPopup = useTrongPopup();
  const [moTam, setMoTam] = useState(false);
  const giuTim = useOTimBang(id, trongPopup ? null : { q: f.qInput, setQ: f.setQ, ph: placeholder, boLoc: visible.length > 0 ? () => setMoTam(true) : undefined });
  const tb = useChiemTb(id, useMayTinh() && !trongPopup && giuTim);
  const luoi = (
    <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-x-3 gap-y-1.5">
      {visible.map((d) =>
        d.key === "khoang" || d.range ? (
          <KhoangSelect key={d.key} label={d.label} value={f.values[d.key] || ""} onChange={(v) => f.set(d.key, v)} rangeOnly={d.range} />
        ) : (
          <FilterSelect key={d.key} label={d.label} value={f.values[d.key] || ""} onChange={(v) => f.set(d.key, v)} options={optsOf(d)} multi={locChonNhieu(d)} />
        ),
      )}
    </div>
  );
  if (giuTim) {
    const dangLoc = visible.filter((d) => f.values[d.key]);
    const congCu = (total != null || extra) && (
      <div className="tb-noi gd-p">
        {tieuDe && <span className="sec">{tieuDe}</span>}
        {total != null && (
          <span className="cnt">
            {total} {unit}
            {f.active > 0 ? " · đang lọc" : ""}
          </span>
        )}
        {extra}
      </div>
    );
    return (
      <>
        {tb && congCu && createPortal(congCu, tb)}
        {(!tb && (extra || total != null)) || f.active > 0 ? (
          <div className="chips">
            {!tb && total != null && (
              <span className="cnt text-[12.5px] text-[var(--ink-soft)]">
                {total} {unit}
              </span>
            )}
            {f.q && (
              <span className="chip qchip">
                Ô tìm: “{f.q}”
                <button type="button" onClick={() => f.setQ("")} aria-label="Xoá ô tìm">
                  ×
                </button>
              </span>
            )}
            {dangLoc.map((d) => (
              <span key={d.key} className="chip">
                {d.label}: <span className="o-gon" style={{ maxWidth: 200 }}>{f.values[d.key].split(",").map((v) => optsOf(d).find((o) => o.value === v)?.label ?? v).join(", ")}</span>
                <button type="button" onClick={() => f.set(d.key, "")} aria-label={`Bỏ lọc ${d.label}`}>
                  ×
                </button>
              </span>
            ))}
            {f.active > 0 && (
              <button type="button" className="lnk" onClick={f.clear}>
                Xoá lọc ({f.active}) ×
              </button>
            )}
            {!tb && extra && <span className="ml-auto flex flex-wrap items-center gap-1.5">{extra}</span>}
          </div>
        ) : null}
        {moTam && (
          <TamTruot tieuDe="≡ Bộ lọc" onClose={() => setMoTam(false)} nutOk="Xong" onOk={() => setMoTam(false)}>
            <div className="fbar">{luoi}</div>
            {f.active > 0 && (
              <button type="button" className="lnk" style={{ marginTop: 10 }} onClick={f.clear}>
                Xoá lọc ({f.active}) ×
              </button>
            )}
          </TamTruot>
        )}
      </>
    );
  }
  return (
    <div className="fbar rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-2 py-1.5 mb-2">
      <div className="flex flex-col md:flex-row md:items-center gap-1.5">
        <div className="flex-1 min-w-0">
          <Input type="search" value={f.qInput} onChange={(e) => f.setQ(e.target.value)} placeholder={`🔍 ${placeholder}`} />
        </div>
        {extra}
        {collapsible && visible.length > 0 && (
          <button type="button" className="shrink-0 self-start md:self-auto rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-body)]" onClick={() => setOpen((v) => !v)}>
            ⚙ Lọc{f.active > 0 ? ` (${f.active})` : ""} {open ? "▴" : "▾"}
          </button>
        )}
        {f.active > 0 && (
          <button type="button" className="shrink-0 text-xs font-semibold text-[var(--link)]" onClick={f.clear}>
            ✕ Xoá lọc ({f.active})
          </button>
        )}
      </div>
      {visible.length > 0 && (!collapsible || open) && (
        <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-x-3 gap-y-1.5 mt-1.5">
          {visible.map((d) => (
            d.key === "khoang" || d.range ? (
              <KhoangSelect key={d.key} label={d.label} value={f.values[d.key] || ""} onChange={(v) => f.set(d.key, v)} rangeOnly={d.range} />
            ) : (
              <FilterSelect key={d.key} label={d.label} value={f.values[d.key] || ""} onChange={(v) => f.set(d.key, v)} options={optsOf(d)} multi={locChonNhieu(d)} />
            )
          ))}
        </div>
      )}
    </div>
  );
}

// 16/11/2026 ("Các công cụ filter bên trên trùng với filter bên dưới => cho mặc định ẩn đi"): luoi o loc nhanh dung
// trong ExcelToolbar (an mac dinh, mo bang nut "⚙ Bộ lọc nhanh") - cung trang thai loc voi bo loc tieu de cot.
export function QuickFilterGrid({ f, defs }: { f: ListFilters; defs: FilterDef[] }) {
  const optsOf = useOptsOf(f);
  const visible = defs.filter((d) => d.static || d.range || (f.loc[d.key] || []).length > 0 || f.values[d.key]);
  if (!visible.length) return <p className="text-xs text-[var(--ink-faint)]">Không có bộ lọc nào.</p>;
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-x-3 gap-y-1.5">
      {visible.map((d) =>
        d.key === "khoang" || d.range ? (
          <KhoangSelect key={d.key} label={d.label} value={f.values[d.key] || ""} onChange={(v) => f.set(d.key, v)} rangeOnly={d.range} />
        ) : (
          <FilterSelect key={d.key} label={d.label} value={locChonNhieu(d) || !(f.values[d.key] || "").includes(",") ? f.values[d.key] || "" : ""} onChange={(v) => f.set(d.key, v)} options={optsOf(d)} multi={locChonNhieu(d)} />
        ),
      )}
    </div>
  );
}
