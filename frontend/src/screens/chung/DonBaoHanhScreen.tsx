import { TabScreen, type TabDef } from "../../ui/TabScreen";
import { QuanLyTraCuuScreen, type BangDonPreset } from "../quanly/TraCuu";
import { ThungChoNhanLink } from "../adminbh/ThungNoiBo";
import { ThieuHangListScreen } from "../adminbh/ThieuHangList";
import type { AppUser } from "../../lib/types";

// 31/10/2026 - MAN CHUNG "Đơn bảo hành" (#/don) thay 5 man cu: Admin "Xử lý đơn bảo hành", "KTV đang sửa",
// "Xác nhận hoàn tất", NV "Chẩn đoán sửa chữa", Giám sát / View "Tra cứu mọi đơn". Tab theo giai doan;
// UI chi tiet don + cac nut xu ly (PhanLoai, FAST, Chan doan, Hoan tat...) da dung chung tu truoc va tu doi
// theo vai tro + trang thai. Quyen du lieu van loc o backend (NV chi thay don duoc giao...).

const admin = (u: AppUser) => u.la_admin_bh || u.la_qtri;
const theoDoi = (u: AppUser) => admin(u) || u.la_giam_sat || u.la_view;

// v1.226 (12/12/2026 - "giao diện quản lý đơn hàng tận dụng chung 1 giao diện quản lý" -> chot "Gộp 1 bảng chung"): moi tab don = CUNG
// 1 bang (QuanLyTraCuuScreen) loc san theo buoc; nut thao tac + chon hang loat tu doi theo buoc cua dong (shared/DonThaoTac.tsx).
// Rieng "Thiếu hàng" (phieu thieu linh kien, khong phai don) giu man rieng. Man cu PhanLoai / DangSua / XacNhan / nv/ViecCuaToi khong con dung o day.
const P_XU_LY: BangDonPreset = {
  gd: ["cho_xac_nhan_so_luong", "cho_phan_loai", "admin_can_xem_lai", "cho_bo_sung_tt"],
  nhanBuoc: { cho_xac_nhan_so_luong: "Xác nhận SL", cho_phan_loai: "Chờ phân loại", admin_can_xem_lai: "Cần xem lại", cho_bo_sung_tt: "Chờ KTV bổ sung" },
  tieuDe: "🗂️ Chờ phân loại — xác nhận số lượng, phân loại, xử lý nhanh",
  viewKey: "don_view_xu_ly",
  moTa: "Tick chọn đơn để xác nhận SL / phân loại hàng loạt · bấm 1 dòng để xem chi tiết",
  taoDon: true,
};
const P_DANG_SUA: BangDonPreset = { gd: ["cho_chan_doan"], tieuDe: "🔧 Đang sửa (NV) — đơn chờ NV sửa chữa", viewKey: "don_view_dang_sua", moTa: "Theo dõi NV sửa chữa · bấm 1 dòng để đề xuất linh kiện hộ" };
const P_HOAN_TAT: BangDonPreset = { gd: ["cho_admin_xac_nhan"], tieuDe: "✔️ Chờ xác nhận hoàn tất — duyệt kết quả NV sửa chữa", viewKey: "don_view_hoan_tat", moTa: "Tick chọn nhiều đơn để xác nhận hoàn tất 1 lần · bấm 1 dòng để xem / yêu cầu làm lại" };
const P_NV: BangDonPreset = { gd: ["cho_chan_doan"], tieuDe: "🔧 Việc sửa của tôi — nộp kết quả sửa chữa", viewKey: "don_view_nv", them: "cua_nv=1" };

