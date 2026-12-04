import { nvPhamVi } from "../lib/qlNv";
import { Hono } from "hono";
import type { AppUser, Env } from "../types";
import { verifySessionMiddleware } from "../middleware/session";
import { loadUser } from "../middleware/loadUser";
import { BUOC, BUOC_DUNG, BUOC_KTV, BUOC_MAP, canhMacDinh, cauHinhBuoc, luuCauHinhBuoc, sqlQuaHan } from "../lib/buoc";
import { chuanKhungGio, KHUNG_GIO_MAC_DINH, NGAY_LV } from "../lib/sla";
import { BEN_THEO_CHU, GT_ID, GT_TYPE, SQL_TAM_DUNG, buocCuaBo, buocHienTai, scopeBuoc, soGioQua, sqlDaGiaiTrinh, sqlQuaHanX, trangThaiBuoc } from "../lib/giaiTrinh";
import { allRowsSql } from "./traCuu";
import { isGsOfKtv } from "../lib/gs";
import { addLog, type LogEntityType } from "../lib/logs";
import { nowVN } from "../lib/vnTime";
import { AnhLoi, chuanHoaAnh } from "../lib/anhDrive";
import { xongViec, thuKhoa } from "../lib/congNhiemVu";
import { dayGiaiTrinhLenCong, dungViecGiaiTrinh, idViecGt } from "../lib/viecGiaiTrinhCong";

// 21/11/2026 (v1.153): phan loai loi khi giai trinh. Khac "ban_than" thi bat buoc bang chung (chu hoac anh).
const LOAI_LOI: Record<string, string> = { noi_bo: "Lỗi nội bộ", doi_tac: "Lỗi đối tác", ban_than: "Lỗi của tôi", khac: "Khác" };

// 15/11/2026 - quan tri theo buoc (yeu cau doi tac): danh muc buoc + SLA, so don dang dung tung buoc, danh sach can
// giai trinh (KTV / Giam sat / BO), ghi giai trinh, cau hinh SLA (Admin he thong).

const buoc = new Hono<{ Bindings: Env }>();
buoc.use("*", verifySessionMiddleware, loadUser);

buoc.get("/", async (c) => {
  const ch = await cauHinhBuoc(c.env.DB);
  return c.json({
    buoc: BUOC.map((b) => ({ ...b, sla_mac_dinh: b.sla, canh_mac_dinh: canhMacDinh(b, b.sla), sla: ch.sla[b.gd] ?? b.sla, canh: ch.canh[b.gd] ?? null })),
    len_gs: ch.len_gs,
    khung_gio: ch.khung_gio,
    khung_gio_mac_dinh: KHUNG_GIO_MAC_DINH,
    ngay_lv: NGAY_LV,
    tu_huy_ngay: ch.tu_huy_ngay,
    tu_dong_ca_ngay: ch.tu_dong_ca_ngay,
  });
});

