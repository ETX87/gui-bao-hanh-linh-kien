import { Hono } from "hono";
import type { Env, AppUser } from "../types";
import { verifySessionMiddleware } from "../middleware/session";
import { loadUser } from "../middleware/loadUser";
import { nowVN } from "../lib/vnTime";
import { nextSequentialId } from "../lib/idCounter";
import { addLog } from "../lib/logs";
import { parsePage } from "../lib/pagination";
import { eqFilters, distinctOpts, timeFilter, joinF, textFilters, numFilters, sortParam } from "../lib/filters";
import { kwClause, tenOf, tenLkOf } from "../lib/search";
import { HUONG_GOM_XAC_SQL } from "../lib/constants";
import { mienScope, mienAllowed } from "../lib/mien";
import { normVi } from "../lib/timKiem";
import { XAC_CHO_GOM, XAC_DX_CHO_GOM, XAC_KQ, XAC_KQ_LABEL, XAC_KQ_SQL, XAC_NGAY_PS_D, XAC_NGAY_PS_U, laDx, THUNG_CHUA_EO_SQL } from "../lib/xac";
import { parseVn, gioLamViecBetween, nowVnMs } from "../lib/sla";
import { DOI_TAC_ID_SQL, doiTacXacCuaToi } from "../lib/doiTac";
import { ghepBbbg, KL_NHAN, moTaXac, type BbbgDong, type XacUngVien } from "../lib/ghepBbbg";

// 13/11/2026 - Module quan ly tra xac linh kien (xem migrations/0031_thung_tra_xac.sql).
// Luong: don vi Doi moi + xu ly xac "Tra doi tac" -> danh sach "Xac cho gom" -> Admin BH tao thung tra xac,
// them / bot xac, nhap doi tac + ma EO -> gui Ke toan -> KT kiem tra, duyet (ket thuc, xac = da tra) hoac
// tra lai (bat buoc ly do). Admin sua thung (them / bot xac) toi khi KT duyet.

const xac = new Hono<{ Bindings: Env }>();
xac.use("*", verifySessionMiddleware, loadUser);

const isAdmin = (u: AppUser) => u.la_admin_bh || u.la_qtri;
const isKt = (u: AppUser) => u.la_ke_toan || u.la_qtri;
const canView = (u: AppUser) => isAdmin(u) || isKt(u) || u.la_view || u.la_giam_sat || u.la_tra_xac;

// 16/11/2026 (v1.142) - vai tro "Tra xac": "nhìn thấy menu trả xác và có quyền xác nhận trả xác cho các đối tác được quyền xử lý". Chot: lam DUNG
// phan viec cua Admin BH trong module nay (xac cho gom, ket qua xac, tao / sua thung, them / bot xac, gui Ke toan) nhung CHI voi xac / thung cua
// doi tac duoc gan (user_doi_tac_bh); Ke toan van duyet thung. pv = null (Admin BH / qtri, khong gioi han) | number[] (Tra xac) | undefined (khong co quyen).
type PhamVi = number[] | null | undefined;
const PV_SQL = (cot: string, pv: PhamVi) => (Array.isArray(pv) ? { sql: ` AND ${cot} IN (SELECT value FROM json_each(?))`, binds: [JSON.stringify(pv)] } : { sql: "", binds: [] as string[] });
const trongPv = (pv: PhamVi, doiTacId: number | null) => pv === null || (Array.isArray(pv) && doiTacId !== null && pv.includes(doiTacId));

const LK_XAC = "COALESCE(u.ma_lk_nhan, p.ma_lk)"; // xac Doi moi tinh theo B (linh kien thuc te gui ve)
const LK_DOI = `COALESCE(u.ma_lk_thuc_te, ${LK_XAC})`; // C (doi moi), mac dinh = B
const KH_CASE = "(SELECT json_extract(cs.data, '$.khach_hang') FROM case_lookup_snapshot cs WHERE cs.case_id = p.case_id)";

// 16/11/2026: 1 "xac" = 1 dong cua 2 nguon gop chung (UNION ALL), cung bo cot:
//   - loai 'doi_moi'  : don vi Doi moi + xu ly xac "Tra doi tac" (xac = LK B, SL 1)       - bang phieu_sua_chua_bh_ct
//   - loai 'tru_no'   : (v1.166) don vi Xac nhan tru cong no + "Tra doi tac" - cung bang, cung cach tinh nhu 'doi_moi'
//   - loai 'sua_chua' : linh kien cap cho sua chua da xuat (xac = LK cu thao ra, SL de xuat) - bang de_xuat_linh_kien_bh
// condU (alias u, p, g) / condD (alias d, u, p, g) = dieu kien rieng tung nguon; ben ngoai loc theo cot x.*.
function xacFrom(condU: string, condD: string): string {
  return `FROM (
    SELECT u.id, CASE WHEN u.huong_xu_ly = 'xac_nhan_tru_no' THEN 'tru_no' WHEN u.huong_xu_ly = 'tu_choi' THEN 'huy' ELSE 'doi_moi' END AS loai, u.id AS unit_id, u.parent_id, 1 AS so_luong, p.ma_lk, u.ma_lk_nhan, ${LK_XAC} AS ma_lk_xac,
      u.ma_lk_thuc_te, ${LK_DOI} AS ma_lk_doi, p.case_id, p.mien, p.mo_ta_loi, p.tim_kiem, g.nguoi_tao AS ktv, ${KH_CASE} AS khach_hang,
      u.trang_thai, u.xac_tt, u.thung_xac_id, u.xac_xl_boi, u.xac_xl_luc, u.xac_xl_ghi_chu, u.nguoi_sua_chua,
      u.created_at, u.updated_at, COALESCE(u.xac_xl_luc, u.updated_at) AS ngay_xl, ${DOI_TAC_ID_SQL("p")} AS doi_tac_id, u.xac_kien AS kien,
      ${XAC_NGAY_PS_U} AS ngay_ps
    FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id LEFT JOIN phieu_gui_bh g ON g.id = p.phieu_gui_id
    WHERE ${condU}
    UNION ALL
    SELECT d.id, 'sua_chua', d.unit_id, u.parent_id, COALESCE(d.sl_dung, d.so_luong), p.ma_lk, u.ma_lk_nhan, d.ma_lk,
      d.ma_lk, d.ma_lk, p.case_id, p.mien, p.mo_ta_loi, p.tim_kiem, g.nguoi_tao, ${KH_CASE},
      u.trang_thai, d.xac_tt, d.thung_xac_id, d.xac_xl_boi, d.xac_xl_luc, d.xac_xl_ghi_chu, u.nguoi_sua_chua,
      d.created_at, COALESCE(d.kho_xuat_luc, d.updated_at), COALESCE(d.xac_xl_luc, d.kho_xuat_luc, d.updated_at), ${DOI_TAC_ID_SQL("p")}, d.xac_kien,
      ${XAC_NGAY_PS_D}
    FROM de_xuat_linh_kien_bh d JOIN phieu_sua_chua_bh_ct u ON u.id = d.unit_id JOIN phieu_sua_chua_bh p ON p.id = u.parent_id
      LEFT JOIN phieu_gui_bh g ON g.id = p.phieu_gui_id
    WHERE ${condD}
  ) x`;
}
const XAC_COLS = `x.id, x.loai, x.unit_id, x.parent_id, x.so_luong, x.ma_lk, x.ma_lk_nhan, x.ma_lk_xac, x.ma_lk_thuc_te, x.ma_lk_doi,
  x.case_id, x.mien, x.mo_ta_loi, x.ktv, x.khach_hang, x.trang_thai, x.xac_tt, x.thung_xac_id, x.xac_xl_boi, x.xac_xl_luc,
  x.xac_xl_ghi_chu, x.nguoi_sua_chua, x.created_at, x.updated_at, x.ngay_xl, x.doi_tac_id, x.kien,
  (SELECT dt.ten FROM doi_tac_bh dt WHERE dt.id = x.doi_tac_id) AS doi_tac`;
const XAC_NGOAI_U = `u.huong_xu_ly IN (${HUONG_GOM_XAC_SQL}) AND u.xac_tt IN (${XAC_KQ_SQL})`;
const XAC_NGOAI_D = `d.xac_tt IN (${XAC_KQ_SQL})`;


// 16/11/2026: loc kieu Excel giong Don BH - loai xac, ket qua, LK A / B / C, KTV gui, NV sua, mien + loc chu tren cot + sap xep.
const LOC_UNIT = { doi_tac: "(SELECT dt.ten FROM doi_tac_bh dt WHERE dt.id = x.doi_tac_id)", loai: "x.loai", kq: "x.xac_tt", nguoi_gui: "x.ktv", nv: "x.nguoi_sua_chua", lk_a: "x.ma_lk", lk_b: "x.ma_lk_xac", lk: "x.ma_lk_doi", mien: "x.mien" };
const TXT_UNIT = {
  f_id: "x.id || ' ' || x.unit_id",
  f_case: { expr: "x.case_id || ' ' || COALESCE(x.khach_hang,'')", normExpr: "x.tim_kiem" },
  f_mota: { expr: "x.mo_ta_loi", normExpr: "x.tim_kiem" },
};
const SORT_UNIT: Record<string, string> = { doi_tac: "(SELECT dt.ten FROM doi_tac_bh dt WHERE dt.id = x.doi_tac_id)", id: "x.id", loai: "x.loai", lk: "x.ma_lk_xac", c: "x.ma_lk_doi", sl: "x.so_luong", ktv: "x.ktv", case: "x.case_id", mien: "x.mien", cn: "x.updated_at", xl: "x.ngay_xl", kq: "x.xac_tt" };
const UNIT_KW = ["x.id", "x.unit_id", "x.case_id", "x.ma_lk", "x.ma_lk_xac", tenLkOf("x.ma_lk_xac"), "x.ktv", tenOf("x.ktv"), "x.mo_ta_loi"];

// 30/11/2026 (v1.174) - "Kiểm soát xác linh kiện / Đối chiếu tồn kho xác": TAT CA xac (cho gom + trong thung + da xu ly khac),
// kem tinh trang (TT_XAC) + moc tuoi xac chua tra (MOC_XAC, tinh tu ngay phat sinh xac x.ngay_ps - lib/xac.ts XAC_NGAY_PS_*).
const XAC_ALL_U = `((${XAC_CHO_GOM}) OR u.thung_xac_id IS NOT NULL OR (${XAC_NGOAI_U}))`;
const XAC_ALL_D = `((${XAC_DX_CHO_GOM}) OR d.thung_xac_id IS NOT NULL OR (${XAC_NGOAI_D}))`;
const XAC_ALL_FROM = `${xacFrom(XAC_ALL_U, XAC_ALL_D)} LEFT JOIN thung_xac_bh tx ON tx.id = x.thung_xac_id`;
// cho_gom | thung_nhap | cho_kt | da_tra | ngoai. "Chua tra" = cho_gom + thung_nhap + cho_kt.
const TT_XAC = `(CASE WHEN x.thung_xac_id IS NULL THEN (CASE WHEN x.xac_tt IS NULL THEN 'cho_gom' ELSE 'ngoai' END)
  WHEN tx.trang_thai = 'da_duyet' THEN 'da_tra' WHEN tx.trang_thai = 'cho_ke_toan' THEN 'cho_kt' ELSE 'thung_nhap' END)`;
