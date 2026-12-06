import { CanGiaiTrinh, ViecTheoBuoc } from "./shared/QuanTriBuoc";
import { useState } from "react";
import { useRoute } from "../router/Router";
import { useIsMobile } from "../hooks/useIsMobile";
import { useWorkload, type WorkloadCounts } from "../hooks/useWorkload";
import { routesForUser } from "../layout/routes";
import { Card, StatCard } from "../ui/primitives";
import type { AppUser } from "../lib/types";
import { CanhBaoTonDon } from "./shared/CanhBaoTonDon";
import { QuanLyTongQuanScreen } from "./quanly/TongQuan";

// Trang chu - "Viec cua toi" (chi hien muc co viec, tone coral, port dung MyWorkloadStrip) + luoi
// StatCard day du moi hang doi theo dung vai tro dang dang nhap (ke ca muc =0, lam mo - nguyen tac
// "mute khi = 0" da chot xuyen suot du an, tranh bao dong gia khi quet nhanh nhieu the).

const LABELS: Record<keyof WorkloadCounts, string> = {
  ktv_phieu_nhap: "Phiếu gửi còn nháp",
  ktv_odoo_cho_gui: "Đơn Odoo chờ gửi sửa",
  ktv_cho_bo_sung: "Đơn cần bổ sung thông tin",
  ktv_nhan_hang: "Hàng trả chờ xác nhận nhận",
  kho_cho_tiep_nhan: "Thùng chờ tiếp nhận",
  kho_cho_dong_goi: "Phiếu trả chờ đóng gói/gửi",
  kho_cho_ban_giao: "Thùng chờ bàn giao Admin BH",
  kho_khieu_nai: "Khiếu nại không nhận được hàng",
  kho_thung_tu_choi: "Thùng Admin từ chối — Kho phản hồi",
  ktv_kho_tu_choi: "⛔ Kho từ chối thùng — chưa nhận được hàng",
  ktv_thung_tu_choi: "Thùng bị từ chối — chờ bạn phản hồi",
  kho_cho_in: "Phiếu trả chờ Kho in phiếu",
  kho_da_in: "Đã in phiếu, chờ Kho gửi",
  kho_lk_cho_in: "Cấp linh kiện: chờ Kho in phiếu",
  kho_lk_da_in: "Cấp linh kiện: đã in, chờ Kho xuất",
  admin_cho_tiep_nhan_noi_bo: "Thùng chờ tiếp nhận nội bộ",
  admin_cho_xac_nhan_sl: "Đơn cha chờ xác nhận SL",
  admin_cho_phan_loai: "Đơn vị chờ xử lý",
  admin_cho_xac_nhan_hoan_tat: "Chờ xác nhận hoàn tất",
  admin_san_sang_gom: "Đơn vị sẵn sàng gộp phiếu trả",
  admin_de_xuat_cho_cap: "Đề xuất linh kiện chờ cấp",
  admin_xn_tieu_hao: "Linh kiện chờ xác nhận tiêu hao",
  admin_hang_ve_cho_dx: "Thiếu hàng ĐÃ VỀ: chưa đề xuất linh kiện",
  admin_thieu_hang_da_ve: "Thiếu hàng: đã có kết quả từ Kho",
  admin_phieu_tra_tu_choi: "Phiếu trả Kế toán trả lại",
  nv_cho_chan_doan: "Việc chờ chẩn đoán",
  nv_hang_ve_cho_dx: "Hàng đã về: đề xuất linh kiện để sửa",
  ketoan_cho_duyet: "Phiếu trả chờ duyệt",
  ketoan_de_xuat_lk: "Cấp linh kiện chờ KT xác nhận",
  admin_xac_cho_gom: "Xác chờ gom thùng trả",
  admin_thung_xac_nhap: "Thùng trả xác nháp",
  admin_thung_xac_tra_lai: "Thùng trả xác KT trả lại",
  admin_thung_xac_chua_eo: "Thùng trả xác chưa có mã EO",
  admin_thung_xac_cho_kt: "Thùng trả xác đang chờ KT duyệt", // khong co HASH_OF -> khong len Trang chu (chi so tren tab)
  ketoan_thung_xac: "Thùng trả xác chờ KT duyệt",
};

