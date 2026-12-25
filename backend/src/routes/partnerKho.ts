import { tuDanhDauIn, tuNhanThung } from "../lib/tuDongHoa";
import { ANH_TOI_DA_MOT_LAN, AnhLoi, chuanHoaAnh } from "../lib/anhDrive";
import { Hono } from "hono";
import type { Env } from "../types";
import { nowVN } from "../lib/vnTime";
import { addLog } from "../lib/logs";
import { BUOC, BUOC_MAP, cauHinhBuoc, canLyDoCham, quaHanBuoc } from "../lib/buoc";
import { BEN_THEO_CHU, GT_ID, GT_TYPE, SQL_MOC_TINH, SQL_TAM_DUNG, ghiGiaiTrinh, sqlDaGiaiTrinh, sqlQuaHanX, type GiaiTrinhVao } from "../lib/giaiTrinh";
import { allRowsSql } from "./traCuu";
import { congGioSla, hoursSince, parseVn } from "../lib/sla";
import { baoThungKhovan, tachCase } from "../lib/khovanPushClient";
import { congNgay, LY_DO_KHONG_VE, moLaiThung } from "../lib/tuChoiThung";
import { lookupCaseEx } from "../lib/caseLookupClient";
import { laMaLada, traLada } from "../lib/lada";
import { normCaseId } from "../lib/caseNgay";

// Nguyen tac "Kho chi thao tac qua app kho van" (chot 2026-09-07): nhan vien Kho khong
// con dang nhap/thao tac truc tiep trong app nay nua - moi hanh dong thuoc vai tro Kho
// (nhan hang, dong goi, gui hang) duoc thuc hien TRONG khovan, khovan goi API sang day
// de phan anh dung trang thai. Cac route o day MIRROR chinh xac logic cua kho.ts
// (/tiep-nhan) va phieuTra.ts (/dong-goi, /gui) - chi khac auth (X-Khovan-Key thay vi
// session) va actor la 1 nhan Nhan (actor_label tu khovan) thay vi c.get("user").
const partnerKho = new Hono<{ Bindings: Env }>();

partnerKho.use("*", async (c, next) => {
  const key = c.req.header("X-Khovan-Key");
  if (!key || !c.env.KHOVAN_PARTNER_API_KEY || key !== c.env.KHOVAN_PARTNER_API_KEY) {
    return c.json({ error: "INVALID_KEY" }, 401);
  }
  await next();
});

// GET /ping - khovan "Kiểm tra kết nối" (07/12/2026): khoá đúng → 200; khoá sai → 401 ở middleware trên.
partnerKho.get("/ping", (c) => c.json({ ok: true, he: "suachua" }));

// GET /thung-dang-gui?q=&ktv=&mien= (07/12/2026, khovan "Giao nhận tại kho" - chốt Q5 "Cho phép kho chọn từ danh
// sách thùng đang có của ktv"): thùng 'da_gui' (đang gửi về Kho) để khovan hiện cho Kho tick chọn khi nhận hàng.
// ktv = mã KTV (ktv_lien_he_bh.ma_ktv) hoặc email; q = mã thùng / mã vận đơn / mã xe; mien = MB|MN (kèm thùng chưa khai miền).
// 17/12/2026 (chủ hệ thống: "thùng bảo hành quá 10 ngày … đang tự bị hủy … vẫn cho phép khi nhận thùng, chọn ktv, danh sách thùng hiện sẽ thêm 1 nút
// 'hiện thêm các thùng đã bị hủy do không gửi hàng gần đây' (trong 2 tháng gần nhất)"): kem_huy=1 → thêm thùng hệ thống tự huỷ vì "Không có hàng
// về kho" (tuHuyThungKhongVe) trong HUY_GAN_DAY_NGAY ngày (da_huy = 1, huy_luc, gui_lai_bang = thùng khác đã gửi lại cùng đơn → không nhận được).
const HUY_GAN_DAY_NGAY = 60;
const SQL_HUY_KHONG_VE = `(g.trang_thai = 'da_huy' AND g.tu_choi_ly_do LIKE ? AND g.tu_choi_luc >= ?)`;
const SQL_GUI_LAI_BANG = `(SELECT p2.phieu_gui_id FROM phieu_sua_chua_bh p1 JOIN phieu_sua_chua_bh p2 ON p2.case_id = p1.case_id AND p2.id <> p1.id
    AND p2.trang_thai_cha <> 'huy_thung' AND COALESCE(p2.phieu_gui_id, '') <> p1.phieu_gui_id AND p2.created_at > p1.created_at WHERE p1.phieu_gui_id = g.id AND p1.case_id IS NOT NULL LIMIT 1)`;