buoc.put("/cau-hinh", async (c) => {
  const user = c.get("user");
  if (!user.la_qtri) return c.json({ error: "FORBIDDEN" }, 403);
  type Body = { sla?: Record<string, number>; canh?: Record<string, number | null>; len_gs?: number; khung_gio?: unknown; tu_huy_ngay?: number; tu_dong_ca_ngay?: number };
  const body = await c.req.json<Body>().catch(() => ({}) as Body);
  const cur = await cauHinhBuoc(c.env.DB);
  const sla = { ...cur.sla };
  const canh = { ...cur.canh };
  for (const [k, v] of Object.entries(body.sla || {})) {
    if (!BUOC_MAP[k] || BUOC_MAP[k].ket_thuc) continue;
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0 || n > 720) return c.json({ error: "INVALID_SLA" }, 400);
    sla[k] = Math.round(n * 10) / 10;
  }
  // v1.200: moc canh bao "sap het han" (gio LV da dung, < SLA). null / rong = mac dinh (SLA - 2h).
  for (const b of BUOC) {
    if (b.ket_thuc) continue;
    const v = body.canh?.[b.gd];
    if (v === null || (v === undefined && (!(canh[b.gd] < sla[b.gd]) || canh[b.gd] === canhMacDinh(b, cur.sla[b.gd])))) canh[b.gd] = canhMacDinh(b, sla[b.gd]);
    else if (v !== undefined) {
      const n = Number(v);
      if (!Number.isFinite(n) || n <= 0 || n >= sla[b.gd]) return c.json({ error: "INVALID_CANH_BAO", message: `${b.ten}: mốc cảnh báo phải > 0 và nhỏ hơn SLA` }, 400);
      canh[b.gd] = Math.round(n * 10) / 10;
    }
  }
  let khung_gio = cur.khung_gio;
  if (body.khung_gio !== undefined) {
    const k = chuanKhungGio(body.khung_gio);
    if (!k) return c.json({ error: "INVALID_KHUNG_GIO", message: "Khung giờ làm việc không hợp lệ (giờ kết thúc phải sau giờ bắt đầu, các ca không chồng nhau, ít nhất 1 ca)." }, 400);
    khung_gio = k;
  }
  let len_gs = cur.len_gs;
  if (body.len_gs !== undefined) {
    const n = Number(body.len_gs);
    if (!Number.isFinite(n) || n < 0 || n > 720) return c.json({ error: "INVALID_SLA" }, 400);
    len_gs = n;
  }
  let tu_huy_ngay = cur.tu_huy_ngay;
  if (body.tu_huy_ngay !== undefined) {
    const n = Number(body.tu_huy_ngay);
    if (!Number.isInteger(n) || n < 0 || n > 365) return c.json({ error: "INVALID_TU_HUY_NGAY", message: "Số ngày tự huỷ phải là số nguyên 0–365 (0 = tắt)." }, 400);
    tu_huy_ngay = n;
  }
  let tu_dong_ca_ngay = cur.tu_dong_ca_ngay;
  if (body.tu_dong_ca_ngay !== undefined) {
    const n = Number(body.tu_dong_ca_ngay);
    if (!Number.isInteger(n) || n < 0 || n > 365) return c.json({ error: "INVALID_TU_DONG_CA_NGAY", message: "Số ngày tự đóng phải là số nguyên 0–365 (0 = tắt)." }, 400);
    tu_dong_ca_ngay = n;
  }
  await luuCauHinhBuoc(c.env.DB, { sla, canh, len_gs, khung_gio, tu_huy_ngay, tu_dong_ca_ngay });
  return c.json({ ok: true });
});

// So don dang dung o tung buoc (trong pham vi user) + so qua han + so qua han chua giai trinh.
export type DangDungRow = { gd: string; tong: number; qua_han: number; chua_gt: number; tam_dung: number };
export async function demDangDung(db: D1Database, user: AppUser): Promise<DangDungRow[]> {
  const ch = await cauHinhBuoc(db);
  const sc = scopeBuoc(user);
  let extra = "";
  const eb: unknown[] = [];
  // NV thuan: chi don vi duoc giao cho minh.
  if (user.la_nv_sua_chua && !(user.la_qtri || user.la_admin_bh || user.la_kho || user.la_ke_toan || user.la_giam_sat || user.la_view)) {
    const pv = nvPhamVi(user, "x", "x"); // v1.204: QL NV -> moi don vi da giao NV trong mien
    extra = pv.sql;
    eb.push(...pv.binds);
  }
  const qh = sqlQuaHanX(ch, BUOC_DUNG);
  const { results } = await db.prepare(
    `SELECT x.giai_doan AS gd, COUNT(*) AS tong, SUM(CASE WHEN ${qh.sql} THEN 1 ELSE 0 END) AS qua_han,
       SUM(CASE WHEN ${qh.sql} AND NOT ${sqlDaGiaiTrinh()} THEN 1 ELSE 0 END) AS chua_gt,
       SUM(CASE WHEN ${SQL_TAM_DUNG} THEN 1 ELSE 0 END) AS tam_dung
     FROM ${allRowsSql(sc.where, BUOC_DUNG)} WHERE x.giai_doan IN (${BUOC_DUNG.map(() => "?").join(",")})${extra} GROUP BY x.giai_doan`,
  )
    .bind(...qh.binds, ...qh.binds, ...sc.binds, ...sc.binds, ...BUOC_DUNG, ...eb)
    .all<DangDungRow>();
  return results;
}
buoc.get("/dang-dung", async (c) => c.json({ items: await demDangDung(c.env.DB, c.get("user")) }));

