import { thangRange } from "./baoCaoBo";
import { BUOC, cauHinhBuoc } from "./buoc";
import { gioLamViecBetween, gioSlaBetween, parseVn, slaHoursBetween, SLA_LV_TU } from "./sla";
import { NGUOI_MAY } from "./tuDongHoa";
import { nowVN } from "./vnTime";

// 10/12/2026 (v1.222) - BC KPIs thang, tab "Nang suat theo vai tro". Nguyen van: "trong báo cáo KPIs thêm 1 tab nữa báo cáo năng suất xử lý
// theo từng vai trò (đếm theo số đơn xử lý cho từng luồng) ví dụ kế toán: tháng 11: tổng xử lý thao tác: 100, duyệt phiếu, 80, từ chối 10...
// tốc độ trong sla: 80%, số đơn quá hạn không giải trình: 10" + "cho phép tải về, 3 sheet báo cáo, chi tiết, hướng dẫn giống các báo cáo kpis đang có".
//
// Nguon: nhat ky logs_bh (thung / don / don vi / phieu tra) + thung_xac_log_bh (thung tra xac) trong thang. Moi dong nhat ky khop 1 luat
// trong DANH MUC THAO TAC duoi day = 1 luot xu ly 1 doi tuong (1 thung / 1 don / 1 don vi LK / 1 phieu tra / 1 thung xac). Dong khong khop
// (ghi chu, doi mien, sua thong tin, he thong tu chay...) khong dem. Vai tro = vai tro cua THAO TAC (VD Admin nhan ho Kho -> ghi theo nhan
// tren nhat ky), nguoi = nguoi bam.
// SLA: thao tac co buoc (gd) -> gio tu luc doi tuong VAO buoc (dong nhat ky gan nhat chuyen sang trang thai do; khong co -> luc tao)
// toi luc thao tac; thao tac tu 12/2026 dem gio lam viec so voi SLA buoc (Cai dat), truoc do 24 gio lien tuc bo Chu nhat. Thung tra xac: 16 gio
// lam viec (= canh bao thung xac cho KT). Qua han + co giai trinh (giai_trinh_bh cung doi tuong + buoc, tu luc vao buoc) = "co giai trinh".

export type VaiNs = "ketoan" | "kho" | "admin" | "nv" | "ktv" | "tra_xac";
export type LoaiKq = "duyet" | "tu_choi" | "khac";
export interface DongNs {
  v: VaiNs; // vai tro
  l: string; // luong
  t: string; // thao tac
  k: LoaiKq; // loai ket qua (duyet / tu choi / khac)
  n: string; // nguoi bam
  m: string | null; // mien
  e: string; // loai doi tuong
  id: string;
  gd: string | null; // buoc tinh SLA
  tu: string | null; // vao buoc
  luc: string; // luc thao tac
  gio: number | null; // gio SLA da dung
  sla: number | null; // nguong
  kq: "dat" | "qua" | null; // null = khong xet SLA
  gt: 0 | 1; // co giai trinh (khi qua han)
}
export interface BaoCaoNs {
  thang: string;
  tu: string;
  den: string;
  tinh_luc: string;
  sla: Record<string, number>;
  buoc: Record<string, string>; // gd -> "so. ten"
  danh_muc: { v: VaiNs; l: string; t: string; k: LoaiKq; gd: string | null }[];
  rows: DongNs[];
}

interface Luat {
  v: VaiNs | ((ghi: string) => VaiNs);
  l: string;
  t: string;
  k: LoaiKq;
  gd?: string; // buoc tinh SLA (khong co = khong xet)
  e: string; // loai doi tuong
  tu?: string | null; // trang thai cu (undefined = bat ky)
  den?: string | null | "=tu"; // trang thai moi; "=tu" = khong doi trang thai
  ghi?: RegExp;
  khongGhi?: RegExp;
}
const L_THUNG = "Thùng gửi về";
const L_DON = "Đơn sửa chữa";
const L_TRA = "Phiếu trả";
const L_XAC = "Trả xác";
const L_LK = "Cấp linh kiện (cũ, trong app này)";
const aiTuGhi = (mac: VaiNs) => (ghi: string): VaiNs => (/^Admin/i.test(ghi) ? "admin" : /^Kho/i.test(ghi) ? "kho" : mac);