const HASH_OF: Partial<Record<keyof WorkloadCounts, string>> = {
  ktv_phieu_nhap: "/ktv/tao-phieu",
  ktv_odoo_cho_gui: "/ktv/tao-phieu",
  ktv_cho_bo_sung: "/ktv/tra-cuu",
  ktv_nhan_hang: "/ktv/nhan-hang",
  kho_cho_tiep_nhan: "/thung?tab=dang_gui",
  kho_cho_in: "/phieu-tra?tab=cho_in",
  kho_da_in: "/phieu-tra?tab=da_in",
  kho_lk_cho_in: "/admin/de-xuat?tab=cho_kho_in",
  kho_lk_da_in: "/admin/de-xuat?tab=kho_da_in",
  kho_cho_ban_giao: "/thung?tab=cho_admin",
  kho_khieu_nai: "/phieu-tra?tab=khieu_nai",
  kho_thung_tu_choi: "/thung?tab=tu_choi",
  ktv_kho_tu_choi: "/home",
  ktv_thung_tu_choi: "/home",
  admin_cho_tiep_nhan_noi_bo: "/thung?tab=cho_admin",
  admin_cho_xac_nhan_sl: "/don?tab=xu_ly",
  admin_cho_phan_loai: "/don?tab=xu_ly",
  admin_cho_xac_nhan_hoan_tat: "/don?tab=hoan_tat",
  admin_san_sang_gom: "/phieu-tra?tab=cho_tao",
  admin_de_xuat_cho_cap: "/admin/de-xuat",
  admin_xn_tieu_hao: "/admin/de-xuat?tab=cho_xn",
  admin_hang_ve_cho_dx: "/don?tab=thieu_hang",
  admin_thieu_hang_da_ve: "/don?tab=thieu_hang",
  admin_phieu_tra_tu_choi: "/phieu-tra?tab=tu_choi_kt",
  nv_cho_chan_doan: "/don?tab=nv",
  nv_hang_ve_cho_dx: "/don?tab=nv",
  ketoan_cho_duyet: "/phieu-tra?tab=cho_kt",
  ketoan_de_xuat_lk: "/phieu-tra?tab=cap_lk",
  admin_xac_cho_gom: "/tra-xac?tab=cho_gom",
  admin_thung_xac_nhap: "/tra-xac?tab=nhap",
  admin_thung_xac_tra_lai: "/tra-xac?tab=nhap",
  admin_thung_xac_chua_eo: "/tra-xac?tab=nhap",
  ketoan_thung_xac: "/tra-xac?tab=cho_kt",
};

const ICON_OF: Record<keyof WorkloadCounts, string> = {
  ktv_phieu_nhap: "📦",
  ktv_odoo_cho_gui: "🧾",
  ktv_cho_bo_sung: "✍️",
  ktv_nhan_hang: "📬",
  kho_cho_tiep_nhan: "📥",
  kho_cho_dong_goi: "📤",
  kho_cho_ban_giao: "🤝",
  kho_khieu_nai: "⚠️",
  kho_thung_tu_choi: "⛔",
  ktv_kho_tu_choi: "⛔",
  ktv_thung_tu_choi: "⛔",
  kho_cho_in: "🖨️",
  kho_da_in: "📦",
  kho_lk_cho_in: "🔩",
  kho_lk_da_in: "🔩",
  admin_cho_tiep_nhan_noi_bo: "🚚",
  admin_cho_xac_nhan_sl: "🔢",
  admin_cho_phan_loai: "🗂️",
  admin_cho_xac_nhan_hoan_tat: "✔️",
  admin_san_sang_gom: "↩️",
  admin_de_xuat_cho_cap: "🔩",
  admin_xn_tieu_hao: "🧾",
  admin_hang_ve_cho_dx: "✅",
  admin_thieu_hang_da_ve: "📦",
  admin_phieu_tra_tu_choi: "↩️",
  nv_cho_chan_doan: "🔧",
  nv_hang_ve_cho_dx: "✅",
  ketoan_cho_duyet: "💰",
  ketoan_de_xuat_lk: "🔩",
  admin_xac_cho_gom: "♻️",
  admin_thung_xac_nhap: "📦",
  admin_thung_xac_tra_lai: "↩️",
  admin_thung_xac_chua_eo: "🏷️",
  admin_thung_xac_cho_kt: "⏳",
  ketoan_thung_xac: "♻️",
};

// Tone KPI theo nhom nghiep vu (DESIGN_SYSTEM.md §2.5): viec dang CHO minh xu ly = amber, viec cua
// nguoi khac/tham khao = blue, sap xong/san sang = brand. So 0 tu chuyen slate (mo).
const TONE_OF: Record<keyof WorkloadCounts, "amber" | "blue" | "brand" | "red"> = {
  ktv_phieu_nhap: "amber",
  ktv_odoo_cho_gui: "red",
  ktv_cho_bo_sung: "red",
  ktv_nhan_hang: "brand",
  kho_cho_tiep_nhan: "amber",
  kho_cho_dong_goi: "amber",
  kho_cho_ban_giao: "blue",
  kho_khieu_nai: "red",
  kho_thung_tu_choi: "red",
  ktv_kho_tu_choi: "red",
  ktv_thung_tu_choi: "red",
  kho_cho_in: "amber",
  kho_da_in: "amber",
  kho_lk_cho_in: "amber",
  kho_lk_da_in: "amber",
  admin_cho_tiep_nhan_noi_bo: "blue",
  admin_cho_xac_nhan_sl: "blue",
  admin_cho_phan_loai: "amber",
  admin_cho_xac_nhan_hoan_tat: "amber",
  admin_san_sang_gom: "brand",
  admin_de_xuat_cho_cap: "amber",
  admin_xn_tieu_hao: "red",
  admin_hang_ve_cho_dx: "brand",
  admin_thieu_hang_da_ve: "brand",
  admin_phieu_tra_tu_choi: "red",
  nv_cho_chan_doan: "amber",
  nv_hang_ve_cho_dx: "brand",
  ketoan_cho_duyet: "amber",
  ketoan_de_xuat_lk: "amber",
  admin_xac_cho_gom: "blue",
  admin_thung_xac_nhap: "blue",
  admin_thung_xac_tra_lai: "red",
  admin_thung_xac_chua_eo: "red",
  admin_thung_xac_cho_kt: "blue",
  ketoan_thung_xac: "amber",
};

