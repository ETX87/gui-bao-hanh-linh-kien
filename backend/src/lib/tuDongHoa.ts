/**
 * TDH-048 - may lam viec chuan cua app Bao hanh doi tra. Moi quy tac 1 cong tac: tat (mac dinh) | thu (chi ghi nhat ky) | bat, o sync_state 'tdh_<ma>'.
 *  - nhan_thung: Kho tiep nhan thung -> bo qua "Admin nhan tu Kho" + "xac nhan SL" (SL = KTV khai). Lech -> nut "Bao lech SL" (baoLechSoLuong).
 *  - goi_y     : goi y huong xu ly theo lich su 60 ngay cua ma LK; Admin duyet hang loat. May KHONG tu phan loai.
 *  - gom_phieu : 16:00 T2-T7 gom don san sang + gui Ke toan moi phieu nhap cua KTV.
 *  - duyet_misa: Ke toan "Luu va duyet" = luu ma MISA + duyet 1 lan bam.
 *  - in_phieu  : Kho bam Gui hang ma chua danh dau in -> tu danh dau.
 */
import { addLog } from "./logs";
import { nhanHoThung } from "./nhanHo";
import { nowVN } from "./vnTime";

export const NGUOI_MAY = "may-tu-lam@suachua.internal";
export const QUY_TAC = ["nhan_thung", "goi_y", "gom_phieu", "duyet_misa", "in_phieu"] as const;
export type QuyTac = (typeof QUY_TAC)[number];
export type CheDo = "tat" | "thu" | "bat";
export type KetQua = "lam" | "de_nguoi" | "khop" | "lech";
export interface CongTac { che_do: CheDo; ly_do: string | null; nguoi: string | null; luc: string | null }
const TAT: CongTac = { che_do: "tat", ly_do: null, nguoi: null, luc: null };

function docGiaTri(v: string | null | undefined): CongTac {
  try {
    const x = v ? (JSON.parse(v) as CongTac) : TAT;
    return ["tat", "thu", "bat"].includes(x.che_do) ? { ...TAT, ...x } : TAT;
  } catch {
    return TAT;
  }
}
export async function docCongTac(db: D1Database, q: QuyTac): Promise<CongTac> {
  return docGiaTri((await db.prepare("SELECT value FROM sync_state WHERE key = ?").bind(`tdh_${q}`).first<{ value: string }>())?.value);
}
export async function docMoiCongTac(db: D1Database): Promise<Record<QuyTac, CongTac>> {
  const { results } = await db.prepare("SELECT key, value FROM sync_state WHERE key LIKE 'tdh\\_%' ESCAPE '\\'").all<{ key: string; value: string }>();
  const m = new Map(results.map((r) => [r.key, r.value]));
  return Object.fromEntries(QUY_TAC.map((q) => [q, docGiaTri(m.get(`tdh_${q}`))])) as Record<QuyTac, CongTac>;
}
export async function ghiTrangThai(db: D1Database, key: string, value: string): Promise<void> {
  await db.prepare("INSERT INTO sync_state (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at").bind(key, value, nowVN()).run();
}
export async function ghiCongTac(db: D1Database, q: QuyTac, cheDo: CheDo, lyDo: string, nguoi: string): Promise<void> {
  await ghiTrangThai(db, `tdh_${q}`, JSON.stringify({ che_do: cheDo, ly_do: lyDo.slice(0, 300), nguoi, luc: nowVN() } satisfies CongTac));
}
export async function ghiLog(db: D1Database, q: QuyTac, doiTuong: string, cheDo: CheDo, ketQua: KetQua, noiDung: string): Promise<void> {
  await db.prepare("INSERT INTO tu_dong_hoa_log (quy_tac, doi_tuong, che_do, ket_qua, noi_dung, luc) VALUES (?, ?, ?, ?, ?, ?)").bind(q, doiTuong, cheDo, ketQua, noiDung.slice(0, 500), nowVN()).run();
}

