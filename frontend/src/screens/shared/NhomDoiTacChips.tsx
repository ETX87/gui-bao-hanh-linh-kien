import { useEffect, useState } from "react";
import { api } from "../../lib/api";

// v1.225 (12/12/2026 - "thêm tab lọc nhanh theo đối tác KRF/B2B (có đếm số ca)"): chip loc nhanh nhom doi tac cua hang doi Admin BH.
// KRF = doi tac Karofi (doi_tac_bh.la_karofi = 1), B2B = doi tac khac, "Chưa rõ" = don chua co doi tac (Admin chua chot, DVBH chua tra).
// Tick nhieu chip = HOAC (luat loc chon nhieu); "Tất cả" = bo loc. So ca tinh theo moi bo loc dang chon tru chinh o nay (GET /admin/dem-nhom-dt).
type Nhom = "krf" | "b2b" | "none";
const NHOM: { k: Nhom; nhan: string; tip: string }[] = [
  { k: "krf", nhan: "KRF", tip: "Đối tác Karofi — còn BH thì cấp linh kiện HỖ TRỢ SỬA CHỮA 0 ĐỒNG" },
  { k: "b2b", nhan: "B2B", tip: "Đối tác khác (B2B) — còn BH thì cấp linh kiện CÔNG NỢ SỬA CHỮA" },
  { k: "none", nhan: "Chưa rõ", tip: "Đơn chưa có đối tác (Admin chưa chọn, DVBH chưa trả) — hệ thống tự hỏi lại DVBH mỗi ngày" },
];

/** demUrl = duong dan dem so ca (da bo tham so nhom_dt): /admin/dem-nhom-dt?... (bang Admin cu) hoac /tra-cuu/don-vi?...&dem_nhom_dt=1 (bang chung). */
export function boNhomDt(url: string): string {
  const [p, q = ""] = url.split("?");
  const r = q.split("&").filter((x) => x && !x.startsWith("nhom_dt=")).join("&");
  return r ? `${p}?${r}` : p;
}
// v1.229: gon = kieu thanh tren (khong nhan "Đối tác:", khong thanh cuon rieng, chip nho).
export function NhomDoiTacChips({ value, onChange, demUrl, reloadKey, gon }: { value: string; onChange: (v: string) => void; demUrl: string; reloadKey?: unknown; gon?: boolean }) {
  const [dem, setDem] = useState<Record<Nhom, number> | null>(null);
  useEffect(() => {
    let alive = true;
    api
      .get<{ dem: Record<Nhom, number> }>(boNhomDt(demUrl))
      .then((r) => alive && setDem(r.dem))
      .catch(() => alive && setDem(null));
    return () => {
      alive = false;
    };
  }, [demUrl, reloadKey]);
  const chon = value.split(",").filter(Boolean) as Nhom[];
  const doi = (k: Nhom) => onChange((chon.includes(k) ? chon.filter((x) => x !== k) : [...chon, k]).join(","));
  const tong = dem ? dem.krf + dem.b2b + dem.none : 0;
  const cls = (on: boolean) =>
    `focus-ring shrink-0 inline-flex items-center gap-1.5 rounded-full border ${gon ? "px-2 py-0.5" : "px-2.5 py-1"} text-xs font-semibold whitespace-nowrap ${
      on ? "bg-[var(--ink)] text-white border-[var(--ink)]" : "bg-white border-[var(--line-strong)] text-[var(--ink-body)] hover:bg-[var(--surface-2)]"
    }`;
  const so = (n: number, on: boolean) => <span className={`tabular-nums ${on ? "text-white/80" : "text-[var(--ink-soft)]"}`}>{n}</span>;
  return (
    <div className={gon ? "flex shrink-0 items-center gap-1" : "flex items-center gap-1.5 overflow-x-auto scrollbar-thin pb-0.5"} title={gon ? "Lọc nhanh theo nhóm đối tác (số ca)" : undefined}>
      {!gon && <span className="shrink-0 text-xs text-[var(--ink-soft)]">Đối tác:</span>}
      {/* v1.232: kieu gon (thanh tren) bo chip "Tất cả" - tong da o "N đơn"; bam lai chip dang chon = bo loc */}
      {!gon && (
      <button type="button" className={cls(chon.length === 0)} onClick={() => onChange("")}>
        Tất cả {dem && so(tong, chon.length === 0)}
      </button>
      )}
      {NHOM.map((m) => {
        const on = chon.includes(m.k);
        const n = dem?.[m.k] ?? 0;
        if (m.k === "none" && !on && n === 0) return null;
        return (
          <button key={m.k} type="button" role="checkbox" aria-checked={on} className={cls(on)} title={m.tip} onClick={() => doi(m.k)}>
            {on ? "✓ " : ""}
            {m.nhan} {dem && so(n, on)}
          </button>
        );
      })}
    </div>
  );
}
