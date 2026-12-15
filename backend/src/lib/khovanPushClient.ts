import type { Env } from "../types";

// Day thung hang (phieu_gui_bh) sang khovan (he Quan ly hang ve kho) - danh dau "cho xu ly"
// (pending) ben do - de kho biet truoc hang sap ve, nhan dien duoc khi quet ma thay vi tao trung 1
// don thu cong moi. Goi LUC "xac nhan da gui xe" (khong phai luc tao phieu nhap - sua 07/09/2026,
// xem comment o routes/phieuGui.ts): phieu nhap co the bi bo do/tu dong xoa neu KTV chua them don
// nao, day som se tao rac ben khovan va can them 1 API huy rieng - day muon hon vua tranh duoc dieu
// do, vua dung dung y nghia "hang SAP VE THAT".
// Best-effort: loi/khovan down KHONG duoc chan thao tac cua nguoi dung (chi log).
export async function pushBoxToKhovan(
  env: Env,
  orderCode: string,
  senderName: string,
  senderEmail: string,
  note = "Thùng bảo hành - chờ đóng hàng",
): Promise<void> {
  const url = `${env.KHOVAN_PUSH_BASE_URL.replace(/\/$/, "")}/api/v1/inbound/orders`;
  const tt = await thongTinKhovan(env.DB, orderCode).catch(() => null);
  try {
    // Service Binding (khong fetch() thang URL) - cung 1 tai khoan Cloudflare voi
    // khovan, fetch() thang bi chan loi 1042 (chong SSRF) - giong het caseLookupClient.ts.
    const res = await env.KHOVAN_PUSH_SERVICE.fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Api-Key": env.KHOVAN_PUSH_API_KEY },
      body: JSON.stringify({
        order_code: orderCode,
        sender_name: senderName,
        sender_info: { creator_email: senderEmail },
        note,
        // 14/12/2026: khu vực MB / MN + PXK (phiếu trả: mã MISA) + mã sự cố SC… / TSC… của các đơn trong thùng / phiếu.
        mien: tt?.mien ?? undefined,
        export_slip_code: tt?.pxk ?? undefined,
        ma_su_co: tt?.ma_su_co.length ? tt.ma_su_co : undefined,
      }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error("[khovanPush] fetch that bai", res.status, text.slice(0, 200));
    }
  } catch (err) {
    console.error("[khovanPush] exception", err instanceof Error ? err.message : err);
  }
}

// 30/10/2026 ("Admin bh tiếp nhận thì bắn sang kho vận trạng thái admin đã xử lý (kết thúc luôn, kho ko
// cần xử lý nữa)"): bao khovan 1 thung da ket thuc ben nay. Dung API san co cua khovan
// POST /api/v1/inbound/orders/:code/status voi box_status "handed_over" ("Đã bàn giao") + ghi chu -
// khong can sua/deploy khovan. Thung chua tung bao sang khovan (VD Admin tao ho) -> khovan tra 404, bo qua.
// Best-effort: loi khong chan thao tac.
export async function pushBoxDoneToKhovan(env: Env, orderCode: string, note: string): Promise<void> {
  const url = `${env.KHOVAN_PUSH_BASE_URL.replace(/\/$/, "")}/api/v1/inbound/orders/${encodeURIComponent(orderCode)}/status`;
  try {
    const res = await env.KHOVAN_PUSH_SERVICE.fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Api-Key": env.KHOVAN_PUSH_API_KEY },
      body: JSON.stringify({ box_status: "handed_over", note }),
    });
    if (!res.ok && res.status !== 404) {
      const text = await res.text().catch(() => "");
      console.error("[khovanStatus] that bai", res.status, text.slice(0, 200));
    }
  } catch (err) {
    console.error("[khovanStatus] exception", err instanceof Error ? err.message : err);
  }
}

// 14/12/2026 (khovan "Cách B" — chủ hệ thống: app Bảo hành chủ động báo MỌI bước về khovan + khovan rà soát 1 lượt lúc 00:00):
// đọc trạng thái HIỆN TẠI của thùng BH- / phiếu TR- rồi báo khovan (POST .../status). Đọc lại từ DB thay vì truyền trạng thái
// → gọi ở chỗ nào cũng ra đúng, gọi lặp không sao (khovan chỉ ghi khi đổi). Best-effort: lỗi chỉ log, lần báo bị lỡ do khovan
// tự vá lúc rà soát đêm (khovan src/lib/raSoatDem.ts). Đơn khovan chưa biết (404) → bỏ qua. Bảng ánh xạ phải khớp raSoatDem.ts.
type BaoKhovan = {
  box_status: "pending" | "received" | "handed_over" | "cancelled"; buoc?: string; tracking_code?: string; note: string;
  mien?: string; export_slip_code?: string; ma_su_co?: string[];
  /** 15/12/2026 (khovan "Chờ kho in / Kho đã in"): cờ Kho đã in phiếu trả (chỉ gửi khi phiếu đang chờ Kho gửi) */
  da_in?: boolean;
};

