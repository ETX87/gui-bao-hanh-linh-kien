import { useEffect, useState } from "react";
import { SaoMa } from "../../ui/SaoMa";
import { api, errorMessage } from "../../lib/api";
import { fmtDate } from "../../lib/format";
import { useToast } from "../../ui/Toast";
import { Card, Btn, Input } from "../../ui/primitives";
import { useLocTaiCho, ThLoc, DongLoc, type CotLoc } from "../../ui/LocTaiCho";

// v1.211 (06/12/2026): Cai dat > "Sửa chữa tại kho (app đối tác)" - bat / tat co che + URL doi tac nhan ban tin mo ca (backend lib/scKho.ts).
// Tat = luong NV sua chua noi bo nhu cu. Chi Admin he thong sua; Admin BH xem.
interface CaGanDay {
  id: number;
  unit_id: string;
  lan: number;
  trang_thai_ca: string;
  so_lan_day: number;
  loi_day: string | null;
  ma_ca_doi_tac: string | null;
  tt_doi_tac_vi: string | null;
  nguoi_sua_thuc_te: string | null;
  ngay_sua_xong: string | null;
  updated_at: string;
}
interface CauHinh {
  bat: boolean;
  url: string;
  sua_duoc: boolean;
  co_khoa_gui: boolean;
  co_khoa_nhan: boolean;
  cong_nhan: string;
  thong_ke: { cho_day: number; da_day: number; xong: number; huy: number };
  gan_day: CaGanDay[];
}
const TT_CA: Record<string, string> = { cho_day: "🟠 Chờ đẩy", da_day: "🔵 Đối tác đang sửa", xong: "🟢 Đã báo kết quả", huy: "⚪ Đã huỷ" };
// 08/12/2026 (v1.217): loc + sap xep tieu de cot (tai cho).
const COT_CA: CotLoc<CaGanDay>[] = [
  { key: "dv", label: "Đơn vị", kieu: "text", get: (r) => r.unit_id },
  { key: "lan", label: "Lượt", kieu: "number", get: (r) => r.lan },
  { key: "tt", label: "Trạng thái", kieu: "multi", get: (r) => (TT_CA[r.trang_thai_ca] ?? r.trang_thai_ca) + (r.loi_day ? " · lỗi" : "") },
  { key: "dt", label: "Đối tác báo", kieu: "multi", get: (r) => r.tt_doi_tac_vi ?? "" },
  { key: "ns", label: "Người sửa", kieu: "multi", get: (r) => r.nguoi_sua_thuc_te ?? "" },
  { key: "cn", label: "Cập nhật", kieu: "date", get: (r) => r.updated_at },
];