// Thu tu quan trong: luat dau tien khop thi dung.
export const DANH_MUC: Luat[] = [
  // ---------------- Ke toan ----------------
  { v: "ketoan", l: L_TRA, t: "Duyệt phiếu trả", k: "duyet", gd: "tra_cho_ke_toan_duyet", e: "phieu_tra", tu: "cho_ke_toan_duyet", den: "da_duyet_ke_toan" },
  { v: "ketoan", l: L_TRA, t: "Từ chối phiếu trả (trả Admin)", k: "tu_choi", gd: "tra_cho_ke_toan_duyet", e: "phieu_tra", tu: "cho_ke_toan_duyet", den: "nhap", ghi: /^Kế toán từ chối/i },
  { v: "ketoan", l: L_TRA, t: "Trừ công nợ (kết thúc, không gửi)", k: "duyet", gd: "tra_cho_ke_toan_duyet", e: "phieu_tra", tu: "cho_ke_toan_duyet", den: "ket_thuc_khong_gui", ghi: /^Kế toán/i },
  { v: "ketoan", l: L_TRA, t: "Trừ công nợ (kết thúc, không gửi)", k: "duyet", e: "phieu_tra", den: "ket_thuc_khong_gui", ghi: /^Kế toán/i },
  { v: "ketoan", l: L_TRA, t: "Đẩy ngược phiếu về Admin", k: "tu_choi", e: "phieu_tra", tu: "da_duyet_ke_toan", den: "nhap", ghi: /^Kế toán đẩy ngược/i },
  { v: "ketoan", l: L_TRA, t: "Nhập / sửa mã MISA", k: "khac", e: "phieu_tra", den: "=tu", ghi: /^Kế toán (nhập|sửa) mã MISA/i },
  { v: "ketoan", l: L_XAC, t: "Duyệt thùng trả xác", k: "duyet", gd: "xac_cho_ke_toan", e: "thung_xac", tu: "cho_ke_toan", den: "da_duyet" },
  { v: "ketoan", l: L_XAC, t: "Trả lại thùng trả xác", k: "tu_choi", gd: "xac_cho_ke_toan", e: "thung_xac", tu: "cho_ke_toan", den: "nhap", ghi: /^Kế toán trả lại/i },
  { v: "ketoan", l: L_LK, t: "Xác nhận cấp linh kiện", k: "duyet", e: "phieu_sc_ct", den: "=tu", ghi: /^Kế toán xác nhận cấp linh kiện/i },
  { v: "ketoan", l: L_LK, t: "Trả lại / từ chối đề xuất LK", k: "tu_choi", e: "phieu_sc_ct", den: "=tu", ghi: /^Kế toán (trả lại|từ chối) đề xuất/i },
  { v: "ketoan", l: L_LK, t: "Nhập / sửa mã PXK", k: "khac", e: "phieu_sc_ct", den: "=tu", ghi: /^Kế toán (nhập|sửa) mã PXK/i },

  // ---------------- Kho ----------------
  { v: aiTuGhi("kho"), l: L_THUNG, t: "Nhận trực tiếp thùng nháp", k: "duyet", e: "phieu_gui", tu: "nhap", den: "da_gui", ghi: /nhận trực tiếp thùng nháp/i },
  { v: "kho", l: L_THUNG, t: "Tiếp nhận thùng (báo sự cố)", k: "duyet", gd: "thung_dang_gui", e: "phieu_gui", tu: "da_gui", den: "da_tiep_nhan", ghi: /^Kho báo sự cố/i },
  { v: "kho", l: L_THUNG, t: "Tiếp nhận thùng", k: "duyet", gd: "thung_dang_gui", e: "phieu_gui", tu: "da_gui", den: "da_tiep_nhan", khongGhi: /nhận trực tiếp thùng nháp/i },
  { v: "kho", l: L_THUNG, t: "Tiếp nhận thùng (nhận trực tiếp)", k: "duyet", e: "phieu_gui", tu: "da_gui", den: "da_tiep_nhan" },
  { v: aiTuGhi("kho"), l: L_THUNG, t: "Từ chối thùng (chưa nhận được hàng)", k: "tu_choi", gd: "thung_dang_gui", e: "phieu_gui", tu: "da_gui", den: "nhap", ghi: /từ chối thùng/i },
  { v: "kho", l: L_THUNG, t: "Đồng ý Admin từ chối thùng", k: "tu_choi", e: "phieu_gui", den: "=tu", ghi: /^✔ Kho đồng ý từ chối/ },
  { v: "kho", l: L_THUNG, t: "Không đồng ý Admin từ chối thùng", k: "duyet", e: "phieu_gui", den: "=tu", ghi: /^✖ Kho không đồng ý từ chối/ },
  { v: "kho", l: L_TRA, t: "Gửi hàng trả", k: "duyet", gd: "tra_da_duyet_ke_toan", e: "phieu_tra", tu: "da_duyet_ke_toan", den: "da_gui" },
  { v: "kho", l: L_TRA, t: "Kết thúc, không gửi hàng", k: "duyet", gd: "tra_da_duyet_ke_toan", e: "phieu_tra", tu: "da_duyet_ke_toan", den: "ket_thuc_khong_gui" },
  { v: "kho", l: L_TRA, t: "Đẩy ngược phiếu về Admin", k: "tu_choi", gd: "tra_da_duyet_ke_toan", e: "phieu_tra", tu: "da_duyet_ke_toan", den: "nhap", ghi: /^Kho đẩy ngược/i },
  { v: "kho", l: L_TRA, t: "In phiếu", k: "khac", e: "phieu_tra", den: "=tu", ghi: /^Kho đã in phiếu/i },
  { v: "kho", l: L_TRA, t: "Huỷ gửi (về chờ Kho gửi)", k: "khac", e: "phieu_tra", tu: "da_gui", den: "da_duyet_ke_toan" },
  { v: "kho", l: L_TRA, t: "Xác nhận thay KTV đã nhận", k: "khac", e: "phieu_tra", tu: "da_gui", den: "ktv_da_nhan", ghi: /^Kho xác nhận thay/i },
  { v: "kho", l: L_TRA, t: "Đánh giá khiếu nại: gửi thành công", k: "duyet", gd: "tra_khieu_nai_van_chuyen", e: "phieu_tra", tu: "khieu_nai_van_chuyen", den: "ktv_da_nhan" },
  { v: "kho", l: L_TRA, t: "Đánh giá khiếu nại: thất lạc", k: "tu_choi", gd: "tra_khieu_nai_van_chuyen", e: "phieu_tra", tu: "khieu_nai_van_chuyen", den: "gui_that_bai" },

  // ---------------- Admin BH ----------------
  { v: "admin", l: L_THUNG, t: "Tiếp nhận nội bộ", k: "duyet", gd: "thung_cho_admin_nhan", e: "phieu_gui", den: "=tu", ghi: /^Admin bảo hành xác nhận tiếp nhận nội bộ/i },
  { v: "admin", l: L_THUNG, t: "Từ chối tiếp nhận thùng", k: "tu_choi", gd: "thung_cho_admin_nhan", e: "phieu_gui", den: "=tu", ghi: /Admin BH từ chối tiếp nhận thùng/i },
  { v: "admin", l: L_DON, t: "Xác nhận SL thực nhận", k: "duyet", gd: "cho_xac_nhan_so_luong", e: "phieu_sc", tu: "cho_xac_nhan_so_luong", den: "da_tach", khongGhi: /tự xác nhận/i },
  { v: "admin", l: L_DON, t: "Yêu cầu KTV bổ sung", k: "tu_choi", gd: "cho_phan_loai", e: "phieu_sc_ct", tu: "cho_phan_loai", den: "cho_bo_sung_tt" },
  { v: "admin", l: L_DON, t: "Từ chối / huỷ bảo hành", k: "tu_choi", gd: "cho_phan_loai", e: "phieu_sc_ct", tu: "cho_phan_loai", den: "ket_thuc_tu_choi", khongGhi: /^Báo lệch SL/ },
  { v: "admin", l: L_DON, t: "Phân loại & chọn hướng xử lý", k: "duyet", gd: "cho_phan_loai", e: "phieu_sc_ct", tu: "cho_phan_loai", khongGhi: /lùi lại đơn|^Báo lệch SL/i }, // TDH-048: bao lech SL (Kho / Admin) la dinh chinh so luong, khong phai phan loai / tu choi
  { v: "admin", l: L_DON, t: "Từ chối / huỷ bảo hành", k: "tu_choi", gd: "admin_can_xem_lai", e: "phieu_sc_ct", tu: "admin_can_xem_lai", den: "ket_thuc_tu_choi" },
  { v: "admin", l: L_DON, t: "Phân loại lại (NV trả về)", k: "duyet", gd: "admin_can_xem_lai", e: "phieu_sc_ct", tu: "admin_can_xem_lai", khongGhi: /lùi lại đơn/i },
  { v: "admin", l: L_DON, t: "Yêu cầu NV làm lại", k: "tu_choi", gd: "cho_admin_xac_nhan", e: "phieu_sc_ct", tu: "cho_admin_xac_nhan", den: "cho_chan_doan", ghi: /yêu cầu làm lại/i },
  { v: "admin", l: L_DON, t: "Xác nhận hoàn tất", k: "duyet", gd: "cho_admin_xac_nhan", e: "phieu_sc_ct", tu: "cho_admin_xac_nhan", den: "san_sang_gom_phieu_tra", khongGhi: /^(Tự hoàn tất|Đã bàn giao máy)/i },
  { v: "admin", l: L_DON, t: "Lùi lại đơn", k: "khac", e: "phieu_sc_ct", ghi: /^Admin BH lùi lại đơn/i },
  { v: "admin", l: L_TRA, t: "Lập phiếu trả", k: "duyet", e: "phieu_tra", tu: null, den: "nhap" },
  { v: "admin", l: L_TRA, t: "Gửi Kế toán duyệt", k: "duyet", gd: "tra_nhap", e: "phieu_tra", tu: "nhap", den: "cho_ke_toan_duyet" },
  { v: "admin", l: L_TRA, t: "Huỷ gửi Kế toán duyệt", k: "khac", e: "phieu_tra", tu: "cho_ke_toan_duyet", den: "nhap", ghi: /^Huỷ gửi duyệt/i },
  { v: "admin", l: L_LK, t: "Đồng ý cấp linh kiện", k: "duyet", e: "phieu_sc_ct", den: "=tu", ghi: /^Admin BH đồng ý cấp linh kiện/i },
  { v: "admin", l: L_LK, t: "Từ chối đề xuất LK", k: "tu_choi", e: "phieu_sc_ct", den: "=tu", ghi: /^Admin BH từ chối đề xuất/i },
  { v: "tra_xac", l: L_XAC, t: "Tạo thùng trả xác", k: "khac", e: "thung_xac", tu: null, den: "nhap" },
  { v: "tra_xac", l: L_XAC, t: "Gửi Kế toán duyệt thùng xác", k: "duyet", e: "thung_xac", tu: "nhap", den: "cho_ke_toan" },
  { v: "tra_xac", l: L_XAC, t: "Huỷ gửi Kế toán", k: "khac", e: "thung_xac", tu: "cho_ke_toan", den: "nhap", ghi: /^Huỷ gửi/i },

  // ---------------- NV sua chua ----------------
  { v: "nv", l: L_DON, t: "Nộp kết quả hộ NV", k: "duyet", gd: "cho_chan_doan", e: "phieu_sc_ct", tu: "cho_chan_doan", den: "cho_admin_xac_nhan", ghi: /nộp kết quả hộ NV/i },
  { v: "nv", l: L_DON, t: "Nộp kết quả sửa chữa", k: "duyet", gd: "cho_chan_doan", e: "phieu_sc_ct", tu: "cho_chan_doan", den: "cho_admin_xac_nhan", ghi: /^NV nộp kết quả/i },
  { v: "nv", l: L_LK, t: "Đề xuất cấp linh kiện", k: "khac", e: "phieu_sc_ct", den: "=tu", ghi: /(NV tạo|tạo hộ NV).*cấp linh kiện/i },

  // ---------------- KTV / CTV / Tram ----------------
  { v: "ktv", l: L_THUNG, t: "Tạo thùng", k: "khac", e: "phieu_gui", tu: null, den: "nhap" },
  { v: "ktv", l: L_THUNG, t: "Gửi thùng (xác nhận gửi xe)", k: "duyet", gd: "thung_nhap", e: "phieu_gui", tu: "nhap", den: "da_gui", ghi: /^Xác nhận đã gửi xe/i },
  { v: "ktv", l: L_THUNG, t: "Đồng ý bị từ chối thùng", k: "tu_choi", e: "phieu_gui", ghi: /^✔ KTV đồng ý/ },
  { v: "ktv", l: L_THUNG, t: "Không đồng ý bị từ chối thùng", k: "duyet", e: "phieu_gui", ghi: /^✖ KTV không đồng ý/ },
  { v: "ktv", l: L_DON, t: "Bổ sung thông tin", k: "duyet", gd: "cho_bo_sung_tt", e: "phieu_sc_ct", tu: "cho_bo_sung_tt", den: "cho_phan_loai" },
  { v: "ktv", l: L_TRA, t: "Xác nhận đã nhận hàng trả", k: "duyet", gd: "tra_da_gui", e: "phieu_tra", tu: "da_gui", den: "ktv_da_nhan", ghi: /^KTV xác nhận/i },
  { v: "ktv", l: L_TRA, t: "Báo không nhận được hàng", k: "tu_choi", gd: "tra_da_gui", e: "phieu_tra", tu: "da_gui", den: "khieu_nai_van_chuyen" },
];

