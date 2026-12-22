import type { Env } from "../types";
import { nowVN } from "./vnTime";
import { addLog } from "./logs";
import { TT_KET_QUA, TT_TIEN_DO, CA_MO_SQL } from "./scKho";
import type { KetQuaNv } from "./constants";
import { apDungKetQuaDoiTac, chuanNgayVN } from "../routes/partnerScKho";

// ============================================================================================================================
// MAY-00982 (22/12/2026, v1.246) - KEO KET QUA SUA CHUA TU APP SUA CHUA TAI KHO THEO MA CASE CRM (phuong an A, Giam doc duyet 22/12/2026).
// BRD: docs/yeu-cau/MAY-00982.md. Nguyen van: "chúng ta quan tâm là làm sao kết nối với hệ thống sửa chữa tại kho để lấy được kết quả sửa chữa".
//
// Cron 15 phut (Cai dat bat + URL): gom ma case CRM cua cac don vi dang "Chờ NV sửa" (khong co ca day dang mo), goi API ben kia theo lo <= 200 ma:
//   POST <url>  header X-API-Key = secret SC_KHO_KEO_KEY   body {"case_ids": ["SC…", …]}
//   tra {"ok": true, "ket_qua": [ {case_id, ma_lk?, ma_don_vi?, trang_thai, nguoi_sua?, ngay_sua_xong?, cap_nhat_luc, ma_ca_sckho?, ban_giao?, ghi_chu?, anh?} ]}
//   (chap nhan ca mang tran hoac khoa "data" / "rows").
// Ghep: case_id (+ ma_don_vi chi dich danh, hoac ma_lk khop 1 trong ma LK A / B / C cua don vi). Con > 1 dong khop -> loi, khong ap
// (vd don cha so luong 2 cung ma LK: phai gui ma_don_vi).
// Tien do -> chi luu + ghi nhat ky khi doi. Ket qua cuoi -> ap nhu NV nop (apDungKetQuaDoiTac, dung chung cong day v1.211); chong ap trung theo
// cap_nhat_luc (chi ap khi moi hon lan da ap - don vi vao lai buoc NV sau "yêu cầu làm lại" nhan ket qua moi).
// Loi goi API -> lan sau thu lai; loi lien tuc > 1 ngay -> the Cai dat bao do.
// ============================================================================================================================

const KEY_CH = "sc_kho_keo_cau_hinh";
const KEY_LAN = "sc_kho_keo_lan_cuoi";
const LO = 200;
export const NGUON_KEO = "App Sửa chữa tại kho";

export interface KeoCauHinh {
  bat: boolean;
  url: string;
}
export interface KeoLanCuoi {
  luc: string;
  ok: boolean;
  so_case: number;
  so_dong: number;
  tien_do: number;
  ap: number;
  bo_qua: number;
  loi: string[];
  loi_tu: string | null; // lan dau loi goi API trong chuoi loi lien tiep
}

async function docState<T>(db: D1Database, key: string): Promise<T | null> {
  const r = await db.prepare("SELECT value FROM sync_state WHERE key = ?").bind(key).first<{ value: string }>().catch(() => null);
  try {
    return r?.value ? (JSON.parse(r.value) as T) : null;
  } catch {
    return null;
  }
}
async function ghiState(db: D1Database, key: string, v: unknown) {
  await db
    .prepare("INSERT INTO sync_state (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at")
    .bind(key, JSON.stringify(v), nowVN())
    .run();
}

export async function cauHinhKeo(db: D1Database): Promise<KeoCauHinh> {
  const v = await docState<Partial<KeoCauHinh>>(db, KEY_CH);
  return { bat: !!v?.bat, url: typeof v?.url === "string" ? v.url.trim() : "" };
}
export const luuCauHinhKeo = (db: D1Database, v: KeoCauHinh) => ghiState(db, KEY_CH, v);
export const lanCuoiKeo = (db: D1Database) => docState<KeoLanCuoi>(db, KEY_LAN);

export const nhanTtKeo = (m: string | null | undefined) => (m ? TT_TIEN_DO[m] ?? TT_KET_QUA[m] ?? m : null);

interface DongKq {
  case_id?: unknown;
  ma_don_vi?: unknown;
  ma_lk?: unknown;
  trang_thai?: unknown;
  nguoi_sua?: unknown;
  ngay_sua_xong?: unknown;
  cap_nhat_luc?: unknown;
  ma_ca_sckho?: unknown;
  ban_giao?: unknown;
  ghi_chu?: unknown;
  anh?: unknown;
}
interface DonViCho {
  id: string;
  case_id: string;
  nguoi_sua_chua: string;
  ma_a: string | null;
  ma_b: string | null;
  ma_c: string | null;
}

const chu = (v: unknown, max = 500): string | null => (v == null ? null : String(v).trim().slice(0, max) || null);
const hoa = (v: unknown) => (chu(v) ?? "").toUpperCase();

