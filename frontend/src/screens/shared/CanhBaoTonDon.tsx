import { useEffect, useState } from "react";
import { api, errorMessage } from "../../lib/api";
import { useRoute } from "../../router/Router";
import { Badge, Btn, Card } from "../../ui/primitives";
import { useToast } from "../../ui/Toast";
import { fmtDate } from "../../lib/format";
import { useLocTaiCho, ThLoc, DongLoc, type CotLoc } from "../../ui/LocTaiCho";

// Canh bao don ton theo tung vai tro + thoi gian xu ly trung binh tung giai doan (12/10/2026). Du lieu
// tu GET /api/canh-bao (backend/src/lib/canhBao.ts) - chi cac giai doan thuoc vai tro nguoi xem.
// Muc: xanh = trong 24h, vang = co don qua han 24h, do = co don qua 72h ("nguy hiem") - cung 3 nguong
// cua badge SLA, gio SLA bo Chu nhat.

export interface CanhBaoRow {
  key: string;
  label: string;
  vai_tro: string;
  vai_tro_label: string;
  don_vi: string;
  pham_vi: string;
  so_luong: number;
  qua_han: number;
  nguy_hiem: number;
  // 30/11/2026: nguong rieng tung giai doan (gio) - mac dinh 24 / 72 gio SLA; gio_lich = tinh ca Chu nhat.
  nguong_qua?: number;
  nguong_nguy?: number;
  gio_lich?: boolean;
  gio_lv?: boolean;
  lau_nhat_gio: number;
  muc: "ok" | "qua_han" | "nguy_hiem";
  hash: string | null;
  tb_gio: number | null;
  tb_mau: number;
}

export function fmtGio(h: number | null | undefined): string {
  if (h == null) return "—";
  if (h < 1) return "< 1 giờ";
  if (h < 48) return `${Math.round(h)} giờ`;
  return `${(h / 24).toFixed(1).replace(".", ",")} ngày`;
}

// Nhan nguong ngan: 24 -> "24h", 720 -> "30 ngày".
export function fmtNguong(h: number | undefined, macDinh: number): string {
  const v = h ?? macDinh;
  return v >= 48 && v % 24 === 0 ? `${v / 24} ngày` : `${v}h`;
}
const coNguongRieng = (r: CanhBaoRow) => (r.nguong_qua ?? 24) !== 24 || (r.nguong_nguy ?? 72) !== 72;

const MUC_DOT: Record<CanhBaoRow["muc"], string> = {
  ok: "bg-[var(--green-500,#22c55e)]",
  qua_han: "bg-[var(--amber-500,#f59e0b)]",
  nguy_hiem: "bg-[var(--red-600)]",
};

