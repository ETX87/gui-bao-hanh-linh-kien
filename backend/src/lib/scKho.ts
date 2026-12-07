import type { Env } from "../types";
import { nowVN } from "./vnTime";
import { addLog } from "./logs";
import { LBL } from "./constants";
import { COT_HANG_DOI_TAC, loaiDeXuatSuaChua } from "./doiTac";
import { TRANG_THAI_UNIT_VI, HUONG_XU_LY_LABELS_VI, TRANG_THAI_GUI_VI } from "./partnerCaseLabels";

// ============================================================================================================================
// SUA CHUA TAI KHO QUA APP DOI TAC (06/12/2026, v1.211). Nguyen van yeu cau:
//   "cơ chế chuyển nhân viên sửa chữa giờ chuyển API bắn sang cho app sửa chữa tại kho của sếp tôi.
//    => khi 1 linh kiện chọn nv và chuyển sang sửa chữa => sẽ khóa trạng thái trên app và chỉ bắn API sang cho đối tác mở đơn mới + đồng thời
//    nhận kết quả trạng thái thực tế về từ đối tác. cho đến khi đơn được xác định là sửa xong. sẽ đi tiếp luồng."
//
// - Cau hinh (sync_state 'sc_kho_cau_hinh' = {bat, url}) o Cai dat. TAT (mac dinh) -> luong cu, khong khoa gi.
// - BAT: moi luot don vi vao cho_chan_doan (Admin BH giao NV / yeu cau lam lai / lui ve NV) -> 1 dong sc_kho_ca + POST "mo_ca" sang doi tac
//   (header X-API-Key = secret SC_KHO_PUSH_KEY neu co). Loi -> cron 15 phut gui lai (dayScKhoCho).
// - Don vi co ca dang mo (cho_day / da_day) = BI KHOA: khong ai nop ket qua tren app, cron tu dong ca bo qua. Doi tac bao ket qua cuoi qua
//   cong POST /api/partner/sc-kho/ket-qua (routes/partnerScKho.ts) -> mo khoa + di tiep luong nhu NV nop.
// - Admin BH / qtri: "Đẩy lại" (gui ngay) / "Gỡ khoá" (huy ca, bao doi tac "huy_ca", don vi ve luong NV noi bo). Lui don ve phan loai -> tu huy ca.
// Tai lieu cho doi tac: du an sua chua bao hanh/API-Sua-chua-tai-kho-doi-tac.html
// ============================================================================================================================

const KEY = "sc_kho_cau_hinh";
export interface ScKhoCauHinh {
  bat: boolean;
  url: string;
}

export async function cauHinhScKho(db: D1Database): Promise<ScKhoCauHinh> {
  const row = await db.prepare("SELECT value FROM sync_state WHERE key = ?").bind(KEY).first<{ value: string }>().catch(() => null);
  try {
    const v = row?.value ? (JSON.parse(row.value) as Partial<ScKhoCauHinh>) : {};
    return { bat: !!v.bat, url: typeof v.url === "string" ? v.url.trim() : "" };
  } catch {
    return { bat: false, url: "" };
  }
}

export async function luuCauHinhScKho(db: D1Database, v: ScKhoCauHinh): Promise<void> {
  await db
    .prepare("INSERT INTO sync_state (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at")
    .bind(KEY, JSON.stringify(v), nowVN())
    .run();
}

export const CA_MO_SQL = "trang_thai_ca IN ('cho_day', 'da_day')";

export interface ScKhoCa {
  id: number;
  unit_id: string;
  lan: number;
  trang_thai_ca: "cho_day" | "da_day" | "xong" | "huy";
  so_lan_day: number;
  day_luc: string | null;
  loi_day: string | null;
  ma_ca_doi_tac: string | null;
  tt_doi_tac: string | null;
  tt_doi_tac_luc: string | null;
  nguoi_sua_thuc_te: string | null;
  ngay_sua_xong: string | null;
  ghi_chu_doi_tac: string | null;
  ket_qua: string | null;
  nguoi_mo: string;
  ly_do_huy: string | null;
  created_at: string;
  updated_at: string;
}

