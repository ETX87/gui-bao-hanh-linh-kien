import { useState } from "react";
import { api, errorMessage } from "../../lib/api";
import { fmtDate } from "../../lib/format";
import { useToast } from "../../ui/Toast";
import { Modal } from "../../ui/Modal";
import { Btn, Field, Textarea } from "../../ui/primitives";
import { Banner } from "../../ui/DetailParts";

// v1.211 (06/12/2026): "Sửa chữa tại kho" qua app doi tac (backend lib/scKho.ts). Bang tren chi tiet don vi:
// ca dang mo = don vi BI KHOA (an nut nop ket qua), hien trang thai day / trang thai doi tac bao ve; Admin BH: Day lai / Go khoa.
export interface ScKhoCa {
  id: number;
  lan: number;
  trang_thai_ca: "cho_day" | "da_day" | "xong" | "huy";
  so_lan_day: number;
  day_luc: string | null;
  loi_day: string | null;
  ma_ca_doi_tac: string | null;
  tt_doi_tac: string | null;
  tt_doi_tac_vi: string | null;
  tt_doi_tac_luc: string | null;
  nguoi_sua_thuc_te: string | null;
  ngay_sua_xong: string | null;
  ghi_chu_doi_tac: string | null;
  ket_qua: string | null;
  ly_do_huy: string | null;
  created_at: string;
}

export const scKhoDangKhoa = (ca: ScKhoCa | null | undefined) => !!ca && (ca.trang_thai_ca === "cho_day" || ca.trang_thai_ca === "da_day");

export function ScKhoBanner({ unitId, ca, laAdmin, onChanged }: { unitId: string; ca: ScKhoCa | null | undefined; laAdmin: boolean; onChanged: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [goKhoa, setGoKhoa] = useState(false);
  const [lyDo, setLyDo] = useState("");
  if (!ca) return null;
  const khoa = scKhoDangKhoa(ca);

  const dayLai = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ ok: boolean; loi: string | null }>(`/admin/don-vi/${unitId}/sc-kho/day-lai`, {});
      toast(r.ok ? "Đã đẩy ca sang đối tác." : `Đẩy lỗi: ${r.loi}`, r.ok ? "ok" : "error");
      onChanged();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  const xacNhanGoKhoa = async () => {
    setBusy(true);
    try {
      await api.post(`/admin/don-vi/${unitId}/sc-kho/go-khoa`, { ly_do: lyDo.trim() });
      toast("Đã gỡ khoá — đơn quay về NV sửa chữa trên app.", "ok");
      setGoKhoa(false);
      onChanged();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const nguoi = ca.nguoi_sua_thuc_te ? ` · Người sửa: ${ca.nguoi_sua_thuc_te}` : "";
  const ghi = ca.ghi_chu_doi_tac ? ` · Ghi chú: ${ca.ghi_chu_doi_tac}` : "";
  const maDt = ca.ma_ca_doi_tac ? ` · Mã ca đối tác: ${ca.ma_ca_doi_tac}` : "";

  if (!khoa) {
    if (ca.trang_thai_ca === "huy") {
      return (
        <div className="mb-3 text-[12.5px] text-[var(--ink-soft)]">
          Ca sửa chữa tại kho lượt {ca.lan} đã huỷ{ca.ly_do_huy ? `: ${ca.ly_do_huy}` : ""} — đơn xử lý trên app như thường.
        </div>
      );
    }
    return (
      <div className="mb-3">
        <Banner tone="green">
          🔓 Đối tác sửa chữa tại kho đã báo kết quả (lượt {ca.lan}): <b>{ca.tt_doi_tac_vi || ca.ket_qua}</b>
          {nguoi}
          {ca.ngay_sua_xong ? ` · Sửa xong: ${fmtDate(ca.ngay_sua_xong)}` : ""}
          {maDt}
          {ghi}
        </Banner>
      </div>
    );
  }

  const day =
    ca.trang_thai_ca === "cho_day"
      ? ca.loi_day
        ? `⚠ Chưa mở được ca bên đối tác (thử ${ca.so_lan_day} lần, tự gửi lại 15 phút / lần): ${ca.loi_day}`
        : "Đang chờ đẩy sang đối tác…"
      : `Đã mở ca bên đối tác ${fmtDate(ca.day_luc)}${maDt}`;
  return (
    <div className="mb-3">
      <Banner tone={ca.trang_thai_ca === "cho_day" && ca.loi_day ? "red" : "blue"}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span>
            🔒 <b>Đang sửa chữa tại kho (app đối tác)</b> — lượt {ca.lan}, khoá trạng thái trên app, chờ đối tác báo kết quả.
          </span>
          {laAdmin && (
            <span className="ml-auto flex gap-2">
              <Btn size="sm" variant="secondary" disabled={busy} onClick={dayLai}>📤 Đẩy lại</Btn>
              <Btn size="sm" variant="secondary" disabled={busy} onClick={() => setGoKhoa(true)}>🔓 Gỡ khoá</Btn>
            </span>
          )}
        </div>
        <div className="mt-1 font-normal">
          {day}
          {ca.tt_doi_tac && (
            <>
              <br />
              Đối tác báo: <b>{ca.tt_doi_tac_vi}</b> {ca.tt_doi_tac_luc ? `(${fmtDate(ca.tt_doi_tac_luc)})` : ""}
              {nguoi}
              {ghi}
            </>
          )}
        </div>
      </Banner>
      {goKhoa && (
        <Modal
          title={`Gỡ khoá sửa chữa tại kho — ${unitId}`}
          onClose={() => setGoKhoa(false)}
          maxWidthClass="max-w-md"
          footerActions={
            <>
              <Btn onClick={() => setGoKhoa(false)}>Huỷ</Btn>
              <Btn variant="primary" disabled={lyDo.trim().length < 3 || busy} onClick={xacNhanGoKhoa}>🔓 Gỡ khoá</Btn>
            </>
          }
        >
          <div className="space-y-3">
            <p className="text-sm text-[var(--ink-body)]">
              Huỷ ca bên đối tác (app sẽ báo đối tác “huỷ ca”). Đơn vẫn ở bước NV sửa chữa với NV đã giao — NV / Admin nộp kết quả trên app như cũ.
            </p>
            <Field label="Lý do gỡ khoá" required>
              <Textarea rows={2} value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="VD: Đối tác không nhận được ca, sửa trực tiếp tại kho…" autoFocus />
            </Field>
          </div>
        </Modal>
      )}
    </div>
  );
}
