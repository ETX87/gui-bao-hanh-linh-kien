import { Hono } from "hono";
import type { Env } from "../types";
import { nowVN } from "../lib/vnTime";
import { addLog } from "../lib/logs";
import { KET_QUA_NV_TO_CU, type KetQuaNv } from "../lib/constants";
import { dxChuaNhan, xacNhanDaNhan } from "../lib/daNhanLk";
import { CA_MO_SQL, TT_KET_QUA, TT_TIEN_DO, caDangMo, caMoiNhat, dungPayloadCa, type ScKhoCa } from "../lib/scKho";
import { banGiaoKetThuc, dayThangSangKho } from "./nvSuaChua";

// 06/12/2026 (v1.211): CONG cho app doi tac "sửa chữa tại kho" - xem lib/scKho.ts + tai lieu "du an sua chua bao hanh/API-Sua-chua-tai-kho-doi-tac.html".
// Nguyen van: "mở sẵn 1 cổng để đối tác trả kết quả sửa chữa về. gồm các trường hợp tin chúng ta cần. như trạng thái sửa chữa. người thực tế sửa.
// ngày sửa xong. ghi chú (nếu có)."
//   POST /api/partner/sc-kho/ket-qua      - doi tac bao tien do / ket qua cuoi
//   GET  /api/partner/sc-kho/ca/:ma_don_vi - doi tac lay lai goi du lieu ca (khi lo ban tin mo_ca)
// Xac thuc: header X-API-Key = secret SC_KHO_NHAN_KEY (so sanh constant-time). Chua dat secret -> moi request 401.
const partnerScKho = new Hono<{ Bindings: Env }>();

function safeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

partnerScKho.use("*", async (c, next) => {
  const key = c.req.header("X-API-Key") ?? "";
  const expected = c.env.SC_KHO_NHAN_KEY;
  if (!expected || !key || !safeEqual(key, expected)) return c.json({ ok: false, error: "INVALID_KEY", message: "Sai hoặc thiếu X-API-Key" }, 401);
  await next();
});

partnerScKho.get("/ca/:ma", async (c) => {
  const ma = c.req.param("ma").trim().toUpperCase();
  const ca = await caMoiNhat(c.env.DB, ma);
  if (!ca) return c.json({ ok: false, error: "NOT_FOUND", message: "Đơn vị chưa từng chuyển sửa chữa tại kho" }, 404);
  return c.json({ ok: true, trang_thai_ca: ca.trang_thai_ca, ...(await dungPayloadCa(c.env, ca)) });
});

// Chuan hoa ngay doi tac gui -> "YYYY-MM-DD HH:mm:ss" gio Viet Nam. Nhan: "YYYY-MM-DD", "YYYY-MM-DD HH:mm[:ss]" (hieu la gio VN),
// ISO co "Z" / "+hh:mm" (doi sang gio VN). Sai dinh dang -> null.
export function chuanNgayVN(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return `${m[1]}-${m[2]}-${m[3]} 00:00:00`;
  m = t.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?$/);
  if (m) return `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}:${m[6] ?? "00"}`;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(t)) {
    const d = new Date(t);
    if (isNaN(d.getTime())) return null;
    return new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 19).replace("T", " ");
  }
  return null;
}

interface KetQuaBody {
  ma_don_vi?: string;
  ma_luot?: number | string;
  ma_ca_doi_tac?: string | number;
  ma_su_kien?: string;
  trang_thai?: string;
  nguoi_sua?: string;
  ngay_sua_xong?: string;
  ghi_chu?: string;
  ban_giao?: boolean;
  anh?: string[];
}