partnerKho.get("/thung-dang-gui", async (c) => {
  const q = (c.req.query("q") || "").trim();
  const ktv = (c.req.query("ktv") || "").trim();
  const mien = c.req.query("mien");
  const kemHuy = c.req.query("kem_huy") === "1";
  const where: string[] = [kemHuy ? `(g.trang_thai = 'da_gui' OR ${SQL_HUY_KHONG_VE})` : "g.trang_thai = 'da_gui'"];
  const binds: unknown[] = kemHuy ? [`${LY_DO_KHONG_VE}%`, congNgay(nowVN(), -HUY_GAN_DAY_NGAY)] : [];
  if (q) {
    const like = `%${q.replace(/[!%_]/g, (m) => "!" + m)}%`;
    where.push("(g.id LIKE ? ESCAPE '!' OR g.ma_van_don LIKE ? ESCAPE '!' OR g.ma_xe_hoac_tai_xe LIKE ? ESCAPE '!')");
    binds.push(like, like, like);
  }
  if (ktv) {
    where.push(`(g.nguoi_tao = ? OR g.nguoi_tao_ho = ? OR g.nguoi_tao IN (SELECT k.email_dang_nhap FROM ktv_lien_he_bh k WHERE k.ma_ktv = ?))`);
    binds.push(ktv, ktv, ktv);
  }
  if (mien === "MB" || mien === "MN") { where.push("(g.mien = ? OR g.mien IS NULL)"); binds.push(mien); }
  const { results } = await c.env.DB.prepare(
    `SELECT g.id, g.nguoi_tao, g.nguoi_tao_ho, g.mien,
            CASE WHEN g.trang_thai = 'da_huy' THEN COALESCE((SELECT MAX(l.thoi_gian) FROM logs_bh l WHERE l.entity_type = 'phieu_gui' AND l.entity_id = g.id AND l.den_trang_thai = 'da_gui'), g.updated_at) ELSE g.updated_at END AS ngay_gui, g.hinh_thuc_gui, g.don_vi_van_chuyen, g.ma_van_don,
            g.ma_xe_hoac_tai_xe, g.kho_tc_lan, CASE WHEN g.trang_thai = 'da_huy' THEN 1 ELSE 0 END AS da_huy,
            CASE WHEN g.trang_thai = 'da_huy' THEN g.tu_choi_luc END AS huy_luc, CASE WHEN g.trang_thai = 'da_huy' THEN ${SQL_GUI_LAI_BANG} END AS gui_lai_bang,
            (SELECT k.ma_ktv FROM ktv_lien_he_bh k WHERE k.email_dang_nhap = g.nguoi_tao LIMIT 1) AS ma_ktv,
            COALESCE((SELECT k.ten_hien_thi FROM ktv_lien_he_bh k WHERE k.email_dang_nhap = g.nguoi_tao LIMIT 1), (SELECT u.ten FROM users u WHERE u.email = g.nguoi_tao)) AS ten_ktv,
            (SELECT COUNT(*) FROM phieu_sua_chua_bh p WHERE p.phieu_gui_id = g.id) AS so_don,
            (SELECT COALESCE(SUM(p.so_luong_khai), 0) FROM phieu_sua_chua_bh p WHERE p.phieu_gui_id = g.id) AS so_lk
       FROM phieu_gui_bh g WHERE ${where.join(" AND ")} ORDER BY g.trang_thai = 'da_huy', g.updated_at ASC LIMIT ${kemHuy ? 200 : 100}`,
  ).bind(...binds).all<{ ngay_gui: string } & Record<string, unknown>>();
  const thung = await Promise.all(results.map(async (r) => ({ ...r, qua_han: await quaHanBuoc(c.env.DB, "thung_dang_gui", r.ngay_gui),
    // 17/12/2026: khovan chỉ bắt lý do chậm khi bat_ly_do (bước 2 hiện không ai giải trình → luôn false)
    bat_ly_do: await canLyDoCham(c.env.DB, "thung_dang_gui", r.ngay_gui) })));
  return c.json({ thung });
});

// 14/12/2026: khu vực + mã sự cố + PXK gửi kèm cho khovan (cùng quy tắc lib/khovanPushClient.ts thongTinKhovan).
const CASE_THUNG = "(SELECT group_concat(DISTINCT p.case_id) FROM phieu_sua_chua_bh p WHERE p.phieu_gui_id = g.id)";
const CASE_TRA = "(SELECT group_concat(DISTINCT p.case_id) FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE u.phieu_tra_id = t.id)";
const MIEN_TRA = "COALESCE(t.mien, (SELECT p.mien FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE u.phieu_tra_id = t.id AND p.mien IS NOT NULL LIMIT 1))";
function chuanCase(r: Record<string, unknown>) {
  const { ma_misa, ...x } = r;
  const pxk = ma_misa !== undefined ? /\bPXK\w+/i.exec(String(ma_misa ?? ""))?.[0]?.toUpperCase() ?? null : undefined;
  return { ...x, ...(pxk !== undefined ? { pxk } : {}), ma_su_co: tachCase((x.ma_su_co as string | null) ?? null) };
}

