import { nvPhamVi, qlNvDuoc } from "../lib/qlNv";
import { AnhLoi, chuanHoaAnh } from "../lib/anhDrive";
import { Hono } from "hono";
import type { Env } from "../types";
import { verifySessionMiddleware } from "../middleware/session";
import { loadUser } from "../middleware/loadUser";
import { nowVN } from "../lib/vnTime";
import { addLog } from "../lib/logs";
import { cauHinhBuoc, quaHanBuoc } from "../lib/buoc";
import { LBL, KHACH_LE_KEY, KET_QUA_NV_VALUES, KET_QUA_NV_TO_CU, type KetQuaNv } from "../lib/constants";
import { eqFilters, distinctOpts, timeFilter, slaFilter, joinF, textFilters, sortParam } from "../lib/filters";
import { kwClause, tenOf, tenLkOf } from "../lib/search";
import { parsePage } from "../lib/pagination";
import { nextSequentialId } from "../lib/idCounter";
import { syncPhieuTraMien } from "../lib/mien";
import { pushBoxToKhovan } from "../lib/khovanPushClient";
import { dxChuaNhan, xacNhanDaNhan } from "../lib/daNhanLk";
import { lkDaVeChuaDung } from "../lib/thieuHang";
import { caDangMo } from "../lib/scKho";

// Man hinh NV sua chua - "Viec cua toi" + Chan doan. Anh luu dang data URL (base64) truc tiep trong
// cot TEXT - dung quyet dinh "KHONG dung R2" da chot cho he nay (giong prototype fileToBase64()).

const nvSuaChua = new Hono<{ Bindings: Env }>();
nvSuaChua.use("*", verifySessionMiddleware, loadUser);

// la_qtri di qua duoc moi cong vai tro - xem CLAUDE.md muc "Vai tro Admin nhin duoc tat ca modules".
function requireNv(c: { get(k: "user"): { la_nv_sua_chua: boolean; la_qtri: boolean } }) {
  const u = c.get("user");
  return u.la_nv_sua_chua || u.la_qtri;
}