export function DonBaoHanhScreen({ user }: { user: AppUser }) {
  const tabs: TabDef[] = [
    {
      key: "xu_ly", buoc: ["cho_xac_nhan_so_luong","cho_phan_loai","admin_can_xem_lai","cho_bo_sung_tt"],
      label: "Chờ phân loại",
      show: admin,
      countKeys: ["admin_cho_xac_nhan_sl", "admin_cho_phan_loai"],
      hint: "Xác nhận số lượng, phân loại, xử lý nhanh",
      render: () => (
        <div className="space-y-3">
          <ThungChoNhanLink />
          <QuanLyTraCuuScreen key="xu_ly" user={user} preset={P_XU_LY} />
        </div>
      ),
    },
    { key: "nv", buoc: ["cho_chan_doan"], label: "Việc sửa của tôi", show: (u) => u.la_nv_sua_chua, countKeys: ["nv_cho_chan_doan", "nv_hang_ve_cho_dx"], hint: "Đơn được giao cho bạn — nộp kết quả sửa chữa", render: () => <QuanLyTraCuuScreen key="nv" user={user} preset={P_NV} /> },
    { key: "dang_sua", buoc: ["cho_chan_doan"], label: "Đang sửa (NV)", show: admin, hint: "Đơn đang chờ NV sửa chữa — theo dõi, đề xuất linh kiện hộ", render: () => <QuanLyTraCuuScreen key="dang_sua" user={user} preset={P_DANG_SUA} /> },
    { key: "hoan_tat", buoc: ["cho_admin_xac_nhan"], label: "Chờ xác nhận hoàn tất", show: admin, countKeys: ["admin_cho_xac_nhan_hoan_tat"], hint: "Duyệt kết quả NV sửa chữa", render: () => <QuanLyTraCuuScreen key="hoan_tat" user={user} preset={P_HOAN_TAT} /> },
    {
      key: "thieu_hang",
      label: "📦 Thiếu hàng",
      show: (u) => admin(u) || u.la_nv_sua_chua || u.la_giam_sat || u.la_view,
      countKeys: ["admin_hang_ve_cho_dx", "admin_thieu_hang_da_ve"],
      hint: "Yêu cầu thiếu linh kiện gửi Kho / Mua hàng — theo dõi hàng đã về",
      render: () => <ThieuHangListScreen user={user} />,
    },
    // v1.224 (12/12/2026): nhanh "Đơn tôi đang xử lý" - moi don dang dung o buoc cua Admin BH (3 tiep nhan noi bo, 4 xac nhan SL, 5 phan loai,
    // 7 xac nhan hoan tat, 8 lap phieu tra) trong 1 bang, cho lau nhat len dau.
    {
      key: "cua_toi",
      nhanh: true,
      label: "🙋 Đơn tôi đang xử lý",
      show: admin,
      countKeys: ["admin_cho_tiep_nhan_noi_bo", "admin_cho_xac_nhan_sl", "admin_cho_phan_loai", "admin_cho_xac_nhan_hoan_tat", "admin_san_sang_gom"],
      hint: "Mọi đơn đang dừng ở bước của Admin BH (tiếp nhận nội bộ, xác nhận SL, phân loại, xác nhận hoàn tất, lập phiếu trả) — chờ lâu nhất lên đầu",
      render: () => <QuanLyTraCuuScreen key="cua_toi" user={user} cuaToi />,
    },
    { key: "tat_ca", label: "Mọi giai đoạn", show: theoDoi, hint: "Tra cứu mọi đơn, kể cả thùng chưa về Kho", render: () => <QuanLyTraCuuScreen key="tat_ca" user={user} /> },
    // 16/11/2026: 3 tab don da ket thuc - KHONG dem so tren tab (giam tai D1), chi tai khi bam vao, 20 dong / trang.
    { key: "xong_hom_nay", label: "✅ Đơn xong trong ngày", show: theoDoi, hint: "Mọi đơn kết thúc hôm nay: hoàn tất, huỷ, từ chối", render: () => <QuanLyTraCuuScreen key="kt_hom_nay" user={user} ketThuc="hom_nay" /> },
    { key: "da_xong", label: "🏁 Đơn xong", show: theoDoi, hint: "Đơn đã kết thúc: KTV đã nhận, kết thúc không gửi, chuyển kho, thất lạc", render: () => <QuanLyTraCuuScreen key="kt_xong" user={user} ketThuc="xong" /> },
    { key: "huy_tu_choi", label: "🚫 Đơn huỷ / từ chối", show: theoDoi, hint: "Thùng bị huỷ, đơn Admin từ chối / huỷ bảo hành", render: () => <QuanLyTraCuuScreen key="kt_huy" user={user} ketThuc="huy" /> },
  ];
  return <TabScreen user={user} title="🗂️ Đơn bảo hành" tabs={tabs} tabNhanh />;
}