// 15/12/2026 (khovan — chủ hệ thống: "mục nhập mã ID case hoặc id lada (giống bên hệ thống bên đổi trả)"): tra 1 mã yêu cầu cho màn Nhận hàng
// của khovan — DÙNG LẠI đúng đường tra của màn thêm đơn đổi trả (routes/caseLookup.ts): case DVBH trước; không thấy mà có dạng mã Lada → tra hệ Lada.
// Trả khung chung { loai, found, loi, preview } (preview đã rút gọn các trường Kho cần xem).
partnerKho.get("/tra-ma-yeu-cau", async (c) => {
  const id = normCaseId(c.req.query("id"));
  if (!id) return c.json({ error: "MISSING_ID" }, 400);
  const r = await lookupCaseEx(id, c.env);
  if (r.status === "found") {
    const p = r.preview;
    return c.json({ ma: id, loai: "case", found: true, loi: null, preview: {
      khach_hang: p.khach_hang, san_pham: p.san_pham_bao_hanh, hang: p.hang, seri: p.seri_san_pham, ktv: p.ky_thuat_vien,
      tinh: p.tinh, quan_huyen: p.quan_huyen, khu_vuc: p.khu_vuc, tien_do: p.tien_do_hoan_thanh, mo_ta_loi: p.mo_ta_loi, ngay_mua: p.ngay_mua } });
  }
  if (laMaLada(id)) {
    const ld = await traLada(c.env, id);
    if (ld.status === "found") {
      const p = ld.preview;
      return c.json({ ma: id, loai: "lada", found: true, loi: null, preview: {
        khach_hang: p.khach_hang, san_pham: p.model, hang: p.hang, seri: null, ktv: p.ky_thuat_vien, tinh: p.tinh, quan_huyen: p.quan_huyen,
        khu_vuc: null, tien_do: p.trang_thai, mo_ta_loi: null, ngay_mua: p.ngay_chot_don } });
    }
    return c.json({ ma: id, loai: "lada", found: false, loi: ld.status === "error" ? `Hệ Lada không phản hồi: ${ld.loi}` : null, preview: null });
  }
  return c.json({ ma: id, loai: "case", found: false, loi: r.status === "error" ? "Hệ DVBH không phản hồi — chưa kiểm tra được" : null, preview: null });
});

// GET /phieu-gui/trang-thai?ids=BH-1,BH-2 (07/12/2026): trạng thái hiện tại của các thùng khovan đã nhận — khovan đối chiếu
// định kỳ để biết Admin BH đã nhận / từ chối / thùng bị huỷ (không phụ thuộc lệnh đẩy). Tối đa 50 mã / lần.
partnerKho.get("/phieu-gui/trang-thai", async (c) => {
  const ids = (c.req.query("ids") || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 50);
  if (!ids.length) return c.json({ thung: [] });
  const { results } = await c.env.DB.prepare(
    `SELECT id, trang_thai, admin_tiep_nhan, admin_nguoi_nhan, admin_thoi_gian_nhan, tu_choi_tt, tu_choi_ly_do, tu_choi_luc,
            nguoi_nhan_kho, thoi_gian_nhan_kho, updated_at, mien, ${CASE_THUNG} AS ma_su_co FROM phieu_gui_bh g WHERE id IN (${ids.map(() => "?").join(",")})`,
  ).bind(...ids).all<Record<string, unknown>>();
  return c.json({ thung: results.map(chuanCase) });
});

// 14/12/2026 (khovan rà soát nửa đêm — src/lib/raSoatDem.ts bên khovan): trạng thái phiếu trả TR- (tối đa 50 mã / lần).
partnerKho.get("/phieu-tra/trang-thai", async (c) => {
  const ids = (c.req.query("ids") || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 50);
  if (!ids.length) return c.json({ phieu: [] });
  const { results } = await c.env.DB.prepare(
    `SELECT t.id, t.trang_thai, t.ma_van_don, t.updated_at, t.kho_da_in, ${MIEN_TRA} AS mien, t.ma_misa, ${CASE_TRA} AS ma_su_co
       FROM phieu_tra_bh t WHERE t.id IN (${ids.map(() => "?").join(",")})`,
  ).bind(...ids).all<Record<string, unknown>>();
  return c.json({ phieu: results.map(chuanCase) });
});