const TUOI_XAC = "(julianday('now', '+7 hours') - julianday(x.ngay_ps))"; // so ngay lich tu khi phat sinh xac
// Moc tuoi: duoi 1 thang (< 30 ngay) | 1 - 2 thang (30 - < 60) | 2 - 3 thang (60 - 90) | tren 3 thang (> 90 ngay); xac da tra / xu ly khac = NULL.
// 03/12/2026 (v1.191): tach "1_3t" cu thanh 1_2t + 2_3t ("dưới 1 tháng, trên 1 tháng, trên 2 tháng, lâu hơn 3 tháng"); link cu moc=1_3t FE tu doi.
const MOC_XAC = `(CASE WHEN ${TT_XAC} IN ('cho_gom','thung_nhap','cho_kt') THEN (CASE WHEN ${TUOI_XAC} < 30 THEN 'duoi_1t' WHEN ${TUOI_XAC} < 60 THEN '1_2t' WHEN ${TUOI_XAC} <= 90 THEN '2_3t' ELSE 'tren_3t' END) END)`;
const LOC_ALL = { ...LOC_UNIT, tt: TT_XAC, moc: MOC_XAC, thung: "x.thung_xac_id" };
const SORT_ALL: Record<string, string> = { ...SORT_UNIT, tt: TT_XAC, ps: "x.ngay_ps", tra: "tx.kt_luc", thung: "x.thung_xac_id" };

async function logThung(db: D1Database, id: string, tu: string | null, den: string | null, actor: string, ghi: string) {
  await db.prepare("INSERT INTO thung_xac_log_bh (thung_id, tu_trang_thai, den_trang_thai, nguoi_thuc_hien, thoi_gian, ghi_chu) VALUES (?, ?, ?, ?, ?, ?)").bind(id, tu, den, actor, nowVN(), ghi).run();
}

interface Thung {
  id: string;
  trang_thai: string;
  doi_tac: string | null;
  ma_eo: string | null;
  ghi_chu: string | null;
  mien: string | null;
  doi_tac_id?: number | null;
}
async function getThung(db: D1Database, id: string) {
  return db.prepare("SELECT * FROM thung_xac_bh WHERE id = ?").bind(id).first<Thung>();
}
const SUA_DUOC = ["nhap", "cho_ke_toan"]; // Admin them / bot xac toi khi KT duyet
// So kien: chuoi ngan, bo tien to "Thùng" / "Kiện" (VD "Thùng 1 + 2" -> "1 + 2"); rong -> NULL.
function chuanKien(raw: string | null | undefined): string | null {
  const v = String(raw ?? "").replace(/\s+/g, " ").trim().replace(/^(thùng|thung|kiện|kien)\s*/i, "").trim().slice(0, 40);
  return v || null;
}

// So xac (dong) trong thung - ca 2 nguon.
async function demXac(db: D1Database, thungId: string): Promise<number> {
  const r = await db
    .prepare("SELECT (SELECT COUNT(*) FROM phieu_sua_chua_bh_ct WHERE thung_xac_id = ?1) + (SELECT COUNT(*) FROM de_xuat_linh_kien_bh WHERE thung_xac_id = ?1) AS n")
    .bind(thungId)
    .first<{ n: number }>();
  return r?.n ?? 0;
}
// Ghi nhat ky len don vi (xac sua chua: don vi cua de xuat), giu nguyen trang thai don vi.
async function logXac(db: D1Database, id: string, actor: string, ghi: string) {
  const unitId = laDx(id) ? (await db.prepare("SELECT unit_id FROM de_xuat_linh_kien_bh WHERE id = ?").bind(id).first<{ unit_id: string }>())?.unit_id : id;
  if (!unitId) return;
  const st = await db.prepare("SELECT trang_thai FROM phieu_sua_chua_bh_ct WHERE id = ?").bind(unitId).first<{ trang_thai: string }>();
  await addLog(db, "phieu_sc_ct", unitId, st?.trang_thai ?? null, st?.trang_thai ?? null, actor, laDx(id) ? `Xác sửa chữa ${id}: ${ghi}` : `Xác: ${ghi}`);
}

// Doi tac hieu luc cua 1 xac (don vi / de xuat -> don cha).
async function doiTacCuaXac(db: D1Database, id: string): Promise<number | null> {
  const r = laDx(id)
    ? await db.prepare(`SELECT ${DOI_TAC_ID_SQL("p")} AS dt FROM de_xuat_linh_kien_bh d JOIN phieu_sua_chua_bh_ct u ON u.id = d.unit_id JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE d.id = ?`).bind(id).first<{ dt: number | null }>()
    : await db.prepare(`SELECT ${DOI_TAC_ID_SQL("p")} AS dt FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE u.id = ?`).bind(id).first<{ dt: number | null }>();
  return r?.dt ?? null;
}