// Ca dang mo cua don vi (= don vi dang bi khoa) hoac null.
export async function caDangMo(db: D1Database, unitId: string): Promise<ScKhoCa | null> {
  return db.prepare(`SELECT * FROM sc_kho_ca WHERE unit_id = ? AND ${CA_MO_SQL} ORDER BY id DESC LIMIT 1`).bind(unitId).first<ScKhoCa>().catch(() => null);
}
export async function caMoiNhat(db: D1Database, unitId: string): Promise<ScKhoCa | null> {
  return db.prepare("SELECT * FROM sc_kho_ca WHERE unit_id = ? ORDER BY id DESC LIMIT 1").bind(unitId).first<ScKhoCa>().catch(() => null);
}

// Trang thai doi tac duoc phep bao (ma -> nhan). TIEN_DO chi cap nhat hien thi; KET_QUA = ket qua cuoi (= 4 ket qua NV), mo khoa + di tiep.
export const TT_TIEN_DO: Record<string, string> = {
  da_tiep_nhan: "Đối tác đã tiếp nhận",
  dang_kiem_tra: "Đang kiểm tra",
  dang_sua: "Đang sửa",
  cho_linh_kien: "Chờ linh kiện",
  tam_dung: "Tạm dừng",
};
export const TT_KET_QUA: Record<string, string> = {
  da_sua_xong: "Đã sửa xong",
  khong_sua_duoc: "Không sửa được",
  khong_loi: "Không lỗi",
  kiem_tra_tu_van: "Chỉ kiểm tra, tư vấn",
};
export const nhanTtDoiTac = (m: string | null | undefined) => (m ? TT_TIEN_DO[m] ?? TT_KET_QUA[m] ?? m : null);

// Mo 1 luot sua tai kho cho don vi vua vao cho_chan_doan. Tra id ca (de goi dayCa) hoac null (co che tat / da co ca mo / don vi khong hop le).
// Chi GHI D1 (nhanh); day sang doi tac do nguoi goi lam (waitUntil(dayCa(...))) de khong treo thao tac cua Admin.
export async function moCaScKho(env: Env, unitId: string, actor: string, lyDo: string): Promise<number | null> {
  const db = env.DB;
  const ch = await cauHinhScKho(db);
  if (!ch.bat || !ch.url) return null;
  const u = await db.prepare("SELECT trang_thai, nguoi_sua_chua FROM phieu_sua_chua_bh_ct WHERE id = ?").bind(unitId).first<{ trang_thai: string; nguoi_sua_chua: string | null }>();
  if (!u || u.trang_thai !== "cho_chan_doan") return null;
  if (await caDangMo(db, unitId)) return null;
  const lan = ((await db.prepare("SELECT COUNT(*) AS n FROM sc_kho_ca WHERE unit_id = ?").bind(unitId).first<{ n: number }>())?.n ?? 0) + 1;
  const now = nowVN();
  const r = await db
    .prepare("INSERT INTO sc_kho_ca (unit_id, lan, trang_thai_ca, nguoi_mo, created_at, updated_at) VALUES (?, ?, 'cho_day', ?, ?, ?)")
    .bind(unitId, lan, actor, now, now)
    .run();
  const caId = Number(r.meta.last_row_id);
  await addLog(db, "phieu_sc_ct", unitId, "cho_chan_doan", "cho_chan_doan", actor,
    `🔒 Chuyển sửa chữa tại kho (app đối tác) — lượt ${lan} (${lyDo}). Khoá trạng thái trên app, chờ đối tác báo kết quả.`);
  return caId;
}