nvSuaChua.get("/viec-cua-toi", async (c) => {
  const user = c.get("user");
  if (!requireNv(c)) return c.json({ error: "FORBIDDEN" }, 403);
  const { limit, offset } = parsePage(c);
  // JOIN don cha (Phat hien 3 vong ra soat UX 08/09/2026): ma_lk / mo_ta_loi / case_id nam o don CHA,
  // ban cu chi SELECT * FROM phieu_sua_chua_bh_ct nen hang doi cua NV TRONG cot "Linh kien" + "Mo ta
  // loi" - dung y het cach GET /admin/don-vi da JOIN.
  const kw = kwClause(c.req.query("q"), ["u.id", "p.id", "p.case_id", "p.ma_lk", "u.ma_lk_thuc_te", "u.ma_lk_nhan", "p.mo_ta_loi", "p.phieu_gui_id", "p.ten_khach_hang", tenLkOf("COALESCE(u.ma_lk_thuc_te, u.ma_lk_nhan, p.ma_lk)"),
    "(SELECT g.nguoi_tao FROM phieu_gui_bh g WHERE g.id = p.phieu_gui_id)", tenOf("(SELECT g.nguoi_tao FROM phieu_gui_bh g WHERE g.id = p.phieu_gui_id)"),
    "(SELECT s.data FROM case_lookup_snapshot s WHERE s.case_id = p.case_id)"], ["p.tim_kiem"]);
  // 21/10/2026: loc KTV gui / linh kien / huong xu ly / bao hanh.
  const LOC = { ktv: "(SELECT g.nguoi_tao FROM phieu_gui_bh g WHERE g.id = p.phieu_gui_id)", lk_a: "p.ma_lk", lk_b: "COALESCE(u.ma_lk_nhan, p.ma_lk)", lk: "COALESCE(u.ma_lk_thuc_te, u.ma_lk_nhan, p.ma_lk)", huong_xu_ly: "u.huong_xu_ly", loai_bao_hanh: "u.loai_bao_hanh" };
  // v1.204: QL NV sua chua -> moi don vi da giao NV trong mien (lib/qlNv.ts); NV thuong -> don vi giao cho minh. Them bo loc NV duoc giao.
  const pv = nvPhamVi(user);
  if (user.la_ql_nv) (LOC as Record<string, string>).nv = "u.nguoi_sua_chua";
  if (c.req.query("loc_only")) {
    return c.json({ loc: await distinctOpts(c.env.DB, LOC, `FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE u.trang_thai = 'cho_chan_doan'${pv.sql}`, pv.binds) });
  }
  const f = joinF(eqFilters(c, LOC), timeFilter(c, "p.created_at"), slaFilter(c, "u.updated_at"), textFilters(c, { f_id: "u.id", f_mota: { expr: "p.mo_ta_loi", normExpr: "p.tim_kiem" } }));
  const spNv = sortParam(c, { id: "u.id", lk: `COALESCE(${tenLkOf("COALESCE(u.ma_lk_nhan, p.ma_lk)")}, p.ma_lk, '')`, huong: "COALESCE(u.huong_xu_ly,'')", sla: "u.updated_at", mota: "COALESCE(p.mo_ta_loi,'')", tao: "p.created_at", lbh: "COALESCE(u.loai_bao_hanh,'')" });
  kw.sql += f.sql;
  kw.binds.push(...(f.binds as string[]));
  const [{ results }, totalRow] = await Promise.all([
    c.env.DB.prepare(
      `SELECT u.*, p.case_id, p.ma_lk, p.mo_ta_loi, p.phieu_gui_id,
         (SELECT COUNT(*) FROM de_xuat_linh_kien_bh d WHERE d.unit_id = u.id AND d.trang_thai IN ('cho_cap', 'cho_ke_toan')) AS so_dx_cho_cap,
         (SELECT COUNT(*) FROM de_xuat_linh_kien_bh d WHERE d.unit_id = u.id AND d.trang_thai = 'da_cap') AS so_dx_da_cap
       FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id
       WHERE u.trang_thai = 'cho_chan_doan'${pv.sql}${kw.sql} ORDER BY ${spNv ? `${spNv.expr} ${spNv.dir}, u.id` : "u.updated_at"} LIMIT ? OFFSET ?`,
    )
      .bind(...pv.binds, ...kw.binds, limit, offset)
      .all(),
    c.env.DB.prepare(`SELECT COUNT(*) as cnt FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE u.trang_thai = 'cho_chan_doan'${pv.sql}${kw.sql}`).bind(...pv.binds, ...kw.binds).first<{ cnt: number }>(),
  ]);
  return c.json({ don_vi: results, total: totalRow?.cnt ?? 0 });
});

interface ChanDoanBody {
  // v1.165: ly do KHONG dung linh kien bao thieu da ve (bat buoc khi con ticket "Hang da ve" chua de xuat dung ma - lib/thieuHang.ts lkDaVeChuaDung).
  ly_do_khong_dung_lk?: string;
  // 12/10/2026: 4 ket qua moi (KET_QUA_NV_VALUES). Giu ten truong ket_qua_chan_doan cho API.
  ket_qua_chan_doan?: KetQuaNv;
  anh_truoc?: string[];
  anh_sau?: string[];
  anh_loi_thuc_te?: string[];
  ly_do_cham?: string;
  ghi_chu?: string;
  // 10/11/2026: "Đã bàn giao máy (kết thúc luôn)" - tinh la da sua xong + da ban giao, ket thuc toan bo luong.
  ban_giao?: boolean;
  // 16/11/2026: dong y "tự động xác nhận tất cả các linh kiện đều chuyển sang trạng thái đã nhận đủ" khi NV chua bam "Đã nhận".
  tu_xac_nhan_nhan?: boolean;
}