export const VAI_NS_LABEL: Record<VaiNs, string> = {
  ketoan: "Kế toán",
  kho: "Kho",
  admin: "Admin BH",
  nv: "NV sửa chữa",
  ktv: "KTV / CTV / Trạm",
  tra_xac: "Gom thùng trả xác",
};
const XAC_SLA = 16; // gio lam viec (lib/canhBao.ts: thung xac cho KT 16h)

function khop(r: Luat, e: string, tu: string | null, den: string | null, ghi: string): boolean {
  if (r.e !== e) return false;
  if (r.tu !== undefined && r.tu !== tu) return false;
  if (r.den === "=tu") {
    if (tu !== den) return false;
  } else if (r.den !== undefined && r.den !== den) return false;
  else if (r.den === undefined && r.tu !== undefined && tu === den) return false; // luat theo buoc: phai doi trang thai
  if (r.ghi && !r.ghi.test(ghi)) return false;
  if (r.khongGhi && r.khongGhi.test(ghi)) return false;
  return true;
}
export function phanLoai(e: string, tu: string | null, den: string | null, ghi: string): Luat | null {
  for (const r of DANH_MUC) if (khop(r, e, tu, den, ghi)) return r;
  return null;
}

interface LogRow {
  e: string;
  id: string;
  tu: string | null;
  den: string | null;
  n: string;
  luc: string;
  ghi: string;
  vao: string | null;
  m: string | null;
}