// 14/12/2026 (khovan: "các data về có thêm khu vực MB, MN"; "Các đơn trả thì ưu tiên lấy theo PXK và mã sự cố SCxxxx Tscxxxxx"):
// khu vực + PXK + mã sự cố của 1 thùng BH- / phiếu trả TR- để gửi kèm sang khovan.
//   BH-: phieu_gui_bh.mien; mã sự cố = case_id các đơn trong thùng.
//   TR-: phieu_tra_bh.mien (trống → miền đơn bảo hành của các đơn trong phiếu); PXK = ma_misa (chỉ khi dạng PXK…); mã sự cố = case_id các đơn.
export async function thongTinKhovan(db: D1Database, id: string): Promise<{ mien: string | null; pxk: string | null; ma_su_co: string[] }> {
  if (id.startsWith("TR-")) {
    const r = await db.prepare(
      `SELECT COALESCE(t.mien, (SELECT p.mien FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE u.phieu_tra_id = t.id AND p.mien IS NOT NULL LIMIT 1)) AS mien,
              t.ma_misa, (SELECT group_concat(DISTINCT p.case_id) FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE u.phieu_tra_id = t.id) AS cases
         FROM phieu_tra_bh t WHERE t.id = ?`,
    ).bind(id).first<{ mien: string | null; ma_misa: string | null; cases: string | null }>();
    if (!r) return { mien: null, pxk: null, ma_su_co: [] };
    const pxk = /\bPXK\w+/i.exec(r.ma_misa ?? "")?.[0]?.toUpperCase() ?? null;
    return { mien: r.mien, pxk, ma_su_co: tachCase(r.cases) };
  }
  const r = await db.prepare(
    "SELECT g.mien, (SELECT group_concat(DISTINCT p.case_id) FROM phieu_sua_chua_bh p WHERE p.phieu_gui_id = g.id) AS cases FROM phieu_gui_bh g WHERE g.id = ?",
  ).bind(id).first<{ mien: string | null; cases: string | null }>();
  return { mien: r?.mien ?? null, pxk: null, ma_su_co: tachCase(r?.cases ?? null) };
}
export const tachCase = (s: string | null) => [...new Set(String(s ?? "").split(",").map((x) => x.trim().toUpperCase()).filter(Boolean))];

export function dichThungBH(t: { trang_thai: string; admin_tiep_nhan: number | null }): BaoKhovan | null {
  switch (t.trang_thai) {
    case "da_gui": return { box_status: "pending", note: "Thùng đang gửi về Kho" };
    case "da_tiep_nhan": return t.admin_tiep_nhan ? { box_status: "handed_over", note: "Admin BH đã nhận" } : { box_status: "received", note: "Kho đã tiếp nhận trên app Bảo hành" };
    case "nhap": return { box_status: "cancelled", note: "Thùng về nháp" };
    case "da_huy": return { box_status: "cancelled", note: "Thùng đã huỷ" };
    default: return null;
  }
}
export function dichPhieuTra(t: { trang_thai: string; ma_van_don: string | null; kho_da_in?: number | null }): BaoKhovan | null {
  const mvd = t.ma_van_don || undefined;
  switch (t.trang_thai) {
    case "da_duyet_ke_toan": return { box_status: "pending", note: t.kho_da_in ? "Kho đã in phiếu — chờ gửi" : "Chờ Kho in phiếu", ...(t.kho_da_in == null ? {} : { da_in: !!t.kho_da_in }) };
    case "da_gui": case "khieu_nai_van_chuyen": case "gui_that_bai": return { box_status: "handed_over", tracking_code: mvd, note: "Kho đã gửi trên app Bảo hành" };
    case "ktv_da_nhan": return { box_status: "handed_over", buoc: "ktv_da_nhan", tracking_code: mvd, note: "KTV đã nhận" };
    case "ket_thuc_khong_gui": return { box_status: "handed_over", buoc: "ket_thuc_khong_gui", note: "Kết thúc không gửi" };
    case "nhap": case "cho_ke_toan_duyet": return { box_status: "cancelled", note: "Phiếu trả quay lại chờ duyệt" };
    default: return null;
  }
}

async function guiTrangThai(env: Env, id: string, b: BaoKhovan): Promise<void> {
  const tt = await thongTinKhovan(env.DB, id).catch(() => null);
  if (tt) { b = { ...b, mien: tt.mien ?? undefined, export_slip_code: tt.pxk ?? undefined, ma_su_co: tt.ma_su_co.length ? tt.ma_su_co : undefined }; }
  const url = `${env.KHOVAN_PUSH_BASE_URL.replace(/\/$/, "")}/api/v1/inbound/orders/${encodeURIComponent(id)}/status`;
  try {
    const res = await env.KHOVAN_PUSH_SERVICE.fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Api-Key": env.KHOVAN_PUSH_API_KEY },
      body: JSON.stringify(b),
    });
    if (!res.ok && res.status !== 404) console.error("[khovanBao]", id, res.status, (await res.text().catch(() => "")).slice(0, 200));
  } catch (err) {
    console.error("[khovanBao] exception", id, err instanceof Error ? err.message : err);
  }
}

export async function baoThungKhovan(env: Env, id: string): Promise<void> {
  const t = await env.DB.prepare("SELECT trang_thai, admin_tiep_nhan FROM phieu_gui_bh WHERE id = ?").bind(id).first<{ trang_thai: string; admin_tiep_nhan: number | null }>();
  const b = t && dichThungBH(t);
  if (b) await guiTrangThai(env, id, b);
}
export async function baoPhieuTraKhovan(env: Env, id: string): Promise<void> {
  const t = await env.DB.prepare("SELECT trang_thai, ma_van_don, kho_da_in FROM phieu_tra_bh WHERE id = ?").bind(id).first<{ trang_thai: string; ma_van_don: string | null; kho_da_in: number | null }>();
  const b = t && dichPhieuTra(t);
  if (b) await guiTrangThai(env, id, b);
}
