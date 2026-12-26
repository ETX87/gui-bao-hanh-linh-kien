import { useEffect, useState } from "react";
import { SaoMa } from "../../ui/SaoMa";
import { api, errorMessage } from "../../lib/api";
import { fmtDate } from "../../lib/format";
import { Modal } from "../../ui/Modal";
import { useToast } from "../../ui/Toast";
import { Card, Btn, Input } from "../../ui/primitives";
import { useLocTaiCho, ThLoc, DongLoc, type CotLoc } from "../../ui/LocTaiCho";

// MAY-00982 (22/12/2026, v1.246): Cai dat > "Kéo kết quả từ app Sửa chữa tại kho" - phuong an A: app nay goi API ben kia theo ma case CRM
// 15 phut / lan (backend lib/scKhoKeo.ts). Chi Admin he thong sua + "Kéo ngay"; Admin BH xem.
interface DongKeo {
  unit_id: string;
  case_id: string;
  ma_lk: string | null;
  trang_thai_vi: string | null;
  cap_nhat_luc: string | null;
  nguoi_sua: string | null;
  ap_ket_qua_vi: string | null;
  ap_luc: string | null;
  loi: string | null;
  nhan_luc: string;
}
interface LanCuoi {
  luc: string;
  ok: boolean;
  so_case: number;
  so_dong: number;
  tien_do: number;
  ap: number;
  bo_qua: number;
  loi: string[];
  loi_tu: string | null;
}
interface TrangThai {
  bat: boolean;
  url: string;
  sua_duoc: boolean;
  co_khoa: boolean;
  lan_cuoi: LanCuoi | null;
  thong_ke: { tong: number; da_ap: number; loi: number };
  gan_day: DongKeo[];
}
const COT: CotLoc<DongKeo>[] = [
  { key: "dv", label: "Đơn vị", kieu: "text", get: (r) => r.unit_id },
  { key: "cs", label: "Mã case", kieu: "text", get: (r) => r.case_id },
  { key: "tt", label: "App SC báo", kieu: "multi", get: (r) => r.trang_thai_vi ?? "" },
  { key: "ap", label: "Đã áp", kieu: "multi", get: (r) => (r.loi ? "⚠ Lỗi" : r.ap_ket_qua_vi ?? "Chưa") },
  { key: "ns", label: "Người sửa", kieu: "multi", get: (r) => r.nguoi_sua ?? "" },
  { key: "cn", label: "Nhận lúc", kieu: "date", get: (r) => r.nhan_luc },
];
interface DongXem {
  case_id: string;
  unit_id: string;
  ma_lo: string | null;
  trang_thai_vi: string | null;
  nguoi_sua: string | null;
  ngay: string | null;
  ghi_chu: string | null;
  se_lam: string;
  loi: string | null;
  buoc_sua: string | null;
}
type KetQuaXem = LanCuoi & { xem: DongXem[] };
const COT_XEM: CotLoc<DongXem>[] = [
  { key: "dv", label: "Đơn vị", kieu: "text", get: (r) => r.unit_id },
  { key: "sl", label: "Sẽ làm", kieu: "multi", get: (r) => r.se_lam },
  { key: "cs", label: "Mã case", kieu: "text", get: (r) => r.case_id },
  { key: "lo", label: "Mã lô", kieu: "text", get: (r) => r.ma_lo ?? "" },
  { key: "tt", label: "App SC báo", kieu: "multi", get: (r) => r.trang_thai_vi ?? "" },
  { key: "ns", label: "Người sửa", kieu: "multi", get: (r) => r.nguoi_sua ?? "" },
  { key: "ng", label: "Sửa xong / đóng lô", kieu: "date", get: (r) => r.ngay },
  { key: "gc", label: "Ghi chú / lý do", kieu: "text", get: (r) => r.loi ?? r.ghi_chu ?? "" },
];
const MOT_NGAY = 24 * 3600_000;