// 08/12/2026 (v1.217): bang 1 nhom vai tro (may tinh) - loc + sap xep tieu de cot (tai cho).
const MUC_NHAN: Record<CanhBaoRow["muc"], string> = { ok: "Trong hạn", qua_han: "Có quá hạn", nguy_hiem: "Nguy hiểm" };
const COT_TON: CotLoc<CanhBaoRow>[] = [
  { key: "gd", label: "Giai đoạn", kieu: "text", get: (r) => r.label },
  { key: "muc", label: "Mức", kieu: "multi", get: (r) => MUC_NHAN[r.muc] },
  { key: "sl", label: "Đang tồn", kieu: "number", get: (r) => r.so_luong },
  { key: "qua", label: "Quá hạn", kieu: "number", get: (r) => r.qua_han },
  { key: "nguy", label: "Nguy hiểm", kieu: "number", get: (r) => r.nguy_hiem },
  { key: "lau", label: "Lâu nhất", kieu: "number", get: (r) => (r.so_luong ? r.lau_nhat_gio : null) },
  { key: "tb", label: "TB xử lý 30 ngày", kieu: "number", get: (r) => r.tb_gio },
];
function BangNhomTon({ rows, nav }: { rows: CanhBaoRow[]; nav: (h: string) => void }) {
  const L = useLocTaiCho(rows, COT_TON);
  return (
    <>
      <DongLoc L={L} donVi="giai đoạn" />
      <div className="tw tw-app">
        <table className="tbl">
          <thead>
            <tr className="text-left text-[var(--ink-soft)]">
              <ThLoc L={L} k="gd" className="w-[38%]" />
              <ThLoc L={L} k="muc" />
              <ThLoc L={L} k="sl" className="text-right" />
              <ThLoc L={L} k="qua" className="text-right" />
              <ThLoc L={L} k="nguy" className="text-right" />
              <ThLoc L={L} k="lau" className="text-right" />
              <ThLoc L={L} k="tb" className="text-right" />
            </tr>
          </thead>
          <tbody>
            {L.rows.map((r) => (
              <tr key={r.key} onClick={r.hash ? () => nav(r.hash!) : undefined} className={r.hash ? "cursor-pointer hover:bg-[var(--surface-2)]" : ""}>
                <td>
                  <span className="inline-flex items-center gap-2">
                    {r.label}
                    {coNguongRieng(r) && (
                      <span className="text-[11px] text-[var(--ink-faint)]" title={r.gio_lich ? "Tính theo ngày lịch (cả Chủ nhật)" : r.gio_lv ? "Giờ làm việc: không tính Chủ nhật và chiều thứ 7 (từ 12:00)" : "Giờ SLA, không tính Chủ nhật"}>
                        (cảnh báo &gt; {fmtNguong(r.nguong_qua, 24)})
                      </span>
                    )}
                  </span>
                </td>
                <td>
                  <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-soft)]">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${MUC_DOT[r.muc]}`} />
                    {MUC_NHAN[r.muc]}
                  </span>
                </td>
                <td className={`text-right font-semibold ${r.so_luong ? "text-[var(--ink)]" : "text-[var(--ink-faint)]"}`}>
                  {r.so_luong} {r.don_vi}
                </td>
                <td className={`text-right ${r.qua_han ? "font-semibold text-[var(--amber-800)]" : "text-[var(--ink-faint)]"}`} title={`Quá ${fmtNguong(r.nguong_qua, 24)}`}>{r.qua_han}</td>
                <td className={`text-right ${r.nguy_hiem ? "font-bold text-[var(--red-600)]" : "text-[var(--ink-faint)]"}`} title={`Quá ${fmtNguong(r.nguong_nguy, 72)}`}>{r.nguy_hiem}</td>
                <td className={`text-right ${r.so_luong ? "" : "text-[var(--ink-faint)]"}`}>{r.so_luong ? fmtGio(r.lau_nhat_gio) : "—"}</td>
                <td className="text-right text-[var(--ink-soft)]" title={r.tb_mau ? `Tính trên ${r.tb_mau} lần xử lý` : "Chưa đủ dữ liệu"}>
                  {fmtGio(r.tb_gio)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function CanhBaoTonDon({ canTinhLai }: { canTinhLai?: boolean }) {
  const { nav } = useRoute();
  const toast = useToast();
  const [data, setData] = useState<{ rows: CanhBaoRow[]; tb_cap_nhat: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api.get<{ rows: CanhBaoRow[]; tb_cap_nhat: string | null }>("/canh-bao").then(setData).catch(() => setData({ rows: [], tb_cap_nhat: null }));
  }, []);

  if (!data) return <div className="h-[120px] rounded-xl bg-[var(--surface-2)] animate-pulse" />;
  if (!data.rows.length) return null;

  const nguyHiem = data.rows.filter((r) => r.muc === "nguy_hiem");
  const quaHan = data.rows.filter((r) => r.muc === "qua_han");
  const groups: { label: string; pham_vi: string; rows: CanhBaoRow[] }[] = [];
  for (const r of data.rows) {
    const g = groups.find((x) => x.label === r.vai_tro_label);
    if (g) g.rows.push(r);
    else groups.push({ label: r.vai_tro_label, pham_vi: r.pham_vi, rows: [r] });
  }
  const tinhLai = async () => {
    setBusy(true);
    try {
      setData(await api.post("/canh-bao/tinh-lai", {}));
      toast("Đã tính lại thời gian trung bình.", "ok");
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      // v1.209 (V10): bo vach mau trai (kieu cu) - muc do canh bao the hien bang huy hieu do / cam tren tieu de (skill: mau o nen nhat + chu dam)
      className="p-3"
      title={
        <span className="flex flex-wrap items-center gap-2">
          ⚠ Cảnh báo đơn tồn
          {nguyHiem.length > 0 && <Badge tone="red-solid">🚨 {nguyHiem.reduce((s, r) => s + r.nguy_hiem, 0)} nguy hiểm</Badge>}
          {quaHan.length + nguyHiem.length > 0 && <Badge tone="amber">{data.rows.reduce((s, r) => s + r.qua_han, 0)} quá hạn</Badge>}
          {!nguyHiem.length && !quaHan.length && <Badge tone="green">Không có đơn quá hạn</Badge>}
        </span>
      }
      actions={
        canTinhLai ? (
          <Btn size="sm" variant="ghost" disabled={busy} onClick={tinhLai} title="Tính lại thời gian xử lý trung bình 30 ngày">
            ↻ Tính lại TB
          </Btn>
        ) : undefined
      }
    >
      <div className="space-y-2.5">
        {groups.map((g) => (
          // Dien thoai (31/10/2026): chi hien giai doan dang co ton - bang day du chi tren may tinh.
          <div key={g.label} className={g.rows.some((r) => r.so_luong > 0) ? "" : "hidden md:block"}>
            {/* v1.209 (V10): nhan nhom kieu demo .sec (xanh VIET HOA), bang trong khung .tw */}
            <p className="mb-1.5 mt-2 text-[12px] font-bold uppercase tracking-[.07em] text-[var(--accent-ink)]">
              {g.label} <span className="font-medium normal-case tracking-normal text-[var(--ink-faint)]">· {g.pham_vi}</span>
            </p>
            {/* Desktop: bang gon 1 dong / giai doan; mobile: the xep doc. */}
            <div className="hidden md:block">
              <BangNhomTon rows={g.rows} nav={nav} />
            </div>
            <div className="md:hidden space-y-1.5">
              {g.rows.filter((r) => r.so_luong > 0).map((r) => (
                <button
                  key={r.key}
                  onClick={r.hash ? () => nav(r.hash!) : undefined}
                  className="w-full rounded-lg border border-[var(--line)] px-3 py-2 text-left text-[13px]"
                >
                  <span className="flex items-center gap-2 font-semibold text-[var(--ink)]">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${MUC_DOT[r.muc]}`} />
                    {r.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-[var(--ink-soft)]">
                    Tồn {r.so_luong} {r.don_vi}
                    {r.qua_han > 0 && ` · quá ${fmtNguong(r.nguong_qua, 24)}: ${r.qua_han}`}
                    {r.nguy_hiem > 0 && ` · quá ${fmtNguong(r.nguong_nguy, 72)}: ${r.nguy_hiem}`}
                    {r.so_luong > 0 && ` · lâu nhất ${fmtGio(r.lau_nhat_gio)}`} · TB {fmtGio(r.tb_gio)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
        <p className="hidden md:block text-[11px] text-[var(--ink-faint)]">
          Xanh: trong 24h · Vàng: có đơn quá 24h · Đỏ: có đơn quá 72h (giờ SLA, không tính Chủ nhật) — giai đoạn có ngưỡng riêng ghi cạnh tên (vd xác tồn 30 ngày, thùng xác chờ Kế toán 16h). TB xử lý = thời gian trung bình 30 ngày gần nhất
          {data.tb_cap_nhat && `, cập nhật ${fmtDate(data.tb_cap_nhat)}`}.
        </p>
      </div>
    </Card>
  );
}