// Danh sach viec CAN GIAI TRINH cua chinh user (gom theo doi tuong: thung / phieu tra / don).
//   - KTV: buoc KTV giu, qua SLA, chua ai giai trinh.
//   - Giam sat (TNGS): buoc KTV giu cua KTV khu vuc minh, qua SLA + len_gs, KTV chua giai trinh.
//   - BO (Kho / Admin / NV / Ke toan): buoc minh giu, qua SLA, chua giai trinh.
export type CanGtItem = { gt_type: string; gt_id: string; gd: string; tu: string; so_don: number; ktv: string | null; ids: string; case_id: string | null; mien: string | null; vai: "ktv" | "gs" | "bo"; qua_gio: number };
export async function layCanGiaiTrinh(db: D1Database, user: AppUser): Promise<{ items: CanGtItem[]; len_gs: number }> {
  const ch = await cauHinhBuoc(db);
  const nhom: { vai: "ktv" | "gs" | "bo"; gds: string[]; extra: number; scopeUser: typeof user; extraSql?: string; extraBinds?: unknown[] }[] = [];
  const laKtvThat = user.la_ktv_dvbh || user.la_ve_tinh;
  // 19/11/2026: KTV khong con phai giai trinh (viec KTV qua SLA chuyen Giam sat sau len_gs).
  if (false && laKtvThat) nhom.push({ vai: "ktv", gds: BUOC_KTV, extra: 0, scopeUser: { ...user, la_qtri: false, la_admin_bh: false, la_kho: false, la_ke_toan: false, la_giam_sat: false, la_view: false } });
  if (user.la_giam_sat) nhom.push({ vai: "gs", gds: BUOC_KTV, extra: ch.len_gs, scopeUser: { ...user, la_qtri: false, la_admin_bh: false, la_kho: false, la_ke_toan: false } });
  const boGds = buocCuaBo(user);
  if (boGds.length) {
    const chiNv = user.la_nv_sua_chua && !(user.la_qtri || user.la_admin_bh || user.la_kho || user.la_ke_toan);
    nhom.push({ vai: "bo", gds: boGds, extra: 0, scopeUser: user, extraSql: chiNv ? nvPhamVi(user, "x", "x").sql : "", extraBinds: chiNv ? nvPhamVi(user, "x", "x").binds : [] });
  }
  const out: CanGtItem[] = [];
  for (const n of nhom) {
    const sc = scopeBuoc(n.scopeUser);
    const qh = sqlQuaHanX(ch, n.gds, n.extra);
    // GS: chi khi KTV chua giai trinh (KTV giai trinh roi thi thoi); KTV / BO: chua co ai giai trinh.
    const { results } = await db.prepare(
      `SELECT ${GT_TYPE} AS gt_type, ${GT_ID} AS gt_id, x.giai_doan AS gd, MIN(x.buoc_tu) AS tu, COUNT(*) AS so_don,
          MAX(x.ktv) AS ktv, GROUP_CONCAT(x.id, ', ') AS ids, MAX(x.case_id) AS case_id, MAX(x.mien) AS mien
       FROM ${allRowsSql(sc.where, n.gds)} WHERE ${qh.sql} AND NOT ${sqlDaGiaiTrinh()}${n.extraSql || ""}
       GROUP BY gt_type, gt_id, x.giai_doan ORDER BY tu LIMIT 300`,
    )
      .bind(...sc.binds, ...sc.binds, ...qh.binds, ...(n.extraBinds || []))
      .all<{ gt_type: string; gt_id: string; gd: string; tu: string; so_don: number; ktv: string | null; ids: string; case_id: string | null; mien: string | null }>();
    for (const r of results) out.push({ ...r, vai: n.vai, qua_gio: await soGioQua(db, r.gd, r.tu) });
  }
  return { items: out, len_gs: ch.len_gs };
}
buoc.get("/can-giai-trinh", async (c) => c.json(await layCanGiaiTrinh(c.env.DB, c.get("user"))));