// ---- Danh sach xac (cho gom / da xu ly ngoai thung) ----
xac.get("/xac", async (c) => {
  const user = c.get("user");
  const pv = await doiTacXacCuaToi(c.env.DB, user);
  if (pv === undefined && !user.la_view && !user.la_giam_sat) return c.json({ error: "FORBIDDEN" }, 403);
  const nq = c.req.query("nhom");
  const nhom = nq === "ngoai" ? "ngoai" : nq === "tat_ca" ? "tat_ca" : "cho_gom";
  const tatCa = nhom === "tat_ca";
  const { limit, offset } = parsePage(c, 20, 500);
  const ms0 = mienScope(user, "x");
  const pvs = PV_SQL("x.doi_tac_id", pv);
  const ms = { sql: ms0.sql + pvs.sql, binds: [...ms0.binds, ...pvs.binds] };
  const base = `${tatCa ? XAC_ALL_FROM : nhom === "ngoai" ? xacFrom(XAC_NGOAI_U, XAC_NGOAI_D) : xacFrom(XAC_CHO_GOM, XAC_DX_CHO_GOM)} WHERE 1 = 1${ms.sql}`;
  const locMap = tatCa ? LOC_ALL : LOC_UNIT;
  if (c.req.query("loc_only")) return c.json({ loc: await distinctOpts(c.env.DB, locMap, base, ms.binds) });
  const kw = kwClause(c.req.query("q"), UNIT_KW, ["x.tim_kiem"]);
  const f = joinF(
    eqFilters(c, locMap),
    timeFilter(c, "x.updated_at"),
    timeFilter(c, "x.ngay_xl", "xl"),
    ...(tatCa ? [timeFilter(c, "x.ngay_ps", "ps"), timeFilter(c, "tx.kt_luc", "tra")] : []),
    textFilters(c, TXT_UNIT),
  );
  const so = sortParam(c, tatCa ? SORT_ALL : SORT_UNIT);
  // Thung dang sua (de them xac): chi lay xac cung mien voi thung (mien NULL thi khong rang buoc).
  const mienThung = c.req.query("mien_thung");
  const mt = mienThung ? { sql: " AND (x.mien = ? OR x.mien IS NULL)", binds: [mienThung] } : { sql: "", binds: [] as string[] };
  const where = `${base}${kw.sql}${f.sql}${mt.sql}`;
  const binds = [...ms.binds, ...kw.binds, ...f.binds, ...mt.binds];
  const [rows, tot] = await Promise.all([
    c.env.DB.prepare(
      `SELECT ${XAC_COLS}${tatCa ? `, x.ngay_ps, ${TT_XAC} AS tinh_trang, CAST(${TUOI_XAC} AS INTEGER) AS tuoi_ngay, tx.trang_thai AS thung_tt, tx.ma_eo AS thung_eo, tx.gui_kt_luc AS thung_gui_kt, tx.kt_luc AS ngay_tra` : ""} ${where}
       ORDER BY ${so ? `${so.expr} ${so.dir}, ` : nhom === "ngoai" ? "x.ngay_xl DESC, " : tatCa ? "x.ngay_ps, " : ""}x.updated_at, x.id LIMIT ? OFFSET ?`,
    )
      .bind(...binds, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(x.so_luong), 0) AS sl ${where}`).bind(...binds).first<{ n: number; sl: number }>(),
  ]);
  return c.json({ xac: rows.results, total: tot?.n ?? 0, tong_sl: tot?.sl ?? 0 });
});

// ---- Kiem soat xac linh kien (30/11/2026, v1.174) ----
// Nguyen van: "Kiểm soát xác linh kiện / Đối chiếu tồn kho xác linh kiện ... bao nhiêu xác chưa trả, xác tồn chia theo các mốc dưới 1 tháng,
// 1 - 3 tháng, trên 3 tháng, xác đã trả xong, xác đang chờ kế toán duyệt, tốc độ trả xác theo hãng, tốc độ kế toán duyệt xác tb (theo giờ làm việc)".
// Cung pham vi voi danh sach (mien + doi tac duoc gan cua vai tro Tra xac). FE bam so -> GET /xac?nhom=tat_ca + bo loc tt / moc / doi_tac.
xac.get("/kiem-soat", async (c) => {
  const user = c.get("user");
  if (!canView(user)) return c.json({ error: "FORBIDDEN" }, 403);
  const pv = await doiTacXacCuaToi(c.env.DB, user);
  const pvXem: PhamVi = isKt(user) || user.la_view || user.la_giam_sat ? null : pv;
  const ms0 = mienScope(user, "x");
  const pvs = PV_SQL("x.doi_tac_id", pvXem);
  const binds = [...ms0.binds, ...pvs.binds];
  const where = `${XAC_ALL_FROM} WHERE 1 = 1${ms0.sql}${pvs.sql}`;
  const DT = "(SELECT dt.ten FROM doi_tac_bh dt WHERE dt.id = x.doi_tac_id)";
  const CHUA = "('cho_gom','thung_nhap','cho_kt')";
  const ms1 = mienScope(user, "t");
  const pvt = PV_SQL("t.doi_tac_id", pvXem);
  const [theoTt, theoDt, logs] = await Promise.all([
    // v1.191: them mien (MB / MN / NULL = chua khai bao) cho bang "ton theo moc x mien".
    c.env.DB.prepare(`SELECT tt, moc, mien, COUNT(*) AS n, SUM(sl) AS sl FROM (SELECT ${TT_XAC} AS tt, ${MOC_XAC} AS moc, NULLIF(x.mien, '') AS mien, x.so_luong AS sl ${where}) GROUP BY tt, moc, mien`)
      .bind(...binds)
      .all<{ tt: string; moc: string | null; mien: string | null; n: number; sl: number }>(),
    // Theo hang / doi tac: chua tra, cho KT, da tra; TB so ngay (lich) tu phat sinh xac -> KT duyet thung; xac chua tra lau nhat.
    c.env.DB.prepare(
      `SELECT dt, SUM(tt IN ${CHUA}) AS chua_tra, SUM(tt = 'cho_kt') AS cho_kt, SUM(tt = 'da_tra') AS da_tra,
              SUM(tt = 'da_tra' AND tra >= date('now', '+7 hours', '-29 days')) AS da_tra_30,
              AVG(CASE WHEN tt = 'da_tra' THEN julianday(tra) - julianday(ps) END) AS tb_ngay_tra,
              MAX(CASE WHEN tt IN ${CHUA} THEN tuoi END) AS lau_nhat
       FROM (SELECT ${DT} AS dt, ${TT_XAC} AS tt, x.ngay_ps AS ps, tx.kt_luc AS tra, ${TUOI_XAC} AS tuoi ${where})
       WHERE tt <> 'ngoai' GROUP BY dt ORDER BY chua_tra DESC, da_tra DESC`,
    )
      .bind(...binds)
      .all<{ dt: string | null; chua_tra: number; cho_kt: number; da_tra: number; da_tra_30: number; tb_ngay_tra: number | null; lau_nhat: number | null }>(),
    c.env.DB.prepare(
      `SELECT l.thung_id, l.tu_trang_thai AS tu, l.den_trang_thai AS den, l.thoi_gian, l.ghi_chu FROM thung_xac_log_bh l JOIN thung_xac_bh t ON t.id = l.thung_id
       WHERE 1 = 1${ms1.sql}${pvt.sql} ORDER BY l.thung_id, l.thoi_gian, l.id`,
    )
      .bind(...ms1.binds, ...pvt.binds)
      .all<{ thung_id: string; tu: string | null; den: string | null; thoi_gian: string; ghi_chu: string | null }>(),
  ]);
  // Toc do Ke toan duyet: moi lan "gui KT -> KT duyet / KT tra lai" trong nhat ky thung, tinh GIO LAM VIEC (v1.175: bo Chu nhat + chieu thu 7
  // tu 12:00 - lib/sla.ts gioLamViecBetween). "Huỷ gửi Kế toán" (Admin rut lai) khong tinh.
  const cut30 = nowVnMs() - 30 * 86400_000;
  const kt = { n: 0, sum: 0, max: 0, n30: 0, sum30: 0, duyet: 0, tra_lai: 0 };
  let cur = "";
  let since: number | null = null;
  for (const l of logs.results) {
    if (l.thung_id !== cur) {
      cur = l.thung_id;
      since = null;
    }
    if (l.tu === "cho_ke_toan" && l.den !== "cho_ke_toan") {
      const huy = (l.ghi_chu || "").startsWith("Huỷ gửi");
      if (since !== null && !huy) {
        const b = parseVn(l.thoi_gian);
        const h = gioLamViecBetween(since, b);
        kt.n++;
        kt.sum += h;
        kt.max = Math.max(kt.max, h);
        if (b >= cut30) {
          kt.n30++;
          kt.sum30 += h;
        }
        if (l.den === "da_duyet") kt.duyet++;
        else kt.tra_lai++;
      }
      since = null;
    }
    if (l.den === "cho_ke_toan" && l.tu !== "cho_ke_toan") since = parseVn(l.thoi_gian);
  }
  const r1 = (v: number | null | undefined) => (v == null ? null : Math.round(v * 10) / 10);
  return c.json({
    theo_tt: theoTt.results,
    theo_doi_tac: theoDt.results.map((r) => ({ ...r, tb_ngay_tra: r1(r.tb_ngay_tra), lau_nhat: r.lau_nhat == null ? null : Math.floor(r.lau_nhat) })),
    kt_duyet: {
      so_lan: kt.n,
      tb_gio: kt.n ? r1(kt.sum / kt.n) : null,
      lau_nhat_gio: kt.n ? r1(kt.max) : null,
      so_lan_30: kt.n30,
      tb_gio_30: kt.n30 ? r1(kt.sum30 / kt.n30) : null,
      duyet: kt.duyet,
      tra_lai: kt.tra_lai,
    },
  });
});

// Ket qua xac ngoai thung (hang loat): 'ngoai' | 'tieu_huy' | 'that_lac' | 'khong_co'; dua_lai = ve danh sach cho gom.
xac.post("/xac/ngoai", async (c) => {
  const user = c.get("user");
  const pv = await doiTacXacCuaToi(c.env.DB, user);
  if (pv === undefined) return c.json({ error: "FORBIDDEN" }, 403);
  type B = { ids?: string[]; ly_do?: string; dua_lai?: boolean; kq?: string };
  const body = await c.req.json<B>().catch(() => ({}) as B);
  const ids = [...new Set((body.ids || []).filter(Boolean))].slice(0, 500);
  if (!ids.length) return c.json({ error: "MISSING_IDS" }, 400);
  const kq = body.kq || "ngoai";
  if (!body.dua_lai && !(XAC_KQ as readonly string[]).includes(kq)) return c.json({ error: "INVALID_KQ" }, 400);
  const lyDo = (body.ly_do || "").trim().slice(0, 500) || null;
  const now = nowVN();
  let ok = 0;
  for (const id of ids) {
    const dx = laDx(id);
    if (Array.isArray(pv) && !trongPv(pv, await doiTacCuaXac(c.env.DB, id))) continue;
    const tbl = dx ? "de_xuat_linh_kien_bh AS d" : "phieu_sua_chua_bh_ct AS u";
    const a = dx ? "d" : "u";
    const r = body.dua_lai
      ? await c.env.DB.prepare(`UPDATE ${tbl} SET xac_tt = NULL, xac_xl_boi = NULL, xac_xl_luc = NULL, xac_xl_ghi_chu = NULL${dx ? ", xac_kq = CASE WHEN d.trang_thai = 'lien_ket' THEN 'tra_doi_tac' ELSE d.xac_kq END" : ""} WHERE ${a}.id = ? AND ${a}.xac_tt IN (${XAC_KQ_SQL}) AND ${a}.thung_xac_id IS NULL`).bind(id).run()
      : await c.env.DB.prepare(`UPDATE ${tbl} SET xac_tt = ?, xac_xl_boi = ?, xac_xl_luc = ?, xac_xl_ghi_chu = ? WHERE ${a}.id = ? AND ${dx ? XAC_DX_CHO_GOM : XAC_CHO_GOM}`).bind(kq, user.email, now, lyDo, id).run();
    if (r.meta.changes) {
      ok++;
      await logXac(c.env.DB, id, user.email, body.dua_lai ? "đưa lại danh sách chờ gom thùng trả xác" : `${XAC_KQ_LABEL[kq]}${lyDo ? ` | ${lyDo}` : ""}`);
    }
  }
  return c.json({ ok, bo_qua: ids.length - ok });
});

// ---- Thung tra xac ----
const LOC_THUNG = { nguoi_tao: "t.nguoi_tao", doi_tac: "t.doi_tac", mien: "t.mien", kt_boi: "t.kt_boi" };
// 25/11/2026 (v1.161): bang thung loc + sap xep kieu Excel tren tieu de cot (giong Xac cho gom).
const SO_XAC_SQL = "((SELECT COUNT(*) FROM phieu_sua_chua_bh_ct u WHERE u.thung_xac_id = t.id) + (SELECT COUNT(*) FROM de_xuat_linh_kien_bh d WHERE d.thung_xac_id = t.id))";
const TXT_THUNG = { f_id: "t.id", f_eo: "t.ma_eo", f_gc: "COALESCE(t.ly_do_tra_lai, '') || ' ' || COALESCE(t.ghi_chu, '')" };
const NUM_THUNG = { n: SO_XAC_SQL };
const SORT_THUNG: Record<string, string> = { id: "t.id", n: SO_XAC_SQL, dt: "t.doi_tac", eo: "t.ma_eo", mien: "t.mien", nt: "t.nguoi_tao", cn: "t.updated_at", kt: "t.kt_luc", tao: "t.created_at" };

xac.get("/thung", async (c) => {
  const user = c.get("user");
  if (!canView(user)) return c.json({ error: "FORBIDDEN" }, 403);
  const pv = await doiTacXacCuaToi(c.env.DB, user);
  const tt = (c.req.query("trang_thai") || "nhap").split(",").filter(Boolean);
  if (pv === undefined && tt.includes("nhap")) return c.json({ thung: [], total: 0, loc: {} });
  const { limit, offset } = parsePage(c, 20, 200);
  const ms0 = mienScope(user, "t");
  // Tra xac: chi thung cua doi tac duoc gan (Ke toan / View / GS van xem tat ca).
  const pvs = PV_SQL("t.doi_tac_id", isKt(user) || user.la_view || user.la_giam_sat ? null : pv);
  const ms = { sql: ms0.sql + pvs.sql, binds: [...ms0.binds, ...pvs.binds] };
  const ttSql = `t.trang_thai IN (${tt.map(() => "?").join(",")})`;
  const traLai = (c.req.query("tra_lai") === "1" ? " AND t.ly_do_tra_lai IS NOT NULL" : "") + (c.req.query("chua_eo") === "1" ? ` AND ${THUNG_CHUA_EO_SQL}` : "");
  const base = `FROM thung_xac_bh t WHERE ${ttSql}${traLai}${ms.sql}`;
  const bb = [...tt, ...ms.binds];
  if (c.req.query("loc_only")) return c.json({ loc: await distinctOpts(c.env.DB, LOC_THUNG, base, bb) });
  // Tim ca theo ma don vi / case / linh kien ben trong thung.
  const trong = "(SELECT group_concat(u.id || ' ' || COALESCE(p.case_id,'') || ' ' || COALESCE(u.ma_lk_nhan, p.ma_lk), ' ') FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE u.thung_xac_id = t.id)";
  const trongDx = "(SELECT group_concat(d.id || ' ' || d.unit_id || ' ' || d.ma_lk, ' ') FROM de_xuat_linh_kien_bh d WHERE d.thung_xac_id = t.id)";
  const tk = "(SELECT group_concat(p.tim_kiem, ' ') FROM phieu_sua_chua_bh p WHERE p.id IN (SELECT u.parent_id FROM phieu_sua_chua_bh_ct u WHERE u.thung_xac_id = t.id))";
  const kw = kwClause(c.req.query("q"), ["t.id", "t.ma_eo", "t.doi_tac", "t.ghi_chu", "t.nguoi_tao", tenOf("t.nguoi_tao"), trong, trongDx], [tk]);
  const f = joinF(eqFilters(c, LOC_THUNG), timeFilter(c, "t.created_at"), timeFilter(c, "t.updated_at", "cn"), timeFilter(c, "t.kt_luc", "kt"), textFilters(c, TXT_THUNG), numFilters(c, NUM_THUNG));
  const so = sortParam(c, SORT_THUNG);
  const where = `${base}${kw.sql}${f.sql}`;
  const binds = [...bb, ...kw.binds, ...f.binds];
  const [rows, tot] = await Promise.all([
    c.env.DB.prepare(
      `SELECT t.*, (SELECT COUNT(*) FROM phieu_sua_chua_bh_ct u WHERE u.thung_xac_id = t.id) + (SELECT COUNT(*) FROM de_xuat_linh_kien_bh d WHERE d.thung_xac_id = t.id) AS so_xac
       ${where} ORDER BY ${so ? `${so.expr} ${so.dir}, ` : ""}t.updated_at DESC LIMIT ? OFFSET ?`,
    )
      .bind(...binds, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) AS n ${where}`).bind(...binds).first<{ n: number }>(),
  ]);
  return c.json({ thung: rows.results, total: tot?.n ?? 0 });
});