export function ScKhoKeoCard() {
  const toast = useToast();
  const [st, setSt] = useState<TrangThai | null>(null);
  const [bat, setBat] = useState(false);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [xem, setXem] = useState<KetQuaXem | null>(null);
  const LX = useLocTaiCho(xem?.xem ?? [], COT_XEM);
  const load = () =>
    api
      .get<TrangThai>("/admin/sc-kho/keo")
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
      await api.put("/admin/sc-kho/keo", { bat, url: url.trim() });
      toast(bat ? "Đã bật: 15 phút / lần app tự kéo kết quả sửa chữa." : "Đã lưu (đang tắt).", "ok");
      void load();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  const keoNgay = async () => {
    setBusy(true);
    try {
      const r = await api.post<LanCuoi>("/admin/sc-kho/keo/chay", {});
      toast(
        r.ok
          ? `Đã kéo: ${r.so_case} case · ${r.so_dong} lô trả về · áp ${r.ap} kết quả · ${r.tien_do} tiến độ${r.loi.length ? ` · ${r.loi.length} lỗi` : ""}`
          : `Gọi API lỗi: ${r.loi[0] ?? "không rõ"}`,
        r.ok && !r.loi.length ? "ok" : "error",
      );
      void load();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  const xemThu = async () => {
    setBusy(true);
    try {
      setXem(await api.post<KetQuaXem>("/admin/sc-kho/keo/xem-thu", {}));
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  const L = useLocTaiCho(st?.gan_day ?? [], COT);
  if (!st) return null;
  const doi = bat !== st.bat || url.trim() !== st.url;
  const lc = st.lan_cuoi;
  const loiLau = !!lc?.loi_tu && Date.now() + 7 * 3600_000 - new Date(lc.loi_tu.replace(" ", "T") + "Z").getTime() > MOT_NGAY;
  return (
    <Card
      title="🔄 Kéo kết quả từ app Sửa chữa tại kho"
      actions={
        st.sua_duoc ? (
          <div className="flex gap-2">
            <Btn size="sm" variant="ghost" disabled={busy || !st.url} onClick={xemThu} title={st.url ? "Gọi API, hiện kết quả sẽ áp — không ghi gì" : "Nhập URL rồi bấm Lưu trước (vẫn để tắt)"}>👁 Xem thử</Btn>
            <Btn size="sm" variant="ghost" disabled={busy || !st.url} onClick={keoNgay} title="Gọi API ngay 1 lần và GHI kết quả vào đơn (kể cả khi đang tắt)">↻ Kéo ngay</Btn>
            <Btn size="sm" variant="tint" disabled={busy || !doi} onClick={luu}>{busy ? "Đang lưu…" : "Lưu"}</Btn>
          </div>
        ) : undefined
      }
    >
      <p className="text-sm text-[var(--ink-soft)]">
        Bật thì cứ 15 phút app tra <b>mã case CRM</b> của các đơn đang “Chờ NV sửa” trên API của app Sửa chữa tại kho và nhận về tiến độ / kết quả sửa.
        Kết quả cuối được áp <b>như NV tự nộp kết quả</b>: sửa xong và khách đã nhận → kết thúc luôn; sửa xong còn lại → phiếu trả sang Kho; lô trả hàng →
        Chờ Admin xác nhận kèm lý do. Chỉ tự áp khi case có đúng 1 lô và 1 dòng đang chờ; sửa xong mà thiếu người sửa thì báo lỗi, không áp. (MAY-00982)
      </p>
      <div className="mt-3 space-y-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={bat} disabled={!st.sua_duoc} onChange={(e) => setBat(e.target.checked)} />
          <span className="font-semibold">Bật tự kéo kết quả (15 phút / lần)</span>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-44 text-[var(--ink-soft)]">URL API lô hàng (GET)</span>
          <Input className="min-w-[320px] flex-1" value={url} disabled={!st.sua_duoc} onChange={(e) => setUrl(e.target.value)} placeholder="https://sua-chua-tai-kho.web.app/api/doi-tac/v1/lo-hang" />
        </div>
        <div className="text-xs">
          Khoá API (SC_KHO_KEO_KEY): {st.co_khoa ? "✅ đã nạp" : <b className="text-[var(--red-700)]">chưa nạp — chưa gọi được API</b>}
        </div>
        {lc && (
          <div className={`rounded-lg px-3 py-2 text-xs ${lc.ok ? "bg-[var(--surface-2,#f5f5f7)]" : "bg-[var(--red-50,#ffe7e5)] text-[var(--red-700)]"}`}>
            Lần kéo gần nhất {fmtDate(lc.luc)}: {lc.ok ? "✅ thành công" : "⛔ gọi API lỗi"} · {lc.so_case} case gửi đi · {lc.so_dong} lô trả về · áp {lc.ap} kết quả ·{" "}
            {lc.tien_do} tiến độ · {lc.bo_qua} bỏ qua
            {loiLau && <b> · Lỗi liên tục từ {fmtDate(lc.loi_tu)} (quá 1 ngày) — kiểm tra URL / khoá với bên app Sửa chữa tại kho</b>}
            {lc.loi.length > 0 && (
              <ul className="mt-1 list-disc pl-4">
                {lc.loi.slice(0, 8).map((x, i) => <li key={i}>{x}</li>)}
                {lc.loi.length > 8 && <li>… và {lc.loi.length - 8} lỗi khác</li>}
              </ul>
            )}
          </div>
        )}
        <div className="text-xs text-[var(--ink-faint)]">
          Tổng: {st.thong_ke.tong} đơn vị đã nhận tin · {st.thong_ke.da_ap} đã áp kết quả · {st.thong_ke.loi} đang lỗi. Tài liệu API: sua-chua-tai-kho.web.app/thiet-ke/api-doi-tac.html.
        </div>
      </div>
      {xem && (
        <Modal title="👁 Xem thử — chưa ghi gì" onClose={() => setXem(null)} maxWidthClass="max-w-7xl">
          <p className="text-sm text-[var(--ink-soft)]">
            {fmtDate(xem.luc)} · {xem.so_case} case gửi đi · {xem.so_dong} lô trả về. Cột “Sẽ làm” là việc app sẽ làm nếu kéo thật.
          </p>
          {!xem.ok && <div className="mt-2 rounded-lg bg-[var(--red-50,#ffe7e5)] px-3 py-2 text-xs text-[var(--red-700)]">⛔ {xem.loi.join(" · ")}</div>}
          {xem.xem.length > 0 ? (
            <>
              <DongLoc L={LX} donVi="đơn vị" className="mt-2" />
              <div className="mt-2 max-h-[60vh] overflow-auto rounded-lg border border-[var(--line)]">
                <table className="tbl w-full">
                  <thead>
                    <tr>{COT_XEM.map((c) => <ThLoc key={c.key} L={LX} k={c.key} className="text-left" />)}</tr>
                  </thead>
                  <tbody>
                    {LX.rows.map((r) => (
                      <tr key={r.unit_id}>
                        <td className="whitespace-nowrap"><a className="text-[var(--link)] font-semibold" href={`/${r.unit_id}`}>{r.unit_id}</a><SaoMa text={r.unit_id} /></td>
                        <td className={`whitespace-nowrap font-semibold ${r.loi ? "text-[var(--red-700)]" : ""}`}>{r.se_lam}</td>
                        <td className="whitespace-nowrap">{r.case_id}<SaoMa text={r.case_id} /></td>
                        <td className="whitespace-nowrap">{r.ma_lo ? <>{r.ma_lo}<SaoMa text={r.ma_lo} /></> : "—"}</td>
                        <td className="whitespace-nowrap">{r.trang_thai_vi ?? "—"}</td>
                        <td className="whitespace-nowrap" title={r.buoc_sua ?? undefined}>{r.nguoi_sua ?? "—"}{r.buoc_sua ? " ⓘ" : ""}</td>
                        <td className="whitespace-nowrap">{r.ngay ? fmtDate(r.ngay) : "—"}</td>
                        <td className="max-w-[360px] truncate" title={r.loi ?? r.ghi_chu ?? undefined}>{r.loi ?? r.ghi_chu ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            xem.ok && <p className="mt-2 text-xs text-[var(--ink-faint)]">Không có đơn nào đang “Chờ NV sửa” để tra.</p>
          )}
        </Modal>
      )}
      {st.gan_day.length > 0 && (
        <>
          <DongLoc L={L} donVi="đơn vị" className="mt-3" />
          <div className="mt-3 max-h-72 overflow-auto rounded-lg border border-[var(--line)]">
            <table className="tbl w-full">
              <thead>
                <tr>
                  <ThLoc L={L} k="dv" className="text-left" />
                  <ThLoc L={L} k="cs" className="text-left" />
                  <ThLoc L={L} k="tt" className="text-left" />
                  <ThLoc L={L} k="ap" className="text-left" />
                  <ThLoc L={L} k="ns" className="text-left" />
                  <ThLoc L={L} k="cn" className="text-left" />
                </tr>
              </thead>
              <tbody>
                {L.rows.map((r) => (
                  <tr key={r.unit_id}>
                    <td className="whitespace-nowrap"><a className="text-[var(--link)] font-semibold" href={`/${r.unit_id}`}>{r.unit_id}</a><SaoMa text={r.unit_id} /></td>
                    <td className="whitespace-nowrap">{r.case_id}{r.ma_lk ? ` · ${r.ma_lk}` : ""}</td>
                    <td className="whitespace-nowrap">{r.trang_thai_vi ?? "—"}</td>
                    <td className="whitespace-nowrap" title={r.loi ?? undefined}>{r.loi ? <span className="text-[var(--red-700)]">⚠ {r.loi.slice(0, 40)}</span> : r.ap_ket_qua_vi ? `🟢 ${r.ap_ket_qua_vi}` : "—"}</td>
                    <td className="whitespace-nowrap">{r.nguoi_sua ?? "—"}</td>
                    <td className="whitespace-nowrap">{fmtDate(r.nhan_luc)}</td>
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