// 16/11/2026: trang thai buoc hien tai cua 1 doi tuong (tam dung cho hang / gia han ngoai canh / da giai trinh).
buoc.get("/trang-thai", async (c) => {
  const type = c.req.query("type") || "";
  const id = c.req.query("id") || "";
  if (!["phieu_gui", "phieu_sc", "phieu_sc_ct", "phieu_tra"].includes(type) || !id) return c.json({ error: "INVALID_ENTITY_TYPE" }, 400);
  return c.json({ item: await trangThaiBuoc(c.env.DB, type, id) });
});

// Lich su giai trinh cua 1 doi tuong (UI chi tiet).
buoc.get("/giai-trinh", async (c) => {
  const ids = (c.req.query("ids") || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 20);
  if (!ids.length) return c.json({ items: [] });
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM giai_trinh_bh WHERE entity_id IN (${ids.map(() => "?").join(",")}) ORDER BY luc DESC LIMIT 100`,
  )
    .bind(...ids)
    .all();
  return c.json({ items: results });
});

buoc.post("/giai-trinh", async (c) => {
  const user = c.get("user");
  const body = await c.req
    .json<{ entity_type?: string; entity_id?: string; ly_do?: string; ghi_chu?: string; loai_loi?: string; bang_chung?: string; bang_chung_anh?: unknown }>()
    .catch(() => ({}) as Record<string, string>);
  const type = String(body.entity_type || "");
  const id = String(body.entity_id || "").trim();
  const lyDo = String(body.ly_do || "").trim();
  if (!["phieu_gui", "phieu_sc", "phieu_sc_ct", "phieu_tra"].includes(type) || !id) return c.json({ error: "INVALID_ENTITY_TYPE" }, 400);
  if (!lyDo) return c.json({ error: "MISSING_LY_DO_CHAM" }, 400);
  const ghiChu = String(body.ghi_chu || "").trim().slice(0, 1000) || null;
  const loaiLoi = String(body.loai_loi || "");
  if (!LOAI_LOI[loaiLoi]) return c.json({ error: "MISSING_LOAI_LOI" }, 400);
  const bangChung = String(body.bang_chung || "").trim().slice(0, 2000) || null;
  const anhIn = Array.isArray(body.bang_chung_anh) ? body.bang_chung_anh : [];
  if (loaiLoi !== "ban_than" && !bangChung && anhIn.length === 0) return c.json({ error: "REQUIRE_BANG_CHUNG" }, 400);
  const cur = await buocHienTai(c.env.DB, type, id);
  if (!cur) return c.json({ error: "NOT_FOUND" }, 404);
  const def = BUOC_MAP[cur.gd];
  if (!def || def.ket_thuc) return c.json({ error: "WRONG_STATE" }, 400);

  // Xac dinh vai tro giai trinh + quyen.
  let vai: "ktv" | "gs" | "bo" | null = null;
  const laChuKtv = !!cur.ktv && (cur.ktv === user.email || cur.ktvHo === user.email);
  if (def.giai_trinh === "ktv") {
    if (laChuKtv && (user.la_ktv_dvbh || user.la_ve_tinh)) vai = "ktv";
    else if (user.la_giam_sat && cur.ktv && (await isGsOfKtv(c.env.DB, user.email, cur.ktv))) vai = "gs";
    else if (user.la_qtri || user.la_admin_bh) vai = "bo";
  } else if (def.giai_trinh === "bo") {
    const chu = def.chu;
    if (user.la_qtri || (chu === "kho" && user.la_kho) || (chu === "admin" && user.la_admin_bh) || (chu === "nv" && (user.la_nv_sua_chua || user.la_admin_bh)) || (chu === "ketoan" && user.la_ke_toan)) vai = "bo";
  }
  if (!vai) return c.json({ error: "FORBIDDEN" }, 403);

  const ben = await c.env.DB.prepare("SELECT ben FROM settings_ly_do_cham_bh WHERE noi_dung = ?").bind(lyDo).first<{ ben: string | null }>();
  // 16/11/2026: ly do phai hop voi buoc (VD buoc Kho khong chon "Do sua chua cham").
  if (ben?.ben && BEN_THEO_CHU[def.chu] && !BEN_THEO_CHU[def.chu].includes(ben.ben)) return c.json({ error: "LY_DO_KHONG_HOP_BUOC" }, 400);
  const qua = await soGioQua(c.env.DB, cur.gd, cur.tu);
  // Anh bang chung luu tren Google Drive (chi luu link trong D1) - tai len TRUOC khi ghi giai trinh.
  let anhUrls: string[] = [];
  try {
    anhUrls = await chuanHoaAnh(c.env, anhIn, `giai_trinh_${id}`);
  } catch (e) {
    return c.json({ error: e instanceof AnhLoi ? e.code : "UPLOAD_FAILED" }, 400);
  }
  await c.env.DB.prepare(
    "INSERT INTO giai_trinh_bh (entity_type, entity_id, giai_doan, vai_tro, ly_do, ben, ghi_chu, qua_gio, nguoi, luc, loai_loi, bang_chung, bang_chung_anh) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  )
    .bind(type, id, cur.gd, vai, lyDo, ben?.ben ?? null, ghiChu, qua, user.email, nowVN(), loaiLoi, bangChung, anhUrls.length ? JSON.stringify(anhUrls) : null)
    .run();
  const vaiLabel = vai === "ktv" ? "KTV" : vai === "gs" ? "Giám sát" : "BO";
  // Khong dung cum "Lý do chậm" de hook addLog khong ghi trung giai trinh.
  await addLog(c.env.DB, type as LogEntityType, id, null, null, user.email, `📝 Giải trình bước ${def.so} (${vaiLabel}) [${LOAI_LOI[loaiLoi]}]: ${lyDo}${ghiChu ? " | " + ghiChu : ""}${bangChung ? " | Bằng chứng: " + bangChung : ""}${anhUrls.length ? ` (kèm ${anhUrls.length} ảnh)` : ""}`);
  // 23/11/2026: go viec khoi App Nhiem vu ngay (loi cong khong lam hong nghiep vu; anh chup 30 phut se don).
  c.executionCtx.waitUntil(xongViec(c.env, [idViecGt(id, cur.gd)]).then(() => undefined).catch(() => undefined));
  return c.json({ ok: true, vai });
});

// 23/11/2026: lien thong App Nhiem vu eOffice - trang thai + xem truoc + day ngay (Admin he thong / Admin BH).
buoc.get("/cong-nhiem-vu", async (c) => {
  const user = c.get("user");
  if (!user.la_qtri && !user.la_admin_bh) return c.json({ error: "FORBIDDEN" }, 403);
  const r = await c.env.DB.prepare("SELECT value FROM sync_state WHERE key = 'cong_nv_last'").first<{ value: string }>();
  let last: unknown = null;
  try { last = r ? JSON.parse(r.value) : null; } catch { last = null; }
  let xemTruoc: { email: string; so: number; khan: number; mau: string[] }[] | undefined;
  if (c.req.query("xem_truoc") === "1") {
    const ds = await dungViecGiaiTrinh(c.env);
    xemTruoc = ds.filter((d) => d.items.length).map((d) => ({ email: d.email, so: d.items.length, khan: d.items.filter((i) => i.khan).length, mau: d.items.slice(0, 3).map((i) => i.title) }));
  }
  return c.json({ co_khoa: !!c.env.TASK_FEED_KEY, last, xem_truoc: xemTruoc });
});
buoc.post("/cong-nhiem-vu/day", async (c) => {
  const user = c.get("user");
  if (!user.la_qtri && !user.la_admin_bh) return c.json({ error: "FORBIDDEN" }, 403);
  if (!c.env.TASK_FEED_KEY) return c.json({ error: "CHUA_CO_KHOA" }, 400);
  return c.json(await dayGiaiTrinhLenCong(c.env));
});
buoc.post("/cong-nhiem-vu/thu", async (c) => {
  const user = c.get("user");
  if (!user.la_qtri) return c.json({ error: "FORBIDDEN" }, 403);
  return c.json(await thuKhoa(c.env));
});

export default buoc;