// 14/12/2026: danh sách đang mở cần có trên khovan — thùng BH- đang gửi về Kho + phiếu TR- chờ Kho gửi. khovan tạo bổ sung mã
// nào mình báo bị lỡ (vd lúc khoá lỗi 06–07/12). Thùng Admin BH tạo hộ không qua Kho nên không bao giờ ở 'da_gui' → không lọt vào.
partnerKho.get("/ra-soat/dang-mo", async (c) => {
  const ten = (cot: string) => `COALESCE((SELECT k.ten_hien_thi FROM ktv_lien_he_bh k WHERE k.email_dang_nhap = ${cot} LIMIT 1), ${cot})`;
  const [thung, tra] = await Promise.all([
    c.env.DB.prepare(`SELECT g.id, ${ten("g.nguoi_tao")} AS ten, g.nguoi_tao AS email, g.mien, ${CASE_THUNG} AS ma_su_co
                        FROM phieu_gui_bh g WHERE g.trang_thai = 'da_gui' ORDER BY g.id`).all<Record<string, unknown>>(),
    // Tên người gửi giống lúc Kế toán duyệt đẩy sang (phieuTra.ts /duyet): "Kho SC-BH (trả cho KTV …)".
    c.env.DB.prepare(`SELECT t.id, 'Kho SC-BH (trả cho KTV ' || ${ten("t.ktv_nhan")} || ')' AS ten, t.nguoi_tao AS email,
                             ${MIEN_TRA} AS mien, t.ma_misa, ${CASE_TRA} AS ma_su_co
                        FROM phieu_tra_bh t WHERE t.trang_thai = 'da_duyet_ke_toan' ORDER BY t.id`).all<Record<string, unknown>>(),
  ]);
  return c.json({ thung: thung.results.map(chuanCase), phieu_tra: tra.results.map(chuanCase) });
});

// 14/12/2026: miền theo mã sự cố (case_id SC… / TSC…) — khovan dùng tính khu vực đơn trả của app Đặt LK khi PXK không có kho xuất
// (thứ tự chủ hệ thống chốt: PXK → mã sự cố → khu vực KTV). Tối đa 50 mã / lần.
partnerKho.get("/ra-soat/mien-case", async (c) => {
  const ids = (c.req.query("ids") || "").split(",").map((s) => s.trim().toUpperCase()).filter(Boolean).slice(0, 50);
  if (!ids.length) return c.json({ case: [] });
  const { results } = await c.env.DB.prepare(
    `SELECT upper(case_id) AS case_id, max(mien) AS mien FROM phieu_sua_chua_bh WHERE upper(case_id) IN (${ids.map(() => "?").join(",")}) AND mien IS NOT NULL GROUP BY upper(case_id)`,
  ).bind(...ids).all();
  return c.json({ case: results });
});

