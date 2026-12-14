import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SaoMa } from "./SaoMa";
import { EmptyState } from "./primitives";
import { Pagination } from "./Pagination";
import { useClientPage } from "../hooks/useClientPage";
import { useIsMobile } from "../hooks/useIsMobile";
import { useLkName } from "../hooks/useLinhKien";
import { UserName } from "../hooks/useUserNames";
import { KHACH_LE_KEY } from "../lib/constants";
import { fmtDateOnly } from "../lib/format";

// 02/11/2026 ("Ở danh sách 'Đơn bh' bổ sung thêm dạng xem nhóm theo KTV => bên dưới nhóm theo Linh kiện
// để Admin BH dễ xử lý (có thể tắt bật giữa 3 chế độ xem => lọc theo KTV, Lọc theo linh kiện)"):
//   Danh sách (bảng cũ) | Theo KTV (KTV -> linh kiện -> đơn) | Theo linh kiện (linh kiện -> KTV -> đơn).
// Mỗi dòng đơn có thêm SL đặt (KTV khai), SL duyệt (Admin xác nhận thực nhận), serial, ngày mua, ngày sản
// xuất (lấy từ bằng chứng case dvbh). Linh kiện nhóm theo B (thực tế gửi về, mặc định = A KTV chọn).

export type DonViewMode = "list" | "ktv" | "lk" | "sc";

export function useDonViewMode(storageKey: string): [DonViewMode, (m: DonViewMode) => void] {
  const [mode, setMode] = useState<DonViewMode>(() => {
    const v = typeof localStorage !== "undefined" ? localStorage.getItem(storageKey) : null;
    return v === "ktv" || v === "lk" || v === "sc" ? v : "list";
  });
  const set = (m: DonViewMode) => {
    setMode(m);
    try {
      localStorage.setItem(storageKey, m);
    } catch {
      /* bo qua */
    }
  };
  return [mode, set];
}

const MODES: { key: DonViewMode; label: string; short: string }[] = [
  { key: "list", label: "☰ Danh sách", short: "☰ DS" },
  { key: "ktv", label: "👷 Theo KTV", short: "👷 KTV" },
  { key: "lk", label: "🔩 Theo linh kiện", short: "🔩 LK" },
  { key: "sc", label: "📋 Theo mã SC", short: "📋 SC" },
];

// modes: che do duoc hien (mac dinh 3 che do cu; man Tra xac them "sc" = nhom theo ma case).
// v1.227: gon = chi bieu tuong (dong tieu de bang chung "rút gọn lại chỉ 2 dòng"), ten day du o tooltip.
export function DonViewToggle({ value, onChange, modes = ["list", "ktv", "lk"], gon }: { value: DonViewMode; onChange: (m: DonViewMode) => void; modes?: DonViewMode[]; gon?: boolean }) {
  return (
    // v1.207 giao dien Apple: segmented control iOS (ranh xam, muc chon nen trang + bong nho).
    <div className="seg" role="tablist" aria-label="Chế độ xem">
      {MODES.filter((m) => modes.includes(m.key)).map((m) => (
        <button
          key={m.key}
          type="button"
          role="tab"
          aria-selected={value === m.key}
          onClick={() => onChange(m.key)}
          className={value === m.key ? "on" : ""}
          title={m.label}
        >
          {gon ? (
            <span aria-label={m.label}>{m.short.split(" ")[0]}</span>
          ) : (
          <>
          <span className="hidden sm:inline">{m.label}</span>
          {/* v1.219: tach bieu tuong / chu de thanh tren hep (<= 1500px) chi hien bieu tuong (title giu ten day du) */}
          <span className="sm:hidden">
            {m.short.split(" ")[0]}
            <span className="nh"> {m.short.split(" ").slice(1).join(" ")}</span>
          </span>
          </>
          )}
        </button>
      ))}
    </div>
  );
}

import { useLocTaiCho, ThLoc, DongLoc, type CotLoc } from "./LocTaiCho";
import { CongCuTren } from "./CongCuTren";
import { useCotBang, NutCotBang } from "./CotBang";
import type { Column } from "./Table";

