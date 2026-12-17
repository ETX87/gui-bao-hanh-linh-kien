import { ExcelExportButton, type ExportCol, type ExportSource } from "../../ui/ExcelExport";
import { useLkName } from "../../hooks/useLinhKien";
import { displayName } from "../../hooks/useUserNames";
import { HUONG_XU_LY_LABELS, LOAI_DOI_TRU_LABELS, TRANG_THAI_PHIEU_TRA_LABELS, XU_LY_XAC_LABELS, KHACH_LE_KEY, isDoiTacKey, doiTacNameFromKey, ketQuaLabel } from "../../lib/constants";
import { fmtDate } from "../../lib/format";
import type { PhieuTra } from "../../lib/types";

// 17/12/2026 (v1.242) - nguyen van: "thêm nút tải danh sách chi tiết ở chi tiết và danh sách table chung".
// File Excel phieu tra: sheet "Phieu tra" (1 dong / phieu, dung bo loc dang chon) + sheet "Chi tiet don vi" (1 dong / don vi linh
// kien trong phieu - GET /phieu-tra?...&chi_tiet=1). Nut o danh sach (PhieuTraListCard, KtDaXuLyCard) va o UI chi tiet phieu (?ma=TR-xxx).

export interface PhieuTraCtRow {
  phieu_tra_id: string;
  tt_phieu: string;
  ktv_nhan: string;
  ten_nhan: string | null;
  ma_ktv: string | null;
  loai_phieu: string;
  ma_don_hang: string | null;
  ma_misa: string | null;
  ma_van_don: string | null;
  mien: string | null;
  nguoi_tao: string | null;
  phieu_tao_luc: string | null;
  phieu_cap_nhat: string | null;
  id: string;
  parent_id: string;
  huong_xu_ly: string | null;
  ket_qua_nv: string | null;
  ket_qua_chan_doan: string | null;
  xu_ly_xac: string | null;
  nguoi_sua_chua: string | null;
  ma_lk_thuc_te: string | null;
  ma_lk_nhan: string | null;
  ma_lk: string | null;
  case_id: string | null;
  mo_ta_loi: string | null;
  phieu_gui_id: string | null;
  ten_khach_hang: string | null;
  case_khach_hang: string | null;
}

const nguoiNhanText = (key: string, ten?: string | null, ma?: string | null) => {
  if (key === KHACH_LE_KEY) return "Khách lẻ";
  if (isDoiTacKey(key)) return `Đối tác: ${doiTacNameFromKey(key)}`;
  const t = ten || displayName(key);
  return ma ? `(${ma}) ${t}` : t;
};
const mienText = (m: string | null | undefined) => (m === "MB" ? "Miền Bắc" : m === "MN" ? "Miền Nam" : "");

export function phieuTraCols(): ExportCol<PhieuTra>[] {
  return [
    { header: "Mã phiếu trả", value: (r) => r.id, width: 13 },
    { header: "Trạng thái", value: (r) => TRANG_THAI_PHIEU_TRA_LABELS[r.trang_thai] || r.trang_thai, width: 18 },
    { header: "Người nhận", value: (r) => nguoiNhanText(r.ktv_nhan), width: 30 },
    { header: "Miền", value: (r) => mienText(r.mien), width: 10 },
    { header: "Loại đối trừ", value: (r) => LOAI_DOI_TRU_LABELS[r.loai_doi_tru] || r.loai_doi_tru, width: 14 },
    { header: "Số đơn", value: (r) => r.so_don ?? "", width: 8 },
    { header: "Mã đơn hàng", value: (r) => r.ma_don_hang, width: 14 },
    { header: "Mã MISA", value: (r) => r.ma_misa, width: 16 },
    { header: "Mã vận đơn", value: (r) => r.ma_van_don, width: 16 },
    { header: "Người tạo", value: (r) => (r.nguoi_tao ? displayName(r.nguoi_tao) : ""), width: 22 },
    { header: "Tạo lúc", value: (r) => fmtDate(r.created_at), width: 16 },
    { header: "Cập nhật", value: (r) => fmtDate(r.updated_at), width: 16 },
    { header: "Lý do KT từ chối / đẩy ngược", value: (r) => r.ly_do_tu_choi_kt || r.ly_do_day_nguoc || "", width: 30 },
  ];
}