nvSuaChua.post("/don-vi/:id/chan-doan", async (c) => {
  const user = c.get("user");
  // 10/11/2026: "sao admin không thấy hiện các nút chức năng như nhân viên sửa chữa?" -> Admin BH / qtri nop ket qua HO NV.
  const laAdmin = user.la_admin_bh || user.la_qtri;
  if (!requireNv(c) && !laAdmin) return c.json({ error: "FORBIDDEN" }, 403);
  const id = c.req.param("id");
  const u = await c.env.DB.prepare("SELECT u.trang_thai, u.updated_at, u.nguoi_sua_chua, p.mien FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE u.id = ?").bind(id).first<{ trang_thai: string; updated_at: string; nguoi_sua_chua: string | null; mien: string | null }>();
  if (!u) return c.json({ error: "NOT_FOUND" }, 404);
  if (u.trang_thai !== "cho_chan_doan") return c.json({ error: "WRONG_STATE" }, 400);
  const hoNv = u.nguoi_sua_chua !== user.email;
  const laQl = hoNv && qlNvDuoc(user, u); // v1.204: QL NV sua chua nop / dong ca thay NV trong mien
  if (hoNv && !laAdmin && !laQl) return c.json({ error: "FORBIDDEN" }, 403);
  // v1.211: don vi dang sua tai kho qua app doi tac -> KHOA, chi doi tac bao ket qua (lib/scKho.ts). Admin muon lam tay thi "Gỡ khoá" truoc.
  if (await caDangMo(c.env.DB, id)) return c.json({ error: "KHOA_SC_KHO", message: "Đơn đang sửa chữa tại kho (app đối tác) — chờ đối tác báo kết quả. Admin BH có thể \"Gỡ khoá\" nếu cần làm tay." }, 409);

  const body = await c.req.json<ChanDoanBody>().catch(() => ({}) as ChanDoanBody);
  if (body.ban_giao) body.ket_qua_chan_doan = "da_sua_xong";
  if (!body.ket_qua_chan_doan || !KET_QUA_NV_VALUES.includes(body.ket_qua_chan_doan)) return c.json({ error: "INVALID_KET_QUA" }, 400);
  if ((await quaHanBuoc(c.env.DB, "cho_chan_doan", u.updated_at)) && !body.ly_do_cham?.trim()) return c.json({ error: "REQUIRE_LY_DO_CHAM" }, 400);

  // 26/11/2026 (v1.165): nguyen van "nếu khi xác nhận sửa xong mà không chọn lk báo thiếu (đã về) thì hiện cảnh báo nhắc nhở và hỏi lý do lk A báo
  // thiếu đã được đặt về, tại sao không sử dụng?". Con ticket thieu hang "Hang da ve" chua de xuat dung ma -> bat buoc ly do (409, FE hoi truoc);
  // ly do ghi nhat ky don vi sau khi nop xong. Kiem TRUOC moi buoc ghi (ke ca tu xac nhan da nhan ben duoi).
  const lkVe = await lkDaVeChuaDung(c.env.DB, id);
  const lyDoKhongDung = (body.ly_do_khong_dung_lk ?? "").trim().slice(0, 1000);
  if (lkVe.length && lyDoKhongDung.length < 5) return c.json({ error: "LK_DA_VE_CHUA_DUNG", ds: lkVe }, 409);

  // 16/11/2026 (v1.140): "YC phải xác nhận đã nhận mới cho đóng đơn sửa chữa (nếu chưa xác nhận mà đóng đơn sẽ hiện cảnh báo tự động xác nhận
  // tất cả các linh kiện đều chuyển sang trạng thái đã nhận đủ)". Con lan cap qua app Dat LK chua xac nhan -> 409 CHUA_XAC_NHAN_NHAN (FE hien
  // canh bao); gui lai voi tu_xac_nhan_nhan -> tu xac nhan het. Lan cap Kho chua gui -> khong tu xac nhan duoc, chan.
  const chuaNhan = await dxChuaNhan(c.env.DB, id);
  if (chuaNhan.length) {
    if (!body.tu_xac_nhan_nhan) return c.json({ error: "CHUA_XAC_NHAN_NHAN", ds: chuaNhan }, 409);
    const kq = await xacNhanDaNhan(c.env, chuaNhan, id, "cho_chan_doan", user.email, true);
    if (kq.loi.length) {
      return c.json({
        error: "KHONG_TU_XAC_NHAN_DUOC",
        loi: kq.loi,
        message: `Chưa đóng đơn được: ${kq.loi.map((l) => `${l.id} — ${l.nhan ? `${l.nhan}: ` : ""}${l.message}`).join("; ")}. Chờ Kho gửi linh kiện (hoặc huỷ lần cấp) rồi nộp lại.`,
      }, 409);
    }
  }

  // 12/11/2026: anh luu tren Google Drive (lib/anhDrive.ts), D1 chi giu link - tai TRUOC khi ghi ket qua.
  let anhTruoc: string[], anhSau: string[], anhLoi: string[];
  try {
    anhTruoc = await chuanHoaAnh(c.env, body.anh_truoc, `nv_${id}_truoc`);
    anhSau = await chuanHoaAnh(c.env, body.anh_sau, `nv_${id}_sau`);
    anhLoi = await chuanHoaAnh(c.env, body.anh_loi_thuc_te, `nv_${id}_loi`);
  } catch (e) {
    return c.json({ error: e instanceof AnhLoi ? e.code : "UPLOAD_FAILED" }, 400);
  }

  const now = nowVN();
  const ghiChu = (body.ghi_chu || "").trim().slice(0, 2000) || null;
  await c.env.DB.prepare("UPDATE phieu_sua_chua_bh_ct SET ket_qua_nv = ?, ket_qua_chan_doan = ?, ghi_chu_nv = ?, trang_thai = 'cho_admin_xac_nhan', updated_at = ? WHERE id = ?")
    .bind(body.ket_qua_chan_doan, KET_QUA_NV_TO_CU[body.ket_qua_chan_doan] ?? null, ghiChu, now, id)
    .run();
  // De xuat linh kien con cho cap luc NV chot ket qua -> tu huy (khong con can).
  const huy = await c.env.DB.prepare("UPDATE de_xuat_linh_kien_bh SET trang_thai = 'huy', ly_do_tu_choi = 'Tự huỷ khi NV nộp kết quả', nguoi_xu_ly = ?, xu_ly_luc = ?, updated_at = ? WHERE unit_id = ? AND trang_thai = 'cho_cap'")
    .bind(user.email, now, now, id)
    .run();

  const statements = [];
  for (const url of anhTruoc) statements.push(c.env.DB.prepare("INSERT INTO phieu_sua_chua_bh_ct_anh (unit_id, loai, anh_url) VALUES (?, 'truoc', ?)").bind(id, url));
  for (const url of anhSau) statements.push(c.env.DB.prepare("INSERT INTO phieu_sua_chua_bh_ct_anh (unit_id, loai, anh_url) VALUES (?, 'sau', ?)").bind(id, url));
  for (const url of anhLoi) statements.push(c.env.DB.prepare("INSERT INTO phieu_sua_chua_bh_ct_anh (unit_id, loai, anh_url) VALUES (?, 'loi_thuc_te', ?)").bind(id, url));
  if (statements.length) await c.env.DB.batch(statements);

  await addLog(c.env.DB, "phieu_sc_ct", id, "cho_chan_doan", "cho_admin_xac_nhan", user.email, (hoNv ? `${laQl && !laAdmin ? "QL NV sửa chữa" : "Admin BH"} nộp kết quả hộ NV ${u.nguoi_sua_chua || "(chưa gán)"}: ` : "NV nộp kết quả: ") + (LBL[body.ket_qua_chan_doan] || body.ket_qua_chan_doan) + (ghiChu ? ` | Ghi chú: ${ghiChu}` : "") + (huy.meta.changes ? ` | Tự huỷ ${huy.meta.changes} đề xuất linh kiện chưa cấp` : "") + (body.ly_do_cham ? ` | Lý do chậm: ${body.ly_do_cham}` : ""));
  if (lkVe.length) {
    await addLog(c.env.DB, "phieu_sc_ct", id, "cho_admin_xac_nhan", "cho_admin_xac_nhan", user.email,
      `⚠ Không dùng linh kiện báo thiếu ĐÃ VỀ: ${lkVe.map((x) => `${x.ten_lk ?? x.ma_lk} × ${x.so_luong}${x.ticket_id ? ` (${x.ticket_id})` : ""}`).join(", ")} — Lý do không sử dụng: ${lyDoKhongDung}`);
  }

  // 20/10/2026: "ktv sửa chữa sửa xong => đẩy sang kho luôn (tự tạo 1 phiếu trả hàng và đẩy qua kho, bỏ qua
  // admin bh xác nhận, bỏ qua kế toán duyệt)". Ket qua "Đã sửa xong" -> tu hoan tat + vao phieu tra trang
  // thai "da_duyet_ke_toan" (cho Kho dong goi/gui). Gop vao phieu NV nay da tu tao trong ngay cho cung KTV +
  // loai doi tru neu Kho chua dong goi; khong thi tao phieu moi + bao sang khovan.
  if (body.ban_giao) {
    const r = await banGiaoKetThuc(c.env.DB, id, user.email, ghiChu);
    return c.json({ ok: true, phieu_tra_id: r, ban_giao: true });
  }
  if (body.ket_qua_chan_doan === "da_sua_xong") {
    const r = await dayThangSangKho(c.env, id, user.email);
    return c.json({ ok: true, phieu_tra_id: r });
  }
  return c.json({ ok: true });
});

