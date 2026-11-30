import { Hono } from "hono";
import type { AppUser, Env } from "../types";
import { verifySessionMiddleware } from "../middleware/session";
import { loadUser } from "../middleware/loadUser";
import { mienScope } from "../lib/mien";
import { parsePage } from "../lib/pagination";
import { dongBoThieuHang, HANG_VE_CHO_DX_SQL, huyThieuHang, THB_MO_LOCAL } from "../lib/thieuHang";
import { chuyenThieuHangSangDat } from "../lib/thbSangDat";

// /api/thieu-hang (04/11/2026) - yeu cau thieu linh kien gui sang linh-kien-app (lib/thieuHang.ts, migration 0026).
const r = new Hono<{ Bindings: Env }>();
r.use("*", verifySessionMiddleware, loadUser);

const xemDuoc = (u: AppUser) => u.la_admin_bh || u.la_qtri || u.la_kho || u.la_ke_toan || u.la_giam_sat || u.la_view || u.la_nv_sua_chua;
const quanLy = (u: AppUser) => u.la_admin_bh || u.la_qtri;
const DONG_CAN_XEM = ["Kho xac nhan hang da ve", "Kho tu choi", "Mua hang tu choi"];

const SELECT = `SELECT t.*, l.ten_lk, p.case_id, p.id AS parent_id, p.mien, g.nguoi_tao AS ktv, u.trang_thai AS unit_trang_thai, u.nguoi_sua_chua,
    CASE WHEN ${HANG_VE_CHO_DX_SQL()} THEN 1 ELSE 0 END AS cho_de_xuat,
    (SELECT ten FROM users WHERE email = t.nguoi_bao) AS nguoi_bao_ten
  FROM thieu_hang_bh t
  JOIN phieu_sua_chua_bh_ct u ON u.id = t.unit_id
  JOIN phieu_sua_chua_bh p ON p.id = u.parent_id
  LEFT JOIN phieu_gui_bh g ON g.id = p.phieu_gui_id
  LEFT JOIN linh_kien_bh l ON l.ma_lk = t.ma_lk`;

// GET /api/thieu-hang?nhom=mo|da_ve|cho_de_xuat|can_xem|dong|tat_ca&q=&limit=&offset=
r.get("/", async (c) => {
  const user = c.get("user");
  if (!xemDuoc(user)) return c.json({ error: "FORBIDDEN" }, 403);
  const { limit, offset } = parsePage(c);
  const nhom = c.req.query("nhom") || "mo";
  const q = (c.req.query("q") ?? "").trim().toLowerCase();
  const ms = mienScope(user, "p");
  const base: string[] = ["1=1"];
  const binds: unknown[] = [];
  if (q) {
    base.push("(LOWER(t.unit_id) LIKE ? OR LOWER(COALESCE(t.ticket_id,'')) LIKE ? OR LOWER(t.ma_lk) LIKE ? OR LOWER(COALESCE(l.ten_lk,'')) LIKE ? OR LOWER(COALESCE(p.case_id,'')) LIKE ? OR LOWER(COALESCE(p.tim_kiem,'')) LIKE ?)");
    binds.push(...Array(6).fill(`%${q}%`));
  }
  const whereBase = base.join(" AND ") + ms.sql;
  const bindBase = [...binds, ...ms.binds];
  const nhomSql: Record<string, string> = {
    mo: `t.trang_thai IN (${THB_MO_LOCAL.map((x) => `'${x}'`).join(",")})`,
    da_ve: "t.trang_thai = 'Kho xac nhan hang da ve'",
    cho_de_xuat: HANG_VE_CHO_DX_SQL(), // v1.164: hang da ve, don vi dang sua, chua de xuat dung ma LK
    can_xem: `t.da_xem = 0 AND t.trang_thai IN (${DONG_CAN_XEM.map((x) => `'${x}'`).join(",")})`,
    dong: `t.trang_thai NOT IN (${THB_MO_LOCAL.map((x) => `'${x}'`).join(",")})`,
    tat_ca: "1=1",
  };
  const ns = nhomSql[nhom] ?? nhomSql.mo;
  const db = c.env.DB;
  const [list, tong, dem] = await Promise.all([
    db.prepare(`${SELECT} WHERE ${whereBase} AND ${ns} ORDER BY t.da_xem ASC, t.updated_at DESC, t.id DESC LIMIT ? OFFSET ?`).bind(...bindBase, limit, offset).all(),
    db.prepare(`SELECT COUNT(*) AS n FROM thieu_hang_bh t JOIN phieu_sua_chua_bh_ct u ON u.id = t.unit_id JOIN phieu_sua_chua_bh p ON p.id = u.parent_id LEFT JOIN linh_kien_bh l ON l.ma_lk = t.ma_lk WHERE ${whereBase} AND ${ns}`).bind(...bindBase).first<{ n: number }>(),
    db
      .prepare(
        `SELECT ${Object.entries(nhomSql).map(([k, v]) => `SUM(CASE WHEN ${v} THEN 1 ELSE 0 END) AS ${k}`).join(", ")}
         FROM thieu_hang_bh t JOIN phieu_sua_chua_bh_ct u ON u.id = t.unit_id JOIN phieu_sua_chua_bh p ON p.id = u.parent_id LEFT JOIN linh_kien_bh l ON l.ma_lk = t.ma_lk WHERE ${whereBase}`,
      )
      .bind(...bindBase)
      .first<Record<string, number | null>>(),
  ]);
  const counts: Record<string, number> = {};
  for (const k of Object.keys(nhomSql)) counts[k] = Number(dem?.[k] ?? 0);
  return c.json({ rows: list.results, total: tong?.n ?? 0, counts });
});

