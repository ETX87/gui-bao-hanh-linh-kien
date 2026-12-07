import { useState } from "react";
import { api, errorMessage } from "../../lib/api";
import { useToast } from "../../ui/Toast";
import { Modal } from "../../ui/Modal";
import { Btn, Field, Input, Select, SectionLabel, Textarea } from "../../ui/primitives";
import { SearchableSelect } from "../../ui/SearchableSelect";
import { coXac, HUONG_XU_LY_LABELS, LOAI_BAO_HANH_LABELS, LOAI_DOI_TRU_LABELS, HUONG_CAN_NV, LY_DO_BO_SUNG_OPTIONS, loaiDeXuatSuaChua } from "../../lib/constants";
import { DoiTacSelect, useDoiTac } from "../qtri/DoiTac";
import { useLyDoTuChoi } from "../../hooks/useSettings";
import { useNvList } from "../../hooks/useNvList";
import { useLinhKien, lkOptions, lkLabel } from "../../hooks/useLinhKien";
import { useSlaGate, LyDoChamGateField } from "./LyDoChamGateField";
import { CaseLookupAuto } from "./CaseLookupPreviewCard";
import { XuLyXacField, XacKhiHuyField } from "./XuLyXacField";
import { ktvChangeLines, confirmKtvChange } from "../../lib/ktvDeXuat";
import type { DonVi } from "../../lib/types";

const HUONG_OPTIONS = Object.keys(HUONG_XU_LY_LABELS);