export function phieuTraCtCols(nameOf: (ma: string | null | undefined) => string): ExportCol<PhieuTraCtRow>[] {
  const lkTra = (u: PhieuTraCtRow) => u.ma_lk_thuc_te || u.ma_lk_nhan || u.ma_lk;
  const lkXac = (u: PhieuTraCtRow) => u.ma_lk_nhan || u.ma_lk;
  return [
    { header: "Mã phiếu trả", value: (u) => u.phieu_tra_id, width: 13 },
    { header: "Trạng thái phiếu", value: (u) => TRANG_THAI_PHIEU_TRA_LABELS[u.tt_phieu] || u.tt_phieu, width: 18 },
    { header: "Người nhận", value: (u) => nguoiNhanText(u.ktv_nhan, u.ten_nhan, u.ma_ktv), width: 30 },
    { header: "Miền", value: (u) => mienText(u.mien), width: 10 },
    { header: "Loại đối trừ", value: (u) => LOAI_DOI_TRU_LABELS[u.loai_phieu] || u.loai_phieu, width: 14 },
    { header: "Mã đơn hàng", value: (u) => u.ma_don_hang, width: 14 },
    { header: "Mã MISA", value: (u) => u.ma_misa, width: 16 },
    { header: "Mã vận đơn", value: (u) => u.ma_van_don, width: 16 },
    { header: "Ngày tạo phiếu", value: (u) => fmtDate(u.phieu_tao_luc), width: 16 },
    { header: "Mã đơn vị", value: (u) => u.id, width: 14 },
    { header: "Mã thùng", value: (u) => u.phieu_gui_id, width: 13 },
    { header: "Mã case", value: (u) => u.case_id, width: 15 },
    { header: "Khách hàng", value: (u) => u.case_khach_hang || u.ten_khach_hang, width: 30 },
    { header: "Mã LK trả", value: (u) => lkTra(u), width: 14 },
    { header: "Linh kiện trả", value: (u) => nameOf(lkTra(u)), width: 40 },
    { header: "Mã LK xác (gửi về)", value: (u) => lkXac(u), width: 14 },
    { header: "Linh kiện xác (gửi về)", value: (u) => nameOf(lkXac(u)), width: 40 },
    { header: "Hướng xử lý", value: (u) => (u.huong_xu_ly ? HUONG_XU_LY_LABELS[u.huong_xu_ly] || u.huong_xu_ly : ""), width: 22 },
    { header: "Kết quả", value: (u) => ketQuaLabel(u) || "", width: 18 },
    { header: "Xử lý xác", value: (u) => (u.xu_ly_xac ? XU_LY_XAC_LABELS[u.xu_ly_xac] || u.xu_ly_xac : ""), width: 16 },
    { header: "NV sửa chữa", value: (u) => (u.nguoi_sua_chua ? displayName(u.nguoi_sua_chua) : ""), width: 22 },
    { header: "Mô tả lỗi", value: (u) => u.mo_ta_loi, width: 40 },
  ];
}

const themQuery = (path: string, q: string) => `${path}${path.includes("?") ? "&" : "?"}${q}`;

// Nut tai cho danh sach: path = duong dan danh sach DA kem bo loc (withQuery(...)).
export function PhieuTraExcelButton({ path, file, disabled }: { path: string; file: string; disabled?: boolean }) {
  const { nameOf } = useLkName();
  const sources: ExportSource<any>[] = [
    { path, itemsKey: "phieu_tra", sheet: "Phieu tra", cols: phieuTraCols() },
    { path: themQuery(path, "chi_tiet=1"), itemsKey: "don_vi", sheet: "Chi tiet don vi", cols: phieuTraCtCols(nameOf) },
  ];
  return <ExcelExportButton file={file} disabled={disabled} sources={sources} />;
}

// Nut tai trong UI chi tiet 1 phieu: chi sheet chi tiet don vi.
export function PhieuTraChiTietExcelButton({ traId }: { traId: string }) {
  const { nameOf } = useLkName();
  return (
    <ExcelExportButton
      file={`chi-tiet_${traId}`}
      label="⬇ Tải chi tiết"
      sources={[{ path: `/phieu-tra?chi_tiet=1&ma=${encodeURIComponent(traId)}`, itemsKey: "don_vi", sheet: "Chi tiet don vi", cols: phieuTraCtCols(nameOf) }]}
    />
  );
}