// GET /api/thieu-hang/don-vi/:unitId - yeu cau thieu hang cua 1 don vi.
r.get("/don-vi/:unitId", async (c) => {
  const user = c.get("user");
  if (!xemDuoc(user) && !user.la_ktv_dvbh && !user.la_ve_tinh) return c.json({ error: "FORBIDDEN" }, 403);
  const { results } = await c.env.DB.prepare(`${SELECT} WHERE t.unit_id = ? ORDER BY t.id DESC`).bind(c.req.param("unitId")).all();
  return c.json({ rows: results });
});

// POST /api/thieu-hang/don-vi/:unitId - BO tu v1.176 (30/11/2026): khong bao thieu hang nua - can linh kien thi "+ Đề xuất linh kiện"
// (don dat ben app Dat LK tu kiem ton, thieu thi Cho hang).
r.post("/don-vi/:unitId", (c) =>
  c.json({ error: "DA_BO_BAO_THIEU", message: "Đã bỏ báo thiếu hàng — cần linh kiện thì bấm \"+ Đề xuất linh kiện\"; app Đặt linh kiện tự kiểm tồn, thiếu thì đơn chờ hàng." }, 410),
);

// POST /api/thieu-hang/chuyen-dat - Admin BH / qtri chay ngay viec chuyen ticket thieu hang dang mo thanh don dat (cron 15 phut cung chay).
r.post("/chuyen-dat", async (c) => {
  if (!quanLy(c.get("user"))) return c.json({ error: "FORBIDDEN" }, 403);
  return c.json(await chuyenThieuHangSangDat(c.env, c.get("user").email));
});

// POST /api/thieu-hang/:id/huy - { ly_do } - rut lai bao thieu.
r.post("/:id/huy", async (c) => {
  const user = c.get("user");
  if (!quanLy(user)) return c.json({ error: "FORBIDDEN" }, 403);
  const body = await c.req.json<{ ly_do?: string }>().catch(() => ({}) as { ly_do?: string });
  const res = await huyThieuHang(c.env, Number(c.req.param("id")), user.email, (body.ly_do ?? "").trim().slice(0, 500));
  if (res.error) return c.json({ error: res.error }, res.error === "NOT_FOUND" ? 404 : 400);
  return c.json({ ok: true });
});

// POST /api/thieu-hang/da-xem - { ids } - Admin BH da nam ket qua (ticket da dong).
r.post("/da-xem", async (c) => {
  const user = c.get("user");
  if (!quanLy(user)) return c.json({ error: "FORBIDDEN" }, 403);
  const body = await c.req.json<{ ids?: number[] }>().catch(() => ({}) as { ids?: number[] });
  const ids = (body.ids ?? []).map(Number).filter((x) => Number.isInteger(x)).slice(0, 500);
  if (!ids.length) return c.json({ error: "MISSING_IDS" }, 400);
  const res = await c.env.DB.prepare(`UPDATE thieu_hang_bh SET da_xem = 1 WHERE id IN (SELECT value FROM json_each(?)) AND trang_thai NOT IN (${THB_MO_LOCAL.map(() => "?").join(",")})`).bind(JSON.stringify(ids), ...THB_MO_LOCAL).run();
  return c.json({ cap_nhat: res.meta.changes });
});

// POST /api/thieu-hang/dong-bo - gui yeu cau cho + keo trang thai ticket ngay (Admin BH / qtri).
r.post("/dong-bo", async (c) => {
  if (!quanLy(c.get("user"))) return c.json({ error: "FORBIDDEN" }, 403);
  return c.json(await dongBoThieuHang(c.env));
});

export default r;