export interface GroupRow {
  id: string;
  parentId?: string; // don cha - tong SL dat cua nhom chi cong 1 lan / don cha
  ktv: string | null; // email KTV, KHACH_LE_KEY hoac null = khach le
  lk: string | null; // ma linh kien dung de nhom (B)
  caseId?: string | null;
  slDat?: number | null;
  slDuyet?: number | null;
  // 03/11/2026: dong la 1 DON VI tach tu don cha (moi don vi = 1 linh kien) -> SL hien 1, kem "/N" cua don cha.
  laDonVi?: boolean;
  serial?: string | null;
  ngayMua?: string | null;
  ngaySx?: string | null;
  moTa?: string | null;
  // 03/12/2026: cot "Lý do huỷ / từ chối" - chi hien khi co dong truyen lyDo (khac undefined; null = o trong).
  lyDo?: ReactNode;
  status?: ReactNode;
  sla?: ReactNode;
  // 08/12/2026 (v1.217): gia tri CHU cho bo loc tieu de cot (status / lyDo / sla la ReactNode nen khong loc duoc truc tiep).
  statusText?: string;
  lyDoText?: string;
  moc?: string | null; // moc thoi gian cot SLA / Cap nhat (loc theo ngay)
  actions?: ReactNode; // nut thao tac tren dong (tu chan click lan len dong)
  selectable?: boolean;
  badge?: ReactNode; // nhan phu canh ID (VD "Odoo", "×3")
  onClick?: () => void;
}

interface Group {
  key: string;
  rows: GroupRow[];
  subs: { key: string; rows: GroupRow[] }[];
}

const COT_NHOM: CotLoc<GroupRow>[] = [
  { key: "id", label: "ID đơn", kieu: "text", get: (r) => r.id },
  { key: "tt", label: "Trạng thái", kieu: "multi", get: (r) => r.statusText || "" },
  { key: "case", label: "Mã case", kieu: "text", get: (r) => r.caseId || "" },
  { key: "sl", label: "SL đặt", kieu: "number", get: (r) => r.slDat ?? null },
  { key: "sld", label: "SL duyệt", kieu: "number", get: (r) => r.slDuyet ?? null },
  { key: "serial", label: "Serial", kieu: "text", get: (r) => r.serial || "" },
  { key: "mua", label: "Ngày mua", kieu: "date", get: (r) => r.ngayMua || "" },
  { key: "sx", label: "Ngày SX", kieu: "date", get: (r) => r.ngaySx || "" },
  { key: "mota", label: "Mô tả lỗi", kieu: "text", get: (r) => r.moTa || "" },
  { key: "lydo", label: "Lý do huỷ / từ chối", kieu: "multi", get: (r) => r.lyDoText || "" },
  { key: "moc", label: "SLA", kieu: "date", get: (r) => r.moc || "" },
];

const ktvKey = (r: GroupRow) => r.ktv || KHACH_LE_KEY;
const lkKey = (r: GroupRow) => r.lk || "";
const scKey = (r: GroupRow) => r.caseId || "";

function buildGroups(rows: GroupRow[], mode: "ktv" | "lk" | "sc"): Group[] {
  const k1 = mode === "ktv" ? ktvKey : mode === "sc" ? scKey : lkKey;
  const k2 = mode === "ktv" || mode === "sc" ? lkKey : ktvKey;
  const map = new Map<string, Map<string, GroupRow[]>>();
  for (const r of rows) {
    const a = k1(r);
    const b = k2(r);
    if (!map.has(a)) map.set(a, new Map());
    const m = map.get(a)!;
    if (!m.has(b)) m.set(b, []);
    m.get(b)!.push(r);
  }
  const out: Group[] = [];
  for (const [key, m] of map) {
    const subs = [...m.entries()].map(([k, rs]) => ({ key: k, rows: rs.sort((x, y) => x.id.localeCompare(y.id)) })).sort((x, y) => y.rows.length - x.rows.length);
    out.push({ key, subs, rows: subs.flatMap((s) => s.rows) });
  }
  return out.sort((x, y) => y.rows.length - x.rows.length);
}