export function ScKhoCard() {
  const toast = useToast();
  const [st, setSt] = useState<CauHinh | null>(null);
  const [bat, setBat] = useState(false);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () =>
    api
      .get<CauHinh>("/admin/sc-kho/cau-hinh")
      .then((r) => {
        setSt(r);
        setBat(r.bat);
        setUrl(r.url);
      })
      .catch(() => undefined);
  useEffect(() => {
    void load();
  }, []);
  const luu = async () => {
    setBusy(true);
    try {
      await api.put("/admin/sc-kho/cau-hinh", { bat, url: url.trim() });
      toast(bat ? "Đã bật: đơn giao NV sửa chữa sẽ chuyển sang app đối tác." : "Đã lưu (đang tắt — NV sửa chữa nội bộ như cũ).", "ok");
      void load();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  const L = useLocTaiCho(st?.gan_day ?? [], COT_CA);
  if (!st) return null;
  const doi = bat !== st.bat || url.trim() !== st.url;
  return (
    <Card
      title="🏭 Sửa chữa tại kho (app đối tác)"
      actions={st.sua_duoc ? <Btn size="sm" variant="tint" disabled={busy || !doi} onClick={luu}>{busy ? "Đang lưu…" : "Lưu"}</Btn> : undefined}
    >
      <p className="text-sm text-[var(--ink-soft)]">
        Bật thì mỗi khi Admin BH giao NV sửa chữa (hướng Sửa chữa / Dịch vụ tính phí), đơn vị bị <b>khoá trạng thái</b> trên app và hệ thống bắn API mở ca
        sang app sửa chữa tại kho. Đối tác báo tiến độ / kết quả về cổng bên dưới; khi đối tác báo kết quả cuối, đơn tự mở khoá và đi tiếp luồng (như NV nộp kết quả).
        Đơn đang ở bước NV trước khi bật không bị ảnh hưởng.
      </p>
      <div className="mt-3 space-y-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={bat} disabled={!st.sua_duoc} onChange={(e) => setBat(e.target.checked)} />
          <span className="font-semibold">Bật chuyển sửa chữa sang app đối tác</span>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-44 text-[var(--ink-soft)]">URL đối tác nhận ca (POST)</span>
          <Input className="min-w-[320px] flex-1" value={url} disabled={!st.sua_duoc} onChange={(e) => setUrl(e.target.value)} placeholder="https://…/api/…/mo-ca" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-44 text-[var(--ink-soft)]">Cổng đối tác trả kết quả</span>
          <code className="rounded bg-[var(--surface-2,#f5f5f7)] px-2 py-0.5 text-xs">{st.cong_nhan}</code>
        </div>
        <div className="text-xs">
          Khoá gửi kèm (SC_KHO_PUSH_KEY): {st.co_khoa_gui ? "✅ đã nạp" : "— chưa nạp (gửi không kèm khoá)"} · Khoá đối tác gọi cổng (SC_KHO_NHAN_KEY):{" "}
          {st.co_khoa_nhan ? "✅ đã nạp" : <b className="text-[var(--red-700)]">chưa nạp — cổng kết quả đang từ chối mọi request</b>}
        </div>
        <div className="text-xs text-[var(--ink-faint)]">
          Tổng: {st.thong_ke.da_day} đang sửa · {st.thong_ke.cho_day} chờ đẩy · {st.thong_ke.xong} đã báo kết quả · {st.thong_ke.huy} đã huỷ. Tài liệu API cho đối tác:
          “du an sua chua bao hanh/API-Sua-chua-tai-kho-doi-tac.html”.
        </div>
      </div>
      {st.gan_day.length > 0 && (
        <>
        <DongLoc L={L} donVi="lượt" className="mt-3" />
        <div className="mt-3 max-h-72 overflow-auto rounded-lg border border-[var(--line)]">
          <table className="tbl w-full">
            <thead>
              <tr>
                <ThLoc L={L} k="dv" className="text-left" />
                <ThLoc L={L} k="lan" />
                <ThLoc L={L} k="tt" className="text-left" />
                <ThLoc L={L} k="dt" className="text-left" />
                <ThLoc L={L} k="ns" className="text-left" />
                <ThLoc L={L} k="cn" className="text-left" />
              </tr>
            </thead>
            <tbody>
              {L.rows.map((r) => (
                <tr key={r.id}>
                  <td><a className="text-[var(--link)] font-semibold" href={`/${r.unit_id}`}>{r.unit_id}</a><SaoMa text={r.unit_id} /></td>
                  <td className="text-center">{r.lan}</td>
                  <td className="whitespace-nowrap" title={r.loi_day ?? undefined}>{TT_CA[r.trang_thai_ca] ?? r.trang_thai_ca}{r.loi_day ? ` · lỗi (${r.so_lan_day} lần)` : ""}</td>
                  <td className="whitespace-nowrap">{r.tt_doi_tac_vi ?? "—"}{r.ma_ca_doi_tac ? ` · ${r.ma_ca_doi_tac}` : ""}</td>
                  <td className="whitespace-nowrap">{r.nguoi_sua_thuc_te ?? "—"}</td>
                  <td className="whitespace-nowrap">{fmtDate(r.updated_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </Card>
  );
}