export async function tinhNangSuat(db: D1Database, thang: string): Promise<BaoCaoNs | null> {
  const r = thangRange(thang);
  if (!r) return null;
  const now = nowVN();
  if (now < r.tu) return null;
  const den = now < r.den ? now : r.den;
  const ch = await cauHinhBuoc(db); // dat khung gio lam viec cho gioSlaBetween

  // Luc "vao trang thai cu" = dong nhat ky gan nhat (truoc dong nay) chuyen SANG trang thai do; khong co -> luc tao doi tuong.
  const VAO = `COALESCE((SELECT MAX(l2.thoi_gian) FROM logs_bh l2 WHERE l2.entity_type = l.entity_type AND l2.entity_id = l.entity_id AND l2.id < l.id
      AND l2.den_trang_thai = l.tu_trang_thai AND (l2.tu_trang_thai IS NULL OR l2.tu_trang_thai <> l2.den_trang_thai)),
    CASE l.entity_type WHEN 'phieu_gui' THEN (SELECT created_at FROM phieu_gui_bh WHERE id = l.entity_id) WHEN 'phieu_tra' THEN (SELECT created_at FROM phieu_tra_bh WHERE id = l.entity_id)
      WHEN 'phieu_sc' THEN (SELECT created_at FROM phieu_sua_chua_bh WHERE id = l.entity_id) ELSE (SELECT created_at FROM phieu_sua_chua_bh_ct WHERE id = l.entity_id) END)`;
  const MIEN = `CASE l.entity_type WHEN 'phieu_gui' THEN (SELECT mien FROM phieu_gui_bh WHERE id = l.entity_id) WHEN 'phieu_tra' THEN (SELECT mien FROM phieu_tra_bh WHERE id = l.entity_id)
      WHEN 'phieu_sc' THEN (SELECT mien FROM phieu_sua_chua_bh WHERE id = l.entity_id) ELSE (SELECT p.mien FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE u.id = l.entity_id) END`;
  const [logs, xac, gts] = await Promise.all([
    db
      .prepare(
        `SELECT l.entity_type AS e, l.entity_id AS id, l.tu_trang_thai AS tu, l.den_trang_thai AS den, l.nguoi_thuc_hien AS n, l.thoi_gian AS luc,
           substr(COALESCE(l.ghi_chu, ''), 1, 160) AS ghi, CASE WHEN l.tu_trang_thai IS NULL THEN NULL ELSE ${VAO} END AS vao, ${MIEN} AS m
         FROM logs_bh l WHERE l.thoi_gian >= ? AND l.thoi_gian < ? AND l.nguoi_thuc_hien NOT IN ('Hệ thống', '', ?)
           AND substr(COALESCE(l.ghi_chu, ''), 1, 2) <> '📝' ORDER BY l.id`,
      )
      .bind(r.tu, den, NGUOI_MAY) // TDH-048: viec may lam khong dem; moc "vao" cua buoc sau van doc ca dong nhat ky cua may
      .all<LogRow>(),
    db
      .prepare(
        `SELECT 'thung_xac' AS e, l.thung_id AS id, l.tu_trang_thai AS tu, l.den_trang_thai AS den, COALESCE(l.nguoi_thuc_hien, '') AS n, l.thoi_gian AS luc,
           substr(COALESCE(l.ghi_chu, ''), 1, 160) AS ghi,
           CASE WHEN l.tu_trang_thai IS NULL THEN NULL ELSE COALESCE((SELECT MAX(l2.thoi_gian) FROM thung_xac_log_bh l2 WHERE l2.thung_id = l.thung_id AND l2.id < l.id
             AND l2.den_trang_thai = l.tu_trang_thai AND (l2.tu_trang_thai IS NULL OR l2.tu_trang_thai <> l2.den_trang_thai)), t.created_at) END AS vao, t.mien AS m
         FROM thung_xac_log_bh l LEFT JOIN thung_xac_bh t ON t.id = l.thung_id WHERE l.thoi_gian >= ? AND l.thoi_gian < ? ORDER BY l.id`,
      )
      .bind(r.tu, den)
      .all<LogRow>(),
    // Giai trinh: chi can cac lan ghi tu ~4 thang truoc dau thang (buoc dai nhat van nam trong khoang nay).
    db
      .prepare("SELECT entity_type AS e, entity_id AS id, giai_doan AS gd, luc FROM giai_trinh_bh WHERE luc >= datetime(?, '-120 days')")
      .bind(r.tu)
      .all<{ e: string; id: string; gd: string; luc: string }>(),
  ]);
  const gtMap = new Map<string, string[]>();
  for (const g of gts.results ?? []) {
    const k = `${g.e}|${g.id}|${g.gd}`;
    (gtMap.get(k) ?? gtMap.set(k, []).get(k)!).push(g.luc);
  }
  // Doi tuong giai trinh cua 1 dong nhat ky = doi tuong cua chinh dong do (cung kieu GT_TYPE / GT_ID cua lib/giaiTrinh.ts).
  const coGt = (e: string, id: string, gd: string, tu: string | null) => (gtMap.get(`${e}|${id}|${gd}`) ?? []).some((l) => !tu || l >= tu);

  const rows: DongNs[] = [];
  for (const x of [...(logs.results ?? []), ...(xac.results ?? [])]) {
    const luat = phanLoai(x.e, x.tu, x.den, x.ghi || "");
    if (!luat) continue;
    const v = typeof luat.v === "function" ? luat.v(x.ghi || "") : luat.v;
    let gio: number | null = null;
    let sla: number | null = null;
    let kq: DongNs["kq"] = null;
    let gt: 0 | 1 = 0;
    const gd = luat.gd ?? null;
    if (gd && x.vao) {
      const a = parseVn(x.vao);
      const b = parseVn(x.luc);
      if (!Number.isNaN(a) && !Number.isNaN(b)) {
        if (gd === "xac_cho_ke_toan") {
          sla = XAC_SLA;
          gio = gioLamViecBetween(a, Math.max(a, b));
        } else if (x.luc >= SLA_LV_TU) {
          // thao tac tu 12/2026 -> gio lam viec + SLA buoc (cung luat BC KPIs thang tu 12/2026), ke ca buoc bat dau tu thang truoc
          sla = ch.sla[gd] ?? null;
          gio = gioSlaBetween(a, b);
        } else {
          sla = 24; // luat cu: 24 gio lien tuc, bo Chu nhat
          gio = b <= a ? 0 : slaHoursBetween(a, b);
        }
        if (sla != null) {
          gio = Math.round(gio * 10) / 10;
          kq = gio <= sla ? "dat" : "qua";
          if (kq === "qua" && gd !== "xac_cho_ke_toan" && coGt(x.e, x.id, gd, x.vao)) gt = 1;
        }
      }
    }
    rows.push({ v, l: luat.l, t: luat.t, k: luat.k, n: x.n, m: x.m, e: x.e, id: x.id, gd, tu: gd ? x.vao : null, luc: x.luc, gio, sla, kq, gt });
  }
  rows.sort((a, b) => (a.luc < b.luc ? -1 : a.luc > b.luc ? 1 : 0));
  const buoc: Record<string, string> = Object.fromEntries(BUOC.map((b) => [b.gd, `${b.so}. ${b.ten}`]));
  buoc.xac_cho_ke_toan = "Thùng trả xác chờ Kế toán duyệt";
  const daCo = new Set<string>();
  const danh_muc: BaoCaoNs["danh_muc"] = [];
  for (const x of DANH_MUC) {
    const v = typeof x.v === "function" ? x.v("") : x.v;
    const k = `${v}|${x.l}|${x.t}`;
    if (daCo.has(k)) continue;
    daCo.add(k);
    danh_muc.push({ v, l: x.l, t: x.t, k: x.k, gd: x.gd ?? null });
  }
  return { thang, tu: r.tu, den, tinh_luc: now, sla: { ...ch.sla, xac_cho_ke_toan: XAC_SLA }, buoc, danh_muc, rows };
}
