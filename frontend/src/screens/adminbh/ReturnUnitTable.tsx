import { NGAY_LV } from "../../lib/buoc";
import { SaoMa } from "../../ui/SaoMa";
import { useMemo, type ReactNode } from "react";
import { useIsMobile } from "../../hooks/useIsMobile";
import { Badge, Input, Select } from "../../ui/primitives";
import { MienBadge } from "../../ui/MienBadge";
import { SlaBadge } from "../../ui/SlaBadge";
import { HUONG_XU_LY_LABELS, LOAI_DOI_TRU_LABELS, XU_LY_XAC_LABELS, ketQuaLabel, KHACH_LE_KEY, isDoiTacKey, doiTacNameFromKey } from "../../lib/constants";
import { useLkName } from "../../hooks/useLinhKien";
import { UserName, displayName } from "../../hooks/useUserNames";
import { normalizeVi } from "../../lib/normalizeVi";
import { hoursSince } from "../../lib/format";
import type { DonVi } from "../../lib/types";
import { ChonNhieuLoc } from "../../ui/ChonNhieuLoc";
import { useTimTren } from "../../ui/TimTren";
import { useLocTaiCho, ThLoc, DongLoc, type CotLoc } from "../../ui/LocTaiCho";

// Don vi cho tao phieu tra / trong phieu tra - dang bang (19/10/2026: "hien danh sach theo dang list KTV
// (x123) -> don 1, don 2 (cac cot lien quan)... co the tich chon 1 hoac nhieu don de tao phieu tra").
export interface ReturnUnit extends DonVi {
  ktv_key?: string;
  odoo_id?: number | null;
  phieu_mo?: string | null; // "TR-xxx|trang_thai" - phieu tra dang mo cung KTV + loai doi tru (GET /san-sang, v1.199)
}

export function nguoiNhanLabel(key: string): ReactNode {
  if (key === KHACH_LE_KEY) return <Badge tone="violet">Khách lẻ</Badge>;
  if (isDoiTacKey(key)) return <Badge tone="orange">Đối tác: {doiTacNameFromKey(key)}</Badge>;
  return <UserName email={key} />;
}

// ---------- Bo loc (lam tren may) ----------
export interface UnitLoc {
  q: string;
  loai: string;
  huong: string;
  nguon: string; // "" | ktv | khach_le
  mien: string; // "" | MB | MN | none
  cho: string; // "" | qua_han (>24h cho tao phieu)
}
export const EMPTY_LOC: UnitLoc = { q: "", loai: "", huong: "", nguon: "", mien: "", cho: "" };
export const countLoc = (l: UnitLoc) => Object.values(l).filter(Boolean).length;