xac.get("/thung/:id", async (c) => {
  const user = c.get("user");
  if (!canView(user)) return c.json({ error: "FORBIDDEN" }, 403);
  const t = await c.env.DB.prepare("SELECT * FROM thung_xac_bh WHERE id = ?").bind(c.req.param("id")).first<Thung & Record<string, unknown>>();
  if (!t) return c.json({ error: "NOT_FOUND" }, 404);
  if (!mienAllowed(user, t.mien)) return c.json({ error: "FORBIDDEN" }, 403);
  if (!(isKt(user) || user.la_view || user.la_giam_sat) && !trongPv(await doiTacXacCuaToi(c.env.DB, user), (t.doi_tac_id as number | null) ?? null)) return c.json({ error: "FORBIDDEN" }, 403);
  const [units, logs] = await Promise.all([
    c.env.DB.prepare(`SELECT ${XAC_COLS} ${xacFrom("u.thung_xac_id = ?1", "d.thung_xac_id = ?1")} ORDER BY x.ma_lk_xac, x.id`).bind(t.id).all(),
    c.env.DB.prepare("SELECT * FROM thung_xac_log_bh WHERE thung_id = ? ORDER BY id DESC").bind(t.id).all(),
  ]);
  return c.json({ thung: t, xac: units.results, logs: logs.results });
});

// Them xac vao thung (dung chung cho tao thung + them). Tra danh sach loi theo dong.
async function themXac(db: D1Database, t: Thung, ids: string[], actor: string, pv: PhamVi = null): Promise<{ ok: number; loi: { id: string; error: string }[]; mien: string | null }> {
  const loi: { id: string; error: string }[] = [];
  let ok = 0;
  let mien = t.mien;
  let doiTac = t.doi_tac_id ?? null;
  for (const id of ids) {
    const dx = laDx(id);
    const u = await db
      .prepare(
        dx
          ? `SELECT d.id, p.mien, ${DOI_TAC_ID_SQL("p")} AS doi_tac_id, (CASE WHEN ${XAC_DX_CHO_GOM} THEN 1 ELSE 0 END) AS hop_le FROM de_xuat_linh_kien_bh d JOIN phieu_sua_chua_bh_ct u ON u.id = d.unit_id JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE d.id = ?`
          : `SELECT u.id, p.mien, ${DOI_TAC_ID_SQL("p")} AS doi_tac_id, (CASE WHEN ${XAC_CHO_GOM} THEN 1 ELSE 0 END) AS hop_le FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE u.id = ?`,
      )
      .bind(id)
      .first<{ id: string; mien: string | null; doi_tac_id: number | null; hop_le: number }>();
    if (!u) {
      loi.push({ id, error: "NOT_FOUND" });
      continue;
    }
    if (!u.hop_le) {
      loi.push({ id, error: "XAC_KHONG_CHO_GOM" });
      continue;
    }
    if (mien && u.mien && u.mien !== mien) {
      loi.push({ id, error: "MIEN_MISMATCH" });
      continue;
    }
    // 16/11/2026 (v1.142): 1 thung 1 doi tac (doi tac cua xac dau tien neu thung chua chon); Tra xac chi xac cua doi tac duoc gan.
    if (pv !== null && !trongPv(pv, u.doi_tac_id)) {
      loi.push({ id, error: "NGOAI_DOI_TAC_DUOC_GAN" });
      continue;
    }
    if (doiTac && u.doi_tac_id && u.doi_tac_id !== doiTac) {
      loi.push({ id, error: "DOI_TAC_MISMATCH" });
      continue;
    }
    const r = dx
      ? await db.prepare(`UPDATE de_xuat_linh_kien_bh AS d SET thung_xac_id = ?, xac_tt = 'trong_thung' WHERE d.id = ? AND ${XAC_DX_CHO_GOM}`).bind(t.id, id).run()
      : await db.prepare(`UPDATE phieu_sua_chua_bh_ct AS u SET thung_xac_id = ?, xac_tt = 'trong_thung', updated_at = updated_at WHERE u.id = ? AND ${XAC_CHO_GOM}`).bind(t.id, id).run();
    if (!r.meta.changes) {
      loi.push({ id, error: "XAC_KHONG_CHO_GOM" });
      continue;
    }
    if (!mien && u.mien) {
      mien = u.mien;
      await db.prepare("UPDATE thung_xac_bh SET mien = ? WHERE id = ? AND mien IS NULL").bind(mien, t.id).run();
    }
    if (!doiTac && u.doi_tac_id) {
      doiTac = u.doi_tac_id;
      await db.prepare("UPDATE thung_xac_bh SET doi_tac_id = ?, doi_tac = COALESCE(doi_tac, (SELECT ten FROM doi_tac_bh WHERE id = ?)) WHERE id = ? AND doi_tac_id IS NULL").bind(doiTac, doiTac, t.id).run();
    }
    ok++;
    await logXac(db, id, actor, `đưa vào thùng trả xác ${t.id}`);
  }
  if (ok) {
    await db.prepare("UPDATE thung_xac_bh SET updated_at = ? WHERE id = ?").bind(nowVN(), t.id).run();
    await logThung(db, t.id, t.trang_thai, t.trang_thai, actor, `Thêm ${ok} xác: ${ids.filter((i) => !loi.some((l) => l.id === i)).join(", ")}`);
  }
  return { ok, loi, mien };
}

xac.post("/thung", async (c) => {
  const user = c.get("user");
  const pv = await doiTacXacCuaToi(c.env.DB, user);
  if (pv === undefined) return c.json({ error: "FORBIDDEN" }, 403);
  type BT = { doi_tac?: string; doi_tac_id?: number | null; ghi_chu?: string; ma_eo?: string; unit_ids?: string[] };
  const body = await c.req.json<BT>().catch(() => ({}) as BT);
  const ids = [...new Set((body.unit_ids || []).filter(Boolean))].slice(0, 500);
  // Doi tac: chon tu danh muc (doi_tac_id); khong chon -> lay theo xac dau tien. Tra xac chi duoc doi tac duoc gan.
  let dtId = body.doi_tac_id ? Number(body.doi_tac_id) : null;
  if (dtId && !trongPv(pv, dtId)) return c.json({ error: "NGOAI_DOI_TAC_DUOC_GAN" }, 403);
  if (!dtId && ids.length) dtId = await doiTacCuaXac(c.env.DB, ids[0]);
  if (Array.isArray(pv) && !trongPv(pv, dtId)) return c.json({ error: "NGOAI_DOI_TAC_DUOC_GAN" }, 403);
  const dtTen = dtId ? (await c.env.DB.prepare("SELECT ten FROM doi_tac_bh WHERE id = ?").bind(dtId).first<{ ten: string }>())?.ten ?? null : null;
  if (dtId && !dtTen) return c.json({ error: "DOI_TAC_KHONG_CO" }, 400);
  const id = await nextSequentialId(c.env.DB, "thung_xac_bh", "TX");
  const now = nowVN();
  await c.env.DB.prepare("INSERT INTO thung_xac_bh (id, trang_thai, doi_tac, doi_tac_id, ma_eo, ghi_chu, nguoi_tao, created_at, updated_at) VALUES (?, 'nhap', ?, ?, ?, ?, ?, ?, ?)")
    .bind(id, dtTen ?? ((body.doi_tac || "").trim() || null), dtId, (body.ma_eo || "").trim() || null, (body.ghi_chu || "").trim() || null, user.email, now, now)
    .run();
  await logThung(c.env.DB, id, null, "nhap", user.email, `Tạo thùng trả xác${dtTen ? ` — đối tác ${dtTen}` : ""}`);
  const r = ids.length ? await themXac(c.env.DB, { id, trang_thai: "nhap", doi_tac: dtTen, doi_tac_id: dtId, ma_eo: null, ghi_chu: null, mien: null }, ids, user.email, pv) : { ok: 0, loi: [] };
  return c.json({ id, ok: r.ok, loi: r.loi }, 201);
});