// Huy ca dang mo (Admin go khoa / lui don). Bao doi tac "huy_ca" 1 lan (best-effort) neu ca da tung day thanh cong.
export async function huyCaScKho(env: Env, unitId: string, actor: string, lyDo: string): Promise<boolean> {
  const db = env.DB;
  const ca = await caDangMo(db, unitId);
  if (!ca) return false;
  const now = nowVN();
  await db.prepare(`UPDATE sc_kho_ca SET trang_thai_ca = 'huy', ly_do_huy = ?, updated_at = ? WHERE id = ? AND ${CA_MO_SQL}`).bind(lyDo.slice(0, 1000), now, ca.id).run();
  await addLog(db, "phieu_sc_ct", unitId, null, null, actor, `🔓 Huỷ ca sửa chữa tại kho lượt ${ca.lan}${ca.ma_ca_doi_tac ? ` (mã đối tác ${ca.ma_ca_doi_tac})` : ""}: ${lyDo}`);
  if (ca.trang_thai_ca === "da_day") {
    const ch = await cauHinhScKho(db);
    if (ch.url) {
      const kq = await guiDoiTac(env, ch.url, {
        phien_ban_api: 1,
        su_kien: "huy_ca",
        ma_su_kien: `SCK-${ca.id}-huy`,
        gui_luc: nowVN(),
        ca: { ma_luot: ca.id, ma_don_vi: unitId, lan: ca.lan, ma_ca_doi_tac: ca.ma_ca_doi_tac },
        ly_do: lyDo,
        nguoi_huy: actor,
      });
      if (!kq.ok) await addLog(db, "phieu_sc_ct", unitId, null, null, "Hệ thống", `⚠ Báo huỷ ca sang đối tác lỗi: ${kq.loi} — cần báo đối tác huỷ tay.`);
    }
  }
  return true;
}

async function guiDoiTac(env: Env, url: string, body: unknown): Promise<{ ok: true; json: Record<string, unknown> | null } | { ok: false; loi: string }> {
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json", "User-Agent": "suachua-bao-hanh/1" };
    if (env.SC_KHO_PUSH_KEY) headers["X-API-Key"] = env.SC_KHO_PUSH_KEY;
    const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
    const text = await res.text().catch(() => "");
    if (!res.ok) return { ok: false, loi: `HTTP ${res.status}: ${text.slice(0, 300)}` };
    let json: Record<string, unknown> | null = null;
    try {
      json = text ? (JSON.parse(text) as Record<string, unknown>) : null;
    } catch {
      json = null;
    }
    return { ok: true, json };
  } catch (e) {
    return { ok: false, loi: e instanceof Error ? e.message : String(e) };
  }
}

// Day (lai) 1 ca "cho_day" sang doi tac. Thanh cong -> da_day (+ ma_ca_doi_tac neu doi tac tra ve).
export async function dayCa(env: Env, caId: number): Promise<{ ok: boolean; loi?: string }> {
  const db = env.DB;
  const ca = await db.prepare("SELECT * FROM sc_kho_ca WHERE id = ?").bind(caId).first<ScKhoCa>();
  if (!ca || ca.trang_thai_ca !== "cho_day") return { ok: false, loi: "CA_KHONG_CHO_DAY" };
  const ch = await cauHinhScKho(db);
  if (!ch.url) return { ok: false, loi: "CHUA_CAU_HINH_URL" };
  const payload = await dungPayloadCa(env, ca);
  const kq = await guiDoiTac(env, ch.url, payload);
  const now = nowVN();
  if (kq.ok) {
    const ma = kq.json && (typeof kq.json.ma_ca_doi_tac === "string" || typeof kq.json.ma_ca_doi_tac === "number") ? String(kq.json.ma_ca_doi_tac).slice(0, 100) : null;
    await db
      .prepare("UPDATE sc_kho_ca SET trang_thai_ca = 'da_day', so_lan_day = so_lan_day + 1, day_luc = ?, loi_day = NULL, ma_ca_doi_tac = COALESCE(?, ma_ca_doi_tac), updated_at = ? WHERE id = ? AND trang_thai_ca = 'cho_day'")
      .bind(now, ma, now, caId)
      .run();
    await addLog(db, "phieu_sc_ct", ca.unit_id, null, null, "Hệ thống", `📤 Đã mở ca bên đối tác sửa chữa tại kho (lượt ${ca.lan})${ma ? ` — mã đối tác ${ma}` : ""}`);
    return { ok: true };
  }
  await db.prepare("UPDATE sc_kho_ca SET so_lan_day = so_lan_day + 1, loi_day = ?, updated_at = ? WHERE id = ?").bind(kq.loi.slice(0, 500), now, caId).run();
  return { ok: false, loi: kq.loi };
}