// POST /phieu-gui/:id/tiep-nhan ("da_gui" -> "da_tiep_nhan") - mirror kho.ts /tiep-nhan + /bao-su-co.
// 07/12/2026: khovan gửi actor_email = email Kho thật → ghi nguoi_nhan_kho bằng EMAIL (trước ghi tên hiển thị → KPI / SLA
// bước Kho không khớp người). Email phải là tài khoản Kho đang hoạt động ở app này, không tự tạo tài khoản. bao_su_co tuỳ chọn
// (vẫn tiếp nhận + ghi sự cố, như Kho bấm "Báo sự cố" trên app). Lỗi WRONG_STATE kèm trạng thái hiện tại để khovan báo đúng.
// Vẫn nhận actor_label cũ (khovan bản cũ) khi không có actor_email.
partnerKho.post("/phieu-gui/:id/tiep-nhan", async (c) => {
  const id = c.req.param("id");
  // mo_lai_huy (17/12/2026): thùng hệ thống tự huỷ vì "Không có hàng về kho" trong 60 ngày → mở lại về "đang gửi" rồi tiếp nhận (hàng thực tế đã về)
  type Body = { actor_label?: string; actor_email?: string; ly_do_cham?: string; bao_su_co?: { ly_do?: string; ghi_chu?: string }; mo_lai_huy?: boolean };
  const body = await c.req.json<Body>().catch(() => ({}) as Body);
  let actor = body.actor_label?.trim() || "Kho (qua khovan)";
  const email = body.actor_email?.trim().toLowerCase();
  if (email) {
    const u = await c.env.DB.prepare("SELECT email, la_kho, la_qtri, bi_khoa FROM users WHERE lower(email) = ?").bind(email)
      .first<{ email: string; la_kho: number; la_qtri: number; bi_khoa: number }>();
    if (!u || u.bi_khoa || !(u.la_kho || u.la_qtri)) return c.json({ error: "UNKNOWN_ACTOR", detail: `${email} chưa là tài khoản Kho đang hoạt động trên app Bảo hành` }, 400);
    actor = u.email;
  }

  const docG = () => c.env.DB.prepare("SELECT trang_thai, updated_at, nguoi_nhan_kho, thoi_gian_nhan_kho, admin_tiep_nhan FROM phieu_gui_bh WHERE id = ?").bind(id)
    .first<{ trang_thai: string; updated_at: string; nguoi_nhan_kho: string | null; thoi_gian_nhan_kho: string | null; admin_tiep_nhan: number }>();
  let g = await docG();
  if (!g) return c.json({ error: "NOT_FOUND" }, 404);
  if (g.trang_thai === "da_huy" && body.mo_lai_huy) {
    const h = await c.env.DB.prepare(`SELECT g.id, ${SQL_GUI_LAI_BANG} AS gui_lai_bang FROM phieu_gui_bh g WHERE g.id = ? AND ${SQL_HUY_KHONG_VE}`)
      .bind(id, `${LY_DO_KHONG_VE}%`, congNgay(nowVN(), -HUY_GAN_DAY_NGAY)).first<{ id: string; gui_lai_bang: string | null }>();
    if (!h) return c.json({ error: "WRONG_STATE", trang_thai: g.trang_thai, detail: "Thùng bị huỷ không phải do hệ thống tự huỷ (không có hàng về kho) trong 60 ngày gần đây" }, 400);
    if (h.gui_lai_bang) return c.json({ error: "DA_GUI_LAI", detail: `Đơn trong thùng đã được KTV gửi lại bằng thùng ${h.gui_lai_bang} — nhận thùng đó` }, 409);
    const ml = await moLaiThung(c.env.DB, id, actor, "Kho nhận hàng qua Kho vận — hàng đã về sau khi hệ thống tự huỷ (không có hàng về kho)");
    if (!ml.ok) return c.json({ error: ml.error ?? "WRONG_STATE" }, 400);
    g = await docG();
    if (!g) return c.json({ error: "NOT_FOUND" }, 404);
  }
  if (g.trang_thai !== "da_gui") {
    return c.json({ error: "WRONG_STATE", trang_thai: g.trang_thai, nguoi_nhan_kho: g.nguoi_nhan_kho, thoi_gian_nhan_kho: g.thoi_gian_nhan_kho, admin_tiep_nhan: g.admin_tiep_nhan }, 400);
  }
  if ((await canLyDoCham(c.env.DB, "thung_dang_gui", g.updated_at)) && !body.ly_do_cham?.trim()) return c.json({ error: "REQUIRE_LY_DO_CHAM" }, 400);

  const now = nowVN();
  const suCo = body.bao_su_co?.ly_do?.trim();
  const r = await c.env.DB.prepare(
    `UPDATE phieu_gui_bh SET trang_thai = 'da_tiep_nhan', nguoi_nhan_kho = ?, thoi_gian_nhan_kho = ?, updated_at = ?
       ${suCo ? ", su_co_tiep_nhan = 1, su_co_ly_do = ?, su_co_ghi_chu = ?" : ""} WHERE id = ? AND trang_thai = 'da_gui'`,
  )
    .bind(...(suCo ? [actor, now, now, suCo, body.bao_su_co?.ghi_chu?.trim() || "", id] : [actor, now, now, id]))
    .run();
  if (!r.meta.changes) return c.json({ error: "WRONG_STATE" }, 400);
  if (suCo) {
    await c.env.DB.prepare("INSERT INTO phieu_gui_bh_ghi_chu (phieu_gui_id, tac_gia, thoi_gian, noi_dung) VALUES (?, ?, ?, ?)")
      .bind(id, actor, now, `⚠ [Báo sự cố tiếp nhận] ${suCo}${body.bao_su_co?.ghi_chu?.trim() ? ": " + body.bao_su_co.ghi_chu.trim() : ""}`)
      .run();
  }
  await addLog(c.env.DB, "phieu_gui", id, "da_gui", "da_tiep_nhan", actor,
    (suCo ? "Kho báo sự cố tiếp nhận (qua Kho vận): " + suCo : "Kho xác nhận đã nhận (qua Kho vận)") + (body.ly_do_cham ? " | Lý do chậm: " + body.ly_do_cham : ""));
  await tuNhanThung(c.env.DB, id, !!suCo).catch((e) => console.error("[tdh-nhan-thung]", e)); // TDH-048, nhu kho.ts /tiep-nhan
  c.executionCtx.waitUntil(baoThungKhovan(c.env, id)); // 14/12/2026: báo khovan (cách B)
  return c.json({ ok: true });
});