export function useFilteredUnits(units: ReturnUnit[], loc: UnitLoc) {
  const { nameOf } = useLkName();
  return useMemo(() => {
    const words = normalizeVi(loc.q).split(/\s+/).filter(Boolean);
    return units.filter((u) => {
      // v1.208: Doi tru / Huong XL / Mien chon NHIEU (gia tri noi dau phay; khop 1 trong cac gia tri)
      const co = (csv: string, v: string) => csv.split(",").includes(v);
      if (loc.loai && !co(loc.loai, u.loai_doi_tru || "doi_tra")) return false;
      if (loc.huong && !co(loc.huong, u.huong_xu_ly || "")) return false;
      if (loc.nguon === "khach_le" && u.ktv_key !== KHACH_LE_KEY) return false;
      if (loc.nguon === "ktv" && u.ktv_key === KHACH_LE_KEY) return false;
      if (loc.mien && !co(loc.mien, u.mien || "none")) return false;
      if (loc.cho === "qua_han" && hoursSince(u.updated_at) <= NGAY_LV) return false;
      if (words.length) {
        const hay = normalizeVi(
          [u.id, u.case_id, u.case_khach_hang, u.ten_khach_hang, u.mo_ta_loi, u.ma_lk, u.ma_lk_nhan, u.ma_lk_thuc_te, nameOf(u.ma_lk_thuc_te || u.ma_lk_nhan || u.ma_lk), nameOf(u.ma_lk_nhan || u.ma_lk), u.ktv_key, u.ktv_key ? displayName(u.ktv_key) : "", u.phieu_gui_id]
            .filter(Boolean)
            .join(" "),
        );
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    });
  }, [units, loc, nameOf]);
}

export function UnitFilterBar({ value, onChange, units, right }: { value: UnitLoc; onChange: (v: UnitLoc) => void; units: ReturnUnit[]; right?: ReactNode }) {
  const set = (k: keyof UnitLoc, v: string) => onChange({ ...value, [k]: v });
  const huongs = useMemo(() => [...new Set(units.map((u) => u.huong_xu_ly).filter(Boolean) as string[])], [units]);
  const cell = "flex flex-col md:flex-row md:items-center gap-1 md:gap-1.5 min-w-0 [&>*:last-child]:flex-1 [&>*:last-child]:min-w-0";
  const lab = "shrink-0 text-[11px] font-semibold text-[var(--ink-soft)] whitespace-nowrap";
  const n = countLoc(value);
  // v1.208: o tim len thanh tren cua khung (bang chinh man Cho tao phieu); trong popup giu tai cho
  const timTren = useTimTren(value.q, (q) => set("q", q), "Mã đơn, case, khách, linh kiện, KTV…");
  return (
    <div className="fbar rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-2 py-1.5 mb-2">
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-x-3 gap-y-1.5 items-center">
        {!timTren && (
          <div className={`${cell} col-span-2 lg:col-span-1`}>
            <span className={lab}>Tìm</span>
            <Input value={value.q} onChange={(e) => set("q", e.target.value)} placeholder="Mã đơn, case, khách, linh kiện, KTV…" />
          </div>
        )}
        <div className={cell}>
          <span className={lab}>Đối trừ</span>
          <ChonNhieuLoc value={value.loai} onChange={(v) => set("loai", v)} title="Đối trừ" options={Object.entries(LOAI_DOI_TRU_LABELS).map(([k, v]) => ({ value: k, label: v }))} />
        </div>
        <div className={cell}>
          <span className={lab}>Hướng XL</span>
          <ChonNhieuLoc value={value.huong} onChange={(v) => set("huong", v)} title="Hướng xử lý" options={huongs.map((h) => ({ value: h, label: HUONG_XU_LY_LABELS[h] || h }))} />
        </div>
        <div className={cell}>
          <span className={lab}>Nguồn</span>
          <Select value={value.nguon} onChange={(e) => set("nguon", e.target.value)}>
            <option value="">Tất cả</option>
            <option value="ktv">KTV</option>
            <option value="khach_le">Khách lẻ</option>
          </Select>
        </div>
        <div className={cell}>
          <span className={lab}>Miền</span>
          <ChonNhieuLoc value={value.mien} onChange={(v) => set("mien", v)} title="Miền" options={[{ value: "MB", label: "Miền Bắc" }, { value: "MN", label: "Miền Nam" }, { value: "none", label: "Chưa khai báo" }]} />
        </div>
        <div className={cell}>
          <span className={lab}>Thời gian chờ</span>
          <Select value={value.cho} onChange={(e) => set("cho", e.target.value)}>
            <option value="">Tất cả</option>
            <option value="qua_han">Chờ quá 24h</option>
          </Select>
        </div>
      </div>
      {(n > 0 || right) && (
        <div className="flex flex-wrap items-center justify-end gap-2 mt-1.5">
          {right}
          {n > 0 && (
            <button type="button" className="text-xs font-semibold text-[var(--link)]" onClick={() => onChange(EMPTY_LOC)}>
              ✕ Xoá lọc ({n})
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- Bang don vi ----------
export function ReturnUnitTable({
  units,
  selected,
  onToggle,
  onToggleMany,
  grouped,
  groupAction,
  onOpen,
  rowExtra,
  emptyText = "Không có đơn nào.",
  xacMode,
  simple,
}: {
  units: ReturnUnit[];
  selected?: Set<string>;
  onToggle?: (id: string) => void;
  onToggleMany?: (ids: string[], on: boolean) => void;
  grouped?: boolean; // nhom theo KTV nhan: "KTV (xN)" roi cac dong don
  groupAction?: (ktvKey: string, units: ReturnUnit[]) => ReactNode;
  onOpen?: (u: ReturnUnit) => void;
  rowExtra?: { header: string; render: (u: ReturnUnit) => ReactNode }; // cot rieng (vd doi linh kien / bo khoi phieu)
  emptyText?: string;
  // 29/10/2026: phieu tra XAC cho doi tac -> linh kien chinh la linh kien thuc te gui ve (B), khong phai
  // linh kien doi moi (C) tra KTV.
  xacMode?: boolean;
  // 31/10/2026: KTV xem phieu tra cua minh - an huong xu ly / doi tru / mien / SLA (thong tin noi bo).
  simple?: boolean;
}) {
  const { nameOf, phanLoaiOf } = useLkName();
  const isMobile = useIsMobile();
  // 08/12/2026 (v1.217): loc + sap xep tren tieu de cot (tai cho) - chong them len bo loc nhanh co san cua man (VA).
  const cots = useMemo<CotLoc<ReturnUnit>[]>(
    () => [
      { key: "id", label: "ID", kieu: "text", get: (u) => `${u.id} ${u.phieu_gui_id || ""}` },
      { key: "lk", label: xacMode ? "Linh kiện xác (gửi về)" : "Linh kiện trả", kieu: "text", get: (u) => {
        const b = u.ma_lk_nhan || u.ma_lk;
        const lk = xacMode ? b : u.ma_lk_thuc_te || b;
        return `${nameOf(lk)} ${lk || ""}`;
      } },
      { key: "huong", label: "Hướng xử lý", kieu: "multi", get: (u) => (u.huong_xu_ly ? HUONG_XU_LY_LABELS[u.huong_xu_ly] || u.huong_xu_ly : "") },
      { key: "doitru", label: "Đối trừ", kieu: "multi", get: (u) => LOAI_DOI_TRU_LABELS[u.loai_doi_tru || "doi_tra"] },
      { key: "kq", label: "Kết quả / xử lý xác", kieu: "multi", get: (u) => [ketQuaLabel(u), u.xu_ly_xac ? `Xác: ${XU_LY_XAC_LABELS[u.xu_ly_xac] || u.xu_ly_xac}` : null].filter(Boolean).join(" · ") },
      { key: "case", label: "Case · khách", kieu: "text", get: (u) => `${u.case_id || ""} ${u.case_khach_hang || u.ten_khach_hang || ""}` },
      { key: "mota", label: "Mô tả lỗi", kieu: "text", get: (u) => u.mo_ta_loi || "" },
      { key: "mien", label: "Miền", kieu: "multi", get: (u) => u.mien || "" },
      { key: "cho", label: "Chờ", kieu: "date", get: (u) => u.updated_at },
    ],
    [nameOf, xacMode],
  );
  const L = useLocTaiCho(units, cots);
  const groups = useMemo(() => {
    if (!grouped) return [["", L.rows] as [string, ReturnUnit[]]];
    const m = new Map<string, ReturnUnit[]>();
    for (const u of L.rows) {
      const k = u.ktv_key || "";
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(u);
    }
    return [...m.entries()];
  }, [L.rows, grouped]);
  const sel = !!selected && !!onToggle;
  const nCols = (simple ? 4 : 9) + (sel ? 1 : 0) + (rowExtra ? 1 : 0);

  if (!units.length) return <p className="text-sm text-[var(--ink-soft)] py-3 text-center">{emptyText}</p>;

  const checkAll = (ids: string[]) => {
    const all = ids.every((id) => selected!.has(id));
    onToggleMany?.(ids, !all);
  };

  // Dien thoai (31/10/2026): the xep doc thay bang 9 cot (bang cu bi ep con 2 cot, tieu de dung doc).
  if (isMobile) {
    return (
      <div className="space-y-2">
        {groups.map(([key, gUnits]) => {
          const ids = gUnits.map((u) => u.id);
          const nSel = sel ? ids.filter((id) => selected!.has(id)).length : 0;
          return (
            <div key={key || "_"} className="space-y-1.5">
              {grouped && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[var(--brand-50)] px-2.5 py-2">
                  {sel && <input type="checkbox" className="h-5 w-5" aria-label="Chọn cả nhóm" checked={nSel === ids.length} onChange={() => checkAll(ids)} />}
                  <span className="font-semibold text-[var(--ink)]">👷 {nguoiNhanLabel(key)}</span>
                  <Badge tone="gray">×{gUnits.length}</Badge>
                  <span className="ml-auto flex gap-1.5">{groupAction?.(key, gUnits)}</span>
                </div>
              )}
              {gUnits.map((u) => {
                const lkB = u.ma_lk_nhan || u.ma_lk;
                const lkC = u.ma_lk_thuc_te || lkB;
                const lk = xacMode ? lkB : lkC;
                const khach = u.case_khach_hang || u.ten_khach_hang;
                return (
                  <div
                    key={u.id}
                    onClick={onOpen ? () => onOpen(u) : undefined}
                    className={`flex gap-2 rounded-lg border px-2.5 py-2 ${sel && selected!.has(u.id) ? "border-[var(--accent)] bg-[var(--brand-50)]" : "border-[var(--line)]"} ${onOpen ? "cursor-pointer" : ""}`}
                  >
                    {sel && (
                      <span onClick={(e) => e.stopPropagation()}>
                        <input type="checkbox" className="mt-0.5 h-5 w-5" checked={selected!.has(u.id)} onChange={() => onToggle!(u.id)} />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-[var(--ink)]">{nameOf(lk)}</p>
                      {khach && <p className="truncate text-[13px] text-[var(--ink-body)]">👤 {khach}</p>}
                      {u.mo_ta_loi && <p className="truncate text-xs text-[var(--ink-soft)]">{u.mo_ta_loi}</p>}
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--ink-faint)]">
                        <span className="font-mono">{u.id}</span><SaoMa text={u.id} />
                        {!simple && u.huong_xu_ly && <Badge tone="gray">{HUONG_XU_LY_LABELS[u.huong_xu_ly] || u.huong_xu_ly}</Badge>}
                        {!simple && <Badge tone={u.loai_doi_tru === "tru_cong_no" ? "violet" : "blue"}>{LOAI_DOI_TRU_LABELS[u.loai_doi_tru || "doi_tra"]}</Badge>}
                        {!simple && <SlaBadge since={u.updated_at} />}
                      </div>
                      {rowExtra && (
                        <div className="mt-1.5" onClick={(e) => e.stopPropagation()}>
                          {rowExtra.render(u)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <>
    <DongLoc L={L} donVi="đơn" />
    <div className="overflow-x-auto rounded-lg border border-[var(--line)]">
      <table className="tbl w-full text-left">
        <thead className="bg-[var(--surface-2)] text-[var(--ink-soft)] [&_th]:whitespace-nowrap">
          <tr>
            {sel && (
              <th className="w-8">
                <input type="checkbox" aria-label="Chọn tất cả đơn đang hiện" checked={L.rows.length > 0 && L.rows.every((u) => selected!.has(u.id))} onChange={() => checkAll(L.rows.map((u) => u.id))} />
              </th>
            )}
            <ThLoc L={L} k="id" />
            {rowExtra && <th>{rowExtra.header}</th>}
            <ThLoc L={L} k="lk" />
            {!simple && <ThLoc L={L} k="huong" />}
            {!simple && <ThLoc L={L} k="doitru" />}
            {!simple && <ThLoc L={L} k="kq" />}
            <ThLoc L={L} k="case" />
            <ThLoc L={L} k="mota" />
            {!simple && <ThLoc L={L} k="mien" />}
            {!simple && <ThLoc L={L} k="cho" />}
          </tr>
        </thead>
        <tbody>
          {L.rows.length === 0 && (
            <tr>
              <td colSpan={nCols} className="py-4 text-center text-sm text-[var(--ink-soft)]">Không có đơn nào khớp bộ lọc cột.</td>
            </tr>
          )}
          {groups.map(([key, gUnits]) => {
            const ids = gUnits.map((u) => u.id);
            const nSel = sel ? ids.filter((id) => selected!.has(id)).length : 0;
            return (
              <GroupRows key={key || "_"}>
                {grouped && (
                  <tr className="bg-[var(--brand-50)]">
                    {sel && (
                      <td>
                        <input
                          type="checkbox"
                          aria-label="Chọn cả nhóm"
                          checked={nSel === ids.length}
                          ref={(el) => {
                            if (el) el.indeterminate = nSel > 0 && nSel < ids.length;
                          }}
                          onChange={() => checkAll(ids)}
                        />
                      </td>
                    )}
                    <td colSpan={nCols - (sel ? 1 : 0)}>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[var(--ink)]">👷 {nguoiNhanLabel(key)}</span>
                        <Badge tone="gray">×{gUnits.length}</Badge>
                        {nSel > 0 && <span className="text-xs text-[var(--link)] font-semibold">đã chọn {nSel}</span>}
                        <span className="ml-auto flex gap-1.5">{groupAction?.(key, gUnits)}</span>
                      </div>
                    </td>
                  </tr>
                )}
                {gUnits.map((u) => {
                  // A = KTV chon, B = thuc te gui ve (xac), C = doi moi tra KTV.
                  const lkB = u.ma_lk_nhan || u.ma_lk;
                  const lkC = u.ma_lk_thuc_te || lkB;
                  const lk = xacMode ? lkB : lkC;
                  const phu = xacMode ? (lkC !== lkB ? `Đổi mới: ${nameOf(lkC)}` : "") : lkC !== lkB ? `Xác: ${nameOf(lkB)}` : "";
                  const khacKtv = !!(u.ma_lk && lkB !== u.ma_lk);
                  const kq = ketQuaLabel(u);
                  return (
                    <tr key={u.id} className={`${onOpen ? "cursor-pointer hover:bg-[var(--surface-2)]" : ""} ${sel && selected!.has(u.id) ? "bg-[var(--brand-50)]" : ""}`} onClick={onOpen ? () => onOpen(u) : undefined}>
                      {sel && (
                        <td onClick={(e) => e.stopPropagation()}>
                          <input type="checkbox" checked={selected!.has(u.id)} onChange={() => onToggle!(u.id)} />
                        </td>
                      )}
                      <td className={`whitespace-nowrap ${grouped ? "!pl-5" : ""}`}>
                        <span className="font-mono text-xs font-semibold text-[var(--link)]">{u.id}</span><SaoMa text={u.id} />
                        {u.odoo_id ? <Badge tone="blue" className="ml-1">Odoo</Badge> : null}
                      </td>
                      {rowExtra && <td onClick={(e) => e.stopPropagation()}>{rowExtra.render(u)}</td>}
                      <td className="max-w-[260px]">
                        <div className="truncate" title={nameOf(lk)}>{nameOf(lk)}</div>
                        {(phanLoaiOf(lk) || phu || khacKtv) && (
                          <div className="flex items-center gap-1 text-[11px] text-[var(--ink-faint)] whitespace-nowrap truncate">
                            {phanLoaiOf(lk)}
                            {phu && <span className="font-semibold text-[var(--blue-700)]" title={phu}>{phanLoaiOf(lk) ? "· " : ""}{phu}</span>}
                            {khacKtv && (
                              <span className="font-semibold text-[var(--amber-700)]" title={`KTV chọn: ${nameOf(u.ma_lk)}`}>
                                · ≠ KTV chọn
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      {!simple && <td className="whitespace-nowrap">{u.huong_xu_ly ? HUONG_XU_LY_LABELS[u.huong_xu_ly] || u.huong_xu_ly : "—"}</td>}
                      {!simple && (
                        <td className="whitespace-nowrap">
                          <Badge tone={u.loai_doi_tru === "tru_cong_no" ? "violet" : "blue"}>{LOAI_DOI_TRU_LABELS[u.loai_doi_tru || "doi_tra"]}</Badge>
                        </td>
                      )}
                      {!simple && <td className="whitespace-nowrap text-xs">{[kq, u.xu_ly_xac ? `Xác: ${XU_LY_XAC_LABELS[u.xu_ly_xac] || u.xu_ly_xac}` : null].filter(Boolean).join(" · ") || "—"}</td>}
                      <td className="max-w-[200px]">
                        <div className="truncate text-xs" title={[u.case_id, u.case_khach_hang || u.ten_khach_hang].filter(Boolean).join(" · ")}>
                          <span className="font-mono">{u.case_id || "—"}</span>{u.case_id && <SaoMa text={u.case_id} />}
                          {(u.case_khach_hang || u.ten_khach_hang) && <span className="text-[var(--ink-soft)]"> · {u.case_khach_hang || u.ten_khach_hang}</span>}
                        </div>
                      </td>
                      <td className="max-w-[240px]">
                        <div className="truncate text-xs text-[var(--ink-soft)]" title={u.mo_ta_loi || ""}>{u.mo_ta_loi || "—"}</div>
                      </td>
                      {!simple && <td><MienBadge mien={u.mien} short /></td>}
                      {!simple && <td><SlaBadge since={u.updated_at} /></td>}
                    </tr>
                  );
                })}
              </GroupRows>
            );
          })}
        </tbody>
      </table>
    </div>
    </>
  );
}

function GroupRows({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