function todayLabel() {
  return new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
}

export function HomeScreen({ user }: { user: AppUser }) {
  const { counts, loading } = useWorkload();
  const { nav } = useRoute();
  const routeHashes = new Set(routesForUser(user).map((r) => r.hash));
  // "Don Odoo cho gui sua" chi dem don cua chinh KTV that - an voi nguoi "tao ho" (GS/Admin BH/qtri).
  const isRealKtv = user.la_ktv_dvbh || user.la_ve_tinh;
  const relevantKeys = (Object.keys(LABELS) as (keyof WorkloadCounts)[]).filter((k) => HASH_OF[k] && routeHashes.has(HASH_OF[k]!.split("?")[0]) && (k !== "ktv_odoo_cho_gui" || isRealKtv));
  const myWork = relevantKeys.filter((k) => counts[k] > 0).sort((a, b) => counts[b] - counts[a]);
  const total = myWork.reduce((s, k) => s + counts[k], 0);
  // DESIGN_SYSTEM.md §8.4: danh sach dai tren mobile chi hien vai muc dau + "Xem them".
  const isMobile = useIsMobile();
  const [showAll, setShowAll] = useState(false);
  const MOBILE_LIMIT = 4;
  const pills = isMobile && !showAll ? myWork.slice(0, MOBILE_LIMIT) : myWork;

  return (
    <>
      {/* Hero (DESIGN_SYSTEM.md §4) - "Viec cua toi" noi bat nhat trang, chi hien muc co viec. */}
      <section className="rounded-2xl bg-white shadow-card p-4 md:px-5 md:py-3.5">
        {/* v1.206 giao dien Apple: the trang (khong nen gradient), viec cua toi = vien thuoc xam + so do. */}
        <p className="text-[12.5px] text-[var(--ink-soft)] capitalize">{todayLabel()}</p>
        <h2 className="mt-0.5 text-[22px] md:text-[20px] font-bold tracking-[-0.022em] text-[var(--ink)]">
          {loading ? "Đang tải việc của bạn…" : total > 0 ? `🔥 Bạn có ${total} việc cần làm` : "✨ Không có việc nào đang chờ bạn"}
        </h2>
        {!loading && myWork.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {pills.map((k) => (
              <button
                key={k}
                onClick={() => nav(HASH_OF[k]!)}
                className="focus-ring inline-flex items-center gap-2 rounded-full bg-black/[.05] hover:bg-black/[.08] active:scale-[.97] px-3.5 py-2 md:px-3 md:py-1 text-sm md:text-[13px] font-medium text-[var(--ink)] transition"
              >
                <span>{ICON_OF[k]}</span>
                {LABELS[k]}
                <span className="rounded-full bg-[var(--red-500)] text-white min-w-[20px] h-[20px] px-1.5 flex items-center justify-center text-[11px] font-bold tabular-nums">{counts[k]}</span>
              </button>
            ))}
            {isMobile && myWork.length > MOBILE_LIMIT && (
              <button onClick={() => setShowAll((v) => !v)} className="focus-ring rounded-full px-3.5 py-2 text-sm font-semibold text-[var(--accent-ink)]">
                {showAll ? "Thu gọn" : `Xem thêm ${myWork.length - MOBILE_LIMIT} mục`}
              </button>
            )}
          </div>
        )}
      </section>

      {/* 15/11/2026 (doi tac): quan tri theo buoc - viec can giai trinh + so don dang dung tung buoc. */}
      <CanGiaiTrinh user={user} compact />
      <ViecTheoBuoc user={user} />

      {/* 12/10/2026: canh bao don ton + thoi gian xu ly TB theo vai tro. */}
      <CanhBaoTonDon canTinhLai={user.la_admin_bh || user.la_qtri} />

      {/* 31/10/2026: gop man "Tổng quan hệ thống" vao Trang chu (vai tro theo doi + Admin). */}
      {(user.la_giam_sat || user.la_view || user.la_admin_bh || user.la_qtri) && <QuanLyTongQuanScreen hideCanhBao />}

      {/* Dien thoai: hero da liet ke du viec dang cho -> an luoi KPI (lap thong tin, dai 1,5 man hinh). */}
      <div className="hidden md:block">
      <Card className="p-3" title="Tổng quan hàng đợi">
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2.5">
          {relevantKeys.map((k) =>
            loading ? (
              <div key={k} className="h-[96px] rounded-[14px] bg-[var(--surface-2)] animate-pulse" />
            ) : (
              <StatCard key={k} label={LABELS[k]} value={counts[k]} tone={TONE_OF[k]} icon={ICON_OF[k]} onClick={() => nav(HASH_OF[k]!)} />
            ),
          )}
        </div>
      </Card>
      </div>
    </>
  );
}