async function goiApi(env: Env, url: string, caseIds: string[]): Promise<DongKq[]> {
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
  if (env.SC_KHO_KEO_KEY) headers["X-API-Key"] = env.SC_KHO_KEO_KEY;
  const res = await fetch(url, { method: "POST", headers, body: JSON.stringify({ case_ids: caseIds }), signal: AbortSignal.timeout(20_000) });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Error(`Không phải JSON: ${text.slice(0, 120)}`);
  }
  const b = body as { ok?: boolean; ket_qua?: unknown; data?: unknown; rows?: unknown; message?: unknown };
  if (Array.isArray(body)) return body as DongKq[];
  if (b && b.ok === false) throw new Error(`API báo lỗi: ${chu(b.message, 200) ?? "không rõ"}`);
  const arr = b?.ket_qua ?? b?.data ?? b?.rows;
  if (!Array.isArray(arr)) throw new Error("Thiếu mảng ket_qua trong kết quả trả về");
  return arr as DongKq[];
}

// Chay 1 luot keo. chiCase: chi keo cac case nay (nut "Kéo ngay" / thu nghiem); bo trong = moi don vi dang cho NV.
export async function keoKetQuaScKho(env: Env, opt: { boQuaTat?: boolean } = {}): Promise<KeoLanCuoi | null> {
  const db = env.DB;
  const ch = await cauHinhKeo(db);
  if (!ch.url || (!ch.bat && !opt.boQuaTat)) return null;
  const truoc = await lanCuoiKeo(db);
  const now = nowVN();
  const kq: KeoLanCuoi = { luc: now, ok: true, so_case: 0, so_dong: 0, tien_do: 0, ap: 0, bo_qua: 0, loi: [], loi_tu: null };

  const { results: dv } = await db
    .prepare(
      `SELECT u.id, UPPER(TRIM(p.case_id)) AS case_id, u.nguoi_sua_chua, UPPER(p.ma_lk) AS ma_a, UPPER(u.ma_lk_nhan) AS ma_b, UPPER(u.ma_lk_thuc_te) AS ma_c
       FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id
       WHERE u.trang_thai = 'cho_chan_doan' AND COALESCE(u.nguoi_sua_chua, '') <> '' AND COALESCE(TRIM(p.case_id), '') <> ''
         AND NOT EXISTS (SELECT 1 FROM sc_kho_ca k WHERE k.unit_id = u.id AND k.${CA_MO_SQL})`,
    )
    .all<DonViCho>();
  const theoCase = new Map<string, DonViCho[]>();
  for (const d of dv) theoCase.set(d.case_id, [...(theoCase.get(d.case_id) ?? []), d]);
  const caseIds = [...theoCase.keys()];
  kq.so_case = caseIds.length;

  // 1) Goi API theo lo.
  const dongs: DongKq[] = [];
  let loiGoi = false;
  for (let i = 0; i < caseIds.length; i += LO) {
    try {
      dongs.push(...(await goiApi(env, ch.url, caseIds.slice(i, i + LO))));
    } catch (e) {
      loiGoi = true;
      kq.loi.push(`Gọi API lô ${i / LO + 1}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  kq.so_dong = dongs.length;

  // 2) Ghep dong -> don vi; giu dong co cap_nhat_luc moi nhat cho moi don vi.
  const chon = new Map<string, { d: DonViCho; r: DongKq; capNhat: string }>();
  for (const r of dongs) {
    const cs = hoa(r.case_id);
    const ung = theoCase.get(cs);
    if (!ung) {
      kq.bo_qua++;
      continue;
    }
    const maLk = hoa(r.ma_lk);
    const maDv = hoa(r.ma_don_vi);
    // Uu tien ma_don_vi (chi dich danh 1 dong) > ma_lk (khop ma LK A / B / C) > ca case chi co 1 dong dang cho NV.
    const khop = maDv ? ung.filter((d) => d.id === maDv) : maLk ? ung.filter((d) => [d.ma_a, d.ma_b, d.ma_c].includes(maLk)) : ung;
    // Khong khop dong nao dang cho NV = dong do da xong / khong con o buoc NV (API tra theo case, van tra ca ket qua cu) -> bo qua, khong phai loi.
    if (!khop.length) {
      kq.bo_qua++;
      continue;
    }
    if (khop.length > 1) {
      kq.loi.push(`${cs}${maLk ? ` / ${maLk}` : ""}: ${khop.length} dòng đang chờ NV cùng khớp (${khop.map((d) => d.id).join(", ")}) — cần gửi ${maLk ? "ma_don_vi" : "ma_lk hoặc ma_don_vi"} để phân biệt`);
      continue;
    }
    const d = khop[0];
    const capNhat = (r.cap_nhat_luc != null ? chuanNgayVN(r.cap_nhat_luc) : null) ?? (r.ngay_sua_xong != null ? chuanNgayVN(r.ngay_sua_xong) : null) ?? "";
    const cu = chon.get(d.id);
    if (!cu || capNhat > cu.capNhat) chon.set(d.id, { d, r, capNhat });
  }

  // 3) Ap tung don vi.
  for (const { d, r, capNhat } of chon.values()) {
    const tt = chu(r.trang_thai, 50) ?? "";
    const nguoiSua = chu(r.nguoi_sua, 200);
    const ngayXong = r.ngay_sua_xong != null ? chuanNgayVN(r.ngay_sua_xong) : null;
    const ghiChu = chu(r.ghi_chu, 2000);
    const maCa = chu(r.ma_ca_sckho, 100);
    const banGiao = r.ban_giao === true || r.ban_giao === 1 || r.ban_giao === "true";
    const cu = await db.prepare("SELECT trang_thai, ap_cap_nhat_luc FROM sc_kho_keo WHERE unit_id = ?").bind(d.id).first<{ trang_thai: string | null; ap_cap_nhat_luc: string | null }>();
    let loi: string | null = null;
    if (!(tt in TT_TIEN_DO) && !(tt in TT_KET_QUA)) loi = `trang_thai "${tt}" không hợp lệ`;
    else if (tt in TT_KET_QUA && !nguoiSua) loi = "Kết quả cuối thiếu nguoi_sua";
    else if (tt in TT_KET_QUA && !ngayXong) loi = "Kết quả cuối thiếu / sai ngay_sua_xong";
    await db
      .prepare(
        `INSERT INTO sc_kho_keo (unit_id, case_id, ma_lk, trang_thai, cap_nhat_luc, nguoi_sua, ngay_sua_xong, ban_giao, ghi_chu, ma_ca_sckho, noi_dung, loi, nhan_luc, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(unit_id) DO UPDATE SET case_id = excluded.case_id, ma_lk = excluded.ma_lk, trang_thai = excluded.trang_thai, cap_nhat_luc = excluded.cap_nhat_luc,
           nguoi_sua = excluded.nguoi_sua, ngay_sua_xong = excluded.ngay_sua_xong, ban_giao = excluded.ban_giao, ghi_chu = excluded.ghi_chu,
           ma_ca_sckho = excluded.ma_ca_sckho, noi_dung = excluded.noi_dung, loi = excluded.loi, nhan_luc = excluded.nhan_luc, updated_at = excluded.updated_at`,
      )
      .bind(d.id, d.case_id, chu(r.ma_lk, 100), tt || null, capNhat || null, nguoiSua, ngayXong, banGiao ? 1 : 0, ghiChu, maCa, JSON.stringify(r).slice(0, 4000), loi, now, now)
      .run();
    if (loi) {
      kq.loi.push(`${d.id} (${d.case_id}): ${loi}`);
      continue;
    }
    if (tt in TT_TIEN_DO) {
      if (cu?.trang_thai !== tt) {
        await addLog(db, "phieu_sc_ct", d.id, "cho_chan_doan", "cho_chan_doan", NGUON_KEO,
          `${NGUON_KEO} báo: ${TT_TIEN_DO[tt]}${nguoiSua ? ` · Người sửa: ${nguoiSua}` : ""}${ghiChu ? ` · Ghi chú: ${ghiChu}` : ""}`);
        kq.tien_do++;
      }
      continue;
    }
    // Ket qua cuoi: gianh quyen ap (chi khi moi hon lan da ap).
    const claim = await db
      .prepare("UPDATE sc_kho_keo SET ap_ket_qua = ?, ap_cap_nhat_luc = ?, ap_luc = ? WHERE unit_id = ? AND (ap_cap_nhat_luc IS NULL OR (? <> '' AND ap_cap_nhat_luc < ?))")
      .bind(tt, capNhat, now, d.id, capNhat, capNhat)
      .run();
    if (!claim.meta.changes) continue;
    const con = await db.prepare("SELECT trang_thai FROM phieu_sua_chua_bh_ct WHERE id = ?").bind(d.id).first<{ trang_thai: string }>();
    if (con?.trang_thai !== "cho_chan_doan") continue;
    try {
      await apDungKetQuaDoiTac(env, { unit_id: d.id, ma_ca_doi_tac: maCa, lan: null, nguoi_mo: d.nguoi_sua_chua }, tt as KetQuaNv, nguoiSua!, ngayXong!, ghiChu, banGiao,
        Array.isArray(r.anh) ? (r.anh as string[]) : [], NGUON_KEO);
      kq.ap++;
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      kq.loi.push(`${d.id}: áp kết quả lỗi — ${m}`);
      await db.prepare("UPDATE sc_kho_keo SET loi = ?, ap_ket_qua = NULL, ap_cap_nhat_luc = NULL, ap_luc = NULL WHERE unit_id = ?").bind(`Áp kết quả lỗi: ${m}`.slice(0, 500), d.id).run();
    }
  }

  kq.ok = !loiGoi;
  kq.loi = kq.loi.slice(0, 50);
  kq.loi_tu = loiGoi ? (truoc && !truoc.ok && truoc.loi_tu ? truoc.loi_tu : now) : null;
  await ghiState(db, KEY_LAN, kq);
  return kq;
}