// Form "Phan loai" 1 don vi - port dung phanLoaiFormHtml()/openPhanLoaiModal() cua prototype. Dung cho
// ca "cho_phan_loai" lan "admin_can_xem_lai" (nhan lai form da co gia tri cu). Truong "Linh kien sua
// chua thuc te" mac dinh = linh kien goc cua don cha, doi duoc rieng (ma_lk_thuc_te) - CHI hien o day
// (form don le), KHONG hien o phan loai hang loat (nhieu don vi co the khac don cha). KHONG can prop
// "parent" rieng - ca 2 truong can doc tu don cha (ma_lk, loai_doi_tru_de_xuat) da co san qua JOIN
// ngay tren chinh DonVi (xem GET /admin/don-vi(/:id)) - it prop hon, tai dung truc tiep duoc tu bang
// thong nhat (AdminUnifiedTable.tsx) ma khong can fetch parent rieng.
export function PhanLoaiModal({ unit, onClose, onDone }: { unit: DonVi; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const { items: linhKien } = useLinhKien();
  const nvList = useNvList();
  const { items: lyDoTuChoiList } = useLyDoTuChoi();
  const overdue = useSlaGate(unit.updated_at, unit.trang_thai);

  const [loaiBaoHanh, setLoaiBaoHanh] = useState(unit.loai_bao_hanh || "trong_bh");
  const [mailPd, setMailPd] = useState(unit.thong_tin_mail_pd || "");
  const [maPheDuyet, setMaPheDuyet] = useState(unit.ma_phe_duyet || "");
  const [loaiDoiTru, setLoaiDoiTru] = useState(unit.loai_doi_tru || unit.loai_doi_tru_de_xuat || "doi_tra");
  const [huongXuLy, setHuongXuLy] = useState(unit.huong_xu_ly || "");
  const [nguoiSuaChua, setNguoiSuaChua] = useState(unit.nguoi_sua_chua || "");
  const [ghiChuHuy, setGhiChuHuy] = useState(unit.ghi_chu_huy || "");
  const [lyDoTuChoi, setLyDoTuChoi] = useState(unit.ly_do_tu_choi || "");
  // 29/10/2026: B = linh kien thuc te gui ve (mac dinh = A KTV chon), C = linh kien doi moi (trong = giong B).
  const [maLkNhan, setMaLkNhan] = useState(unit.ma_lk_nhan || unit.ma_lk || "");
  const [maLkThucTe, setMaLkThucTe] = useState(unit.ma_lk_thuc_te || "");
  const [xuLyXac, setXuLyXac] = useState(unit.xu_ly_xac || "");
  const [lyDoCham, setLyDoCham] = useState("");
  const [busy, setBusy] = useState(false);
  // 16/11/2026 (v1.142): Hang + Doi tac (dien san theo CRM, Admin sua) - BAT BUOC khi giao NV sua chua.
  const [hang, setHang] = useState(unit.hang || "");
  const [doiTacId, setDoiTacId] = useState<number | null>(unit.doi_tac_id ?? null);
  const dsDoiTac = useDoiTac();

  const needsNv = HUONG_CAN_NV.includes(huongXuLy);
  const needsTuChoi = huongXuLy === "tu_choi";
  const needsXuLyXac = coXac(huongXuLy);
  const lkName = (ma: string) => lkLabel(linhKien.find((l) => l.ma_lk === ma)?.ten_lk, ma);
  const karofi = doiTacId ? (dsDoiTac.find((d) => d.id === doiTacId)?.la_karofi ?? unit.doi_tac_karofi ?? null) : null;
  const ldxSc = needsNv ? loaiDeXuatSuaChua(loaiBaoHanh, karofi, huongXuLy) : null;

  const submit = async () => {
    if (!confirmKtvChange(ktvChangeLines([unit], loaiDoiTru, maLkNhan, lkName))) return;
    setBusy(true);
    try {
      await api.post(`/admin/don-vi/${unit.id}/phan-loai`, {
        loai_bao_hanh: loaiBaoHanh,
        thong_tin_mail_pd: mailPd,
        ma_phe_duyet: maPheDuyet,
        loai_doi_tru: loaiDoiTru,
        huong_xu_ly: huongXuLy,
        nguoi_sua_chua: needsNv ? nguoiSuaChua : undefined,
        ly_do_tu_choi: needsTuChoi ? lyDoTuChoi : undefined,
        ghi_chu_huy: needsTuChoi ? ghiChuHuy : undefined,
        // "" = bo (B ve giong A, C ve giong B).
        ma_lk_nhan: maLkNhan && maLkNhan !== unit.ma_lk ? maLkNhan : "",
        ma_lk_thuc_te: maLkThucTe && maLkThucTe !== maLkNhan ? maLkThucTe : "",
        xu_ly_xac: needsXuLyXac ? xuLyXac : needsTuChoi ? xuLyXac || undefined : undefined,
        ly_do_cham: overdue ? lyDoCham : undefined,
        hang: hang.trim() || null,
        doi_tac_id: doiTacId,
      });
      toast("Đã phân loại đơn vị.", "ok");
      onDone();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const valid = huongXuLy && loaiDoiTru && (loaiBaoHanh !== "ngoai_bh" || mailPd.trim()) && (!needsNv || (nguoiSuaChua && hang.trim() && doiTacId)) && (!needsTuChoi || lyDoTuChoi) && (!needsXuLyXac || xuLyXac) && (!overdue || lyDoCham);

  return (
    <Modal
      title={`Phân loại đơn vị ${unit.id}`}
      onClose={onClose}
      footerActions={
        <>
          <Btn onClick={onClose}>Huỷ</Btn>
          <Btn variant="primary" disabled={!valid || busy} onClick={submit}>
            Lưu phân loại
          </Btn>
        </>
      }
    >
      <div className="space-y-4">
        <LyDoChamGateField gd="cho_phan_loai" overdue={overdue} value={lyDoCham} onChange={setLyDoCham} />

        {loaiBaoHanh === "ngoai_bh" && (
          <p className="rounded-lg bg-[var(--red-100)] text-[var(--red-700)] text-xs font-bold px-3 py-2">Sản phẩm này chọn "Ngoài bảo hành" — bắt buộc nhập thông tin mail phê duyệt.</p>
        )}
        {unit.loai_doi_tru_de_xuat && <p className="text-xs text-[var(--ink-soft)]">KTV đề xuất lúc gửi hàng: <b>{LOAI_DOI_TRU_LABELS[unit.loai_doi_tru_de_xuat]}</b></p>}
        {unit.case_id && <CaseLookupAuto caseId={unit.case_id} maLk={maLkNhan || unit.ma_lk || ""} linhKien={linhKien} />}

        <SectionLabel>Phân loại bảo hành</SectionLabel>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Loại bảo hành" required>
            <Select value={loaiBaoHanh} onChange={(e) => setLoaiBaoHanh(e.target.value)}>
              {Object.entries(LOAI_BAO_HANH_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Loại đối trừ" required>
            <Select value={loaiDoiTru} onChange={(e) => setLoaiDoiTru(e.target.value)}>
              {Object.entries(LOAI_DOI_TRU_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Hãng" required={needsNv} hint="Lấy từ CRM — sửa nếu chưa đúng">
            <Input value={hang} onChange={(e) => setHang(e.target.value)} placeholder="VD: Karofi" className={needsNv && !hang.trim() ? "!border-[var(--red-500)]" : ""} />
          </Field>
          <Field label="Đối tác" required={needsNv} hint="Lấy từ CRM — danh mục ở Cài đặt › Đối tác">
            <DoiTacSelect value={doiTacId} onChange={setDoiTacId} />
          </Field>
        </div>
        {needsNv && (
          <p className={`rounded-lg px-3 py-2 text-xs ${ldxSc ? "bg-[var(--surface-2)] text-[var(--ink-body)]" : "bg-[var(--red-50)] text-[var(--red-700)]"}`}>
            {ldxSc ? (
              <>
                Linh kiện cấp cho NV sửa chữa sẽ đặt dạng <b>{ldxSc}</b>
                {ldxSc === "CÔNG NỢ SỬA CHỮA" ? " — sửa xong Admin BH xác nhận tiêu hao để trừ công nợ NV." : ldxSc === "MUA HÀNG SỬA CHỮA" ? " — hết bảo hành, NV chuyển tiền mua." : " — đối tác Karofi còn bảo hành, không tính công nợ."}
              </>
            ) : (
              "Giao NV sửa chữa bắt buộc chọn đủ Hãng, Đối tác và Loại bảo hành (còn / hết bảo hành)."
            )}
          </p>
        )}
        {loaiBaoHanh === "ngoai_bh" && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Thông tin mail phê duyệt" required>
              <Input value={mailPd} onChange={(e) => setMailPd(e.target.value)} placeholder="VD: đường link/email phê duyệt" />
            </Field>
            <Field label="Mã phê duyệt">
              <Input value={maPheDuyet} onChange={(e) => setMaPheDuyet(e.target.value)} />
            </Field>
          </div>
        )}

        <SectionLabel>Xử lý & phân công</SectionLabel>
        <Field label="Hướng xử lý" required>
          <Select
            value={huongXuLy}
            onChange={(e) => {
              setHuongXuLy(e.target.value);
              // 07/12/2026: chuyen sang Huy -> xu ly xac ve mac dinh "khong xu ly" (khong mang lua chon cua huong Doi moi sang).
              if (e.target.value === "tu_choi") setXuLyXac(unit.huong_xu_ly === "tu_choi" ? unit.xu_ly_xac || "" : "");
            }}
          >
            <option value="">— Chọn hướng xử lý —</option>
            {HUONG_OPTIONS.map((v) => (
              <option key={v} value={v}>
                {HUONG_XU_LY_LABELS[v]}
              </option>
            ))}
          </Select>
        </Field>
        {needsNv && (
          <Field label="Nhân viên sửa chữa phụ trách" required>
            <Select value={nguoiSuaChua} onChange={(e) => setNguoiSuaChua(e.target.value)}>
              <option value="">— Chọn NV —</option>
              {nvList.map((n) => (
                <option key={n.email} value={n.email}>
                  {n.ten || n.email}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {needsTuChoi && (
          <Field label="Lý do huỷ" required>
            <Select value={lyDoTuChoi} onChange={(e) => setLyDoTuChoi(e.target.value)}>
              <option value="">— Chọn lý do —</option>
              {lyDoTuChoiList.map((l) => (
                <option key={l.id} value={l.noi_dung}>
                  {l.noi_dung}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {needsTuChoi && (
          <Field label="Ghi chú huỷ (tuỳ chọn)">
            <Textarea rows={2} value={ghiChuHuy} onChange={(e) => setGhiChuHuy(e.target.value)} placeholder="Mô tả thêm lý do huỷ / từ chối…" />
          </Field>
        )}
        {needsXuLyXac && <XuLyXacField value={xuLyXac} onChange={setXuLyXac} />}
        {needsTuChoi && <XacKhiHuyField value={xuLyXac} onChange={setXuLyXac} />}
        <SectionLabel>Linh kiện</SectionLabel>
        <p className="text-xs text-[var(--ink-soft)]">
          KTV chọn: <b className="text-[var(--ink)]">{unit.ma_lk ? lkName(unit.ma_lk) : "—"}</b>
        </p>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Linh kiện thực tế gửi về" hint="Mặc định = linh kiện KTV chọn. Quản lý xác tính theo linh kiện này.">
            <SearchableSelect options={lkOptions(linhKien)} value={maLkNhan} onChange={setMaLkNhan} placeholder="— Chọn linh kiện —" />
          </Field>
          <Field label={huongXuLy === "doi_moi" ? "Linh kiện đổi mới cho KTV" : "Linh kiện đổi mới / thay thế"} hint="Để trống = giống linh kiện gửi về.">
            <SearchableSelect
              options={[{ value: "", label: "— Giống linh kiện gửi về —" }, ...lkOptions(linhKien)]}
              value={maLkThucTe}
              onChange={setMaLkThucTe}
              placeholder={`— (giống linh kiện gửi về${maLkNhan ? `: ${lkName(maLkNhan)}` : ""}) —`}
            />
          </Field>
        </div>
      </div>
    </Modal>
  );
}

// Danh sach ly do bo sung dung o BoSungModal (Admin BH) - export lai de tranh import trung.
export { LY_DO_BO_SUNG_OPTIONS };
