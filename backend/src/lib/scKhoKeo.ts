import type { Env } from "../types";
import { nowVN } from "./vnTime";
import { addLog } from "./logs";
import { TT_KET_QUA, CA_MO_SQL } from "./scKho";
import type { KetQuaNv } from "./constants";
import { apDungKetQuaDoiTac, chuanNgayVN } from "../routes/partnerScKho";

// ============================================================================================================================
// MAY-00982 (22/12/2026, v1.246) - KEO KET QUA SUA CHUA TU APP SUA CHUA TAI KHO THEO MA CASE CRM (phuong an A, Giam doc duyet 22/12/2026).
// BRD: docs/yeu-cau/MAY-00982.md. Nguyen van: "chúng ta quan tâm là làm sao kết nối với hệ thống sửa chữa tại kho để lấy được kết quả sửa chữa".
//
// 26/12/2026 (v1.248): doi sang API lo hang cua app Sua chua tai kho ban 1.2 (https://sua-chua-tai-kho.web.app/thiet-ke/api-doi-tac.html), chu he thong
// "Đồng ý cả 4" diem quy doi. Cron 15 phut (Cai dat bat + URL): gom ma case CRM cua cac don vi dang "Chờ NV sửa" (khong co ca day dang mo), goi theo lo <= 50 ma:
//   GET <url>?id_crm=SC…,SC…   header X-API-Key = secret SC_KHO_KEO_KEY   -> {"ok": true, "duLieu": [ {maLo, capNhatLuc, trangThaiChuTrinh, buoc, ketQuaSua} ]}
// 1) ketQuaTam = khong_sua_duoc (moi lo tra hang, ca khach huy / tu choi bao gia) -> "khong_sua_duoc" -> Cho Admin xac nhan, kem ly do that trong ghi chu.
// 2) Chi hinhThuc = khach_nhan moi la "đã bàn giao" (ket thuc luon); gui_hang / chuyen_bp / giao_nguoi_ngoai -> phieu tra sang Kho.
// 3) Nguoi sua = nguoi lam o buoc KTV sua chua (buoc co dongLuc = ktvSua.xongLuc). Sua xong ma khong xac dinh duoc -> loi, KHONG lay nguoi kiem tra thay.
//    Lo tra hang chua qua buoc sua -> khong co nguoi sua, nhat ky ghi "không qua bước sửa".
// 4) API khong co ma linh kien -> chi ap khi case co dung 1 lo VA 1 dong dang cho NV; con lai -> loi, Admin xu ly tay.
// Them 2 chan an toan: lo da ap cho don vi khac, hoac lo xong truoc khi don vi duoc tao (lan sua cu cua cung case) -> khong ap.
// Dang xu ly -> chi luu ten buoc + ghi nhat ky khi doi. Ket qua cuoi -> ap nhu NV nop (apDungKetQuaDoiTac, dung chung cong day v1.211); chong ap trung theo
// capNhatLuc (chi ap khi moi hon lan da ap - don vi vao lai buoc NV sau "yêu cầu làm lại" nhan ket qua moi).
// Loi goi API -> lan sau thu lai; loi lien tuc > 1 ngay -> the Cai dat bao do.
// ============================================================================================================================