xac.patch("/thung/:id", async (c) => {
  const user = c.get("user");
  const t = await getThung(c.env.DB, c.req.param("id"));
  if (!t) return c.json({ error: "NOT_FOUND" }, 404);
  if (!mienAllowed(user, t.mien)) return c.json({ error: "FORBIDDEN" }, 403);
  // Admin sua khi nhap / cho KT; Ke toan sua (kiem tra, bo sung ma EO) khi cho KT. Tra xac nhu Admin voi thung cua doi tac duoc gan.
  const pv = await quyenThung(c.env.DB, user, t);
  const laQt = pv !== false;
  const duoc = (laQt && SUA_DUOC.includes(t.trang_thai)) || (isKt(user) && t.trang_thai === "cho_ke_toan");
  if (!duoc) return c.json({ error: SUA_DUOC.includes(t.trang_thai) ? "FORBIDDEN" : "WRONG_STATE" }, SUA_DUOC.includes(t.trang_thai) ? 403 : 400);
  const body = await c.req.json<{ doi_tac?: string; doi_tac_id?: number | null; ma_eo?: string; ghi_chu?: string }>().catch(() => ({}) as { doi_tac?: string; doi_tac_id?: number | null; ma_eo?: string; ghi_chu?: string });
  // 16/11/2026: doi doi tac theo danh muc - chi khi thung chua co xac khac doi tac; Tra xac chi doi tac duoc gan.
  if (laQt && body.doi_tac_id !== undefined && body.doi_tac_id !== (t.doi_tac_id ?? null)) {
    const dtId = body.doi_tac_id ? Number(body.doi_tac_id) : null;
    if (Array.isArray(pv) && !trongPv(pv, dtId)) return c.json({ error: "NGOAI_DOI_TAC_DUOC_GAN" }, 403);
    const dt = dtId ? await c.env.DB.prepare("SELECT ten FROM doi_tac_bh WHERE id = ?").bind(dtId).first<{ ten: string }>() : null;
    if (dtId && !dt) return c.json({ error: "DOI_TAC_KHONG_CO" }, 400);
    if (dtId) {
      const lech = await c.env.DB.prepare(`SELECT COUNT(*) AS n ${xacFrom("u.thung_xac_id = ?1", "d.thung_xac_id = ?1")} WHERE x.doi_tac_id IS NOT NULL AND x.doi_tac_id <> ?2`).bind(t.id, dtId).first<{ n: number }>();
      if (lech?.n) return c.json({ error: "DOI_TAC_MISMATCH", message: `Thùng có ${lech.n} xác của đối tác khác` }, 409);
    }
    await c.env.DB.prepare("UPDATE thung_xac_bh SET doi_tac_id = ?, doi_tac = ? WHERE id = ?").bind(dtId, dt?.ten ?? null, t.id).run();
    await logThung(c.env.DB, t.id, t.trang_thai, t.trang_thai, user.email, `Đối tác: ${t.doi_tac || "—"} → ${dt?.ten || "—"}`);
    t.doi_tac = dt?.ten ?? null;
    t.doi_tac_id = dtId;
  }
  const moi = {
    doi_tac: body.doi_tac === undefined || t.doi_tac_id ? t.doi_tac : body.doi_tac.trim().slice(0, 200) || null,
    ma_eo: body.ma_eo === undefined ? t.ma_eo : body.ma_eo.trim().slice(0, 100) || null,
    ghi_chu: body.ghi_chu === undefined ? t.ghi_chu : body.ghi_chu.trim().slice(0, 2000) || null,
  };
  const doi: string[] = [];
  if (moi.doi_tac !== t.doi_tac) doi.push(`Đối tác: ${t.doi_tac || "—"} → ${moi.doi_tac || "—"}`);
  if (moi.ma_eo !== t.ma_eo) doi.push(`Mã EO: ${t.ma_eo || "—"} → ${moi.ma_eo || "—"}`);
  if (moi.ghi_chu !== t.ghi_chu) doi.push("Sửa ghi chú");
  if (!doi.length) return c.json({ ok: true, doi: 0 });
  await c.env.DB.prepare("UPDATE thung_xac_bh SET doi_tac = ?, ma_eo = ?, ghi_chu = ?, updated_at = ? WHERE id = ?").bind(moi.doi_tac, moi.ma_eo, moi.ghi_chu, nowVN(), t.id).run();
  await logThung(c.env.DB, t.id, t.trang_thai, t.trang_thai, user.email, (laQt ? "" : "Kế toán: ") + doi.join(" | "));
  return c.json({ ok: true, doi: doi.length });
});

xac.post("/thung/:id/xac", async (c) => {
  const user = c.get("user");
  const t = await getThung(c.env.DB, c.req.param("id"));
  if (!t) return c.json({ error: "NOT_FOUND" }, 404);
  const pv = await quyenThung(c.env.DB, user, t);
  if (pv === false) return c.json({ error: "FORBIDDEN" }, 403);
  if (!mienAllowed(user, t.mien)) return c.json({ error: "FORBIDDEN" }, 403);
  if (!SUA_DUOC.includes(t.trang_thai)) return c.json({ error: "WRONG_STATE" }, 400);
  const body = await c.req.json<{ unit_ids?: string[] }>().catch(() => ({}) as { unit_ids?: string[] });
  const ids = [...new Set((body.unit_ids || []).filter(Boolean))].slice(0, 500);
  if (!ids.length) return c.json({ error: "MISSING_IDS" }, 400);
  return c.json(await themXac(c.env.DB, t, ids, user.email, pv));
});

xac.delete("/thung/:id/xac/:unitId", async (c) => {
  const user = c.get("user");
  const t = await getThung(c.env.DB, c.req.param("id"));
  if (!t) return c.json({ error: "NOT_FOUND" }, 404);
  if ((await quyenThung(c.env.DB, user, t)) === false) return c.json({ error: "FORBIDDEN" }, 403);
  if (!mienAllowed(user, t.mien)) return c.json({ error: "FORBIDDEN" }, 403);
  if (!SUA_DUOC.includes(t.trang_thai)) return c.json({ error: "WRONG_STATE" }, 400);
  const uid = c.req.param("unitId");
  const r = laDx(uid)
    ? await c.env.DB.prepare("UPDATE de_xuat_linh_kien_bh SET thung_xac_id = NULL, xac_tt = NULL, xac_kien = NULL WHERE id = ? AND thung_xac_id = ?").bind(uid, t.id).run()
    : await c.env.DB.prepare("UPDATE phieu_sua_chua_bh_ct SET thung_xac_id = NULL, xac_tt = NULL, xac_kien = NULL, updated_at = updated_at WHERE id = ? AND thung_xac_id = ?").bind(uid, t.id).run();
  if (!r.meta.changes) return c.json({ error: "NOT_FOUND" }, 404);
  await logXac(c.env.DB, uid, user.email, `bỏ khỏi thùng trả xác ${t.id} (về danh sách chờ gom)`);
  const con = await demXac(c.env.DB, t.id);
  // Thung rong -> bo rang buoc mien de them xac mien khac.
  await c.env.DB.prepare(`UPDATE thung_xac_bh SET updated_at = ?${con === 0 ? ", mien = NULL" : ""} WHERE id = ?`).bind(nowVN(), t.id).run();
  await logThung(c.env.DB, t.id, t.trang_thai, t.trang_thai, user.email, `Bỏ xác ${uid}`);
  return c.json({ ok: true });
});

// 26/11/2026 (v1.162): gan so kien (thung vat ly) cho nhieu xac trong thung - thay cot "Số Thùng" gop o tren BBBG lap tay.
// Body {ids, kien}: kien rong = xoa. Quyen nhu them / bot xac (Admin BH / Tra xac cua doi tac duoc gan, thung nhap / cho KT).
xac.patch("/thung/:id/kien", async (c) => {
  const user = c.get("user");
  const t = await getThung(c.env.DB, c.req.param("id"));
  if (!t) return c.json({ error: "NOT_FOUND" }, 404);
  if ((await quyenThung(c.env.DB, user, t)) === false) return c.json({ error: "FORBIDDEN" }, 403);
  if (!mienAllowed(user, t.mien)) return c.json({ error: "FORBIDDEN" }, 403);
  if (!SUA_DUOC.includes(t.trang_thai)) return c.json({ error: "WRONG_STATE" }, 400);
  const body = await c.req.json<{ ids?: string[]; kien?: string | null }>().catch(() => ({}) as { ids?: string[]; kien?: string | null });
  const ids = [...new Set((body.ids || []).filter(Boolean))].slice(0, 1000);
  if (!ids.length) return c.json({ error: "MISSING_IDS" }, 400);
  const kien = chuanKien(body.kien);
  const stmts = ids.map((id) =>
    laDx(id)
      ? c.env.DB.prepare("UPDATE de_xuat_linh_kien_bh SET xac_kien = ? WHERE id = ? AND thung_xac_id = ?").bind(kien, id, t.id)
      : c.env.DB.prepare("UPDATE phieu_sua_chua_bh_ct SET xac_kien = ?, updated_at = updated_at WHERE id = ? AND thung_xac_id = ?").bind(kien, id, t.id),
  );
  let ok = 0;
  for (let i = 0; i < stmts.length; i += 100) for (const r of await c.env.DB.batch(stmts.slice(i, i + 100))) ok += r.meta.changes ? 1 : 0;
  if (ok) {
    await c.env.DB.prepare("UPDATE thung_xac_bh SET updated_at = ? WHERE id = ?").bind(nowVN(), t.id).run();
    await logThung(c.env.DB, t.id, t.trang_thai, t.trang_thai, user.email, `${kien ? `Ghi kiện "${kien}"` : "Xoá kiện"} cho ${ok} xác`);
  }
  return c.json({ ok });
});

xac.delete("/thung/:id", async (c) => {
  const user = c.get("user");
  const t = await getThung(c.env.DB, c.req.param("id"));
  if (!t) return c.json({ error: "NOT_FOUND" }, 404);
  if ((await quyenThung(c.env.DB, user, t)) === false) return c.json({ error: "FORBIDDEN" }, 403);
  if (!mienAllowed(user, t.mien)) return c.json({ error: "FORBIDDEN" }, 403); // 25/11/2026 (v1.159)
  if (t.trang_thai !== "nhap") return c.json({ error: "WRONG_STATE" }, 400);
  if ((await demXac(c.env.DB, t.id)) > 0) return c.json({ error: "THUNG_CON_XAC" }, 400);
  await c.env.DB.batch([c.env.DB.prepare("DELETE FROM thung_xac_log_bh WHERE thung_id = ?").bind(t.id), c.env.DB.prepare("DELETE FROM thung_xac_bh WHERE id = ?").bind(t.id)]);
  return c.json({ ok: true });
});

// Quyen thao tac thung (Admin BH / qtri: moi thung; Tra xac: thung cua doi tac duoc gan). false = khong duoc.
async function quyenThung(db: D1Database, user: AppUser, t: Thung): Promise<PhamVi | false> {
  const pv = await doiTacXacCuaToi(db, user);
  if (pv === undefined) return false;
  if (Array.isArray(pv) && !trongPv(pv, t.doi_tac_id ?? null)) return false;
  return pv;
}

// Chuyen trang thai thung (CAS theo trang thai cu).
async function chuyen(db: D1Database, t: Thung, den: string, set: string, binds: unknown[], actor: string, ghi: string): Promise<boolean> {
  const r = await db.prepare(`UPDATE thung_xac_bh SET trang_thai = ?, updated_at = ?${set} WHERE id = ? AND trang_thai = ?`).bind(den, nowVN(), ...binds, t.id, t.trang_thai).run();
  if (!r.meta.changes) return false;
  await logThung(db, t.id, t.trang_thai, den, actor, ghi);
  return true;
}