// Mirror phieuTra.ts POST /:id/dong-goi (chi luu anh bien ban, khong doi trang thai).
partnerKho.post("/phieu-tra/:id/dong-goi", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{ anh?: string[] }>().catch(() => ({}) as { anh?: string[] });

  const t = await c.env.DB.prepare("SELECT trang_thai FROM phieu_tra_bh WHERE id = ?").bind(id).first<{ trang_thai: string }>();
  if (!t) return c.json({ error: "NOT_FOUND" }, 404);
  if (t.trang_thai !== "da_duyet_ke_toan") return c.json({ error: "WRONG_STATE" }, 400);

  // 12/11/2026: anh luu tren Google Drive (lib/anhDrive.ts), D1 chi giu link.
  let anhUrls: string[];
  try {
    anhUrls = await chuanHoaAnh(c.env, body.anh, `dong_goi_khovan_${id}`);
  } catch (e) {
    return c.json({ error: e instanceof AnhLoi ? e.code : "UPLOAD_FAILED" }, 400);
  }
  const statements = anhUrls.map((url) => c.env.DB.prepare("INSERT INTO phieu_tra_bh_anh (phieu_tra_id, anh_url) VALUES (?, ?)").bind(id, url));
  if (statements.length) await c.env.DB.batch(statements);
  return c.json({ ok: true });
});

// 15/12/2026 (khovan "Chờ kho in / Kho đã in", đồng bộ 2 chiều): mirror phieuTra.ts POST /kho-in cho 1 phiếu — chỉ khi Kế toán đã duyệt
// (Kho chưa gửi), không đổi trạng thái chính. Gọi lặp không ghi thừa.
partnerKho.post("/phieu-tra/:id/kho-in", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{ da_in?: boolean; actor_label?: string }>().catch(() => ({}) as { da_in?: boolean; actor_label?: string });
  const actor = body.actor_label?.trim() || "Kho (qua khovan)";
  const daIn = body.da_in === false ? 0 : 1;
  const t = await c.env.DB.prepare("SELECT trang_thai, kho_da_in FROM phieu_tra_bh WHERE id = ?").bind(id).first<{ trang_thai: string; kho_da_in: number }>();
  if (!t) return c.json({ error: "NOT_FOUND" }, 404);
  if (t.trang_thai !== "da_duyet_ke_toan") return c.json({ error: "WRONG_STATE", trang_thai: t.trang_thai }, 400);
  if (t.kho_da_in === daIn) return c.json({ ok: true, da_in: !!daIn });
  const now = nowVN();
  await c.env.DB.prepare("UPDATE phieu_tra_bh SET kho_da_in = ?, kho_in_boi = ?, kho_in_luc = ?, updated_at = ? WHERE id = ?").bind(daIn, daIn ? actor : null, daIn ? now : null, now, id).run();
  await addLog(c.env.DB, "phieu_tra", id, t.trang_thai, t.trang_thai, actor, daIn ? "Kho đã in phiếu (qua Kho vận)" : "Kho chuyển về: chờ in phiếu (qua Kho vận)");
  return c.json({ ok: true, da_in: !!daIn });
});

// Mirror phieuTra.ts POST /:id/gui ("da_duyet_ke_toan" -> "da_gui").
partnerKho.post("/phieu-tra/:id/gui", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{ ma_van_don?: string; actor_label?: string }>().catch(() => ({}) as { ma_van_don?: string; actor_label?: string });
  const actor = body.actor_label?.trim() || "Kho (qua khovan)";

  const t = await c.env.DB.prepare("SELECT trang_thai FROM phieu_tra_bh WHERE id = ?").bind(id).first<{ trang_thai: string }>();
  if (!t) return c.json({ error: "NOT_FOUND" }, 404);
  if (t.trang_thai !== "da_duyet_ke_toan") return c.json({ error: "WRONG_STATE" }, 400);

  await c.env.DB.prepare("UPDATE phieu_tra_bh SET trang_thai = 'da_gui', ma_van_don = COALESCE(?, ma_van_don), updated_at = ? WHERE id = ?")
    .bind(body.ma_van_don ?? null, nowVN(), id)
    .run();
  await tuDanhDauIn(c.env.DB, id).catch((e) => console.error("[tdh-in]", e)); // TDH-048
  await addLog(c.env.DB, "phieu_tra", id, "da_duyet_ke_toan", "da_gui", actor, "Kho gửi hàng (qua Kho vận)");
  return c.json({ ok: true });
});