// So luong hien tren dong: don vi tach = 1 cai (kem /N cua don cha); don cha chua tach = SL khai / thuc nhan.
function SlCell({ r, kind }: { r: GroupRow; kind: "dat" | "duyet" }) {
  const v = kind === "dat" ? r.slDat : r.slDuyet;
  if (v == null) return <span className="text-[var(--ink-faint)]">—</span>;
  if (r.laDonVi && Number(v) > 1)
    return (
      <span title={`1 đơn vị trong đơn cha ${r.parentId ?? ""} (${kind === "dat" ? "KTV khai" : "thực nhận"} ${v})`}>
        1<span className="text-[var(--ink-faint)] text-xs">/{v}</span>
      </span>
    );
  return <>{v}</>;
}

const sumDat = (rs: GroupRow[]) => {
  const seen = new Set<string>();
  let n = 0;
  for (const r of rs) {
    const k = r.parentId || r.id;
    if (seen.has(k)) continue;
    seen.add(k);
    n += Number(r.slDat) || 0;
  }
  return n;
};

function GroupCheck({ rows, selected, onToggle }: { rows: GroupRow[]; selected?: Set<string>; onToggle?: (ids: string[], checked: boolean) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const ids = rows.filter((r) => r.selectable).map((r) => r.id);
  const n = selected ? ids.filter((id) => selected.has(id)).length : 0;
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = n > 0 && n < ids.length;
  }, [n, ids.length]);
  if (!selected || !onToggle || ids.length === 0) return null;
  return (
    <input
      ref={ref}
      type="checkbox"
      className="h-4 w-4 accent-[var(--accent)]"
      checked={n === ids.length}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => onToggle(ids, e.target.checked)}
      title={`Chọn ${ids.length} đơn trong nhóm`}
    />
  );
}

function Dash({ v }: { v: ReactNode }) {
  return v === null || v === undefined || v === "" ? <span className="text-[var(--ink-faint)]">—</span> : <>{v}</>;
}