// Cron 15 phut: gui lai ca chua day duoc (toi da 20 ca / lan, bo qua ca da thu >= 96 lan ~ 1 ngay).
export async function dayScKhoCho(env: Env): Promise<{ ok: number; loi: number }> {
  const ch = await cauHinhScKho(env.DB);
  if (!ch.url) return { ok: 0, loi: 0 };
  const { results } = await env.DB.prepare("SELECT id FROM sc_kho_ca WHERE trang_thai_ca = 'cho_day' AND so_lan_day < 96 ORDER BY id LIMIT 20").all<{ id: number }>();
  let ok = 0;
  let loi = 0;
  for (const r of results) {
    const kq = await dayCa(env, r.id);
    if (kq.ok) ok++;
    else loi++;
  }
  return { ok, loi };
}

const s = (v: unknown) => (v == null || v === "" ? null : v);
// Anh cu luu base64 trong D1 (data:...) -> khong gui (qua nang), chi gui link Drive.
const anhUrl = (u: string) => (u.startsWith("data:") ? null : u);

function boCot<T extends Record<string, unknown>>(r: T | null, bo: string[]): Record<string, unknown> | null {
  if (!r) return null;
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(r)) if (!bo.includes(k)) o[k] = v;
  return o;
}

// Goi du lieu gui doi tac: "bao gồm tất cả các thông tin hiện có. đối tác dùng dữ liệu gì thì họ tự lấy". Cau truc mo ta o file huong dan API.
export async function dungPayloadCa(env: Env, ca: ScKhoCa): Promise<Record<string, unknown>> {
  const db = env.DB;
  const u = await db.prepare("SELECT * FROM phieu_sua_chua_bh_ct WHERE id = ?").bind(ca.unit_id).first<Record<string, unknown>>();
  const p = u ? await db.prepare("SELECT * FROM phieu_sua_chua_bh WHERE id = ?").bind(u.parent_id).first<Record<string, unknown>>() : null;
  const pid = (p?.id as string) ?? "";
  const gid = (p?.phieu_gui_id as string | null) ?? null;
  const [g, hdt, snap, anhCha, anhDv, dx, logsDv, logsCha, ghiChuThung] = await Promise.all([
    gid ? db.prepare("SELECT * FROM phieu_gui_bh WHERE id = ?").bind(gid).first<Record<string, unknown>>() : Promise.resolve(null),
    db.prepare(`SELECT ${COT_HANG_DOI_TAC("p")} FROM phieu_sua_chua_bh p WHERE p.id = ?`).bind(pid).first<{ hang: string | null; doi_tac_id: number | null; doi_tac: string | null; doi_tac_karofi: number | null }>(),
    p?.case_id ? db.prepare("SELECT data, synced_at FROM case_lookup_snapshot WHERE case_id = ?").bind(p.case_id).first<{ data: string; synced_at: string }>() : Promise.resolve(null),
    db.prepare("SELECT anh_url FROM phieu_sua_chua_bh_anh WHERE parent_id = ?").bind(pid).all<{ anh_url: string }>(),
    db.prepare("SELECT loai, anh_url FROM phieu_sua_chua_bh_ct_anh WHERE unit_id = ?").bind(ca.unit_id).all<{ loai: string; anh_url: string }>(),
    db.prepare("SELECT * FROM de_xuat_linh_kien_bh WHERE unit_id = ? ORDER BY created_at").bind(ca.unit_id).all<Record<string, unknown>>(),
    db.prepare("SELECT thoi_gian, tu_trang_thai, den_trang_thai, nguoi_thuc_hien, ghi_chu FROM logs_bh WHERE entity_type = 'phieu_sc_ct' AND entity_id = ? ORDER BY thoi_gian, id").bind(ca.unit_id).all(),
    db.prepare("SELECT thoi_gian, tu_trang_thai, den_trang_thai, nguoi_thuc_hien, ghi_chu FROM logs_bh WHERE entity_type = 'phieu_sc' AND entity_id = ? ORDER BY thoi_gian, id").bind(pid).all(),
    gid ? db.prepare("SELECT tac_gia, thoi_gian, noi_dung FROM phieu_gui_bh_ghi_chu WHERE phieu_gui_id = ? ORDER BY thoi_gian").bind(gid).all() : Promise.resolve({ results: [] }),
  ]);
  const ktvEmail = (g?.nguoi_tao as string | null) ?? null;
  const [ktv, ktvUser, nvUser] = await Promise.all([
    ktvEmail ? db.prepare("SELECT * FROM ktv_lien_he_bh WHERE LOWER(email_dang_nhap) = LOWER(?) LIMIT 1").bind(ktvEmail).first<Record<string, unknown>>() : Promise.resolve(null),
    ktvEmail ? db.prepare("SELECT ten FROM users WHERE email = ?").bind(ktvEmail).first<{ ten: string | null }>() : Promise.resolve(null),
    u?.nguoi_sua_chua ? db.prepare("SELECT ten FROM users WHERE email = ?").bind(u.nguoi_sua_chua).first<{ ten: string | null }>() : Promise.resolve(null),
  ]);
  const maA = (p?.ma_lk as string | null) ?? null;
  const maB = (u?.ma_lk_nhan as string | null) || maA;
  const maC = (u?.ma_lk_thuc_te as string | null) ?? null;
  const maLks = [...new Set([maA, maB, maC].filter((x): x is string => !!x))];
  const tenLk: Record<string, string> = {};
  if (maLks.length) {
    const { results } = await db.prepare(`SELECT ma_lk, ten_lk FROM linh_kien_bh WHERE ma_lk IN (${maLks.map(() => "?").join(",")})`).bind(...maLks).all<{ ma_lk: string; ten_lk: string }>();
    for (const r of results) tenLk[r.ma_lk] = r.ten_lk;
  }
  const lk = (ma: string | null) => (ma ? { ma_lk: ma, ten_lk: tenLk[ma] ?? null } : null);
  let caseCrm: unknown = null;
  if (snap?.data) {
    try {
      caseCrm = { ...JSON.parse(snap.data), _dong_bo_luc: snap.synced_at };
    } catch {
      caseCrm = null;
    }
  }
  const tt = (u?.trang_thai as string) ?? "";
  const lbh = (u?.loai_bao_hanh as string | null) ?? null;
  const huong = (u?.huong_xu_ly as string | null) ?? null;
  return {
    phien_ban_api: 1,
    su_kien: "mo_ca",
    ma_su_kien: `SCK-${ca.id}-mo`,
    gui_luc: nowVN(),
    ca: {
      ma_luot: ca.id,
      ma_don_vi: ca.unit_id,
      lan: ca.lan,
      ma_don_cha: pid || null,
      ma_case: s(p?.case_id),
      loai_ma: s(p?.loai_ma) ?? "case",
      ma_thung: gid,
      nguoi_giao: ca.nguoi_mo,
      giao_luc: ca.created_at,
      link_app: `${env.FRONTEND_URL.replace(/\/$/, "")}/${ca.unit_id}`,
      cong_tra_ket_qua: `${env.FRONTEND_URL.replace(/\/$/, "")}/api/partner/sc-kho/ket-qua`,
    },
    tom_tat: {
      linh_kien_ktv_chon: lk(maA),
      linh_kien_thuc_te_gui_ve: lk(maB),
      linh_kien_doi_moi: lk(maC),
      so_luong: 1,
      mo_ta_loi: s(p?.mo_ta_loi),
      ghi_chu_ktv: s(p?.ghi_chu),
      loai_bao_hanh: lbh,
      loai_bao_hanh_vi: lbh ? LBL[lbh] ?? lbh : null,
      huong_xu_ly: huong,
      huong_xu_ly_vi: huong ? HUONG_XU_LY_LABELS_VI[huong] ?? LBL[huong] ?? huong : null,
      loai_doi_tru: s(u?.loai_doi_tru),
      loai_doi_tru_vi: u?.loai_doi_tru ? LBL[u.loai_doi_tru as string] ?? u.loai_doi_tru : null,
      thong_tin_mail_phe_duyet: s(u?.thong_tin_mail_pd),
      ma_phe_duyet: s(u?.ma_phe_duyet),
      hang: hdt?.hang ?? null,
      doi_tac: hdt?.doi_tac ?? null,
      doi_tac_la_karofi: hdt?.doi_tac_karofi == null ? null : !!hdt.doi_tac_karofi,
      loai_cap_linh_kien_sua_chua: loaiDeXuatSuaChua(lbh, hdt?.doi_tac_karofi, huong),
      nv_duoc_giao: u?.nguoi_sua_chua ? { email: u.nguoi_sua_chua, ten: nvUser?.ten ?? null } : null,
      trang_thai_app: tt,
      trang_thai_app_vi: TRANG_THAI_UNIT_VI[tt] ?? tt,
      mien: s(p?.mien),
      lan_yeu_cau_lam_lai: (u?.so_lan_yeu_cau_lam_lai as number) ?? 0,
      ly_do_yeu_cau_lam_lai: s(u?.ly_do_yeu_cau_lam_lai),
    },
    khach_hang: {
      ten: s(p?.ten_khach_hang) ?? (caseCrm as { khach_hang?: string } | null)?.khach_hang ?? null,
      sdt: s(p?.sdt_khach_hang) ?? null,
      dia_chi: s(p?.dia_chi_khach_hang) ?? null,
      san_pham: s(p?.san_pham_bh) ?? null,
      khach_hang_id: s(p?.khach_hang_id),
    },
    ktv: ktvEmail
      ? {
          email: ktvEmail,
          ten: (ktv?.ten_hien_thi as string | null) ?? ktvUser?.ten ?? null,
          ma_ktv: ktv?.ma_ktv ?? null,
          sdt: ktv?.sdt ?? null,
          vai_tro: ktv?.vai_tro_ktv ?? null,
          khu_vuc: ktv?.khu_vuc_ma ?? null,
          chi_tiet: ktv,
        }
      : null,
    thung: g ? { ...g, trang_thai_vi: TRANG_THAI_GUI_VI[g.trang_thai as string] ?? g.trang_thai, ghi_chu_trao_doi: ghiChuThung.results } : null,
    anh: {
      ktv_gui: anhCha.results.map((a) => anhUrl(a.anh_url)).filter(Boolean),
      don_vi: anhDv.results.map((a) => ({ loai: a.loai, url: anhUrl(a.anh_url) })).filter((a) => a.url),
    },
    case_crm: caseCrm,
    de_xuat_linh_kien: dx.results,
    nhat_ky: { don_vi: logsDv.results, don_cha: logsCha.results },
    du_lieu_goc: { don_vi: u, don_cha: boCot(p, ["tim_kiem", "tim_kiem_luc"]) },
  };
}