partnerScKho.post("/ket-qua", async (c) => {
  const db = c.env.DB;
  const raw = await c.req.text();
  let b: KetQuaBody;
  try {
    b = JSON.parse(raw) as KetQuaBody;
  } catch {
    return c.json({ ok: false, error: "INVALID_JSON", message: "Body không phải JSON" }, 400);
  }
  if (!b || typeof b !== "object") return c.json({ ok: false, error: "INVALID_JSON", message: "Body không phải JSON object" }, 400);
  const unitId = String(b.ma_don_vi ?? "").trim().toUpperCase();
  const tt = String(b.trang_thai ?? "").trim();
  const maSk = b.ma_su_kien != null && String(b.ma_su_kien).trim() ? String(b.ma_su_kien).trim().slice(0, 200) : null;
  const now = nowVN();

  const ghiSuKien = async (caId: number | null, ketQua: string) => {
    await db
      .prepare("INSERT OR REPLACE INTO sc_kho_su_kien (ca_id, unit_id, ma_su_kien, trang_thai, noi_dung, ket_qua, nhan_luc) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(caId, unitId || null, maSk, tt || null, raw.slice(0, 4000), ketQua, now)
      .run()
      .catch((e) => console.error("[scKho su kien]", e instanceof Error ? e.message : e));
  };
  const loi = async (status: 400 | 404 | 409, error: string, message: string, caId: number | null = null) => {
    await ghiSuKien(caId, `loi:${error}`);
    return c.json({ ok: false, error, message }, status);
  };

  if (!unitId) return loi(400, "THIEU_MA_DON_VI", "Thiếu ma_don_vi");
  const laKetQua = tt in TT_KET_QUA;
  if (!laKetQua && !(tt in TT_TIEN_DO)) return loi(400, "TRANG_THAI_KHONG_HOP_LE", `trang_thai phải là 1 trong: ${[...Object.keys(TT_TIEN_DO), ...Object.keys(TT_KET_QUA)].join(", ")}`);

  // Chong trung: cung ma_su_kien da xu ly thanh cong -> tra lai ok, khong lam lai.
  if (maSk) {
    const cu = await db.prepare("SELECT ca_id FROM sc_kho_su_kien WHERE ma_su_kien = ? AND ket_qua = 'ok'").bind(maSk).first<{ ca_id: number | null }>();
    if (cu) return c.json({ ok: true, trung: true, message: "Sự kiện đã được nhận trước đó" });
  }

  const ca = await caDangMo(db, unitId);
  if (!ca) {
    const cuoi = await caMoiNhat(db, unitId);
    if (!cuoi) return loi(404, "KHONG_CO_CA", "Đơn vị không có ca sửa chữa tại kho");
    if (cuoi.trang_thai_ca === "xong" && laKetQua && cuoi.ket_qua === tt) return c.json({ ok: true, trung: true, message: "Ca đã đóng với cùng kết quả" });
    return loi(409, "CA_DA_DONG", cuoi.trang_thai_ca === "huy" ? `Ca lượt ${cuoi.lan} đã bị huỷ bên bảo hành${cuoi.ly_do_huy ? `: ${cuoi.ly_do_huy}` : ""}` : `Ca lượt ${cuoi.lan} đã đóng (kết quả ${cuoi.ket_qua ?? "—"})`, cuoi.id);
  }
  if (b.ma_luot != null && String(b.ma_luot).trim() && String(b.ma_luot).trim() !== String(ca.id)) {
    return loi(409, "SAI_LUOT", `ma_luot ${b.ma_luot} không phải lượt đang mở (đang mở: ${ca.id})`, ca.id);
  }

  const nguoiSua = typeof b.nguoi_sua === "string" ? b.nguoi_sua.trim().slice(0, 200) || null : null;
  const ghiChu = typeof b.ghi_chu === "string" ? b.ghi_chu.trim().slice(0, 2000) || null : null;
  const maCaDt = b.ma_ca_doi_tac != null && String(b.ma_ca_doi_tac).trim() ? String(b.ma_ca_doi_tac).trim().slice(0, 100) : null;
  let ngayXong: string | null = null;
  if (b.ngay_sua_xong != null && String(b.ngay_sua_xong).trim()) {
    ngayXong = chuanNgayVN(b.ngay_sua_xong);
    if (!ngayXong) return loi(400, "NGAY_SAI_DINH_DANG", "ngay_sua_xong phải dạng YYYY-MM-DD, YYYY-MM-DD HH:mm:ss (giờ VN) hoặc ISO 8601 có múi giờ", ca.id);
  }

  if (!laKetQua) {
    await db
      .prepare(
        `UPDATE sc_kho_ca SET tt_doi_tac = ?, tt_doi_tac_luc = ?, nguoi_sua_thuc_te = COALESCE(?, nguoi_sua_thuc_te), ghi_chu_doi_tac = COALESCE(?, ghi_chu_doi_tac),
           ma_ca_doi_tac = COALESCE(?, ma_ca_doi_tac), trang_thai_ca = 'da_day', day_luc = COALESCE(day_luc, ?), loi_day = NULL, updated_at = ? WHERE id = ? AND ${CA_MO_SQL}`,
      )
      .bind(tt, now, nguoiSua, ghiChu, maCaDt, now, now, ca.id)
      .run();
    await addLog(db, "phieu_sc_ct", unitId, "cho_chan_doan", "cho_chan_doan", "Đối tác SC tại kho",
      `Đối tác báo: ${TT_TIEN_DO[tt]}${nguoiSua ? ` · Người sửa: ${nguoiSua}` : ""}${ghiChu ? ` · Ghi chú: ${ghiChu}` : ""}`);
    await ghiSuKien(ca.id, "ok");
    return c.json({ ok: true, ma_don_vi: unitId, ma_luot: ca.id, trang_thai_app: "cho_chan_doan", khoa: true });
  }

  // ---- Ket qua cuoi ----
  if (!nguoiSua) return loi(400, "THIEU_NGUOI_SUA", "Kết quả cuối bắt buộc có nguoi_sua (người thực tế sửa)", ca.id);
  if (!ngayXong) return loi(400, "THIEU_NGAY_SUA_XONG", "Kết quả cuối bắt buộc có ngay_sua_xong", ca.id);
  const u = await db.prepare("SELECT trang_thai FROM phieu_sua_chua_bh_ct WHERE id = ?").bind(unitId).first<{ trang_thai: string }>();
  if (u?.trang_thai !== "cho_chan_doan") return loi(409, "SAI_TRANG_THAI_DON", `Đơn vị đang ở trạng thái ${u?.trang_thai ?? "?"}, không nhận kết quả`, ca.id);

  // Gianh ca (chong 2 request dong thoi cung xu ly).
  const claim = await db
    .prepare(
      `UPDATE sc_kho_ca SET trang_thai_ca = 'xong', ket_qua = ?, tt_doi_tac = ?, tt_doi_tac_luc = ?, nguoi_sua_thuc_te = ?, ngay_sua_xong = ?, ghi_chu_doi_tac = COALESCE(?, ghi_chu_doi_tac),
         ma_ca_doi_tac = COALESCE(?, ma_ca_doi_tac), day_luc = COALESCE(day_luc, ?), loi_day = NULL, updated_at = ? WHERE id = ? AND ${CA_MO_SQL}`,
    )
    .bind(tt, tt, now, nguoiSua, ngayXong, ghiChu, maCaDt, now, now, ca.id)
    .run();
  if (!claim.meta.changes) return c.json({ ok: true, trung: true, message: "Ca vừa được xử lý bởi request khác" });

  const kq = await apDungKetQuaDoiTac(c.env, { ...ca, ma_ca_doi_tac: maCaDt ?? ca.ma_ca_doi_tac }, tt as KetQuaNv, nguoiSua, ngayXong, ghiChu, !!b.ban_giao, Array.isArray(b.anh) ? b.anh : []);
  await ghiSuKien(ca.id, "ok");
  return c.json({ ok: true, ma_don_vi: unitId, ma_luot: ca.id, khoa: false, ...kq });
});

// Ap ket qua cuoi doi tac bao = NV nop ket qua (routes/nvSuaChua.ts POST /don-vi/:id/chan-doan), khac: khong hoi ly do cham / ly do khong dung LK
// bao thieu (ghi nhat ky), lan cap LK chua xac nhan da nhan -> tu xac nhan (loi chi ghi nhat ky, khong chan - doi tac la ben sua that).
// MAY-00982 (v1.246): dung chung cho luong KEO ket qua (lib/scKhoKeo.ts) - nguon = nhan nguon ghi nhat ky, lan = null khi khong co luot ca.
export async function apDungKetQuaDoiTac(
  env: Env,
  ca: Pick<ScKhoCa, "unit_id" | "ma_ca_doi_tac" | "nguoi_mo"> & { lan: number | null },
  ketQua: KetQuaNv, nguoiSua: string | null, ngayXong: string, ghiChu: string | null, banGiao: boolean, anh: string[],
  nguon = "Đối tác SC tại kho",
) {
  const db = env.DB;
  const id = ca.unit_id;
  const ACTOR = nguoiSua ? `${nguon} (${nguoiSua})` : nguon;
  // nguoiSua null = lo tra hang chua qua buoc sua (MAY-00982, v1.248): ngayXong la ngay dong lo.
  const aiKhi = (sep: string) => (nguoiSua ? `Người sửa: ${nguoiSua}${sep}Sửa xong: ${ngayXong}` : `Không qua bước sửa${sep}Lô đóng: ${ngayXong}`);
  const now = nowVN();
  const chuaNhan = await dxChuaNhan(db, id);
  if (chuaNhan.length) {
    const xn = await xacNhanDaNhan(env, chuaNhan, id, "cho_chan_doan", ACTOR, true);
    if (xn.loi.length) await addLog(db, "phieu_sc_ct", id, null, null, "Hệ thống", `⚠ Không tự xác nhận được đã nhận linh kiện: ${xn.loi.map((l) => `${l.id} — ${l.message}`).join("; ")}`);
  }
  const ghiNv = `[${nguon}] ${aiKhi(" · ")}${ca.ma_ca_doi_tac ? ` · Mã ca đối tác: ${ca.ma_ca_doi_tac}` : ""}${ghiChu ? ` · ${ghiChu}` : ""}`.slice(0, 2000);
  await db.prepare("UPDATE phieu_sua_chua_bh_ct SET ket_qua_nv = ?, ket_qua_chan_doan = ?, ghi_chu_nv = ?, trang_thai = 'cho_admin_xac_nhan', updated_at = ? WHERE id = ? AND trang_thai = 'cho_chan_doan'")
    .bind(ketQua, KET_QUA_NV_TO_CU[ketQua] ?? null, ghiNv, now, id)
    .run();
  const huy = await db.prepare("UPDATE de_xuat_linh_kien_bh SET trang_thai = 'huy', ly_do_tu_choi = ?, nguoi_xu_ly = ?, xu_ly_luc = ?, updated_at = ? WHERE unit_id = ? AND trang_thai = 'cho_cap'")
    .bind(`Tự huỷ khi ${nguon} báo kết quả`, ACTOR, now, now, id)
    .run();
  const urls = anh.filter((x) => typeof x === "string" && /^https:\/\//i.test(x)).slice(0, 10).map((x) => x.slice(0, 1000));
  if (urls.length) await db.batch(urls.map((x) => db.prepare("INSERT INTO phieu_sua_chua_bh_ct_anh (unit_id, loai, anh_url) VALUES (?, 'sau', ?)").bind(id, x)));
  await addLog(db, "phieu_sc_ct", id, "cho_chan_doan", "cho_admin_xac_nhan", ACTOR,
    `🔓 ${nguon} báo kết quả: ${TT_KET_QUA[ketQua]}${ca.lan != null ? ` (lượt ${ca.lan})` : ""} | ${aiKhi(" | ")}` +
      (ghiChu ? ` | Ghi chú: ${ghiChu}` : "") + (urls.length ? ` | ${urls.length} ảnh` : "") + (huy.meta.changes ? ` | Tự huỷ ${huy.meta.changes} đề xuất linh kiện chưa cấp` : ""));
  // phieu_tra_bh.nguoi_tao REFERENCES users(email) -> phieu tra ghi nguoi tao = NV duoc giao (hoac nguoi giao NV); nhat ky da ghi ro doi tac bao.
  const nv = await db.prepare("SELECT nguoi_sua_chua FROM phieu_sua_chua_bh_ct WHERE id = ?").bind(id).first<{ nguoi_sua_chua: string | null }>();
  const actorTra = nv?.nguoi_sua_chua || ca.nguoi_mo;
  if (ketQua === "da_sua_xong" && banGiao) {
    const r = await banGiaoKetThuc(db, id, actorTra, `${ghiChu ? `${ghiChu} | ` : ""}${nguon} báo${nguoiSua ? ` (${nguoiSua})` : ""}`);
    return { trang_thai_app: "san_sang_gom_phieu_tra", phieu_tra_id: r, ban_giao: true };
  }
  if (ketQua === "da_sua_xong") {
    const r = await dayThangSangKho(env, id, actorTra);
    return { trang_thai_app: "san_sang_gom_phieu_tra", phieu_tra_id: r };
  }
  return { trang_thai_app: "cho_admin_xac_nhan" };
}

export default partnerScKho;