// 10/11/2026: NV da ban giao may truc tiep -> ket thuc toan bo luong: don vi hoan tat + 1 phieu tra rieng o
// trang thai ket thuc "ktv_da_nhan" (giai doan "Hoàn tất", bao dvbh hoan_tat). Khong qua Kho / Ke toan, khong bao khovan.
export async function banGiaoKetThuc(db: D1Database, unitId: string, actor: string, ghiChu: string | null): Promise<string | null> {
  const u = await db
    .prepare(`SELECT u.loai_doi_tru, u.phieu_tra_id, g.nguoi_tao AS ktv FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id LEFT JOIN phieu_gui_bh g ON g.id = p.phieu_gui_id WHERE u.id = ?`)
    .bind(unitId)
    .first<{ loai_doi_tru: string | null; phieu_tra_id: string | null; ktv: string | null }>();
  if (!u || u.phieu_tra_id) return null;
  const ktvKey = u.ktv ?? KHACH_LE_KEY;
  const loai = u.loai_doi_tru === "tru_cong_no" ? "tru_cong_no" : "doi_tra";
  const now = nowVN();
  await db.prepare("UPDATE phieu_sua_chua_bh_ct SET admin_xac_nhan_hoan_tat = 1, trang_thai = 'san_sang_gom_phieu_tra', updated_at = ? WHERE id = ?").bind(now, unitId).run();
  const id = await nextSequentialId(db, "phieu_tra_bh", "TR");
  const danhGia = "Đã bàn giao máy trực tiếp (NV sửa chữa xác nhận, kết thúc luôn)" + (ghiChu ? ` | ${ghiChu}` : "");
  await db.prepare("INSERT INTO phieu_tra_bh (id, ktv_nhan, nguoi_tao, trang_thai, loai_doi_tru, ma_don_hang, danh_gia_ktv, created_at, updated_at) VALUES (?, ?, ?, 'ktv_da_nhan', ?, ?, ?, ?, ?)").bind(id, ktvKey, actor, loai, id, danhGia, now, now).run();
  await db.prepare("UPDATE phieu_sua_chua_bh_ct SET phieu_tra_id = ? WHERE id = ?").bind(id, unitId).run();
  await syncPhieuTraMien(db, id);
  await addLog(db, "phieu_sc_ct", unitId, "cho_admin_xac_nhan", "san_sang_gom_phieu_tra", actor, `Đã bàn giao máy (kết thúc luôn) — tính đã sửa xong + đã bàn giao, phiếu ${id}`);
  await addLog(db, "phieu_tra", id, null, "ktv_da_nhan", actor, `Bàn giao trực tiếp đơn vị ${unitId} — kết thúc luôn, không qua Kho / Kế toán`);
  return id;
}