// ---------- Nhan thung 1 lan ----------
/** Goi ngay sau khi Kho tiep nhan thung (app hoac khovan). Tra true = da vao thang "Cho phan loai". */
export async function tuNhanThung(db: D1Database, id: string, coSuCo: boolean): Promise<boolean> {
  const { che_do } = await docCongTac(db, "nhan_thung");
  if (che_do === "tat") return false;
  const g = await db.prepare("SELECT tu_choi_tt, (SELECT count(*) FROM phieu_sua_chua_bh p WHERE p.phieu_gui_id = g.id AND p.trang_thai_cha = 'cho_xac_nhan_so_luong') AS so_don FROM phieu_gui_bh g WHERE id = ?")
    .bind(id).first<{ tu_choi_tt: string | null; so_don: number }>();
  if (!g) return false;
  const vuong = coSuCo ? "Kho báo sự cố" : g.tu_choi_tt ? "thùng đang bị từ chối" : null;
  if (vuong) {
    await ghiLog(db, "nhan_thung", id, che_do, "de_nguoi", `${vuong} — Admin BH tự nhận và xác nhận số lượng`);
    return false;
  }
  if (che_do === "bat") {
    const r = await nhanHoThung(db, id, NGUOI_MAY, { tuXacNhanSL: true, ghiChu: "Hệ thống: Kho đã nhận thùng — số lượng lấy theo KTV khai" });
    if ("error" in r) return false;
  }
  await ghiLog(db, "nhan_thung", id, che_do, "lam", `Kho đã nhận — ${g.so_don} đơn vào thẳng Chờ phân loại, số lượng theo KTV khai`);
  return che_do === "bat";
}

/** Bao lech SL sau khi may da lay SL theo KTV khai. Chi khi MOI don vi con "Cho phan loai". Thieu: don vi thua -> da huy "Không có hàng"; du: them don vi. */
export async function baoLechSoLuong(db: D1Database, parentId: string, slThuc: number, lyDo: string, actor: string): Promise<{ error: string } | { ok: true; tu: number; den: number }> {
  if (!Number.isInteger(slThuc) || slThuc < 0 || slThuc > 200) return { error: "INVALID_SO_LUONG" };
  if (!lyDo.trim()) return { error: "REQUIRE_LY_DO_CHENH_LECH" };
  const { results: dv } = await db.prepare("SELECT id, so_thu_tu, trang_thai, phieu_tra_id FROM phieu_sua_chua_bh_ct WHERE parent_id = ? ORDER BY so_thu_tu").bind(parentId)
    .all<{ id: string; so_thu_tu: number; trang_thai: string; phieu_tra_id: string | null }>();
  if (!dv.length) return { error: "NOT_FOUND" };
  if (dv.some((u) => u.trang_thai !== "cho_phan_loai" || u.phieu_tra_id)) return { error: "DA_PHAN_LOAI" };
  const tu = dv.length;
  if (slThuc === tu) return { error: "KHONG_DOI" };
  const now = nowVN();
  const lenh = [db.prepare("UPDATE phieu_sua_chua_bh SET so_luong_thuc_nhan = ?, ly_do_chenh_lech_sl = ? WHERE id = ?").bind(slThuc, lyDo.trim(), parentId)];
  const thua = dv.slice(slThuc);
  for (const u of thua)
    lenh.push(db.prepare("UPDATE phieu_sua_chua_bh_ct SET trang_thai = 'ket_thuc_tu_choi', huong_xu_ly = 'tu_choi', ly_do_tu_choi = 'Không có hàng', ghi_chu_huy = ?, updated_at = ? WHERE id = ? AND trang_thai = 'cho_phan_loai'").bind(lyDo.trim(), now, u.id));
  const cuoi = Math.max(...dv.map((u) => u.so_thu_tu));
  for (let i = 1; i <= slThuc - tu; i++)
    lenh.push(db.prepare("INSERT INTO phieu_sua_chua_bh_ct (id, parent_id, so_thu_tu, trang_thai, created_at, updated_at) VALUES (?, ?, ?, 'cho_phan_loai', ?, ?)").bind(`${parentId}-${cuoi + i}`, parentId, cuoi + i, now, now));
  await db.batch(lenh);
  await addLog(db, "phieu_sc", parentId, "da_tach", "da_tach", actor, `Báo lệch SL: ${tu} → ${slThuc} | Lý do: ${lyDo.trim()}`);
  for (const u of thua) await addLog(db, "phieu_sc_ct", u.id, "cho_phan_loai", "ket_thuc_tu_choi", actor, `Báo lệch SL — không có hàng | ${lyDo.trim()}`);
  return { ok: true, tu, den: slThuc };
}

// ---------- Goi y phan loai ----------
export const GOI_Y_TOI_THIEU = 10;
export const GOI_Y_TY_LE = 0.9;
const GOI_Y_NGAY = 60;
export interface GoiY { ma_lk: string; loai_bao_hanh: "trong_bh"; huong_xu_ly: "doi_moi" | "xac_nhan_tru_no"; xu_ly_xac: string; ty_le: number; tong: number }