// Mirror phieuTra.ts POST /:id/ket-thuc-khong-gui ("da_duyet_ke_toan" -> "ket_thuc_khong_gui",
// them 2026-09-08 - hanh dong Kho chuan hoa "Xac nhan ket thuc (khong gui hang)", dung chung
// voi Luong B ben PXK-, xem Artifact "Ma tran luong Kho van").
partnerKho.post("/phieu-tra/:id/ket-thuc-khong-gui", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{ ghi_chu?: string; actor_label?: string }>().catch(() => ({}) as { ghi_chu?: string; actor_label?: string });
  const actor = body.actor_label?.trim() || "Kho (qua khovan)";

  const t = await c.env.DB.prepare("SELECT trang_thai FROM phieu_tra_bh WHERE id = ?").bind(id).first<{ trang_thai: string }>();
  if (!t) return c.json({ error: "NOT_FOUND" }, 404);
  if (t.trang_thai !== "da_duyet_ke_toan") return c.json({ error: "WRONG_STATE" }, 400);

  await c.env.DB.prepare("UPDATE phieu_tra_bh SET trang_thai = 'ket_thuc_khong_gui', updated_at = ? WHERE id = ?")
    .bind(nowVN(), id)
    .run();
  await addLog(c.env.DB, "phieu_tra", id, "da_duyet_ke_toan", "ket_thuc_khong_gui", actor, "Kho xác nhận kết thúc, không gửi hàng (qua Kho vận)" + (body.ghi_chu?.trim() ? " | " + body.ghi_chu.trim() : ""));
  return c.json({ ok: true });
});

// Mirror phieuTra.ts POST /:id/kho-xac-nhan-ket-thuc ("da_gui" -> "ktv_da_nhan", du phong khi
// KTV/doi tac im lang - them 2026-09-08, truoc day chi co ban session, khovan chua goi toi).
partnerKho.post("/phieu-tra/:id/kho-xac-nhan-ket-thuc", async (c) => {
  const id = c.req.param("id");
  const body = await c.req.json<{ actor_label?: string }>().catch(() => ({}) as { actor_label?: string });
  const actor = body.actor_label?.trim() || "Kho (qua khovan)";

  const t = await c.env.DB.prepare("SELECT trang_thai FROM phieu_tra_bh WHERE id = ?").bind(id).first<{ trang_thai: string }>();
  if (!t) return c.json({ error: "NOT_FOUND" }, 404);
  if (t.trang_thai !== "da_gui") return c.json({ error: "WRONG_STATE" }, 400);

  await c.env.DB.prepare("UPDATE phieu_tra_bh SET trang_thai = 'ktv_da_nhan', updated_at = ? WHERE id = ?").bind(nowVN(), id).run();
  await addLog(c.env.DB, "phieu_tra", id, "da_gui", "ktv_da_nhan", actor, "Kho xác nhận thay, dự phòng (qua Kho vận)");
  return c.json({ ok: true });
});

// ---- 16/12/2026: SLA + giai trinh buoc Kho cho khovan (khovan keo ton / qua SLA ve, bat Kho giai trinh tren khovan, ghi NGUOC ve day) ----
// Cac buoc chu Kho co giai trinh BO: 2 (thung dang gui ve Kho), 10 (Kho in / dong goi / gui tra), 11B (Kho danh gia khieu nai).
const BUOC_KHO_GT = BUOC.filter((b) => b.chu === "kho" && b.giai_trinh === "bo" && !b.ket_thuc).map((b) => b.gd);
const vnChuoi = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");