export async function dayThangSangKho(env: Env, unitId: string, actor: string): Promise<string | null> {
  const db = env.DB;
  const u = await db
    .prepare(`SELECT u.loai_doi_tru, u.phieu_tra_id, g.nguoi_tao AS ktv FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id LEFT JOIN phieu_gui_bh g ON g.id = p.phieu_gui_id WHERE u.id = ?`)
    .bind(unitId)
    .first<{ loai_doi_tru: string | null; phieu_tra_id: string | null; ktv: string | null }>();
  if (!u || u.phieu_tra_id) return null;
  const ktvKey = u.ktv ?? KHACH_LE_KEY;
  const loai = u.loai_doi_tru === "tru_cong_no" ? "tru_cong_no" : "doi_tra";
  const now = nowVN();
  await db.prepare("UPDATE phieu_sua_chua_bh_ct SET admin_xac_nhan_hoan_tat = 1, trang_thai = 'san_sang_gom_phieu_tra', updated_at = ? WHERE id = ?").bind(now, unitId).run();
  await addLog(db, "phieu_sc_ct", unitId, "cho_admin_xac_nhan", "san_sang_gom_phieu_tra", actor, "Tự hoàn tất (NV đã sửa xong) — đẩy thẳng sang Kho, bỏ qua Admin xác nhận + Kế toán duyệt");
  const existing = await db
    .prepare(
      `SELECT id FROM phieu_tra_bh t WHERE t.trang_thai = 'da_duyet_ke_toan' AND t.nguoi_tao = ? AND t.ktv_nhan = ? AND t.loai_doi_tru = ?
         AND substr(t.created_at, 1, 10) = ? AND NOT EXISTS (SELECT 1 FROM phieu_tra_bh_anh a WHERE a.phieu_tra_id = t.id) ORDER BY t.created_at DESC LIMIT 1`,
    )
    .bind(actor, ktvKey, loai, now.slice(0, 10))
    .first<{ id: string }>();
  if (existing) {
    await db.prepare("UPDATE phieu_sua_chua_bh_ct SET phieu_tra_id = ? WHERE id = ?").bind(existing.id, unitId).run();
    await addLog(db, "phieu_tra", existing.id, "da_duyet_ke_toan", "da_duyet_ke_toan", actor, `Gộp thêm đơn vị ${unitId} (NV sửa xong, đẩy thẳng sang Kho)`);
    await syncPhieuTraMien(db, existing.id);
    return existing.id;
  }
  const id = await nextSequentialId(db, "phieu_tra_bh", "TR");
  await db.prepare("INSERT INTO phieu_tra_bh (id, ktv_nhan, nguoi_tao, trang_thai, loai_doi_tru, ma_don_hang, created_at, updated_at) VALUES (?, ?, ?, 'da_duyet_ke_toan', ?, ?, ?, ?)").bind(id, ktvKey, actor, loai, id, now, now).run();
  await db.prepare("UPDATE phieu_sua_chua_bh_ct SET phieu_tra_id = ? WHERE id = ?").bind(id, unitId).run();
  await syncPhieuTraMien(db, id);
  await addLog(db, "phieu_tra", id, null, "da_duyet_ke_toan", actor, `NV sửa xong ${unitId} — tự tạo phiếu trả, đẩy thẳng sang Kho (bỏ qua Admin xác nhận + Kế toán duyệt)`);
  const ktvInfo = await db.prepare("SELECT ten_hien_thi FROM ktv_lien_he_bh WHERE email_dang_nhap = ?").bind(ktvKey).first<{ ten_hien_thi: string | null }>();
  await pushBoxToKhovan(env, id, `Kho SC-BH (trả cho KTV ${ktvInfo?.ten_hien_thi || ktvKey})`, actor, "Trả bảo hành (NV sửa xong) - chờ Kho đóng gói/gửi");
  return id;
}