xac.post("/thung/:id/gui-kt", async (c) => {
  const user = c.get("user");
  const t = await getThung(c.env.DB, c.req.param("id"));
  if (!t) return c.json({ error: "NOT_FOUND" }, 404);
  if ((await quyenThung(c.env.DB, user, t)) === false) return c.json({ error: "FORBIDDEN" }, 403);
  if (!mienAllowed(user, t.mien)) return c.json({ error: "FORBIDDEN" }, 403);
  if (t.trang_thai !== "nhap") return c.json({ error: "WRONG_STATE" }, 400);
  if (!t.ma_eo) return c.json({ error: "REQUIRE_MA_EO" }, 400);
  const n = await demXac(c.env.DB, t.id);
  if (!n) return c.json({ error: "THUNG_RONG" }, 400);
  const ok = await chuyen(c.env.DB, t, "cho_ke_toan", ", gui_kt_boi = ?, gui_kt_luc = ?, ly_do_tra_lai = NULL", [user.email, nowVN()], user.email, `Gửi Kế toán duyệt (${n} xác, EO ${t.ma_eo})`);
  return ok ? c.json({ ok: true }) : c.json({ error: "WRONG_STATE" }, 400);
});

xac.post("/thung/:id/huy-gui", async (c) => {
  const user = c.get("user");
  const t = await getThung(c.env.DB, c.req.param("id"));
  if (!t) return c.json({ error: "NOT_FOUND" }, 404);
  if ((await quyenThung(c.env.DB, user, t)) === false) return c.json({ error: "FORBIDDEN" }, 403);
  if (!mienAllowed(user, t.mien)) return c.json({ error: "FORBIDDEN" }, 403); // 25/11/2026 (v1.159): dong bo voi cac thao tac thung khac
  if (t.trang_thai !== "cho_ke_toan") return c.json({ error: "WRONG_STATE" }, 400);
  const ok = await chuyen(c.env.DB, t, "nhap", "", [], user.email, "Huỷ gửi Kế toán");
  return ok ? c.json({ ok: true }) : c.json({ error: "WRONG_STATE" }, 400);
});

xac.post("/thung/:id/kt-duyet", async (c) => {
  const user = c.get("user");
  if (!isKt(user)) return c.json({ error: "FORBIDDEN" }, 403);
  const t = await getThung(c.env.DB, c.req.param("id"));
  if (!t) return c.json({ error: "NOT_FOUND" }, 404);
  if (!mienAllowed(user, t.mien)) return c.json({ error: "FORBIDDEN" }, 403);
  if (t.trang_thai !== "cho_ke_toan") return c.json({ error: "WRONG_STATE" }, 400);
  const body = await c.req.json<{ ghi_chu?: string }>().catch(() => ({}) as { ghi_chu?: string });
  if (!t.ma_eo) return c.json({ error: "REQUIRE_MA_EO" }, 400);
  // 25/11/2026 (v1.159): thung dang cho KT van bot xac duoc -> bot het roi thi khong duyet thung rong (luat >= 1 xac).
  if (!(await demXac(c.env.DB, t.id))) return c.json({ error: "THUNG_RONG" }, 400);
  const now = nowVN();
  const ok = await chuyen(c.env.DB, t, "da_duyet", ", kt_boi = ?, kt_luc = ?, ly_do_tra_lai = NULL", [user.email, now], user.email, `Kế toán duyệt — kết thúc trả xác${body.ghi_chu?.trim() ? ` | ${body.ghi_chu.trim().slice(0, 500)}` : ""}`);
  if (!ok) return c.json({ error: "WRONG_STATE" }, 400);
  const { results } = await c.env.DB.prepare("SELECT id FROM phieu_sua_chua_bh_ct WHERE thung_xac_id = ?1 UNION ALL SELECT id FROM de_xuat_linh_kien_bh WHERE thung_xac_id = ?1").bind(t.id).all<{ id: string }>();
  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE phieu_sua_chua_bh_ct SET xac_tt = 'da_tra', updated_at = updated_at WHERE thung_xac_id = ?").bind(t.id),
    c.env.DB.prepare("UPDATE de_xuat_linh_kien_bh SET xac_tt = 'da_tra' WHERE thung_xac_id = ?").bind(t.id),
  ]);
  for (const u of results) await logXac(c.env.DB, u.id, user.email, `Kế toán duyệt thùng trả xác ${t.id} (EO ${t.ma_eo}) — đã trả đối tác`);
  return c.json({ ok: true, so_xac: results.length });
});

xac.post("/thung/:id/kt-tra-lai", async (c) => {
  const user = c.get("user");
  if (!isKt(user)) return c.json({ error: "FORBIDDEN" }, 403);
  const t = await getThung(c.env.DB, c.req.param("id"));
  if (!t) return c.json({ error: "NOT_FOUND" }, 404);
  if (!mienAllowed(user, t.mien)) return c.json({ error: "FORBIDDEN" }, 403);
  if (t.trang_thai !== "cho_ke_toan") return c.json({ error: "WRONG_STATE" }, 400);
  const body = await c.req.json<{ ly_do?: string }>().catch(() => ({}) as { ly_do?: string });
  const lyDo = (body.ly_do || "").trim().slice(0, 1000);
  if (!lyDo) return c.json({ error: "MISSING_LY_DO" }, 400);
  const ok = await chuyen(c.env.DB, t, "nhap", ", ly_do_tra_lai = ?, tra_lai_boi = ?, tra_lai_luc = ?", [lyDo, user.email, nowVN()], user.email, `Kế toán trả lại người gom thùng: ${lyDo}`);
  return ok ? c.json({ ok: true }) : c.json({ error: "WRONG_STATE" }, 400);
});