// GET /sla/dang-mo — chỉ đọc, KHÔNG lọc miền (khovan tự lọc). Trả cả dòng chưa quá hạn (khovan hiện "sắp hết hạn").
// qua_han theo đúng sqlQuaHanX (tạm dừng chờ hàng / gia hạn ngoại cảnh); han = mốc tính + SLA giờ làm việc (congGioSla).
// Giải trình = dòng giai_trinh_bh mới nhất của LẦN DỪNG bước hiện tại (luc >= lúc vào bước), vai trò bất kỳ.
partnerKho.get("/sla/dang-mo", async (c) => {
  const db = c.env.DB;
  const ch = await cauHinhBuoc(db);
  const qh = sqlQuaHanX(ch, BUOC_KHO_GT);
  const { results } = await db.prepare(
    `SELECT y.*, gt.ly_do AS gt_ly_do, gt.nguoi AS gt_nguoi, gt.luc AS gt_luc FROM (
       SELECT ${GT_TYPE} AS gt_type, ${GT_ID} AS gt_id, x.giai_doan AS gd, MIN(x.buoc_tu) AS tu, MAX(${SQL_MOC_TINH}) AS moc,
              MAX(CASE WHEN ${qh.sql} THEN 1 ELSE 0 END) AS qua_han, MAX(CASE WHEN ${SQL_TAM_DUNG} THEN 1 ELSE 0 END) AS tam_dung,
              MAX(CASE WHEN ${sqlDaGiaiTrinh()} THEN 1 ELSE 0 END) AS da_giai_trinh, MAX(x.mien) AS mien
         FROM ${allRowsSql("1=1", BUOC_KHO_GT)} WHERE x.giai_doan IN (${BUOC_KHO_GT.map(() => "?").join(",")})
         GROUP BY gt_type, gt_id, x.giai_doan) y
     LEFT JOIN giai_trinh_bh gt ON gt.id = (SELECT g2.id FROM giai_trinh_bh g2 WHERE g2.entity_type = y.gt_type AND g2.entity_id = y.gt_id
                                             AND g2.giai_doan = y.gd AND g2.luc >= y.tu ORDER BY g2.luc DESC, g2.id DESC LIMIT 1)
     ORDER BY y.tu LIMIT 2000`,
  )
    .bind(...qh.binds, ...BUOC_KHO_GT)
    .all<{ gt_type: string; gt_id: string; gd: string; tu: string; moc: string; qua_han: number; tam_dung: number; da_giai_trinh: number; mien: string | null; gt_ly_do: string | null; gt_nguoi: string | null; gt_luc: string | null }>();
  const items = results.map((r) => {
    const def = BUOC_MAP[r.gd];
    const sla = ch.sla[r.gd] ?? def.sla;
    const moc = r.moc || r.tu;
    return {
      gt_type: r.gt_type, gt_id: r.gt_id, ma: r.gt_id, gd: r.gd, so: def.so, ten: def.ten, tu: r.tu,
      han: vnChuoi(congGioSla(parseVn(moc), sla)), sla, qua_gio: Math.round((hoursSince(moc) - sla) * 10) / 10,
      qua_han: !!r.qua_han, tam_dung: !!r.tam_dung, da_giai_trinh: !!r.da_giai_trinh,
      gt_ly_do: r.gt_ly_do, gt_nguoi: r.gt_nguoi, gt_luc: r.gt_luc, mien: r.mien,
    };
  });
  const ben = BEN_THEO_CHU.kho;
  const lyDo = await db.prepare(
    `SELECT noi_dung, ben FROM settings_ly_do_cham_bh WHERE bat_tat = 1 AND (ben IS NULL OR ben IN (${ben.map(() => "?").join(",")})) ORDER BY stt, id`,
  ).bind(...ben).all<{ noi_dung: string; ben: string | null }>();
  return c.json({
    items,
    sla: BUOC_KHO_GT.map((gd) => ({ gd, so: BUOC_MAP[gd].so, ten: BUOC_MAP[gd].ten, sla: ch.sla[gd], canh: ch.canh[gd] })),
    ly_do: lyDo.results,
    doc_luc: nowVN(),
  });
});

// POST /giai-trinh — Kho giải trình trên khovan, ghi NGƯỢC về đây. Cùng kiểm tra / ghi như buoc.post("/giai-trinh") (lib/giaiTrinh.ts
// ghiGiaiTrinh), khác: vai = BO, chỉ bước chủ Kho (khác → 403 FORBIDDEN), ảnh là link khovan đã tải (không tải lại), người = actor_email.
partnerKho.post("/giai-trinh", async (c) => {
  type Body = GiaiTrinhVao & { actor_email?: string; actor_label?: string };
  const body = await c.req.json<Body>().catch(() => ({}) as Body);
  const nguoi = String(body.actor_email || "").trim().toLowerCase() || String(body.actor_label || "").trim() || "Kho (qua khovan)";
  const kq = await ghiGiaiTrinh(c.env, (p) => c.executionCtx.waitUntil(p), body, {
    nguoi,
    xacDinhVai: (_cur, def) => (def.giai_trinh === "bo" && def.chu === "kho" ? "bo" : null),
    xuLyAnh: async (anhIn) => {
      const ds = anhIn.map((x) => (typeof x === "string" ? x.trim() : "")).filter(Boolean);
      if (ds.length !== anhIn.length || ds.length > ANH_TOI_DA_MOT_LAN || ds.some((s) => !/^https:\/\//i.test(s) || s.length > 2000)) throw new AnhLoi("ANH_KHONG_HOP_LE");
      return ds;
    },
    nhanVai: () => "BO · qua Kho vận",
  });
  if (!kq.ok) return c.json({ error: kq.error }, kq.status);
  return c.json({ ok: true });
});

export default partnerKho;