export function GroupedDonView({
  rows,
  mode,
  selected,
  onToggle,
  emptyText,
  xac,
  coDinh,
  dauTren,
  onIdsChon,
  khoaCot,
}: {
  rows: GroupRow[];
  mode: "ktv" | "lk" | "sc";
  selected?: Set<string>;
  onToggle?: (ids: string[], checked: boolean) => void;
  emptyText?: string;
  // 16/11/2026: man Tra xac - cot rieng (Doi moi C · Case · Khach / mo ta · Cap nhat), khong co SL / serial / ngay.
  xac?: boolean;
  /** v1.228: tieu de + loc cot dinh tren cung (bang cuon ben trong khung) */
  coDinh?: boolean;
  /** v1.229: so nhom + "Thu gọn / Mở tất cả" len thanh tren (may tinh) */
  dauTren?: boolean;
  /** v1.232: bao ma cac dong chon duoc - trang nhom dang xem / toan bo sau loc tai cho (nut "Chọn trang" / "Chọn toàn bộ" o thanh tren) */
  onIdsChon?: (v: { trang: string[]; tatCa: string[] }) => void;
  /** v1.235: khoa luu cai dat cot (ui/CotBang) -> nut ⚙ an / hien + keo doi vi tri cot (khong ap cho man Trả xác) */
  khoaCot?: string;
}) {
  const isMobile = useIsMobile();
  const { nameOf } = useLkName();
  // 08/12/2026 (v1.217): loc + sap xep tren tieu de cot (tai cho, tren cac dong da tai) roi moi nhom.
  const L = useLocTaiCho(rows, COT_NHOM);
  const groups = useMemo(() => buildGroups(L.rows, mode), [L.rows, mode]);
  const { pageItems, page, pageCount, total, setPage } = useClientPage(groups);
  const [closed, setClosed] = useState<Set<string>>(new Set());
  useEffect(() => setClosed(new Set()), [mode]);
  const toggleOpen = (k: string) =>
    setClosed((prev) => {
      const n = new Set(prev);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  const allClosed = pageItems.length > 0 && pageItems.every((g) => closed.has(g.key));
  const idsTrang = pageItems.flatMap((g) => g.rows).filter((r) => r.selectable).map((r) => r.id);
  const idsTatCa = L.rows.filter((r) => r.selectable).map((r) => r.id);
  const khoaIds = idsTrang.join(",") + "|" + idsTatCa.join(",");
  useEffect(() => {
    onIdsChon?.({ trang: idsTrang, tatCa: idsTatCa });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [khoaIds]);
  const hasSelect = !!selected && !!onToggle;
  // v1.235 ("áp dụng ẩn hiện cột cho chế độ nhóm" / "thiếu nút chọn cột"): cot bang nhom = danh sach cot -> an / hien + keo doi vi tri (luu localStorage).
  const hasLyDo = !xac && rows.some((r) => r.lyDo !== undefined);
  const hasActions = rows.some((r) => r.actions);
  const coTt = rows.some((r) => r.statusText);
  const coLyDo = rows.some((r) => r.lyDoText);
  const coMoc = rows.some((r) => r.moc);
  const cotDef: Column<GroupRow>[] = [
    { key: "id", header: "ID đơn", render: () => null },
    ...(hasActions ? [{ key: "act", header: "Thao tác", render: (r: GroupRow) => <div className="flex gap-1">{r.actions}</div> }] : []),
    { key: "tt", header: "Trạng thái", render: (r) => <Dash v={r.status} /> },
    { key: "case", header: "Mã case", render: (r) => <span className="font-mono text-xs"><Dash v={r.caseId} /></span> },
    { key: "sl", header: "SL đặt", render: (r) => <SlCell r={r} kind="dat" /> },
    { key: "sld", header: "SL duyệt", render: (r) => <SlCell r={r} kind="duyet" /> },
    { key: "serial", header: "Serial", render: (r) => <span className="font-mono text-xs"><Dash v={r.serial} /></span> },
    { key: "mua", header: "Ngày mua", render: (r) => <Dash v={r.ngayMua ? fmtDateOnly(r.ngayMua) : null} /> },
    { key: "sx", header: "Ngày SX", render: (r) => <Dash v={r.ngaySx ? fmtDateOnly(r.ngaySx) : null} /> },
    { key: "mota", header: "Mô tả lỗi", render: (r) => <Dash v={r.moTa} /> },
    ...(hasLyDo ? [{ key: "lydo", header: "Lý do huỷ / từ chối", render: (r: GroupRow) => <Dash v={r.lyDo} /> }] : []),
    { key: "moc", header: "SLA", render: (r) => <Dash v={r.sla} /> },
  ];
  const cotBang = useCotBang(khoaCot || "_nhom_mac_dinh", cotDef, ["id"]);
  const caiDatCot = !!khoaCot && !xac;
  const cotHien = caiDatCot ? cotBang.cols : cotDef;
  const [keoTu, setKeoTu] = useState<string | null>(null);
  const [keoTren, setKeoTren] = useState<string | null>(null);

  const ktvLabel = (k: string) => (k === KHACH_LE_KEY ? <span className="text-[var(--violet-700)]">Khách lẻ</span> : <UserName email={k} />);
  const lkLabelOf = (k: string) => (k ? nameOf(k) : "Cả sản phẩm / chưa rõ linh kiện");
  const scLabel = (k: string) => {
    const r0 = rows.find((r) => scKey(r) === k);
    return (
      <>
        📋 <span className="font-mono">{k || "Không có mã SC"}</span>
        {r0 && <span className="font-normal text-xs text-[var(--ink-soft)]"> · {r0.ktv && r0.ktv !== KHACH_LE_KEY ? <UserName email={r0.ktv} /> : "Khách lẻ"}</span>}
      </>
    );
  };
  const l1Label = (k: string) => (mode === "ktv" ? <>👷 {ktvLabel(k)}</> : mode === "sc" ? scLabel(k) : <>🔩 {lkLabelOf(k)}</>);
  const l2Label = (k: string) => (mode === "ktv" || mode === "sc" ? <>🔩 {lkLabelOf(k)}</> : <>👷 {ktvLabel(k)}</>);
  const countTxt = (rs: GroupRow[]) => {
    const sl = sumDat(rs);
    return (
      <span className="font-normal text-[var(--ink-soft)]">
        ({rs.length}){sl > rs.length ? <span className="text-xs"> · SL {sl}</span> : null}
      </span>
    );
  };

  if (rows.length === 0) return <EmptyState text={emptyText || "Không có đơn nào."} />;

  const toolbar = (
    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-[var(--ink-soft)]">
      <span>
        {total} nhóm {mode === "ktv" ? "KTV" : mode === "sc" ? "mã SC" : "linh kiện"} · {rows.length} {xac ? "xác" : "đơn"}
      </span>
      <button type="button" className="focus-ring font-semibold text-[var(--link)]" onClick={() => setClosed(allClosed ? new Set() : new Set(pageItems.map((g) => g.key)))}>
        {allClosed ? "▾ Mở tất cả" : "▸ Thu gọn tất cả"}
      </button>
    </div>
  );

  const toolbarTren = (
    <CongCuTren>
      <button
        type="button"
        className="btn sm"
        onClick={() => setClosed(allClosed ? new Set() : new Set(pageItems.map((g) => g.key)))}
        title={`${total} nhóm ${mode === "ktv" ? "KTV" : mode === "sc" ? "mã SC" : "linh kiện"} · ${rows.length} ${xac ? "xác" : "đơn"} — bấm để ${allClosed ? "mở" : "thu gọn"} tất cả nhóm`}
      >
        {allClosed ? "▾" : "▸"} {total} nhóm
      </button>
    </CongCuTren>
  );
  if (isMobile) {
    return (
      <div>
        {toolbar}
        <div className="space-y-2">
          {pageItems.map((g) => (
            <div key={g.key} className="min-w-0 rounded-xl border border-[var(--line)] bg-[var(--surface)] shadow-card">
              <div className="flex items-center gap-2 px-3 py-2 bg-[var(--surface-2)] rounded-t-xl cursor-pointer" onClick={() => toggleOpen(g.key)}>
                <GroupCheck rows={g.rows} selected={selected} onToggle={onToggle} />
                <span className="min-w-0 flex-1 truncate font-bold text-[var(--ink)]">
                  {l1Label(g.key)} {countTxt(g.rows)}
                </span>
                <span className="text-[var(--ink-soft)]">{closed.has(g.key) ? "▸" : "▾"}</span>
              </div>
              {!closed.has(g.key) &&
                g.subs.map((s) => (
                  <div key={s.key} className="border-t border-[var(--line)]">
                    <div className="flex items-center gap-2 px-3 py-1.5 text-sm font-semibold text-[var(--ink-body)]">
                      <GroupCheck rows={s.rows} selected={selected} onToggle={onToggle} />
                      <span className="min-w-0 flex-1 truncate">
                        {l2Label(s.key)} {countTxt(s.rows)}
                      </span>
                    </div>
                    {s.rows.map((r) => (
                      <div key={r.id} onClick={r.onClick} className={`mx-2 mb-1.5 rounded-lg border border-[var(--line)] p-2 text-[13px] ${r.onClick ? "cursor-pointer active:bg-[var(--accent-soft)]" : ""}`}>
                        <div className="flex items-center gap-2">
                          {hasSelect && r.selectable && (
                            <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={selected!.has(r.id)} onClick={(e) => e.stopPropagation()} onChange={(e) => onToggle!([r.id], e.target.checked)} />
                          )}
                          <span className="font-mono text-xs font-semibold text-[var(--link)]">{r.id}</span><SaoMa text={r.id} />
                          {r.badge}
                          <span className="ml-auto">{r.status}</span>
                        </div>
                        {xac ? (
                          <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs text-[var(--ink-soft)]">
                            <span>Case: <b className="font-mono text-[var(--ink-body)]">{r.caseId || "—"}</b></span>
                            <span>Cập nhật: {r.sla}</span>
                          </div>
                        ) : (
                        <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs text-[var(--ink-soft)]">
                          <span>Case: <b className="font-mono text-[var(--ink-body)]">{r.caseId || "—"}</b></span>
                          <span>SL đặt / duyệt: <b className="text-[var(--ink-body)]"><SlCell r={r} kind="dat" /> / <SlCell r={r} kind="duyet" /></b></span>
                          <span>Serial: <b className="text-[var(--ink-body)]">{r.serial || "—"}</b></span>
                          <span>Ngày mua: <b className="text-[var(--ink-body)]">{r.ngayMua ? fmtDateOnly(r.ngayMua) : "—"}</b></span>
                          <span>Ngày SX: <b className="text-[var(--ink-body)]">{r.ngaySx ? fmtDateOnly(r.ngaySx) : "—"}</b></span>
                          {r.sla && <span>SLA: {r.sla}</span>}
                        </div>
                        )}
                        {r.moTa && <p className="mt-1 truncate text-xs text-[var(--ink-body)]">{r.moTa}</p>}
                        {r.lyDo ? <div className="mt-1 text-xs">{r.lyDo}</div> : null}
                        {r.actions && (
                          <div className="mt-1.5 flex flex-wrap gap-1.5" onClick={(e) => e.stopPropagation()}>
                            {r.actions}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
            </div>
          ))}
        </div>
        <Pagination page={page} pageCount={pageCount} total={total} onChange={setPage} />
      </div>
    );
  }

  // O dau dong: o tick (Admin) va / hoac nut ⚙ cai dat cot.
  const oDau = hasSelect || caiDatCot;
  const nCols = (oDau ? 1 : 0) + (xac ? 7 + (hasActions ? 1 : 0) : cotHien.length + 1);
  const keoDuoc = (k: string) => caiDatCot && k !== "id";
  const thKeo = (k: string) =>
    keoDuoc(k)
      ? {
          draggable: true,
          title: "Kéo thả để đổi vị trí cột",
          className: `keo-duoc${keoTren === k && keoTu !== k ? " keo-tren" : ""}`,
          onDragStart: (e: React.DragEvent) => {
            setKeoTu(k);
            e.dataTransfer.effectAllowed = "move";
          },
          onDragOver: (e: React.DragEvent) => {
            if (!keoTu) return;
            e.preventDefault();
            setKeoTren(k);
          },
          onDrop: (e: React.DragEvent) => {
            e.preventDefault();
            if (keoTu) cotBang.keo(keoTu, k);
            setKeoTu(null);
            setKeoTren(null);
          },
          onDragEnd: () => {
            setKeoTu(null);
            setKeoTren(null);
          },
        }
      : undefined;
  const thCot = (k: string): ReactNode => {
    const p = thKeo(k);
    switch (k) {
      case "id":
        return <ThLoc key={k} L={L} k="id" />;
      case "act":
        return <th key={k} {...p}>Thao tác</th>;
      case "tt":
        return coTt ? <ThLoc key={k} L={L} k="tt" thProps={p} /> : <th key={k} {...p}>Trạng thái</th>;
      case "sl":
      case "sld":
        return <ThLoc key={k} L={L} k={k} className="text-right" thProps={p} />;
      case "lydo":
        return coLyDo ? <ThLoc key={k} L={L} k="lydo" thProps={p} /> : <th key={k} {...p}>Lý do huỷ / từ chối</th>;
      case "moc":
        return coMoc ? <ThLoc key={k} L={L} k="moc" thProps={p} /> : <th key={k} {...p}>SLA</th>;
      default:
        return <ThLoc key={k} L={L} k={k} thProps={p} />;
    }
  };
  const tdCot = (c: Column<GroupRow>, r: GroupRow): ReactNode => {
    switch (c.key) {
      case "id":
        return (
          <td key="id" className="!pl-10">
            <span className="font-mono text-xs font-semibold text-[var(--link)]">{r.id}</span><SaoMa text={r.id} /> {r.badge}
          </td>
        );
      case "act":
        return <td key="act" onClick={(e) => e.stopPropagation()}>{c.render(r)}</td>;
      case "sl":
        return <td key="sl" className="text-right">{c.render(r)}</td>;
      case "sld":
        return <td key="sld" className={`text-right ${r.slDuyet != null && r.slDat != null && Number(r.slDuyet) !== Number(r.slDat) ? "font-bold text-[var(--orange-700)]" : ""}`}>{c.render(r)}</td>;
      case "mota":
        return <td key="mota" className="max-w-[240px] truncate" title={r.moTa || undefined}>{c.render(r)}</td>;
      default:
        return <td key={c.key}>{c.render(r)}</td>;
    }
  };
  return (
    <div>
      {dauTren ? toolbarTren : toolbar}
      <DongLoc L={L} donVi={xac ? "xác" : "đơn"} />
      <div className={`tw tw-app${coDinh ? " tw-co-dinh" : ""}`}>
        <table className="tbl">
          <thead>
            <tr>
              {oDau && <th className="w-8">{caiDatCot && <NutCotBang cb={cotBang} />}</th>}
              {xac ? (
                <>
                  <ThLoc L={L} k="id" />
                  {hasActions && <th>Thao tác</th>}
                  {coTt ? <ThLoc L={L} k="tt">Đổi mới (C)</ThLoc> : <th>Đổi mới (C)</th>}
                  <ThLoc L={L} k="sl" className="text-right">SL</ThLoc>
                  <ThLoc L={L} k="case" />
                  <ThLoc L={L} k="mota">Khách · Mô tả lỗi</ThLoc>
                  {coMoc ? <ThLoc L={L} k="moc">Cập nhật</ThLoc> : <th>Cập nhật</th>}
                </>
              ) : (
                cotHien.map((c) => thCot(c.key))
              )}
              <th className="w-full" />
            </tr>
          </thead>
          <tbody>
            {pageItems.map((g) => (
              <Fragment key={g.key}>
                <tr className="cursor-pointer bg-[var(--brand-50)] hover:bg-[var(--brand-100)]" onClick={() => toggleOpen(g.key)}>
                  {oDau && <td>{hasSelect && <GroupCheck rows={g.rows} selected={selected} onToggle={onToggle} />}</td>}
                  <td colSpan={nCols - (oDau ? 1 : 0)} className="font-bold text-[var(--ink)]">
                    <span className="mr-1 text-[var(--ink-soft)]">{closed.has(g.key) ? "▸" : "▾"}</span>
                    {l1Label(g.key)} {countTxt(g.rows)}
                  </td>
                </tr>
                {!closed.has(g.key) &&
                  g.subs.map((s) => (
                    <Fragment key={s.key}>
                      <tr className="bg-[var(--surface-2)]">
                        {oDau && <td className="!pl-5">{hasSelect && <GroupCheck rows={s.rows} selected={selected} onToggle={onToggle} />}</td>}
                        <td colSpan={nCols - (oDau ? 1 : 0)} className="!pl-6 font-semibold text-[var(--ink-body)]">
                          {l2Label(s.key)} {countTxt(s.rows)}
                        </td>
                      </tr>
                      {s.rows.map((r) => (
                        <tr key={r.id} onClick={r.onClick} className={r.onClick ? "cursor-pointer hover:bg-[var(--accent-soft)]" : ""}>
                          {oDau && (
                            <td className="!pl-8" onClick={(e) => e.stopPropagation()}>
                              {hasSelect && r.selectable && <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" checked={selected!.has(r.id)} onChange={(e) => onToggle!([r.id], e.target.checked)} />}
                            </td>
                          )}
                          {xac ? (
                            <>
                              <td className="!pl-10">
                                <span className="font-mono text-xs font-semibold text-[var(--link)]">{r.id}</span><SaoMa text={r.id} /> {r.badge}
                              </td>
                              {hasActions && (
                                <td onClick={(e) => e.stopPropagation()}>
                                  <div className="flex gap-1">{r.actions}</div>
                                </td>
                              )}
                              <td><Dash v={r.status} /></td>
                              <td className="text-right">{r.slDat ?? 1}</td>
                              <td className="font-mono text-xs"><Dash v={r.caseId} /></td>
                              <td className="max-w-[320px] truncate" title={r.moTa || undefined}><Dash v={r.moTa} /></td>
                              <td><Dash v={r.sla} /></td>
                            </>
                          ) : (
                            cotHien.map((c) => tdCot(c, r))
                          )}
                          <td />
                        </tr>
                      ))}
                    </Fragment>
                  ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageCount={pageCount} total={total} onChange={setPage} />
    </div>
  );
}