/** Don huy vi 'Không có hàng' (thieu hang khi nhan) khong phai 1 lan phan loai -> khong tinh vao lich su.
 *  Chi goi y huong bam la xong (doi moi / tru no trong bao hanh): sua chua phai chon NV, tu choi phai co ly do, ngoai BH phai co mail duyet -> nguoi chon. */
export async function docGoiY(db: D1Database, maLk: string[]): Promise<Map<string, GoiY>> {
  const ma = [...new Set(maLk.filter(Boolean))];
  if (!ma.length) return new Map();
  const { results } = await db.prepare(
    `SELECT p.ma_lk, u.loai_bao_hanh AS bh, u.huong_xu_ly AS h, COALESCE(u.xu_ly_xac, '') AS xac, count(*) AS n
     FROM phieu_sua_chua_bh p JOIN phieu_sua_chua_bh_ct u ON u.parent_id = p.id
     WHERE p.ma_lk IN (SELECT value FROM json_each(?)) AND u.huong_xu_ly IS NOT NULL AND COALESCE(u.ly_do_tu_choi, '') <> 'Không có hàng' AND u.created_at >= date('now', '+7 hours', ?) GROUP BY 1, 2, 3, 4`,
  ).bind(JSON.stringify(ma), `-${GOI_Y_NGAY} days`).all<{ ma_lk: string; bh: string; h: string; xac: string; n: number }>();
  const tong = new Map<string, number>();
  for (const r of results) tong.set(r.ma_lk, (tong.get(r.ma_lk) ?? 0) + r.n);
  const kq = new Map<string, GoiY>();
  for (const r of results) {
    const t = tong.get(r.ma_lk)!;
    if (t < GOI_Y_TOI_THIEU || r.n / t < GOI_Y_TY_LE || r.bh !== "trong_bh" || !["doi_moi", "xac_nhan_tru_no"].includes(r.h) || !r.xac) continue;
    kq.set(r.ma_lk, { ma_lk: r.ma_lk, loai_bao_hanh: "trong_bh", huong_xu_ly: r.h as GoiY["huong_xu_ly"], xu_ly_xac: r.xac, ty_le: r.n / t, tong: t });
  }
  return kq;
}

/** Chay thu: Admin vua tu chon -> ghi khop / lech voi goi y (de biet co nen Bat khong). */
export async function soGoiY(db: D1Database, unitId: string, chon: { loai_bao_hanh?: string; huong_xu_ly?: string; xu_ly_xac?: string }): Promise<void> {
  if ((await docCongTac(db, "goi_y")).che_do !== "thu") return;
  const p = await db.prepare("SELECT p.ma_lk FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE u.id = ?").bind(unitId).first<{ ma_lk: string }>();
  const g = p && (await docGoiY(db, [p.ma_lk])).get(p.ma_lk);
  if (!g) return;
  const khop = g.loai_bao_hanh === chon.loai_bao_hanh && g.huong_xu_ly === chon.huong_xu_ly && g.xu_ly_xac === (chon.xu_ly_xac ?? "");
  await ghiLog(db, "goi_y", unitId, "thu", khop ? "khop" : "lech", `Gợi ý ${g.huong_xu_ly} (${Math.round(g.ty_le * 100)}% của ${g.tong}) — Admin chọn ${chon.huong_xu_ly ?? "?"}`);
}

// ---------- In phieu ----------
export async function tuDanhDauIn(db: D1Database, traId: string): Promise<void> {
  const { che_do } = await docCongTac(db, "in_phieu");
  if (che_do === "tat") return;
  const t = await db.prepare("SELECT trang_thai, kho_da_in FROM phieu_tra_bh WHERE id = ?").bind(traId).first<{ trang_thai: string; kho_da_in: number }>();
  if (!t || t.kho_da_in) return;
  if (che_do === "bat") {
    const now = nowVN();
    await db.prepare("UPDATE phieu_tra_bh SET kho_da_in = 1, kho_in_boi = ?, kho_in_luc = ? WHERE id = ?").bind(NGUOI_MAY, now, traId).run();
    await addLog(db, "phieu_tra", traId, t.trang_thai, t.trang_thai, NGUOI_MAY, "Kho đã in phiếu (hệ thống đánh dấu khi Kho gửi hàng)");
  }
  await ghiLog(db, "in_phieu", traId, che_do, "lam", "Kho gửi hàng khi chưa đánh dấu in — tự đánh dấu");
}