// ---- Import ket qua xac hang loat (16/11/2026) ----
// Nguyen van: "thêm tính năng import hàng loạt (có file mẫu kèm sheet hướng dẫn chi tiết có dữ liệu các lựa chọn mặc định cần
// setup theo)" - chot: import KET QUA XAC. Moi dong: ma xac (DH-..-n / DX-..) + ket qua + (ma thung khi dua vao thung) + ghi chu.
// POST /import {rows, ap_dung}: ap_dung=false -> chi kiem tra tung dong (xem truoc); true -> ghi cac dong hop le (theo lo, CAS).
// Ma thung "MOI" / "MOI-<ten>" (khong phan biet dau / hoa thuong) = tao thung moi, cung ten -> cung 1 thung.
const IMPORT_MAX = 1000;
const KQ_IMPORT: [string, string[]][] = [
  ["vao_thung", ["vao thung", "dua vao thung", "dua vao thung tra xac", "thung", "tra doi tac"]],
  ["tieu_huy", ["tieu huy", "xac da tieu huy", "da tieu huy"]],
  ["that_lac", ["that lac", "xac that lac"]],
  ["khong_co", ["khong co xac", "khong co"]],
  ["luu_kho", ["luu kho", "xac luu kho"]],
  ["ngoai", ["ngoai", "tra ngoai he thong", "da tra ngoai he thong", "da xu ly ngoai he thong", "xu ly ngoai"]],
  ["dua_lai", ["dua lai", "dua lai cho gom"]],
];
const chuan = (s: string) => normVi(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
function kqImport(raw: string): string | null {
  const n = chuan(raw);
  if (!n) return null;
  for (const [k, alias] of KQ_IMPORT) if (n === k.replace("_", " ") || alias.includes(n)) return k;
  return null;
}
const laThungMoi = (s: string) => /^moi(\s|$)/.test(chuan(s));

interface ImportRow { dong?: number; ma?: string; kq?: string; thung?: string; ghi_chu?: string }
interface XacInfo { id: string; mien: string | null; cho_gom: number; xac_tt: string | null; thung_xac_id: string | null; doi_tac_id: number | null }

async function layXac(db: D1Database, ids: string[]): Promise<Map<string, XacInfo>> {
  const out = new Map<string, XacInfo>();
  const units = ids.filter((i) => !laDx(i));
  const dxs = ids.filter((i) => laDx(i));
  for (let i = 0; i < units.length; i += 90) {
    const part = units.slice(i, i + 90);
    const { results } = await db
      .prepare(`SELECT u.id, p.mien, (CASE WHEN ${XAC_CHO_GOM} THEN 1 ELSE 0 END) AS cho_gom, u.xac_tt, u.thung_xac_id, ${DOI_TAC_ID_SQL("p")} AS doi_tac_id FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE u.id IN (${part.map(() => "?").join(",")}) AND u.huong_xu_ly IN (${HUONG_GOM_XAC_SQL})`)
      .bind(...part)
      .all<XacInfo>();
    for (const r of results) out.set(r.id, r);
  }
  for (let i = 0; i < dxs.length; i += 90) {
    const part = dxs.slice(i, i + 90);
    const { results } = await db
      .prepare(`SELECT d.id, p.mien, (CASE WHEN ${XAC_DX_CHO_GOM} THEN 1 ELSE 0 END) AS cho_gom, d.xac_tt, d.thung_xac_id, ${DOI_TAC_ID_SQL("p")} AS doi_tac_id FROM de_xuat_linh_kien_bh d JOIN phieu_sua_chua_bh_ct u ON u.id = d.unit_id JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE d.id IN (${part.map(() => "?").join(",")})`)
      .bind(...part)
      .all<XacInfo>();
    for (const r of results) out.set(r.id, r);
  }
  return out;
}

xac.post("/import", async (c) => {
  const user = c.get("user");
  if (!isAdmin(user)) return c.json({ error: "FORBIDDEN" }, 403);
  const body = await c.req.json<{ rows?: ImportRow[]; ap_dung?: boolean }>().catch(() => ({}) as { rows?: ImportRow[]; ap_dung?: boolean });
  const input = (body.rows || []).filter((r) => (r.ma || "").trim() || (r.kq || "").trim());
  if (!input.length) return c.json({ error: "MISSING_ROWS" }, 400);
  if (input.length > IMPORT_MAX) return c.json({ error: "IMPORT_QUA_NHIEU", message: `Tối đa ${IMPORT_MAX} dòng / lần.` }, 400);

  const ids = [...new Set(input.map((r) => (r.ma || "").trim().toUpperCase()).filter(Boolean))];
  const info = await layXac(c.env.DB, ids);
  const maThung = [...new Set(input.map((r) => (r.thung || "").trim().toUpperCase()).filter((t) => t && !laThungMoi(t)))];
  const thungs = new Map<string, Thung>();
  for (let i = 0; i < maThung.length; i += 90) {
    const part = maThung.slice(i, i + 90);
    const { results } = await c.env.DB.prepare(`SELECT * FROM thung_xac_bh WHERE id IN (${part.map(() => "?").join(",")})`).bind(...part).all<Thung>();
    for (const t of results) thungs.set(t.id, t);
  }

  const daGap = new Set<string>();
  const mienNhom = new Map<string, string | null>(); // mien cua tung thung (co san / moi) sau khi nhan cac dong truoc
  for (const t of thungs.values()) mienNhom.set(t.id, t.mien);
  // 25/11/2026 (v1.159): import "Vao thung" cung phai giu luat 1 thung 1 doi tac (v1.142) nhu duong bam tay (themXac) - truoc day bo sot.
  const dtNhom = new Map<string, number | null>();
  for (const t of thungs.values()) dtNhom.set(t.id, t.doi_tac_id ?? null);
  type Kq = { dong: number; ma: string; kq: string | null; thung: string | null; ghi_chu: string | null; ok: boolean; loi?: string };
  const out: Kq[] = input.map((r, i) => {
    const dong = r.dong ?? i + 2;
    const ma = (r.ma || "").trim().toUpperCase();
    const kq = kqImport(r.kq || "");
    const thungRaw = (r.thung || "").trim();
    const ghi = (r.ghi_chu || "").trim().slice(0, 500) || null;
    const base = { dong, ma, kq, thung: null as string | null, ghi_chu: ghi };
    const loi = (m: string): Kq => ({ ...base, ok: false, loi: m });
    if (!ma) return loi("Thiếu mã xác");
    if (daGap.has(ma)) return loi("Trùng mã xác trong file");
    daGap.add(ma);
    const x = info.get(ma);
    if (!x) return loi("Không tìm thấy xác (mã đơn vị Đổi mới DH-…-n hoặc mã đề xuất DX-…)");
    if (!mienAllowed(user, x.mien)) return loi("Xác thuộc miền khác miền bạn phụ trách");
    if (!kq) return loi(`Kết quả "${r.kq || ""}" không hợp lệ — xem sheet Hướng dẫn`);
    if (kq === "dua_lai") {
      if (!x.xac_tt || !(XAC_KQ as readonly string[]).includes(x.xac_tt) || x.thung_xac_id) return loi("Chỉ đưa lại được xác đang ở tab \"Đã xử lý khác\"");
      return { ...base, ok: true };
    }
    if (!x.cho_gom) return loi(x.thung_xac_id ? `Xác đang trong thùng ${x.thung_xac_id}` : x.xac_tt ? `Xác đã có kết quả: ${XAC_KQ_LABEL[x.xac_tt] || x.xac_tt}` : "Xác không ở danh sách chờ gom");
    if (kq !== "vao_thung") return { ...base, ok: true };
    if (!thungRaw) return loi("Kết quả \"Vào thùng\" cần cột Mã thùng (TX-… hoặc MOI)");
    let key: string;
    if (laThungMoi(thungRaw)) key = `MOI:${chuan(thungRaw)}`;
    else {
      const t = thungs.get(thungRaw.toUpperCase());
      if (!t) return loi(`Không tìm thấy thùng ${thungRaw}`);
      if (!SUA_DUOC.includes(t.trang_thai)) return loi(`Thùng ${t.id} đã được Kế toán duyệt — không thêm xác được`);
      if (!mienAllowed(user, t.mien)) return loi(`Thùng ${t.id} thuộc miền khác`);
      key = t.id;
    }
    const m = mienNhom.has(key) ? mienNhom.get(key)! : null;
    if (m && x.mien && m !== x.mien) return loi(`Xác miền ${x.mien} khác miền thùng (${m})`);
    const dt = dtNhom.get(key) ?? null;
    if (dt && x.doi_tac_id && dt !== x.doi_tac_id) return loi("Xác khác đối tác với thùng — 1 thùng chỉ chứa xác của 1 đối tác");
    if (!dt && x.doi_tac_id) dtNhom.set(key, x.doi_tac_id);
    if (!m && x.mien) mienNhom.set(key, x.mien);
    else if (!mienNhom.has(key)) mienNhom.set(key, null);
    return { ...base, thung: key, ok: true };
  });
  const tom = { tong: out.length, hop_le: out.filter((r) => r.ok).length, loi: out.filter((r) => !r.ok).length, thung_moi: [...new Set(out.filter((r) => r.ok && r.thung?.startsWith("MOI:")).map((r) => r.thung))].length };
  const hien = (r: Kq) => ({ ...r, thung: r.thung?.startsWith("MOI:") ? `Thùng mới (${r.thung.slice(4).toUpperCase()})` : r.thung });
  if (!body.ap_dung) return c.json({ rows: out.map(hien), ...tom });

  // ---- Ap dung ----
  const db = c.env.DB;
  const now = nowVN();
  const moiId = new Map<string, string>();
  for (const key of new Set(out.filter((r) => r.ok && r.thung?.startsWith("MOI:")).map((r) => r.thung!))) {
    const id = await nextSequentialId(db, "thung_xac_bh", "TX");
    const dtId = dtNhom.get(key) ?? null;
    await db
      .prepare("INSERT INTO thung_xac_bh (id, trang_thai, mien, doi_tac_id, doi_tac, ghi_chu, nguoi_tao, created_at, updated_at) VALUES (?, 'nhap', ?, ?, (SELECT ten FROM doi_tac_bh WHERE id = ?), ?, ?, ?, ?)")
      .bind(id, mienNhom.get(key) ?? null, dtId, dtId, `Tạo từ file import (${key.slice(4).toUpperCase()})`, user.email, now, now)
      .run();
    await logThung(db, id, null, "nhap", user.email, "Tạo thùng trả xác từ file import");
    moiId.set(key, id);
  }
  const stmts: D1PreparedStatement[] = [];
  const kind: ("upd" | "log")[] = [];
  const logStmt = (ma: string, ghi: string) => {
    const unitExpr = laDx(ma) ? "(SELECT unit_id FROM de_xuat_linh_kien_bh WHERE id = ?1)" : "?1";
    const text = laDx(ma) ? `Xác sửa chữa ${ma}: ${ghi}` : `Xác: ${ghi}`;
    return db
      .prepare(`INSERT INTO logs_bh (entity_type, entity_id, tu_trang_thai, den_trang_thai, nguoi_thuc_hien, thoi_gian, ghi_chu)
        SELECT 'phieu_sc_ct', ${unitExpr}, u.trang_thai, u.trang_thai, ?2, ?3, ?4 FROM phieu_sua_chua_bh_ct u WHERE u.id = ${unitExpr} AND changes() > 0`)
      .bind(ma, user.email, now, text);
  };
  const theoThung = new Map<string, string[]>();
  for (const r of out.filter((x) => x.ok)) {
    const dx = laDx(r.ma);
    const tbl = dx ? "de_xuat_linh_kien_bh AS d" : "phieu_sua_chua_bh_ct AS u";
    const a = dx ? "d" : "u";
    const choGom = dx ? XAC_DX_CHO_GOM : XAC_CHO_GOM;
    let ghi: string;
    if (r.kq === "vao_thung") {
      const tid = r.thung!.startsWith("MOI:") ? moiId.get(r.thung!)! : r.thung!;
      stmts.push(db.prepare(`UPDATE ${tbl} SET thung_xac_id = ?, xac_tt = 'trong_thung'${dx ? "" : ", updated_at = updated_at"} WHERE ${a}.id = ? AND ${choGom}`).bind(tid, r.ma));
      ghi = `đưa vào thùng trả xác ${tid} (import)`;
      theoThung.set(tid, [...(theoThung.get(tid) || []), r.ma]);
    } else if (r.kq === "dua_lai") {
      stmts.push(db.prepare(`UPDATE ${tbl} SET xac_tt = NULL, xac_xl_boi = NULL, xac_xl_luc = NULL, xac_xl_ghi_chu = NULL${dx ? ", xac_kq = CASE WHEN d.trang_thai = 'lien_ket' THEN 'tra_doi_tac' ELSE d.xac_kq END" : ""} WHERE ${a}.id = ? AND ${a}.xac_tt IN (${XAC_KQ_SQL}) AND ${a}.thung_xac_id IS NULL`).bind(r.ma));
      ghi = "đưa lại danh sách chờ gom thùng trả xác (import)";
    } else {
      stmts.push(db.prepare(`UPDATE ${tbl} SET xac_tt = ?, xac_xl_boi = ?, xac_xl_luc = ?, xac_xl_ghi_chu = ? WHERE ${a}.id = ? AND ${choGom}`).bind(r.kq, user.email, now, r.ghi_chu, r.ma));
      ghi = `${XAC_KQ_LABEL[r.kq!]} (import)${r.ghi_chu ? ` | ${r.ghi_chu}` : ""}`;
    }
    kind.push("upd");
    stmts.push(logStmt(r.ma, ghi));
    kind.push("log");
  }
  let ok = 0;
  for (let i = 0; i < stmts.length; i += 100) {
    const res = await db.batch(stmts.slice(i, i + 100));
    res.forEach((x, j) => {
      if (kind[i + j] === "upd" && x.meta.changes) ok++;
    });
  }
  for (const [tid, mas] of theoThung) {
    const m = [...mienNhom.entries()].find(([k]) => k === tid || moiId.get(k) === tid)?.[1] ?? null;
    await db.prepare(`UPDATE thung_xac_bh SET updated_at = ?${m ? ", mien = COALESCE(mien, ?)" : ""} WHERE id = ?`).bind(...(m ? [now, m, tid] : [now, tid])).run();
    const dtThung = [...dtNhom.entries()].find(([k]) => k === tid || moiId.get(k) === tid)?.[1] ?? null;
    if (dtThung) await db.prepare("UPDATE thung_xac_bh SET doi_tac_id = ?1, doi_tac = COALESCE(doi_tac, (SELECT ten FROM doi_tac_bh WHERE id = ?1)) WHERE id = ?2 AND doi_tac_id IS NULL").bind(dtThung, tid).run();
    await logThung(db, tid, null, null, user.email, `Thêm ${mas.length} xác từ file import: ${mas.slice(0, 30).join(", ")}${mas.length > 30 ? "…" : ""}`);
  }
  return c.json({ ok, bo_qua: tom.hop_le - ok, loi: tom.loi, thung_moi: [...moiId.values()] });
});

// ---- Import Bien ban ban giao (BBBG) theo ma case + ma hang (26/11/2026, v1.162) ----
// Nguyen van: "Làm cả 3" - phuong an (3) "Import BBBG theo mã case + mã hàng: app ghép tự động theo logic §2, hiện bảng xem trước theo
// kết luận, chỉ đưa vào thùng các dòng Khớp". Logic ghep: lib/ghepBbbg.ts. Body {rows:[{dong, ma, ma_hang, kien}], thung: "MOI" | "TX-..",
// gom_ac (dua ca dong khop theo ma A/C), ten_file, ap_dung}. Xem truoc: tung dong + ket luan + xac app; ap dung: chi dong "khop"
// (+ "khop_ac" neu gom_ac) qua duoc luat thung (1 mien, 1 doi tac, pham vi doi tac cua Tra xac) -> vao thung, ghi so kien.
xac.post("/import-bbbg", async (c) => {
  const user = c.get("user");
  const pv = await doiTacXacCuaToi(c.env.DB, user);
  if (pv === undefined) return c.json({ error: "FORBIDDEN" }, 403);
  type BR = { dong?: number; ma?: string; ma_hang?: string; kien?: string };
  type BB = { rows?: BR[]; thung?: string; gom_ac?: boolean; ten_file?: string; ap_dung?: boolean };
  const body = await c.req.json<BB>().catch(() => ({}) as BB);
  const dongs: BbbgDong[] = (body.rows || [])
    .map((r, i) => ({ dong: Number(r.dong) || i + 2, ma: String(r.ma ?? "").replace(/\s+/g, "").toUpperCase(), ma_hang: String(r.ma_hang ?? "").replace(/\s+/g, ""), kien: chuanKien(r.kien) }))
    .filter((r) => r.ma || r.ma_hang);
  if (!dongs.length) return c.json({ error: "MISSING_ROWS" }, 400);
  if (dongs.length > 2000) return c.json({ error: "IMPORT_QUA_NHIEU", message: "Tối đa 2.000 xác / lần." }, 400);
  const db = c.env.DB;

  // Thung dich: co san (nhap / cho KT, dung quyen) hoac tao moi.
  const thungRaw = (body.thung || "MOI").trim().toUpperCase();
  const moi = !thungRaw || thungRaw === "MOI";
  let t: Thung | null = null;
  if (!moi) {
    t = await getThung(db, thungRaw);
    if (!t) return c.json({ error: "NOT_FOUND", message: `Không tìm thấy thùng ${thungRaw}` }, 404);
    if ((await quyenThung(db, user, t)) === false || !mienAllowed(user, t.mien)) return c.json({ error: "FORBIDDEN" }, 403);
    if (!SUA_DUOC.includes(t.trang_thai)) return c.json({ error: "WRONG_STATE", message: `Thùng ${t.id} đã được Kế toán duyệt` }, 400);
  }

  // Ung vien: moi xac (don vi + de xuat cap LK sua chua da la xac) cua cac case trong file.
  const cases = [...new Set(dongs.map((d) => d.ma).filter(Boolean))];
  const uv: XacUngVien[] = [];
  for (let i = 0; i < cases.length; i += 90) {
    const part = cases.slice(i, i + 90);
    const ph = part.map(() => "?").join(",");
    const [u, d] = await db.batch<XacUngVien>([
      db.prepare(`SELECT u.id, UPPER(p.case_id) AS case_id, COALESCE(u.ma_lk_nhan, p.ma_lk) AS lk_b, p.ma_lk AS lk_a, u.ma_lk_thuc_te AS lk_c, u.huong_xu_ly, u.xu_ly_xac,
          u.trang_thai, u.xac_tt, u.thung_xac_id, (CASE WHEN ${XAC_CHO_GOM} THEN 1 ELSE 0 END) AS cho_gom, p.mien, ${DOI_TAC_ID_SQL("p")} AS doi_tac_id
        FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE UPPER(p.case_id) IN (${ph})`).bind(...part),
      db.prepare(`SELECT d.id, UPPER(p.case_id) AS case_id, d.ma_lk AS lk_b, NULL AS lk_a, NULL AS lk_c, 'sua_chua_cap_lk' AS huong_xu_ly, 'tra_doi_tac' AS xu_ly_xac,
          d.trang_thai, d.xac_tt, d.thung_xac_id, (CASE WHEN ${XAC_DX_CHO_GOM} THEN 1 ELSE 0 END) AS cho_gom, p.mien, ${DOI_TAC_ID_SQL("p")} AS doi_tac_id
        FROM de_xuat_linh_kien_bh d JOIN phieu_sua_chua_bh_ct u ON u.id = d.unit_id JOIN phieu_sua_chua_bh p ON p.id = u.parent_id
        WHERE UPPER(p.case_id) IN (${ph}) AND (d.thung_xac_id IS NOT NULL OR d.xac_tt IS NOT NULL OR (${XAC_DX_CHO_GOM}))`).bind(...part),
    ]);
    uv.push(...u.results, ...d.results);
  }
  const { rows, conLai } = ghepBbbg(dongs, uv);

  // Luat thung cho cac dong se gom: 1 mien + 1 doi tac (theo thung co san / xac dau tien), pham vi mien + doi tac cua nguoi import.
  let mien = t?.mien ?? null;
  let dtId = t?.doi_tac_id ?? null;
  type Ra = { dong: number; ma: string; ma_hang: string; kien: string | null; kl: string; kl_nhan: string; xac_id: string | null; lk_b: string | null; lk_a: string | null; mo_ta: string; gom: boolean; loi?: string };
  const out: Ra[] = rows.map((r) => {
    const x = r.xac;
    const base: Ra = { dong: r.dong, ma: r.ma, ma_hang: r.ma_hang, kien: r.kien, kl: r.kl, kl_nhan: KL_NHAN[r.kl], xac_id: x?.id ?? null, lk_b: x?.lk_b ?? null, lk_a: x?.lk_a ?? null, mo_ta: x ? moTaXac(x) : "", gom: false };
    if (x && t && x.thung_xac_id === t.id) return { ...base, kl_nhan: "Đã có trong thùng này" };
    const seGom = r.kl === "khop" || (r.kl === "khop_ac" && !!body.gom_ac);
    if (!x || !seGom) return base;
    if (!mienAllowed(user, x.mien)) return { ...base, loi: "Xác thuộc miền khác miền bạn phụ trách" };
    if (Array.isArray(pv) && !trongPv(pv, x.doi_tac_id)) return { ...base, loi: "Xác không thuộc đối tác bạn được gán" };
    if (mien && x.mien && x.mien !== mien) return { ...base, loi: `Xác miền ${x.mien} khác miền thùng (${mien})` };
    if (dtId && x.doi_tac_id && x.doi_tac_id !== dtId) return { ...base, loi: "Khác đối tác của thùng (1 thùng 1 đối tác)" };
    if (!mien && x.mien) mien = x.mien;
    if (!dtId && x.doi_tac_id) dtId = x.doi_tac_id;
    return { ...base, gom: true };
  });
  const dem: Record<string, number> = {};
  for (const r of out) dem[r.kl] = (dem[r.kl] || 0) + 1;
  const seGom = out.filter((r) => r.gom);
  const dtTen = dtId ? (await db.prepare("SELECT ten FROM doi_tac_bh WHERE id = ?").bind(dtId).first<{ ten: string }>())?.ten ?? null : null;
  const tom = { tong: out.length, se_gom: seGom.length, loi_thung: out.filter((r) => r.loi).length, dem, mien, doi_tac: dtTen, thung: t?.id ?? null };
  const appThieu = conLai.map((x) => ({ id: x.id, case_id: x.case_id, lk_b: x.lk_b, mien: x.mien }));
  if (!body.ap_dung) return c.json({ rows: out, app_thieu: appThieu, ...tom });
  if (!seGom.length) return c.json({ error: "KHONG_CO_DONG_GOM", message: "Không có dòng nào đủ điều kiện đưa vào thùng." }, 400);

  // ---- Ap dung ----
  const now = nowVN();
  const tenFile = (body.ten_file || "").trim().slice(0, 120);
  let tid = t?.id;
  if (!tid) {
    tid = await nextSequentialId(db, "thung_xac_bh", "TX");
    await db
      .prepare("INSERT INTO thung_xac_bh (id, trang_thai, mien, doi_tac_id, doi_tac, ghi_chu, nguoi_tao, created_at, updated_at) VALUES (?, 'nhap', ?, ?, ?, ?, ?, ?, ?)")
      .bind(tid, mien, dtId, dtTen, `Tạo từ BBBG${tenFile ? ` ${tenFile}` : ""}`, user.email, now, now)
      .run();
    await logThung(db, tid, null, "nhap", user.email, `Tạo thùng trả xác từ BBBG${tenFile ? ` (${tenFile})` : ""}`);
  }
  const stmts: D1PreparedStatement[] = [];
  const kind: ("upd" | "log")[] = [];
  for (const r of seGom) {
    const dx = laDx(r.xac_id!);
    stmts.push(
      dx
        ? db.prepare(`UPDATE de_xuat_linh_kien_bh AS d SET thung_xac_id = ?, xac_tt = 'trong_thung', xac_kien = ? WHERE d.id = ? AND ${XAC_DX_CHO_GOM}`).bind(tid, r.kien, r.xac_id)
        : db.prepare(`UPDATE phieu_sua_chua_bh_ct AS u SET thung_xac_id = ?, xac_tt = 'trong_thung', xac_kien = ?, updated_at = updated_at WHERE u.id = ? AND ${XAC_CHO_GOM}`).bind(tid, r.kien, r.xac_id),
    );
    kind.push("upd");
    const unitExpr = dx ? "(SELECT unit_id FROM de_xuat_linh_kien_bh WHERE id = ?1)" : "?1";
    const ghi = `đưa vào thùng trả xác ${tid} (import BBBG, dòng ${r.dong}${r.kien ? `, kiện ${r.kien}` : ""})`;
    stmts.push(
      db
        .prepare(`INSERT INTO logs_bh (entity_type, entity_id, tu_trang_thai, den_trang_thai, nguoi_thuc_hien, thoi_gian, ghi_chu)
          SELECT 'phieu_sc_ct', ${unitExpr}, u.trang_thai, u.trang_thai, ?2, ?3, ?4 FROM phieu_sua_chua_bh_ct u WHERE u.id = ${unitExpr} AND changes() > 0`)
        .bind(r.xac_id, user.email, now, dx ? `Xác sửa chữa ${r.xac_id}: ${ghi}` : `Xác: ${ghi}`),
    );
    kind.push("log");
  }
  let ok = 0;
  for (let i = 0; i < stmts.length; i += 100) {
    const res = await db.batch(stmts.slice(i, i + 100));
    res.forEach((x, j) => {
      if (kind[i + j] === "upd" && x.meta.changes) ok++;
    });
  }
  await db.prepare("UPDATE thung_xac_bh SET updated_at = ?, mien = COALESCE(mien, ?) WHERE id = ?").bind(now, mien, tid).run();
  if (dtId) await db.prepare("UPDATE thung_xac_bh SET doi_tac_id = ?1, doi_tac = COALESCE(doi_tac, (SELECT ten FROM doi_tac_bh WHERE id = ?1)) WHERE id = ?2 AND doi_tac_id IS NULL").bind(dtId, tid).run();
  const demTxt = Object.entries(dem).map(([k, n]) => `${KL_NHAN[k as keyof typeof KL_NHAN] || k}: ${n}`).join(" · ");
  await logThung(db, tid, null, null, user.email, `Import BBBG${tenFile ? ` ${tenFile}` : ""}: ${out.length} dòng → đưa vào thùng ${ok} xác. Đối chiếu: ${demTxt}`);
  return c.json({ ok, bo_qua: seGom.length - ok, thung: tid, tao_moi: !t });
});

export default xac;