const KEY_CH = "sc_kho_keo_cau_hinh";
const KEY_LAN = "sc_kho_keo_lan_cuoi";
const LO = 50; // toi da 50 ma / luot (ben kia tra 400 neu qua)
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
  xem?: DongXem[]; // chi co khi xem thu
}
// 26/12/2026 (v1.249) "Xem thử": goi API that, tinh dung nhu khi keo nhung KHONG ghi gi (sc_kho_keo, nhat ky, don, sync_state).
export interface DongXem {
  case_id: string;
  unit_id: string;
  ma_lo: string | null;
  trang_thai_vi: string | null;
  nguoi_sua: string | null;
  ngay: string | null;
  ghi_chu: string | null;
  se_lam: string;
  loi: string | null;
  buoc_sua: string | null; // ten khoa buoc / truong ben kia, de doi chieu nguon "người sửa"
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

// Tien do luu thang ten buoc ben kia (vd "B8 KTV sửa chữa").
export const nhanTtKeo = (m: string | null | undefined) => (m ? TT_KET_QUA[m] ?? m : null);

interface Nguoi {
  maNS?: unknown;
  hoTen?: unknown;
}
interface Lo {
  maLo?: unknown;
  capNhatLuc?: unknown;
  trangThaiChuTrinh?: unknown;
  tenBuocHienTai?: unknown;
  buoc?: Record<string, Record<string, unknown> | null> | null;
  ketQuaSua?: {
    maCase?: unknown;
    trangThaiChuTrinh?: unknown;
    buocDangO?: unknown;
    ketQuaTam?: unknown;
    lyDoTraHang?: unknown;
    huyLuc?: unknown;
    kiemTra?: { vanDe?: unknown; nguyenNhan?: unknown; giaiPhap?: unknown } | null;
    ktvSua?: ({ xongLuc?: unknown; nguoi?: unknown } & Record<string, unknown>) | null;
    banGiao?: { daBanGiao?: unknown; hinhThuc?: unknown; anh?: unknown } | null;
  } | null;
}
interface DonViCho {
  id: string;
  case_id: string;
  nguoi_sua_chua: string;
  created_at: string | null;
}

const LY_DO_TRA: Record<string, string> = {
  huy_bg1: "Khách huỷ ở báo giá lần 1",
  huy_bg2: "Khách huỷ ở báo giá lần 2",
  tu_choi_bg2: "Khách từ chối báo giá lần 2",
};
const HINH_THUC: Record<string, string> = {
  gui_hang: "gửi hàng",
  khach_nhan: "khách nhận",
  chuyen_bp: "chuyển bộ phận khác",
  giao_nguoi_ngoai: "giao người ngoài",
};

const chu = (v: unknown, max = 500): string | null => (v == null ? null : String(v).trim().slice(0, max) || null);
const hoa = (v: unknown) => (chu(v) ?? "").toUpperCase();

async function goiApi(env: Env, url: string, caseIds: string[]): Promise<Lo[]> {
  const u = new URL(url);
  u.searchParams.set("id_crm", caseIds.join(","));
  const res = await fetch(u.toString(), { headers: { Accept: "application/json", "X-API-Key": env.SC_KHO_KEO_KEY ?? "" }, signal: AbortSignal.timeout(20_000) });
  const text = await res.text();
  type Tra = { ok?: boolean; loi?: unknown; duLieu?: unknown };
  let body = null as Tra | null;
  try {
    body = JSON.parse(text) as Tra | null;
  } catch {
    /* bao loi o duoi */
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${chu(body?.loi, 200) ?? text.slice(0, 200)}`);
  if (!body) throw new Error(`Không phải JSON: ${text.slice(0, 120)}`);
  if (body.ok === false) throw new Error(`API báo lỗi: ${chu(body.loi, 200) ?? "không rõ"}`);
  if (!Array.isArray(body.duLieu)) throw new Error("Thiếu mảng duLieu trong kết quả trả về");
  return body.duLieu as Lo[];
}

const tenNguoi = (v: unknown): string | null => {
  if (!v || typeof v !== "object") return null;
  const n = v as Nguoi;
  const ten = chu(n.hoTen, 150);
  const ma = chu(n.maNS, 40);
  return ten ? (ma ? `${ten} (${ma})` : ten) : ma;
};

// Nguoi lam buoc KTV sua chua. Tai lieu ben kia khong ghi khoa cua buoc nay -> nhan theo gio dong buoc = ktvSua.xongLuc; phai ra dung 1 nguoi.
function nguoiSuaCuaLo(lo: Lo): string | null {
  const sua = lo.ketQuaSua?.ktvSua;
  if (!sua) return null;
  const truc = tenNguoi(sua.nguoi);
  if (truc) return truc;
  const xong = chu(sua.xongLuc);
  if (!xong) return null;
  const ten = new Set<string>();
  for (const b of Object.values(lo.buoc ?? {})) {
    if (!b || typeof b !== "object" || chu(b.dongLuc) !== xong) continue;
    for (const k of ["nguoi", "nguoiLam", "ktv", "nguoiDong"]) {
      const t = tenNguoi(b[k]);
      if (t) {
        ten.add(t);
        break;
      }
    }
  }
  return ten.size === 1 ? [...ten][0] : null;
}

// Chi ten khoa, khong co gia tri: buoc dong cung gio voi ktvSua; khong co thi liet ke moi buoc.
function moTaBuocSua(lo: Lo): string | null {
  const xong = chu(lo.ketQuaSua?.ktvSua?.xongLuc);
  if (!xong) return null;
  const bs = Object.entries(lo.buoc ?? {}).filter((x): x is [string, Record<string, unknown>] => !!x[1] && typeof x[1] === "object");
  const trung = bs.filter(([, b]) => chu(b.dongLuc) === xong);
  return `${trung.length ? "Bước trùng giờ sửa xong" : "Không bước nào trùng giờ sửa xong; các bước"}: ${(trung.length ? trung : bs).map(([k, b]) => `${k} {${Object.keys(b).join(", ")}}`).join("; ")}`.slice(0, 1500);
}

interface QuyDoi {
  tt: string;
  cuoi: boolean;
  nguoiSua: string | null;
  ngay: string | null;
  ghiChu: string | null;
  banGiao: boolean;
  anh: string[];
  loi: string | null;
}
export function quyDoiLo(lo: Lo): QuyDoi {
  const k = lo.ketQuaSua;
  const rong: QuyDoi = { tt: "", cuoi: false, nguoiSua: null, ngay: null, ghiChu: null, banGiao: false, anh: [], loi: null };
  if (!k) return { ...rong, loi: "Lô không có khối ketQuaSua" };
  const nguoiSua = nguoiSuaCuaLo(lo);
  const kt = k.kiemTra;
  const hinhThuc = k.banGiao?.daBanGiao === true ? chu(k.banGiao.hinhThuc, 50) : null;
  const lyDo = chu(k.lyDoTraHang, 200);
  const xongLuc = k.ktvSua?.xongLuc != null ? chuanNgayVN(k.ktvSua.xongLuc) : null;
  const ketQua = chu(k.ketQuaTam, 50);
  const phan = [
    lyDo ? `Lý do trả hàng: ${LY_DO_TRA[lyDo] ?? lyDo}` : ketQua === "khong_sua_duoc" ? "Lô trả hàng (bên kia không ghi lý do)" : null,
    chu(kt?.vanDe) ? `Vấn đề: ${chu(kt?.vanDe)}` : null,
    chu(kt?.nguyenNhan) ? `Nguyên nhân: ${chu(kt?.nguyenNhan)}` : null,
    chu(kt?.giaiPhap) ? `Giải pháp: ${chu(kt?.giaiPhap)}` : null,
    hinhThuc ? `Bàn giao: ${HINH_THUC[hinhThuc] ?? hinhThuc}` : null,
  ].filter(Boolean);
  const chung = { ...rong, nguoiSua, ghiChu: phan.join(" · ").slice(0, 1500) || null, anh: Array.isArray(k.banGiao?.anh) ? (k.banGiao.anh as string[]) : [] };
  if (ketQua === "sua_xong")
    return {
      ...chung, tt: "da_sua_xong", cuoi: true, ngay: xongLuc, banGiao: hinhThuc === "khach_nhan",
      loi: !xongLuc ? "Sửa xong nhưng thiếu giờ xong ở bước KTV sửa chữa" : !nguoiSua ? "Sửa xong nhưng không xác định được người làm ở bước KTV sửa chữa" : null,
    };
  if (ketQua === "khong_sua_duoc") {
    const ngay = xongLuc ?? chuanNgayVN(k.huyLuc) ?? chuanNgayVN(lo.capNhatLuc);
    return { ...chung, tt: "khong_sua_duoc", cuoi: true, ngay, loi: ngay ? null : "Lô trả hàng thiếu ngày đóng lô" };
  }
  if (ketQua) return { ...chung, tt: ketQua, loi: `ketQuaTam "${ketQua}" chưa có quy đổi` };
  if ((chu(k.trangThaiChuTrinh) ?? chu(lo.trangThaiChuTrinh)) === "huy") return { ...chung, tt: "Lô đã huỷ", loi: "Lô đã huỷ bên app Sửa chữa tại kho, không có kết quả" };
  return { ...chung, tt: chu(k.buocDangO, 100) ?? chu(lo.tenBuocHienTai, 100) ?? "Đang xử lý" };
}

// Chay 1 luot keo. chiCase: chi keo cac case nay (nut "Kéo ngay" / thu nghiem); bo trong = moi don vi dang cho NV.
export async function keoKetQuaScKho(env: Env, opt: { boQuaTat?: boolean; xemThu?: boolean } = {}): Promise<KeoLanCuoi | null> {
  const db = env.DB;
  const ch = await cauHinhKeo(db);
  if (!ch.url || (!ch.bat && !opt.boQuaTat)) return null;
  const truoc = await lanCuoiKeo(db);
  const now = nowVN();
  const kq: KeoLanCuoi = { luc: now, ok: true, so_case: 0, so_dong: 0, tien_do: 0, ap: 0, bo_qua: 0, loi: [], loi_tu: null };

  const xem: DongXem[] = [];
  const { results: dv } = await db
    .prepare(
      `SELECT u.id, UPPER(TRIM(p.case_id)) AS case_id, u.nguoi_sua_chua, u.created_at
       FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id
       WHERE u.trang_thai = 'cho_chan_doan' AND COALESCE(u.nguoi_sua_chua, '') <> '' AND COALESCE(TRIM(p.case_id), '') <> ''
         AND NOT EXISTS (SELECT 1 FROM sc_kho_ca k WHERE k.unit_id = u.id AND k.${CA_MO_SQL})`,
    )
    .all<DonViCho>();
  const theoCase = new Map<string, DonViCho[]>();
  for (const d of dv) theoCase.set(d.case_id, [...(theoCase.get(d.case_id) ?? []), d]);
  const caseIds = [...theoCase.keys()];
  kq.so_case = caseIds.length;

  // 1) Goi API theo lo (1 lo hang gan nhieu ma case co the ve 2 lan -> bo trung theo maLo).
  const los = new Map<string, Lo>();
  let loiGoi = false;
  if (!env.SC_KHO_KEO_KEY) {
    loiGoi = true;
    kq.loi.push("Chưa nạp khoá SC_KHO_KEO_KEY — không gọi API");
  } else {
    for (let i = 0; i < caseIds.length; i += LO) {
      try {
        for (const lo of await goiApi(env, ch.url, caseIds.slice(i, i + LO))) {
          const ma = chu(lo.maLo, 100);
          if (ma) los.set(ma, lo);
          else kq.loi.push("API trả 1 lô không có maLo — bỏ qua");
        }
      } catch (e) {
        loiGoi = true;
        kq.loi.push(`Gọi API lượt ${i / LO + 1}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }
  kq.so_dong = los.size;

  // 2) Ghep lo -> don vi qua ketQuaSua.maCase. Chi nhan khi case co dung 1 lo va lo chi ung voi 1 dong dang cho NV.
  const loTheoCase = new Map<string, string[]>();
  const caseCuaLo = new Map<string, string[]>();
  for (const [ma, lo] of los) {
    const mc = lo.ketQuaSua?.maCase;
    const cs = [...new Set((Array.isArray(mc) ? mc : []).map(hoa))].filter((x) => theoCase.has(x));
    if (!cs.length) kq.bo_qua++;
    caseCuaLo.set(ma, cs);
    for (const x of cs) loTheoCase.set(x, [...(loTheoCase.get(x) ?? []), ma]);
  }
  const chon: { d: DonViCho; lo: Lo; maLo: string }[] = [];
  for (const [cs, mas] of loTheoCase) {
    const dvCase = [...new Set(mas.flatMap((m) => caseCuaLo.get(m) ?? []))].flatMap((x) => theoCase.get(x) ?? []);
    if (mas.length > 1 || dvCase.length > 1) {
      kq.loi.push(`${cs}: ${mas.length} lô (${mas.join(", ")}) / ${dvCase.length} dòng đang chờ NV (${dvCase.map((d) => d.id).join(", ")}) — không tự ghép được, Admin xử lý tay`);
      for (const d of theoCase.get(cs) ?? [])
        xem.push({ case_id: cs, unit_id: d.id, ma_lo: mas.join(", "), trang_thai_vi: null, nguoi_sua: null, ngay: null, ghi_chu: null, se_lam: "Không áp", loi: `${mas.length} lô / ${dvCase.length} dòng đang chờ, Admin xử lý tay`, buoc_sua: null });
      continue;
    }
    chon.push({ d: dvCase[0], lo: los.get(mas[0])!, maLo: mas[0] });
  }

  // 3) Ap tung don vi.
  for (const { d, lo, maLo } of chon) {
    const q = quyDoiLo(lo);
    const capNhat = chuanNgayVN(lo.capNhatLuc) ?? q.ngay ?? "";
    const cu = await db.prepare("SELECT trang_thai FROM sc_kho_keo WHERE unit_id = ?").bind(d.id).first<{ trang_thai: string | null }>();
    let loi = q.loi;
    if (!loi && q.cuoi) {
      const khac = await db.prepare("SELECT unit_id FROM sc_kho_keo WHERE ma_ca_sckho = ? AND unit_id <> ? AND ap_ket_qua IS NOT NULL").bind(maLo, d.id).first<{ unit_id: string }>();
      if (khac) loi = `Lô ${maLo} đã áp cho ${khac.unit_id} — Admin xử lý tay`;
      else if (d.created_at && q.ngay! < d.created_at) loi = `Lô ${maLo} xong ${q.ngay}, trước khi tạo đơn vị (${d.created_at}) — có thể là lần sửa cũ, Admin xử lý tay`;
    }
    if (opt.xemThu) {
      const daAp = await db.prepare("SELECT ap_cap_nhat_luc AS luc FROM sc_kho_keo WHERE unit_id = ?").bind(d.id).first<{ luc: string | null }>();
      const seLam = loi ? "Không áp"
        : !q.cuoi ? "Chỉ ghi tiến độ"
        : daAp?.luc != null && !(capNhat && daAp.luc < capNhat) ? "Bỏ qua (đã áp trước đó)"
        : q.tt === "da_sua_xong" ? (q.banGiao ? "Kết thúc luôn" : "Phiếu trả sang Kho") : "Chờ Admin xác nhận";
      xem.push({ case_id: d.case_id, unit_id: d.id, ma_lo: maLo, trang_thai_vi: nhanTtKeo(q.tt || null), nguoi_sua: q.nguoiSua, ngay: q.ngay, ghi_chu: q.ghiChu, se_lam: seLam, loi, buoc_sua: moTaBuocSua(lo) });
      continue;
    }
    // Chi luu phan can doi chieu, khong luu thong tin khach / nguoi gui cua lo.
    const goc = JSON.stringify({ maLo, capNhatLuc: lo.capNhatLuc, trangThaiChuTrinh: lo.trangThaiChuTrinh, ketQuaSua: lo.ketQuaSua }).slice(0, 4000);
    await db
      .prepare(
        `INSERT INTO sc_kho_keo (unit_id, case_id, ma_lk, trang_thai, cap_nhat_luc, nguoi_sua, ngay_sua_xong, ban_giao, ghi_chu, ma_ca_sckho, noi_dung, loi, nhan_luc, updated_at)
         VALUES (?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(unit_id) DO UPDATE SET case_id = excluded.case_id, ma_lk = excluded.ma_lk, trang_thai = excluded.trang_thai, cap_nhat_luc = excluded.cap_nhat_luc,
           nguoi_sua = excluded.nguoi_sua, ngay_sua_xong = excluded.ngay_sua_xong, ban_giao = excluded.ban_giao, ghi_chu = excluded.ghi_chu,
           ma_ca_sckho = excluded.ma_ca_sckho, noi_dung = excluded.noi_dung, loi = excluded.loi, nhan_luc = excluded.nhan_luc, updated_at = excluded.updated_at`,
      )
      .bind(d.id, d.case_id, q.tt || null, capNhat || null, q.nguoiSua, q.ngay, q.banGiao ? 1 : 0, q.ghiChu, maLo, goc, loi, now, now)
      .run();
    if (loi) {
      kq.loi.push(`${d.id} (${d.case_id}): ${loi}`);
      continue;
    }
    if (!q.cuoi) {
      if (cu?.trang_thai !== q.tt) {
        await addLog(db, "phieu_sc_ct", d.id, "cho_chan_doan", "cho_chan_doan", NGUON_KEO, `${NGUON_KEO} báo: ${q.tt} · Lô ${maLo}`);
        kq.tien_do++;
      }
      continue;
    }
    // Ket qua cuoi: gianh quyen ap (chi khi moi hon lan da ap).
    const claim = await db
      .prepare("UPDATE sc_kho_keo SET ap_ket_qua = ?, ap_cap_nhat_luc = ?, ap_luc = ? WHERE unit_id = ? AND (ap_cap_nhat_luc IS NULL OR (? <> '' AND ap_cap_nhat_luc < ?))")
      .bind(q.tt, capNhat, now, d.id, capNhat, capNhat)
      .run();
    if (!claim.meta.changes) continue;
    const con = await db.prepare("SELECT trang_thai FROM phieu_sua_chua_bh_ct WHERE id = ?").bind(d.id).first<{ trang_thai: string }>();
    if (con?.trang_thai !== "cho_chan_doan") continue;
    try {
      await apDungKetQuaDoiTac(env, { unit_id: d.id, ma_ca_doi_tac: maLo, lan: null, nguoi_mo: d.nguoi_sua_chua }, q.tt as KetQuaNv, q.nguoiSua, q.ngay!, q.ghiChu, q.banGiao,
        q.anh, NGUON_KEO);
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
  if (opt.xemThu) {
    if (!loiGoi)
      for (const [cs, ds] of theoCase)
        if (!loTheoCase.has(cs))
          for (const d of ds) xem.push({ case_id: cs, unit_id: d.id, ma_lo: null, trang_thai_vi: null, nguoi_sua: null, ngay: null, ghi_chu: null, se_lam: "Không có lô", loi: null, buoc_sua: null });
    return { ...kq, xem };
  }
  await ghiState(db, KEY_LAN, kq);
  return kq;
}