export default nvSuaChua;

// TU DONG DONG CA SUA CHUA (04/12/2026, v1.205). Nguyen van: "đơn chờ sửa chữa sau khi có đủ hàng quá 30 ngày tự đóng auto". Chot: dong theo
// "Đã bàn giao máy — kết thúc luôn" (banGiaoKetThuc: tinh da sua xong + da ban giao, KHONG tao phieu tra gui Kho); moc 30 ngay = lan cap linh kien
// cuoi da xong (MAX updated_at cac de xuat con hieu luc - updated_at chi doi khi trang thai doi that), don khong co de xuat -> luc giao NV.
// Don con de xuat luong cu chua xuat (cho_cap / cho_ke_toan / da_cap chua Kho xuat) -> bo qua. Lan cap qua app Dat LK chua xac nhan da nhan ->
// tu xac nhan (nhu NV dong don); Kho chua gui hang (chua du hang) -> khong xac nhan duoc -> bo qua, lan sau thu lai.
// So ngay: Cai dat > SLA tung buoc (tu_dong_ca_ngay, mac dinh 30, 0 = tat). Moi luot toi da `toiDa` don vi (goi app Dat LK).
// 21/12/2026 (v1.245) - sua loi ca ton do cac he thong khong dong bo. Nguyen van: "rà soát các đơn gửi nv sửa chữa tồn mà linh kiện đặt sửa đã
// nhận hết nếu từ khi nhận gửi sửa >7 ngày không đặt linh kiện sửa tự động đóng. nếu linh kiện đặt đều đã nhận hàng thì sau 1 ngày tự động đóng."
// Them 2 moc (Cai dat, ngay lich, 0 = tat), cung cach dong: (A) don KHONG co de xuat LK con hieu luc -> qua tu_dong_khong_lk_ngay (7) tu luc giao NV;
// (B) co de xuat va MOI de xuat da nhan hang (luong cu: da_cap + Kho da xuat; app Dat LK: lk_buoc 'xong') -> qua tu_dong_da_nhan_ngay (1) tu lan
// nhan cuoi. Moc 30 ngay cu giu nguyen lam luoi an toan (nhom Kho da gui nhung NV chua bam "Đã nhận" -> he thong tu xac nhan).
export async function tuDongDongCaNv(env: Env, toiDa = 15): Promise<number> {
  const db = env.DB;
  const ch = await cauHinhBuoc(db);
  const truNgay = (n: number) => new Date(Date.now() + 7 * 3600_000 - n * 86400_000).toISOString().slice(0, 19).replace("T", " ");
  // 0 = tat -> moc rong, so sanh "< ''" luon sai
  const mocCa = ch.tu_dong_ca_ngay ? truNgay(ch.tu_dong_ca_ngay) : "";
  const mocKhongLk = ch.tu_dong_khong_lk_ngay ? truNgay(ch.tu_dong_khong_lk_ngay) : "";
  const mocDaNhan = ch.tu_dong_da_nhan_ngay ? truNgay(ch.tu_dong_da_nhan_ngay) : "";
  if (!mocCa && !mocKhongLk && !mocDaNhan) return 0;
  const { results } = await db
    .prepare(
      `SELECT x.id, CASE WHEN x.so_dx = 0 THEN x.moc_giao ELSE x.moc END AS moc,
              CASE WHEN x.so_dx = 0 AND x.moc_giao < ? THEN 'khong_lk'
                   WHEN x.so_dx > 0 AND x.chua_nhan_lk = 0 AND x.moc < ? THEN 'da_nhan'
                   ELSE 'ca' END AS nhom
       FROM (
         SELECT u.id,
           (SELECT COUNT(*) FROM de_xuat_linh_kien_bh d WHERE d.unit_id = u.id AND d.trang_thai NOT IN ('huy', 'tu_choi')) AS so_dx,
           (SELECT COUNT(*) FROM de_xuat_linh_kien_bh d WHERE d.unit_id = u.id AND d.trang_thai = 'lien_ket' AND COALESCE(d.lk_buoc, '') NOT IN ('xong', 'dong')) AS chua_nhan_lk,
           COALESCE((SELECT MAX(l.thoi_gian) FROM logs_bh l WHERE l.entity_type = 'phieu_sc_ct' AND l.entity_id = u.id AND l.den_trang_thai = 'cho_chan_doan'), u.updated_at) AS moc_giao,
           COALESCE(
             (SELECT MAX(COALESCE(d.kho_xuat_luc, d.updated_at)) FROM de_xuat_linh_kien_bh d WHERE d.unit_id = u.id AND d.trang_thai NOT IN ('huy', 'tu_choi')),
             (SELECT MAX(l.thoi_gian) FROM logs_bh l WHERE l.entity_type = 'phieu_sc_ct' AND l.entity_id = u.id AND l.den_trang_thai = 'cho_chan_doan'),
             u.updated_at) AS moc
         FROM phieu_sua_chua_bh_ct u
         WHERE u.trang_thai = 'cho_chan_doan' AND COALESCE(u.nguoi_sua_chua, '') <> '' AND u.phieu_tra_id IS NULL
           AND NOT EXISTS (SELECT 1 FROM sc_kho_ca k WHERE k.unit_id = u.id AND k.trang_thai_ca IN ('cho_day', 'da_day'))
           AND NOT EXISTS (SELECT 1 FROM de_xuat_linh_kien_bh d WHERE d.unit_id = u.id AND d.nguon IS NULL
             AND (d.trang_thai IN ('cho_cap', 'cho_ke_toan') OR (d.trang_thai = 'da_cap' AND COALESCE(d.kho_tt, 'cho_in') <> 'da_xuat')))
       ) x
       WHERE (x.so_dx = 0 AND x.moc_giao < ?) OR (x.so_dx > 0 AND x.chua_nhan_lk = 0 AND x.moc < ?) OR x.moc < ?
       ORDER BY moc LIMIT ?`,
    )
    .bind(mocKhongLk, mocDaNhan, mocKhongLk, mocDaNhan, mocCa, toiDa)
    .all<{ id: string; moc: string; nhom: "khong_lk" | "da_nhan" | "ca" }>();
  const ACTOR = "Hệ thống";
  let n = 0;
  for (const r of results) {
    try {
      const chuaNhan = await dxChuaNhan(db, r.id);
      if (chuaNhan.length) {
        const kq = await xacNhanDaNhan(env, chuaNhan, r.id, "cho_chan_doan", ACTOR, true);
        if (kq.loi.length) continue; // Kho chua gui het linh kien - chua du hang
      }
      const now = nowVN();
      const ngayMoc = `${r.moc.slice(8, 10)}/${r.moc.slice(5, 7)}/${r.moc.slice(0, 4)}`;
      const ghiChu =
        r.nhom === "khong_lk"
          ? `Tự đóng: không đặt linh kiện sửa, giao NV từ ${ngayMoc}, quá ${ch.tu_dong_khong_lk_ngay} ngày NV chưa nộp kết quả`
          : r.nhom === "da_nhan"
            ? `Tự đóng: đã nhận đủ linh kiện đặt sửa từ ${ngayMoc}, quá ${ch.tu_dong_da_nhan_ngay} ngày NV chưa nộp kết quả`
            : `Tự đóng: đủ linh kiện từ ${ngayMoc}, quá ${ch.tu_dong_ca_ngay} ngày NV chưa nộp kết quả`;
      const up = await db
        .prepare("UPDATE phieu_sua_chua_bh_ct SET ket_qua_nv = 'da_sua_xong', ket_qua_chan_doan = ?, ghi_chu_nv = COALESCE(ghi_chu_nv, ?), trang_thai = 'cho_admin_xac_nhan', updated_at = ? WHERE id = ? AND trang_thai = 'cho_chan_doan'")
        .bind(KET_QUA_NV_TO_CU["da_sua_xong"] ?? null, ghiChu, now, r.id)
        .run();
      if (!up.meta.changes) continue;
      await db.prepare("UPDATE de_xuat_linh_kien_bh SET trang_thai = 'huy', ly_do_tu_choi = 'Tự huỷ khi hệ thống tự đóng đơn sửa chữa', nguoi_xu_ly = ?, xu_ly_luc = ?, updated_at = ? WHERE unit_id = ? AND trang_thai = 'cho_cap'")
        .bind(ACTOR, now, now, r.id)
        .run();
      await addLog(db, "phieu_sc_ct", r.id, "cho_chan_doan", "cho_admin_xac_nhan", ACTOR, `🔒 ${ghiChu} — đóng theo "Đã bàn giao máy (kết thúc luôn)"`);
      await banGiaoKetThuc(db, r.id, ACTOR, ghiChu);
      n++;
    } catch (e) {
      console.error("[tuDongDongCaNv]", r.id, e instanceof Error ? e.message : e);
    }
  }
  return n;
}

