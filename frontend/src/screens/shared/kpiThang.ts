import { displayName } from "../../hooks/useUserNames";
import { GIAI_DOAN_MAP, HUONG_XU_LY_LABELS, KET_QUA_CHAN_DOAN_LABELS, LOAI_BAO_HANH_LABELS, LOAI_DOI_TRU_LABELS } from "../../lib/constants";
import { buildXlsxStyled, colName, type XCell, type XSheet, type XStyle } from "../../lib/xlsxStyled";

// 03/12/2026 (v1.192) - BC KPIs THANG: tong hop + dung file Excel 5 sheet tu ban chot (backend lib/baoCaoKpiThang.ts).
// Sheet: 1 Tổng quan KPIs · 2 Tốc độ Admin BH · 3 Tốc độ NV & Kho · 4 Data chi tiết · 5 Hướng dẫn.

export type Kq = "dat" | "qua" | "khong_xet" | "appsheet" | "cho" | "cho_qua";
export interface DongThang {
  nhom: "xuat" | "ton";
  id: string;
  don: string;
  thung: string | null;
  nguon: "app" | "appsheet";
  mien: string | null;
  ktv: string | null;
  case_id: string | null;
  loai_ma: string | null;
  lk_a: string | null;
  lk_b: string | null;
  lk_c: string | null;
  sl: number;
  loai_bh: string | null;
  huong: string | null;
  loai_doi_tru: string | null;
  kq_nv: string | null;
  admin: string | null;
  nv: string | null;
  kho_gui: string | null;
  phieu_tra: string | null;
  t_tao: string | null;
  t_ktv_gui: string | null;
  t_kho_nhan: string | null;
  t_admin_nhan: string | null;
  t_admin_xong: string | null;
  t_giao_nv: string | null;
  t_nv_xong: string | null;
  t_san_sang: string | null;
  t_len_phieu: string | null;
  t_kt_duyet: string | null;
  t_kho_xuat: string | null;
  t_ktv_nhan: string | null;
  t_gui_xac: string | null;
  gd: string;
  bo_phan: string;
  o_buoc_gio: number | null;
  tuoi_ngay: number | null;
  muc_tuoi: string;
  ad_gio: number | null;
  ad_kq: Kq | null;
  nv_gio: number | null;
  nv_kq: Kq | null;
  nv_luot: number;
  kho_gio: number | null;
  kho_kq: Kq | null;
  nv_tu?: string | null;
  nv_han?: string | null;
  kho_han?: string | null;
  thang_xong: string | null;
  tuan: number | null;
  ghi_chu: string | null;
}
export interface BanChot {
  thang: string;
  moc_chot: string;
  tao_luc: string;
  tao_boi: string;
  phien_ban: number;
  nguong_gio: number;
  cols: string[];
  data: unknown[][];
  admin_ca?: (string | number | null)[][]; // phien ban >= 2: KPI Admin theo tung viec (= Bao cao BO)
  nguong?: { gio_lv: boolean; ad: number; nv: number; kho: number; viec: Record<string, number> }; // phien ban >= 3 (v1.201)
}

// v1.201 (04/12/2026, "Đổi KPI tháng luôn"): thang tu 12/2026 cham theo GIO LAM VIEC + SLA tung buoc (backend lib/baoCaoKpiThang.ts NguongKpi);
// thang truoc giu 24h lien tuc bo Chu nhat. Nhan tren man / Excel doc nguong cua BAN CHOT dang xem (datLuatKpi goi trong moDong).
let NG = { lv: false, ad: 24, nv: 24, kho: 24, viec: {} as Record<string, number> };
export function datLuatKpi(b: BanChot) {
  const n = b.nguong;
  NG = n?.gio_lv ? { lv: true, ad: n.ad, nv: n.nv, kho: n.kho, viec: n.viec } : { lv: false, ad: 24, nv: 24, kho: 24, viec: {} };
}
export const luatKpi = () => NG;
const donVi = () => (NG.lv ? "h LV" : "h");
/** Nhan nguong: "≤ 16h LV" / "≤ 24h". viec + task = SLA rieng cua viec Admin; viec khong task = "≤ SLA từng việc". */
export function mocTxt(k: "ad" | "nv" | "kho" | "viec", task?: string): string {
  if (k === "viec") return NG.lv ? (task ? `≤ ${NG.viec[task] ?? 8}h LV` : "≤ SLA từng việc") : "≤ 24h";
  return `≤ ${NG[k]}${donVi()}`;
}
export function quaTxt(k: "ad" | "nv" | "kho" | "viec", task?: string): string {
  if (k === "viec") return NG.lv ? (task ? `Quá ${NG.viec[task] ?? 8}h LV` : "Quá SLA") : "Quá 24h";
  return `Quá ${NG[k]}${donVi()}`;
}
export const dongHoTxt = () => (NG.lv ? "giờ làm việc theo khung giờ ở Cài đặt › SLA từng bước" : "giờ SLA đếm liên tục, bỏ Chủ nhật");
export interface MetaBanChot {
  thang: string;
  moc_chot: string;
  tao_luc: string;
  tao_boi: string;
  so_dong: number;
  phien_ban: number;
}

export function moDong(b: BanChot): DongThang[] {
  datLuatKpi(b);
  return b.data.map((arr) => Object.fromEntries(b.cols.map((c, i) => [c, arr[i]])) as unknown as DongThang);
}

// ---------------- Hien thi ----------------
export const MIEN_LABEL: Record<string, string> = { MB: "Miền Bắc", MN: "Miền Nam" };
export const MIENS = ["MB", "MN"];
export const mienKey = (m: string | null) => (m === "MB" || m === "MN" ? m : "Khac");
export const mienLabel = (m: string | null) => (m ? MIEN_LABEL[m] || m : "Chưa khai báo");
export const MUC_TUOI = ["Dưới 1 ngày", "1–3 ngày", "3–7 ngày", "7–30 ngày", "Trên 30 ngày"];
export const BO_PHAN = ["Admin BH", "KTV bổ sung", "NV sửa chữa", "Kế toán", "Kho"];
export const vnDt = (s: string | null | undefined) => (s ? `${s.slice(11, 16)} ${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : "");
export const vnD = (s: string | null | undefined) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : "");
export const thangLabel = (t: string) => `${t.slice(5)}/${t.slice(0, 4)}`;
// Moc chot 00:00 ngay D (thang cu) -> "hết ngày D-1"; thang dang chay = dung luc bam tai -> "HH:mm dd/mm/yyyy (lúc bấm tải)"
export function mocLabel(moc: string): string {
  if (moc.slice(11, 19) !== "00:00:00") return `${vnDt(moc)} (lúc bấm tải)`;
  const d = new Date(Date.UTC(+moc.slice(0, 4), +moc.slice(5, 7) - 1, +moc.slice(8, 10)) - 86400_000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `00:00 ${vnD(moc)} (hết ngày ${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()})`;
}
export function gdLabel(d: Pick<DongThang, "gd" | "nhom">): string {
  if (d.nhom === "xuat") return "Đã xuất kho";
  return GIAI_DOAN_MAP[d.gd]?.label ?? d.gd;
}
export function kqLabel(k: Kq | null, loai: "ad" | "nv" | "kho"): string {
  if (!k) return "";
  const dat = loai === "kho" ? "Đúng hạn" : `Đạt (${mocTxt(loai)})`;
  const qua = loai === "kho" ? "Quá hạn" : quaTxt(loai);
  return { dat, qua, khong_xet: "Không xét", appsheet: "Từ AppSheet", cho: `Đang chờ (${mocTxt(loai)})`, cho_qua: `Đang chờ ${quaTxt(loai).toLowerCase()}` }[k];
}

// ---------------- Tong hop ----------------
export interface Dem {
  dat: number;
  qua: number;
  khong_xet: number;
  appsheet: number;
  cho: number;
  cho_qua: number;
  tb_gio: number | null;
  ty_le: number | null; // 0..1
  xet: number; // dat + qua
  xong: number; // dat + qua + khong_xet + appsheet
}
function dem(rows: DongThang[], kq: (d: DongThang) => Kq | null, gio: (d: DongThang) => number | null): Dem {
  const o = { dat: 0, qua: 0, khong_xet: 0, appsheet: 0, cho: 0, cho_qua: 0 };
  let sum = 0;
  let n = 0;
  for (const d of rows) {
    const k = kq(d);
    if (!k) continue;
    o[k]++;
    const g = gio(d);
    if ((k === "dat" || k === "qua") && g != null) {
      sum += g;
      n++;
    }
  }
  const xet = o.dat + o.qua;
  return { ...o, xet, xong: xet + o.khong_xet + o.appsheet, ty_le: xet ? o.dat / xet : null, tb_gio: n ? Math.round((sum / n) * 10) / 10 : null };
}
export const demAd = (rows: DongThang[]) => dem(rows, (d) => d.ad_kq, (d) => d.ad_gio);
export const demNv = (rows: DongThang[]) => dem(rows, (d) => d.nv_kq, (d) => d.nv_gio);
export const demKho = (rows: DongThang[]) => dem(rows, (d) => d.kho_kq, (d) => d.kho_gio);
// ---- KPI Admin BH theo tung viec (v1.198, "Cách A" - dung so Bao cao BO) ----
export interface CaAd {
  task: string;
  nguoi: string;
  gio: number;
  id: string;
  appsheet: boolean;
  mien: string | null;
  tu: string | null;
  den: string | null;
  han: string | null;
  sla: number; // v1.201: SLA (gio) cua viec - ban chot cu = 24
}
export function moCaAd(b: BanChot): CaAd[] | null {
  datLuatKpi(b);
  if (!b.admin_ca) return null;
  return b.admin_ca.map((a) => ({
    task: String(a[0]), nguoi: String(a[1]), gio: Number(a[2]), id: String(a[3]), appsheet: a[4] === 1,
    mien: (a[5] as string | null) ?? null, tu: (a[6] as string | null) ?? null, den: (a[7] as string | null) ?? null, han: (a[8] as string | null) ?? null,
    sla: a[9] == null ? 24 : Number(a[9]),
  }));
}
export function demCa(list: CaAd[]): Dem & { lau_gio: number | null } {
  let dat = 0;
  let qua = 0;
  let appsheet = 0;
  let sum = 0;
  let lau: number | null = null;
  for (const c of list) {
    if (c.appsheet) {
      appsheet++;
      continue;
    }
    if (c.gio <= c.sla) dat++;
    else qua++;
    sum += c.gio;
    lau = lau == null || c.gio > lau ? c.gio : lau;
  }
  const xet = dat + qua;
  return { dat, qua, khong_xet: 0, appsheet, cho: 0, cho_qua: 0, xet, xong: xet + appsheet, ty_le: xet ? dat / xet : null, tb_gio: xet ? Math.round((sum / xet) * 10) / 10 : null, lau_gio: lau };
}
export const VIEC_ADMIN: { key: string; label: string; don_vi: string; tu_den: string }[] = [
  { key: "ad_noi_bo", label: "Tiếp nhận thùng nội bộ từ Kho", don_vi: "thùng", tu_den: "Kho nhận thùng → Admin xác nhận đã nhận" },
  { key: "ad_xac_nhan_sl", label: "Xác nhận số lượng", don_vi: "đơn", tu_den: "Admin nhận thùng → xác nhận SL (tách linh kiện)" },
  { key: "ad_phan_loai", label: "Phân loại đơn", don_vi: "linh kiện", tu_den: "Vào Chờ phân loại / Admin cần xem lại → Admin chuyển bước" },
  { key: "ad_hoan_tat", label: "Xác nhận hoàn tất", don_vi: "linh kiện", tu_den: "NV nộp kết quả → Admin xác nhận hoàn tất / giao lại NV" },
  { key: "ad_cap_lk", label: "Duyệt đề xuất linh kiện", don_vi: "phiếu", tu_den: "Tạo đề xuất → Admin duyệt / từ chối" },
  { key: "ad_gui_kt", label: "Lập phiếu trả, gửi Kế toán", don_vi: "phiếu", tu_den: "Phiếu trả nháp → gửi Kế toán duyệt" },
];
export const VIEC_LABEL: Record<string, string> = Object.fromEntries(VIEC_ADMIN.map((v) => [v.key, v.label]));
export const tongSl = (rows: DongThang[]) => rows.reduce((s, d) => s + (d.sl || 1), 0);

export function nhomTheo<T extends string>(rows: DongThang[], key: (d: DongThang) => T): Map<T, DongThang[]> {
  const m = new Map<T, DongThang[]>();
  for (const d of rows) (m.get(key(d)) ?? m.set(key(d), []).get(key(d))!).push(d);
  return m;
}
const theoTen = (a: string, b: string) => displayName(a).localeCompare(displayName(b), "vi");

// ---------------- Kieu Excel ----------------
export const C = {
  head: "1E6B52",
  headTx: "FFFFFF",
  sub: "E2F2EA",
  title: "14523E",
  mb: "E8F1FC",
  mn: "FFF1DC",
  tong: "D9E2DC",
  datFill: "E2F6E7",
  datTx: "1D8A3C",
  quaFill: "FFE7E5",
  quaTx: "D70015",
  choFill: "FFF1DC",
  choTx: "9C4F00",
  xam: "6E6E73",
  xamFill: "F2F2F2",
  line: "BFBFBF",
};
export const S = {
  title: { b: true, sz: 16, color: C.title } as XStyle,
  meta: { i: true, sz: 10, color: C.xam } as XStyle,
  sec: { b: true, sz: 12, color: C.headTx, fill: C.title } as XStyle,
  th: { b: true, color: C.headTx, fill: C.head, border: "thin", borderColor: "FFFFFF", h: "center", v: "center", wrap: true } as XStyle,
  th2: { b: true, color: C.title, fill: C.sub, border: "thin", borderColor: C.line, h: "center", v: "center", wrap: true } as XStyle,
  td: { border: "thin", borderColor: C.line, v: "center" } as XStyle,
  tdC: { border: "thin", borderColor: C.line, h: "center", v: "center" } as XStyle,
  num: { border: "thin", borderColor: C.line, h: "right", fmt: "#,##0" } as XStyle,
  dec: { border: "thin", borderColor: C.line, h: "right", fmt: "0.0" } as XStyle,
  note: { i: true, color: C.xam, wrap: true, v: "top" } as XStyle,
  body: { wrap: true, v: "top" } as XStyle,
  bodyB: { b: true, wrap: true, v: "top" } as XStyle,
};
export const st = (base: XStyle, extra: XStyle): XStyle => ({ ...base, ...extra });
export const pct = (v: number | null, fill?: string, bold = false): XCell => {
  if (v == null) return { v: "—", s: st(S.tdC, { color: C.xam, fill }) };
  const tone = v >= 0.95 ? C.datTx : v >= 0.85 ? C.choTx : C.quaTx;
  return { v, s: st(S.num, { fmt: "0.0%", color: tone, b: true, fill: fill ?? (v >= 0.95 ? C.datFill : v >= 0.85 ? C.choFill : C.quaFill), ...(bold ? { b: true } : {}) }) };
};
export const n0 = (v: number | null | undefined, fill?: string, extra: XStyle = {}): XCell => ({ v: v ? v : v === 0 ? 0 : null, s: st(S.num, { fill, ...extra }) });
export const n1 = (v: number | null | undefined, fill?: string, extra: XStyle = {}): XCell => ({ v: v ?? null, s: st(S.dec, { fill, ...extra }) });
export const tx = (v: string | number | null | undefined, fill?: string, extra: XStyle = {}): XCell => ({ v: v ?? "", s: st(S.td, { fill, ...extra }) });
const KQ_STYLE: Record<Kq, XStyle> = {
  dat: { color: C.datTx, fill: C.datFill, b: true },
  qua: { color: C.quaTx, fill: C.quaFill, b: true },
  cho: { color: C.choTx, fill: C.choFill },
  cho_qua: { color: C.quaTx, fill: C.choFill, b: true },
  khong_xet: { color: C.xam, fill: C.xamFill },
  appsheet: { color: C.xam, i: true },
};
// Gio VN "YYYY-MM-DD HH:MM:SS" -> so ngay Excel
export function excelDate(s: string | null): number | null {
  if (!s) return null;
  const ms = Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13) || 0, +s.slice(14, 16) || 0, +s.slice(17, 19) || 0);
  return Number.isNaN(ms) ? null : ms / 86400_000 + 25569;
}

// ---------------- Dinh nghia cot Data chi tiet (dung cho sheet 4 + Huong dan) ----------------
type Kind = "text" | "time" | "num" | "dec" | "kq_ad" | "kq_nv" | "kq_kho" | "nhom" | "tuoi";
interface CotDef {
  key: string;
  label: string;
  w: number;
  kind: Kind;
  get: (d: DongThang) => string | number | null;
  mo_ta: string;
  nhom_cot: string;
}
const ten = (e: string | null) => (e ? displayName(e) : "");
export const COT_CHI_TIET: CotDef[] = [
  { nhom_cot: "Phân loại", key: "nhom", label: "Nhóm", w: 10, kind: "nhom", get: (d) => (d.nhom === "xuat" ? "Kho xuất" : "Tồn"), mo_ta: '"Kho xuất" = linh kiện Kho gửi trả trong tháng (lần gửi đầu tiên của phiếu trả, trước mốc chốt). "Tồn" = linh kiện đã về Kho trước mốc chốt mà tới mốc chốt chưa xuất / chưa kết thúc.' },
  { nhom_cot: "Phân loại", key: "id", label: "Mã đơn vị (LK)", w: 18, kind: "text", get: (d) => d.id, mo_ta: "Mã đơn vị linh kiện DH-…-n (mỗi dòng 1 linh kiện). Đơn chưa được Admin tách linh kiện thì là mã đơn cha, SL = SL khai." },
  { nhom_cot: "Phân loại", key: "don", label: "Mã đơn", w: 16, kind: "text", get: (d) => d.don, mo_ta: "Mã đơn cha (1 dòng gửi bảo hành của KTV)." },
  { nhom_cot: "Phân loại", key: "thung", label: "Mã thùng", w: 14, kind: "text", get: (d) => d.thung, mo_ta: "Thùng KTV gửi về Kho (trống = đơn tạo trực tiếp, không qua thùng)." },
  { nhom_cot: "Phân loại", key: "nguon", label: "Nguồn", w: 10, kind: "text", get: (d) => (d.nguon === "appsheet" ? "AppSheet" : "App"), mo_ta: '"AppSheet" = dữ liệu nhập từ AppSheet trước 01/11/2026 — chỉ đếm, không tính giờ KPI.' },
  { nhom_cot: "Phân loại", key: "mien", label: "Miền", w: 14, kind: "text", get: (d) => mienLabel(d.mien), mo_ta: "Miền của đơn (theo Kho nhận / đổi miền), trống thì lấy miền phiếu trả." },
  { nhom_cot: "Thông tin đơn", key: "ktv", label: "Người gửi (KTV)", w: 22, kind: "text", get: (d) => ten(d.ktv), mo_ta: "KTV / CTV / Trạm tạo thùng." },
  { nhom_cot: "Thông tin đơn", key: "case_id", label: "Mã yêu cầu", w: 18, kind: "text", get: (d) => d.case_id, mo_ta: "Mã case CRM (DVBH) hoặc mã Lada." },
  { nhom_cot: "Thông tin đơn", key: "loai_ma", label: "Loại mã", w: 8, kind: "text", get: (d) => (d.loai_ma === "lada" ? "Lada" : d.case_id ? "Case" : ""), mo_ta: "Case DVBH hay mã Lada." },
  { nhom_cot: "Thông tin đơn", key: "lk_a", label: "LK báo (A)", w: 14, kind: "text", get: (d) => d.lk_a, mo_ta: "Linh kiện KTV chọn khi tạo đơn." },
  { nhom_cot: "Thông tin đơn", key: "lk_b", label: "LK thực nhận (B)", w: 14, kind: "text", get: (d) => d.lk_b, mo_ta: "Linh kiện thực tế gửi về, Admin xác nhận (trống = giống A)." },
  { nhom_cot: "Thông tin đơn", key: "lk_c", label: "LK trả (C)", w: 14, kind: "text", get: (d) => d.lk_c, mo_ta: "Linh kiện đổi mới / thay thế trả KTV (trống = giống B)." },
  { nhom_cot: "Thông tin đơn", key: "sl", label: "SL", w: 6, kind: "num", get: (d) => d.sl, mo_ta: "Số lượng (1 với đơn vị đã tách; SL khai với đơn chưa tách)." },
  { nhom_cot: "Thông tin đơn", key: "loai_bh", label: "Tình trạng BH", w: 16, kind: "text", get: (d) => (d.loai_bh ? LOAI_BAO_HANH_LABELS[d.loai_bh] ?? d.loai_bh : ""), mo_ta: "Admin phân loại Trong / Ngoài bảo hành." },
  { nhom_cot: "Thông tin đơn", key: "huong", label: "Hướng xử lý", w: 16, kind: "text", get: (d) => (d.huong ? HUONG_XU_LY_LABELS[d.huong] ?? d.huong : ""), mo_ta: "Sửa chữa / Đổi mới / Trả lại KTV / Huỷ / Chuyển kho…" },
  { nhom_cot: "Thông tin đơn", key: "loai_doi_tru", label: "Loại đối trừ", w: 12, kind: "text", get: (d) => (d.loai_doi_tru ? LOAI_DOI_TRU_LABELS[d.loai_doi_tru] ?? d.loai_doi_tru : ""), mo_ta: "Đổi trả / Trừ công nợ." },
  { nhom_cot: "Thông tin đơn", key: "kq_nv", label: "Kết quả NV", w: 16, kind: "text", get: (d) => (d.kq_nv ? KET_QUA_CHAN_DOAN_LABELS[d.kq_nv] ?? d.kq_nv : ""), mo_ta: "Kết quả NV sửa chữa nộp (hiện trạng lúc tính)." },
  { nhom_cot: "Người xử lý", key: "admin", label: "Admin BH xử lý", w: 22, kind: "text", get: (d) => ten(d.admin), mo_ta: "Admin thao tác lần đầu đưa linh kiện rời tay Admin (người chịu KPI Admin)." },
  { nhom_cot: "Người xử lý", key: "nv", label: "NV sửa chữa", w: 22, kind: "text", get: (d) => ten(d.nv), mo_ta: "NV nộp kết quả lượt đầu (đang sửa: NV đang được giao)." },
  { nhom_cot: "Người xử lý", key: "kho_gui", label: "Kho gửi", w: 22, kind: "text", get: (d) => ten(d.kho_gui), mo_ta: "Người Kho bấm Gửi hàng lần đầu." },
  { nhom_cot: "Người xử lý", key: "phieu_tra", label: "Phiếu trả", w: 16, kind: "text", get: (d) => d.phieu_tra, mo_ta: "Phiếu trả hàng chứa linh kiện (phiếu xuất kho)." },
  { nhom_cot: "Mốc thời gian", key: "t_tao", label: "Tạo đơn", w: 16, kind: "time", get: (d) => d.t_tao, mo_ta: "Lúc tạo đơn." },
  { nhom_cot: "Mốc thời gian", key: "t_ktv_gui", label: "KTV gửi", w: 16, kind: "time", get: (d) => d.t_ktv_gui, mo_ta: "Lúc KTV xác nhận gửi thùng (gửi xe / giao trực tiếp)." },
  { nhom_cot: "Mốc thời gian", key: "t_kho_nhan", label: "Kho nhận", w: 16, kind: "time", get: (d) => d.t_kho_nhan, mo_ta: "Lúc Kho tiếp nhận thùng." },
  { nhom_cot: "Mốc thời gian", key: "t_admin_nhan", label: "Admin nhận", w: 16, kind: "time", get: (d) => d.t_admin_nhan, mo_ta: "Lúc Admin BH xác nhận nhận thùng từ Kho." },
  { nhom_cot: "Mốc thời gian", key: "t_admin_xong", label: "Admin xử lý xong", w: 16, kind: "time", get: (d) => d.t_admin_xong, mo_ta: "Lần đầu linh kiện rời tay Admin (giao NV / sẵn sàng trả / huỷ / chuyển kho)." },
  { nhom_cot: "Mốc thời gian", key: "t_giao_nv", label: "Giao NV", w: 16, kind: "time", get: (d) => d.t_giao_nv, mo_ta: "Lần đầu giao NV sửa chữa." },
  { nhom_cot: "Mốc thời gian", key: "t_nv_xong", label: "NV nộp KQ", w: 16, kind: "time", get: (d) => d.t_nv_xong, mo_ta: "Lần đầu NV nộp kết quả." },
  { nhom_cot: "Mốc thời gian", key: "t_san_sang", label: "Sẵn sàng trả", w: 16, kind: "time", get: (d) => d.t_san_sang, mo_ta: "Admin xác nhận hoàn tất, chờ lên phiếu trả." },
  { nhom_cot: "Mốc thời gian", key: "t_len_phieu", label: "Lên phiếu trả", w: 16, kind: "time", get: (d) => d.t_len_phieu, mo_ta: "Lúc tạo phiếu trả." },
  { nhom_cot: "Mốc thời gian", key: "t_kt_duyet", label: "KT duyệt", w: 16, kind: "time", get: (d) => d.t_kt_duyet, mo_ta: "Lần Kế toán duyệt gần nhất trước khi Kho gửi." },
  { nhom_cot: "Mốc thời gian", key: "t_kho_xuat", label: "Kho xuất", w: 16, kind: "time", get: (d) => d.t_kho_xuat, mo_ta: "Lần đầu Kho bấm Gửi hàng (ngày trả / phiếu xuất kho)." },
  { nhom_cot: "Mốc thời gian", key: "t_ktv_nhan", label: "KTV nhận", w: 16, kind: "time", get: (d) => d.t_ktv_nhan, mo_ta: "KTV xác nhận đã nhận hàng trả." },
  { nhom_cot: "Mốc thời gian", key: "t_gui_xac", label: "Gửi xác", w: 16, kind: "time", get: (d) => d.t_gui_xac, mo_ta: "Thùng trả xác được Kế toán duyệt (hoặc xác xử lý ngoài hệ thống)." },
  { nhom_cot: "Tồn & tốc độ", key: "gd", label: "Giai đoạn tại mốc chốt", w: 26, kind: "text", get: (d) => gdLabel(d), mo_ta: "Linh kiện đang ở bước nào tại mốc chốt (dựng lại từ nhật ký)." },
  { nhom_cot: "Tồn & tốc độ", key: "bo_phan", label: "Bộ phận đang giữ", w: 14, kind: "text", get: (d) => d.bo_phan, mo_ta: "Bên đang phải xử lý tại mốc chốt: Admin BH / KTV bổ sung / NV sửa chữa / Kế toán / Kho." },
  { nhom_cot: "Tồn & tốc độ", key: "o_buoc_gio", label: "Giờ ở bước hiện tại", w: 11, kind: "dec", get: (d) => d.o_buoc_gio, mo_ta: "Số giờ SLA (từ 12/2026: giờ làm việc; trước đó liên tục bỏ Chủ nhật) linh kiện đã nằm ở bước hiện tại tới mốc chốt (chỉ dòng Tồn)." },
  { nhom_cot: "Tồn & tốc độ", key: "tuoi_ngay", label: "Số ngày (về Kho →)", w: 11, kind: "dec", get: (d) => d.tuoi_ngay, mo_ta: "Ngày lịch từ lúc về Kho (Kho nhận, không có thì Admin nhận / tạo) tới Kho xuất (dòng Kho xuất) hoặc tới mốc chốt (dòng Tồn)." },
  { nhom_cot: "Tồn & tốc độ", key: "muc_tuoi", label: "Mức tuổi", w: 13, kind: "tuoi", get: (d) => d.muc_tuoi, mo_ta: "Nhóm số ngày: Dưới 1 ngày / 1–3 / 3–7 / 7–30 / Trên 30 ngày." },
  { nhom_cot: "KPI NV sửa chữa", key: "nv_tu", label: "NV: bắt đầu tính", w: 16, kind: "time", get: (d) => d.nv_tu ?? null, mo_ta: "Mốc bắt đầu tính SLA NV: lúc giao NV lượt đầu (đang sửa: lần giao gần nhất)." },
  { nhom_cot: "KPI NV sửa chữa", key: "nv_han", label: "NV: hạn SLA (mốc so)", w: 16, kind: "time", get: (d) => d.nv_han ?? null, mo_ta: "Mốc SLA đang so = bắt đầu tính + SLA bước NV sửa chữa (từ 12/2026: giờ làm việc; trước đó 24 giờ bỏ Chủ nhật). Nộp kết quả trước mốc này = Đạt." },
  { nhom_cot: "KPI NV sửa chữa", key: "nv_gio", label: "Giờ NV", w: 10, kind: "dec", get: (d) => d.nv_gio, mo_ta: "Giờ SLA lượt đầu: giao NV → NV nộp kết quả (đang sửa: lần giao gần nhất → mốc chốt)." },
  { nhom_cot: "KPI NV sửa chữa", key: "nv_kq", label: "KQ NV", w: 14, kind: "kq_nv", get: (d) => kqLabel(d.nv_kq, "nv"), mo_ta: "Đạt / Quá hạn / Đang chờ / Từ AppSheet." },
  { nhom_cot: "KPI NV sửa chữa", key: "nv_luot", label: "Số lượt NV", w: 8, kind: "num", get: (d) => d.nv_luot || null, mo_ta: "Số lần giao NV trước mốc chốt (>1 = làm lại)." },
  { nhom_cot: "KPI Kho", key: "kho_han", label: "Kho: hạn SLA (mốc so)", w: 16, kind: "time", get: (d) => d.kho_han ?? null, mo_ta: "Mốc SLA đang so = lúc Kế toán duyệt + SLA bước Kho gửi trả (từ 12/2026: giờ làm việc; trước đó 24 giờ bỏ Chủ nhật). Kho gửi trước mốc này = Đúng hạn." },
  { nhom_cot: "KPI Kho", key: "kho_gio", label: "Giờ Kho", w: 10, kind: "dec", get: (d) => d.kho_gio, mo_ta: "Giờ SLA: Kế toán duyệt → Kho gửi lần đầu (đang chờ: → mốc chốt)." },
  { nhom_cot: "KPI Kho", key: "kho_kq", label: "KQ Kho", w: 14, kind: "kq_kho", get: (d) => kqLabel(d.kho_kq, "kho"), mo_ta: "Đúng hạn / Quá hạn / Đang chờ / Từ AppSheet." },
  { nhom_cot: "Kỳ", key: "thang_xong", label: "Tháng xong", w: 10, kind: "text", get: (d) => d.thang_xong, mo_ta: "Tháng Kho xuất (YYYYMM)." },
  { nhom_cot: "Kỳ", key: "tuan", label: "Tuần", w: 7, kind: "num", get: (d) => d.tuan, mo_ta: "Tuần trong năm (ISO) của ngày Kho xuất." },
  { nhom_cot: "Kỳ", key: "ghi_chu", label: "Ghi chú", w: 40, kind: "text", get: (d) => d.ghi_chu, mo_ta: "Giải thích: trừ giờ KTV bổ sung, giải trình ngoại cảnh, NV làm lại, đơn chưa tách…" },
];

// ---------------- Sheet 1: Tong quan ----------------
function headerRows(b: BanChot, title: string, ncol: number, merges: string[]): XCell[][] {
  merges.push(`A1:${colName(ncol - 1)}1`, `A2:${colName(ncol - 1)}2`, `A3:${colName(ncol - 1)}3`);
  return [
    [{ v: title, s: S.title }],
    [{ v: `Tháng ${thangLabel(b.thang)} · Số liệu chốt đến ${mocLabel(b.moc_chot)} · ${NG.lv ? `Ngưỡng KPI = SLA từng bước, giờ làm việc (Admin từng việc · NV ${NG.nv}h · Kho ${NG.kho}h)` : `Ngưỡng KPI ${b.nguong_gio} giờ SLA (liên tục, bỏ Chủ nhật)`}`, s: S.meta }],
    [{ v: `Báo cáo tạo lúc ${vnDt(b.tao_luc)} bởi ${displayName(b.tao_boi)} · Tải file lúc ${vnDt(new Date(Date.now() + 7 * 3600_000).toISOString().replace("T", " "))}`, s: S.meta }],
    [],
  ];
}

function sheetTongQuan(b: BanChot, rows: DongThang[]): XSheet {
  const merges: string[] = [];
  const NC = 12;
  const out: XCell[][] = headerRows(b, `BÁO CÁO KPIs THÁNG ${thangLabel(b.thang)} — BẢO HÀNH ĐỔI TRẢ 3T`, NC, merges);
  const heights: Record<number, number> = { 0: 26 };
  const sec = (t: string) => {
    merges.push(`A${out.length + 1}:${colName(NC - 1)}${out.length + 1}`);
    heights[out.length] = 20;
    out.push([{ v: t, s: S.sec }, ...Array(NC - 1).fill({ v: "", s: S.sec })]);
  };
  const theoMien = (f: (d: DongThang) => boolean) => ({
    MB: rows.filter((d) => f(d) && mienKey(d.mien) === "MB"),
    MN: rows.filter((d) => f(d) && mienKey(d.mien) === "MN"),
    all: rows.filter(f),
  });

  // 0) O KPI lon (dashboard) - 3 o ty le + 4 o khoi luong
  const tile = (cells: { span: [number, number]; label: string; value: number | null; kind: "pct" | "sl"; sub: string; tone: "dat" | "chu_y" | "qua" | "trung" }[]) => {
    const TONE = {
      dat: { dark: "1D8A3C", light: C.datFill, tx: C.datTx },
      chu_y: { dark: "C26400", light: C.choFill, tx: C.choTx },
      qua: { dark: "D70015", light: C.quaFill, tx: C.quaTx },
      trung: { dark: C.head, light: C.sub, tx: C.title },
    };
    const r0 = out.length;
    const rowL: XCell[] = Array(NC).fill(null);
    const rowV: XCell[] = Array(NC).fill(null);
    const rowS: XCell[] = Array(NC).fill(null);
    for (const c of cells) {
      const t = TONE[c.tone];
      const bd: XStyle = { border: "thin", borderColor: "FFFFFF" };
      for (let k = c.span[0]; k <= c.span[1]; k++) {
        rowL[k] = { v: k === c.span[0] ? c.label : "", s: { ...bd, b: true, color: "FFFFFF", fill: t.dark, h: "center", v: "center" } };
        rowV[k] = {
          v: k === c.span[0] ? (c.value ?? "—") : "",
          s: { ...bd, b: true, sz: 24, color: t.tx, fill: t.light, h: "center", v: "center", fmt: c.kind === "pct" ? "0.0%" : "#,##0" },
        };
        rowS[k] = { v: k === c.span[0] ? c.sub : "", s: { ...bd, sz: 9, color: C.xam, fill: t.light, h: "center", v: "center", wrap: true } };
      }
      for (const rr of [r0 + 1, r0 + 2, r0 + 3]) merges.push(`${colName(c.span[0])}${rr}:${colName(c.span[1])}${rr}`);
    }
    out.push(rowL, rowV, rowS);
    heights[r0] = 20;
    heights[r0 + 1] = 38;
    heights[r0 + 2] = 26;
  };
  const toneTl = (v: number | null) => (v == null ? "trung" : v >= 0.95 ? "dat" : v >= 0.85 ? "chu_y" : "qua") as "dat" | "chu_y" | "qua" | "trung";
  const subTl = (t: Dem, don: string) => `${t.dat.toLocaleString("vi-VN")}/${t.xet.toLocaleString("vi-VN")} ${don} đạt${t.cho_qua ? ` · ${t.cho_qua.toLocaleString("vi-VN")} đang chờ quá hạn` : ""}`;
  const ca = moCaAd(b);
  const tAd = ca ? demCa(ca) : demAd(rows);
  const tNv = demNv(rows);
  const tKho = demKho(rows);
  tile([
    { span: [0, 2], label: `ADMIN BH XỬ LÝ ${mocTxt("viec").toUpperCase()}`, value: tAd.ty_le, kind: "pct", sub: ca ? `${tAd.dat.toLocaleString("vi-VN")}/${tAd.xet.toLocaleString("vi-VN")} việc đạt · mốc SLA ${mocTxt("viec")}` : subTl(tAd, "linh kiện"), tone: toneTl(tAd.ty_le) },
    { span: [3, 7], label: `NV SỬA CHỮA ${mocTxt("nv").toUpperCase()}`, value: tNv.ty_le, kind: "pct", sub: subTl(tNv, "lượt"), tone: toneTl(tNv.ty_le) },
    { span: [8, 11], label: `KHO GỬI ${mocTxt("kho").toUpperCase()} SAU KT DUYỆT`, value: tKho.ty_le, kind: "pct", sub: subTl(tKho, "linh kiện"), tone: toneTl(tKho.ty_le) },
  ]);
  out.push([]);
  const tonAll = rows.filter((d) => d.nhom === "ton");
  const ton7 = tongSl(tonAll.filter((d) => (d.tuoi_ngay ?? 0) >= 7));
  const ton30 = tongSl(tonAll.filter((d) => (d.tuoi_ngay ?? 0) >= 30));
  tile([
    { span: [0, 0], label: "KHO XUẤT TRONG THÁNG", value: tongSl(rows.filter((d) => d.nhom === "xuat")), kind: "sl", sub: "linh kiện", tone: "trung" },
    { span: [1, 3], label: "TỒN TẠI MỐC CHỐT", value: tongSl(tonAll), kind: "sl", sub: "linh kiện chưa xuất", tone: "trung" },
    { span: [4, 7], label: "TỒN TRÊN 7 NGÀY", value: ton7, kind: "sl", sub: "tính từ lúc về Kho", tone: ton7 ? "chu_y" : "dat" },
    { span: [8, 11], label: "TỒN TRÊN 30 NGÀY", value: ton30, kind: "sl", sub: "cần xử lý dứt điểm", tone: ton30 ? "qua" : "dat" },
  ]);
  out.push([]);

  // 1) KPI chinh
  sec("1. KPI CHÍNH (tỷ lệ đạt = số đạt / (đạt + quá), không tính Không xét / AppSheet / đang chờ)");
  const r1 = out.length;
  out.push([
    { v: "KPI", s: S.th }, { v: "Miền Bắc", s: S.th }, { v: "", s: S.th }, { v: "", s: S.th }, { v: "Miền Nam", s: S.th }, { v: "", s: S.th }, { v: "", s: S.th },
    { v: "Tổng", s: S.th }, { v: "", s: S.th }, { v: "", s: S.th }, { v: "Đang chờ quá hạn tại mốc", s: S.th }, { v: NG.lv ? "TB giờ làm việc" : "TB giờ (mốc SLA ≤ 24h)", s: S.th },
  ]);
  out.push([
    { v: "", s: S.th }, ...["Đạt", "Tổng xét", "Tỷ lệ"].flatMap((x) => [{ v: x, s: S.th2 }]), ...["Đạt", "Tổng xét", "Tỷ lệ"].map((x) => ({ v: x, s: S.th2 })),
    ...["Đạt", "Tổng xét", "Tỷ lệ"].map((x) => ({ v: x, s: S.th2 })), { v: "", s: S.th }, { v: "", s: S.th },
  ]);
  merges.push(`A${r1 + 1}:A${r1 + 2}`, `B${r1 + 1}:D${r1 + 1}`, `E${r1 + 1}:G${r1 + 1}`, `H${r1 + 1}:J${r1 + 1}`, `K${r1 + 1}:K${r1 + 2}`, `L${r1 + 1}:L${r1 + 2}`);
  const all = theoMien(() => true);
  const kpiRow = (label: string, f: (r: DongThang[]) => Dem, caF?: (m: string | null) => Dem) => {
    const a = caF ? caF("MB") : f(all.MB);
    const m = caF ? caF("MN") : f(all.MN);
    const t = caF ? caF(null) : f(all.all);
    out.push([
      tx(label, undefined, { b: true }), n0(a.dat, C.mb), n0(a.xet, C.mb), pct(a.ty_le), n0(m.dat, C.mn), n0(m.xet, C.mn), pct(m.ty_le),
      n0(t.dat, C.tong, { b: true }), n0(t.xet, C.tong, { b: true }), pct(t.ty_le), n0(t.cho_qua, undefined, t.cho_qua ? { color: C.quaTx, b: true } : {}), n1(t.tb_gio),
    ]);
  };
  kpiRow(ca ? `Admin BH — mỗi việc ${mocTxt("viec")} (như Báo cáo BO)` : `Admin BH xử lý ${mocTxt("ad")}`, demAd, ca ? (m) => demCa(m ? ca.filter((c) => mienKey(c.mien) === m) : ca) : undefined);
  kpiRow(`NV sửa chữa nộp kết quả ${mocTxt("nv")}`, demNv);
  kpiRow(`Kho gửi hàng trả ${mocTxt("kho")} sau KT duyệt`, demKho);
  out.push([]);

  // 2) Khoi luong
  sec("2. KHỐI LƯỢNG & TỐC ĐỘ VÒNG ĐỜI (đơn vị linh kiện)");
  out.push(["Chỉ tiêu", "Miền Bắc", "Miền Nam", "Chưa rõ miền", "Tổng", "Ghi chú"].map((v, i) => ({ v, s: i === 5 ? st(S.th, { h: "left" }) : S.th })));
  merges.push(`F${out.length}:${colName(NC - 1)}${out.length}`);
  const vol = (label: string, f: (d: DongThang) => boolean, note: string, kind: "sl" | "tb" = "sl", g?: (d: DongThang) => number | null) => {
    const val = (ds: DongThang[]): XCell => {
      if (kind === "sl") return n0(tongSl(ds));
      const xs = ds.map((d) => g!(d)).filter((x): x is number => x != null);
      return n1(xs.length ? Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10 : null);
    };
    const ds = rows.filter(f);
    out.push([
      tx(label, undefined, { b: true }), val(ds.filter((d) => mienKey(d.mien) === "MB")), val(ds.filter((d) => mienKey(d.mien) === "MN")),
      val(ds.filter((d) => mienKey(d.mien) === "Khac")), { ...(val(ds) as object), s: st(kind === "sl" ? S.num : S.dec, { b: true, fill: C.tong }) } as XCell, { v: note, s: st(S.td, { color: C.xam, i: true }) },
    ]);
    merges.push(`F${out.length}:${colName(NC - 1)}${out.length}`);
  };
  vol("Kho xuất trong tháng (SL)", (d) => d.nhom === "xuat", "Linh kiện thuộc phiếu trả Kho gửi lần đầu trong tháng, trước mốc chốt");
  vol("Tồn tại mốc chốt (SL)", (d) => d.nhom === "ton", "Đã về Kho, chưa xuất / chưa kết thúc tại mốc chốt");
  vol("  · Tồn trên 7 ngày", (d) => d.nhom === "ton" && (d.tuoi_ngay ?? 0) >= 7, "Tính từ lúc về Kho");
  vol("  · Tồn trên 30 ngày", (d) => d.nhom === "ton" && (d.tuoi_ngay ?? 0) >= 30, "Cần rà soát / xử lý dứt điểm");
  vol("TB ngày về Kho → Kho xuất", (d) => d.nhom === "xuat" && d.nguon === "app", "Ngày lịch, không tính dòng AppSheet", "tb", (d) => d.tuoi_ngay);
  vol("  · Xuất trong 3 ngày", (d) => d.nhom === "xuat" && d.tuoi_ngay != null && d.tuoi_ngay < 3, "");
  vol("  · Xuất 3–7 ngày", (d) => d.nhom === "xuat" && d.tuoi_ngay != null && d.tuoi_ngay >= 3 && d.tuoi_ngay < 7, "");
  vol("  · Xuất sau 7 ngày", (d) => d.nhom === "xuat" && d.tuoi_ngay != null && d.tuoi_ngay >= 7, "");
  out.push([]);

  // 3) Ton theo bo phan x tuoi
  sec("3. TỒN TẠI MỐC CHỐT — BỘ PHẬN ĐANG GIỮ × SỐ NGÀY TỪ LÚC VỀ KHO (SL)");
  out.push([{ v: "Bộ phận đang giữ", s: S.th }, ...MUC_TUOI.map((m) => ({ v: m, s: S.th })), { v: "Tổng", s: S.th }, { v: "Miền Bắc", s: S.th }, { v: "Miền Nam", s: S.th }]);
  const ton = rows.filter((d) => d.nhom === "ton");
  const tuoiFill = (i: number, v: number) => (!v ? undefined : i >= 3 ? C.quaFill : i === 2 ? C.choFill : undefined);
  const bpRow = (label: string, ds: DongThang[], bold = false) => {
    out.push([
      tx(label, bold ? C.tong : undefined, { b: true }),
      ...MUC_TUOI.map((m, i) => {
        const v = tongSl(ds.filter((d) => d.muc_tuoi === m));
        return n0(v, bold ? C.tong : tuoiFill(i, v), { b: bold || (i >= 3 && v > 0), ...(i >= 3 && v ? { color: C.quaTx } : {}) });
      }),
      n0(tongSl(ds), C.tong, { b: true }),
      n0(tongSl(ds.filter((d) => mienKey(d.mien) === "MB")), bold ? C.tong : C.mb),
      n0(tongSl(ds.filter((d) => mienKey(d.mien) === "MN")), bold ? C.tong : C.mn),
    ]);
  };
  const bpList = [...BO_PHAN, ...[...new Set(ton.map((d) => d.bo_phan))].filter((x) => !BO_PHAN.includes(x))];
  const bars: { ref: string; color: string }[] = [];
  const b3 = out.length + 1;
  for (const bp of bpList) bpRow(bp, ton.filter((d) => d.bo_phan === bp));
  bars.push({ ref: `G${b3}:G${out.length}`, color: "F4A259" });
  bpRow("TỔNG", ton, true);
  out.push([]);

  // 4) Ton theo giai doan
  sec("4. TỒN TẠI MỐC CHỐT — THEO GIAI ĐOẠN (SL)");
  out.push(["Giai đoạn", "Bộ phận", "Miền Bắc", "Miền Nam", "Chưa rõ", "Tổng", "Trên 7 ngày", "Giờ TB ở bước"].map((v) => ({ v, s: S.th })));
  const gdMap = nhomTheo(ton, (d) => d.gd);
  const b4 = out.length + 1;
  for (const [gd, ds] of [...gdMap].sort((a, b) => tongSl(b[1]) - tongSl(a[1]))) {
    const gio = ds.map((d) => d.o_buoc_gio).filter((x): x is number => x != null);
    const tren7 = tongSl(ds.filter((d) => (d.tuoi_ngay ?? 0) >= 7));
    out.push([
      tx(gdLabel({ gd, nhom: "ton" })), tx(ds[0].bo_phan), n0(tongSl(ds.filter((d) => mienKey(d.mien) === "MB")), C.mb),
      n0(tongSl(ds.filter((d) => mienKey(d.mien) === "MN")), C.mn), n0(tongSl(ds.filter((d) => mienKey(d.mien) === "Khac"))),
      n0(tongSl(ds), C.tong, { b: true }), n0(tren7, tren7 ? C.quaFill : undefined, tren7 ? { color: C.quaTx, b: true } : {}),
      n1(gio.length ? Math.round((gio.reduce((s, x) => s + x, 0) / gio.length) * 10) / 10 : null),
    ]);
  }
  if (out.length >= b4) bars.push({ ref: `F${b4}:F${out.length}`, color: "F4A259" });
  out.push([]);
  out.push([{ v: 'Màu: xanh lá = đạt (≥95%) · cam = cần chú ý (85–95%) / tồn 3–7 ngày · đỏ = không đạt (<85%) / tồn trên 7 ngày. Chi tiết cách tính xem sheet "Hướng dẫn".', s: S.note }]);
  merges.push(`A${out.length}:${colName(NC - 1)}${out.length}`);
  return { name: "Tổng quan KPIs", rows: out, merges, heights, widths: [38, 11, 11, 11, 11, 11, 11, 11, 11, 11, 14, 12], tabColor: C.head, freeze: { row: 4, col: 0 }, gridlines: false, dataBars: bars, print: { landscape: true, fitWidth: true } };
}

// ---------------- Sheet 2: Admin BH (theo tung viec, v1.198 "Cách A" = dung so Bao cao BO) ----------------
function sheetAdmin(b: BanChot, rows: DongThang[]): XSheet {
  const ca = moCaAd(b);
  if (!ca) return sheetAdminCu(b, rows);
  const NC = 12;
  const merges: string[] = [];
  const out: XCell[][] = headerRows(b, `TỐC ĐỘ XỬ LÝ ADMIN BH — THÁNG ${thangLabel(b.thang)} (mỗi việc ${mocTxt("viec")}, như Báo cáo BO)`, NC, merges);
  const heights: Record<number, number> = { 0: 26 };
  const bars: { ref: string; color: string }[] = [];
  const sec = (t: string) => {
    merges.push(`A${out.length + 1}:${colName(NC - 1)}${out.length + 1}`);
    heights[out.length] = 20;
    out.push([{ v: t, s: S.sec }, ...Array(NC - 1).fill({ v: "", s: S.sec })]);
  };
  const soLine = (t: ReturnType<typeof demCa>, fill?: string, bold = false): XCell[] => {
    const pq = t.xet ? t.qua / t.xet : null;
    return [
      n0(t.dat, fill, { b: bold, color: C.datTx }),
      n0(t.qua, fill, { b: bold, color: t.qua ? C.quaTx : undefined }),
      n0(t.xet, fill, { b: true }),
      pct(t.ty_le, undefined, bold),
      { v: pq, s: st(S.num, { fmt: "0.0%", fill, color: pq ? C.quaTx : C.xam }) },
      n1(t.tb_gio, fill),
      n1(t.lau_gio, fill),
      n0(t.appsheet, fill, { color: C.xam }),
    ];
  };
  const moc = (fill?: string) => tx(mocTxt("viec"), fill, { h: "center", color: C.title, b: true });

  // A) Mien x nguoi
  sec("A. THEO MIỀN × NGƯỜI — tỷ lệ việc làm xong trong mốc SLA");
  out.push(["Miền / Admin BH", "Mốc SLA đang so", `Đạt (${mocTxt("viec")})`, quaTxt("viec"), "Tổng việc", "% Đạt", "% Quá", "TB giờ", "Lâu nhất (giờ)", "Từ AppSheet", "", ""].map((v) => ({ v, s: S.th })));
  const aStart = out.length + 1;
  for (const m of [...MIENS, "Khac"]) {
    const ds = ca.filter((c) => mienKey(c.mien) === m);
    if (!ds.length) continue;
    const fill = m === "MB" ? C.mb : m === "MN" ? C.mn : C.xamFill;
    out.push([tx(m === "Khac" ? "Chưa rõ miền" : mienLabel(m), fill, { b: true }), moc(fill), ...soLine(demCa(ds), fill, true)]);
    const g = new Map<string, CaAd[]>();
    for (const c of ds) (g.get(c.nguoi) ?? g.set(c.nguoi, []).get(c.nguoi)!).push(c);
    for (const k of [...g.keys()].sort(theoTen)) out.push([tx(`    ${displayName(k)}`), moc(), ...soLine(demCa(g.get(k)!))]);
  }
  if (out.length >= aStart) bars.push({ ref: `E${aStart}:E${out.length}`, color: "5B9BD5" });
  out.push([tx("TỔNG", C.tong, { b: true }), moc(C.tong), ...soLine(demCa(ca), C.tong, true)]);
  out.push([]);

  // B) Theo viec
  sec(`B. THEO TỪNG VIỆC — mốc bắt đầu / kết thúc đang so với SLA ${NG.lv ? "từng việc (giờ làm việc)" : "24h"}`);
  out.push(["Việc của Admin BH", "Tính từ → đến", "Mốc SLA đang so", "Đạt", "Quá hạn", "Tổng việc", "% Đạt", "TB giờ", "Lâu nhất (giờ)", "Từ AppSheet", "Đơn vị", ""].map((v) => ({ v, s: S.th })));
  for (const v of VIEC_ADMIN) {
    const ds = ca.filter((c) => c.task === v.key);
    if (!ds.length) continue;
    const t = demCa(ds);
    out.push([
      tx(v.label, undefined, { b: true }),
      tx(v.tu_den, undefined, { wrap: true, color: C.xam }),
      moc(),
      n0(t.dat, undefined, { color: C.datTx }),
      n0(t.qua, undefined, { color: t.qua ? C.quaTx : undefined }),
      n0(t.xet, undefined, { b: true }),
      pct(t.ty_le),
      n1(t.tb_gio),
      n1(t.lau_gio),
      n0(t.appsheet, undefined, { color: C.xam }),
      tx(v.don_vi),
    ]);
    heights[out.length - 1] = 28;
  }
  out.push([]);

  // C) Nguoi x viec (% dat)
  const coViec = VIEC_ADMIN.filter((v) => ca.some((c) => c.task === v.key));
  sec(`C. NGƯỜI × VIỆC — % đạt mốc SLA ${NG.lv ? "từng việc" : "24h"} (số việc trong ngoặc)`);
  out.push([{ v: "Admin BH", s: S.th }, ...coViec.map((v) => ({ v: v.label, s: S.th })), { v: "Tất cả việc", s: S.th }]);
  heights[out.length - 1] = 30;
  const gN = new Map<string, CaAd[]>();
  for (const c of ca) (gN.get(c.nguoi) ?? gN.set(c.nguoi, []).get(c.nguoi)!).push(c);
  const oTyLe = (ds: CaAd[], bold = false): XCell => {
    const t = demCa(ds);
    if (!t.xet) return tx(t.appsheet ? `AppSheet (${t.appsheet})` : "—", undefined, { h: "center", color: C.xam });
    const v = t.ty_le ?? 0;
    const tone = v >= 0.95 ? [C.datTx, C.datFill] : v >= 0.85 ? [C.choTx, C.choFill] : [C.quaTx, C.quaFill];
    return { v: `${(v * 100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}% (${t.xet})`, s: st(S.tdC, { color: tone[0], fill: tone[1], b: bold }) };
  };
  for (const k of [...gN.keys()].sort(theoTen)) {
    const ds = gN.get(k)!;
    out.push([tx(displayName(k)), ...coViec.map((v) => oTyLe(ds.filter((c) => c.task === v.key))), oTyLe(ds, true)]);
  }
  out.push([tx("TỔNG", C.tong, { b: true }), ...coViec.map((v) => oTyLe(ca.filter((c) => c.task === v.key), true)), oTyLe(ca, true)]);
  out.push([]);

  // D) Chi tiet tung viec
  sec(`D. CHI TIẾT TỪNG VIỆC — mốc bắt đầu tính, lúc xong, hạn SLA (${NG.lv ? "SLA từng việc, giờ làm việc" : "mốc 24h, bỏ Chủ nhật"})`);
  out.push(["Việc", "Admin BH", "Miền", "Mã", "Bắt đầu tính", "Hoàn thành", "Hạn SLA (mốc so)", "Giờ SLA", "Mốc SLA", "Kết quả", "Vượt mốc (giờ)", ""].map((v) => ({ v, s: S.th })));
  const dHdr = out.length;
  const thuTu = (k: string) => VIEC_ADMIN.findIndex((v) => v.key === k);
  const sorted = [...ca].sort((a, z) => thuTu(a.task) - thuTu(z.task) || (a.tu ?? "").localeCompare(z.tu ?? ""));
  sorted.forEach((c, i) => {
    const z: XStyle = { border: "thin", borderColor: "D0D7D3", fill: i % 2 ? "EEF5F1" : undefined };
    const kq: Kq = c.appsheet ? "appsheet" : c.gio <= c.sla ? "dat" : "qua";
    out.push([
      { v: VIEC_LABEL[c.task] ?? c.task, s: z },
      { v: displayName(c.nguoi), s: z },
      { v: mienLabel(c.mien), s: z },
      { v: c.id, s: st(z, { b: true }) },
      { v: excelDate(c.tu), s: st(z, { fmt: "dd/mm/yyyy hh:mm", h: "center" }) },
      { v: excelDate(c.den), s: st(z, { fmt: "dd/mm/yyyy hh:mm", h: "center" }) },
      { v: excelDate(c.han), s: st(z, { fmt: "dd/mm/yyyy hh:mm", h: "center", b: true, color: C.title }) },
      { v: c.appsheet ? null : c.gio, s: st(z, { fmt: "0.0", h: "right" }) },
      { v: mocTxt("viec", c.task), s: st(z, { h: "center" }) },
      { v: c.appsheet ? "Từ AppSheet" : c.gio <= c.sla ? "Đạt" : quaTxt("viec", c.task), s: st(z, KQ_STYLE[kq]) },
      { v: !c.appsheet && c.gio > c.sla ? Math.round((c.gio - c.sla) * 10) / 10 : null, s: st(z, { fmt: "0.0", h: "right", color: C.quaTx, b: true }) },
    ]);
  });
  out.push([]);
  out.push([{ v: `Cách chấm (như Báo cáo BO theo tháng): mỗi việc của Admin BH làm xong trong tháng (trước mốc chốt) là 1 dòng; giờ SLA tính từ lúc việc sang tay Admin tới lúc Admin làm xong, ${dongHoTxt()}. Đạt = ${NG.lv ? "không quá SLA của bước tương ứng (Cài đặt › SLA từng bước)" : "≤ 24 giờ"} (hoàn thành trước Hạn SLA). Dữ liệu nhập từ AppSheet chỉ đếm, không tính giờ.`, s: S.note }]);
  merges.push(`A${out.length}:${colName(NC - 1)}${out.length}`);
  heights[out.length - 1] = 30;
  return {
    name: "Tốc độ Admin BH",
    rows: out,
    merges,
    heights,
    widths: [34, 30, 14, 16, 16, 16, 18, 11, 11, 12, 12, 6],
    tabColor: "0071E3",
    freeze: { row: 4, col: 1 },
    gridlines: false,
    dataBars: bars,
    autoFilter: sorted.length ? `A${dHdr}:K${dHdr + sorted.length}` : undefined,
    print: { landscape: true, fitWidth: true },
  };
}

// Ban chot phien ban 1 (truoc v1.198): Admin cham theo khoang gop.
function sheetAdminCu(b: BanChot, rows: DongThang[]): XSheet {
  const merges: string[] = [];
  const out: XCell[][] = headerRows(b, `TỐC ĐỘ XỬ LÝ ADMIN BH — THÁNG ${thangLabel(b.thang)} — BẢN CHỐT CŨ (khoảng gộp), bấm Tính lại để chấm theo từng việc`, 12, merges);
  const hdr = ["Miền / Admin BH", `Đạt (${mocTxt("ad")})`, quaTxt("ad"), "% Đạt", "% Quá hạn", "Không xét", "Từ AppSheet", "SL xử lý xong", "TB giờ", "Đang chờ tại mốc", "Đang chờ quá hạn", "Ghi chú"];
  out.push(hdr.map((v) => ({ v, s: S.th })));
  const hdrRow = out.length;
  const line = (label: string, ds: DongThang[], fill?: string, bold = false) => {
    const t = demAd(ds);
    const pq = t.xet ? t.qua / t.xet : null;
    out.push([
      tx(label, fill, { b: bold }), n0(t.dat, fill, { b: bold, color: C.datTx }), n0(t.qua, fill, { b: bold, color: t.qua ? C.quaTx : undefined }),
      pct(t.ty_le, undefined, bold), { v: pq, s: st(S.num, { fmt: "0.0%", fill, color: pq ? C.quaTx : C.xam }) }, n0(t.khong_xet, fill), n0(t.appsheet, fill, { color: C.xam }),
      n0(t.xong, fill, { b: true }), n1(t.tb_gio, fill), n0(t.cho + t.cho_qua, fill), n0(t.cho_qua, t.cho_qua ? C.quaFill : fill, t.cho_qua ? { color: C.quaTx, b: true } : {}),
      tx("", fill),
    ]);
  };
  const coAd = rows.filter((d) => d.ad_kq);
  for (const m of [...MIENS, "Khac"]) {
    const ds = coAd.filter((d) => mienKey(d.mien) === m);
    if (!ds.length) continue;
    const fill = m === "MB" ? C.mb : m === "MN" ? C.mn : C.xamFill;
    line(m === "Khac" ? "Chưa rõ miền" : mienLabel(m), ds, fill, true);
    const g = nhomTheo(ds, (d) => d.admin ?? "");
    for (const k of [...g.keys()].sort(theoTen)) line(`    ${k ? displayName(k) : "(Chưa xử lý — đang chờ Admin)"}`, g.get(k)!);
  }
  const adBar = `H${hdrRow + 1}:H${out.length}`;
  line("TỔNG", coAd, C.tong, true);
  out.push([]);
  out.push([{ v: `Admin BH: từ MIN(Kho nhận + 2 giờ, Admin xác nhận nhận thùng) tới lần đầu linh kiện rời tay Admin (giao NV / sẵn sàng trả / huỷ / chuyển kho), trừ giờ chờ KTV bổ sung. Ngưỡng ${mocTxt("ad")}${NG.lv ? " (tổng SLA tiếp nhận nội bộ + xác nhận SL + phân loại)" : ""}. Quá hạn có giải trình ngoại cảnh ở bước Admin → Không xét. Đang chờ = tại mốc chốt Admin chưa xử lý xong (không tính vào tỷ lệ).`, s: S.note }]);
  merges.push(`A${out.length}:L${out.length}`);
  return { name: "Tốc độ Admin BH", rows: out, merges, heights: { 0: 26, [out.length - 1]: 42 }, widths: [40, 11, 11, 12, 12, 11, 12, 13, 9, 13, 13, 16], tabColor: "0071E3", freeze: { row: hdrRow, col: 1 }, gridlines: false, dataBars: out.length > hdrRow + 2 ? [{ ref: adBar, color: "5B9BD5" }] : [], print: { landscape: true, fitWidth: true, titleRows: [hdrRow, hdrRow] } };
}

// ---------------- Sheet 3: NV + Kho ----------------
function sheetNvKho(b: BanChot, rows: DongThang[]): XSheet {
  const merges: string[] = [];
  const NC = 11;
  const out: XCell[][] = headerRows(b, `TỐC ĐỘ NV SỬA CHỮA & KHO — THÁNG ${thangLabel(b.thang)}`, NC, merges);
  const sec = (t: string) => {
    merges.push(`A${out.length + 1}:${colName(NC - 1)}${out.length + 1}`);
    out.push([{ v: t, s: S.sec }, ...Array(NC - 1).fill({ v: "", s: S.sec })]);
  };
  sec("A. NV SỬA CHỮA — giao NV → nộp kết quả (lượt đầu)");
  out.push(["NV sửa chữa", `Đạt (${mocTxt("nv")})`, quaTxt("nv"), "Tổng xét", "% Đạt", "TB giờ", "Từ AppSheet", "Đang sửa tại mốc", "Đang sửa quá hạn", "Làm lại (>1 lượt)", "Ghi chú"].map((v) => ({ v, s: S.th })));
  const nvRows = rows.filter((d) => d.nv_kq);
  const nvLine = (label: string, ds: DongThang[], fill?: string, bold = false) => {
    const t = demNv(ds);
    out.push([
      tx(label, fill, { b: bold }), n0(t.dat, fill, { color: C.datTx, b: bold }), n0(t.qua, fill, { color: t.qua ? C.quaTx : undefined, b: bold }), n0(t.xet, fill, { b: true }),
      pct(t.ty_le, undefined, bold), n1(t.tb_gio, fill), n0(t.appsheet, fill, { color: C.xam }), n0(t.cho + t.cho_qua, fill),
      n0(t.cho_qua, t.cho_qua ? C.quaFill : fill, t.cho_qua ? { color: C.quaTx, b: true } : {}), n0(ds.filter((d) => d.nv_luot > 1).length, fill), tx("", fill),
    ]);
  };
  const g = nhomTheo(nvRows, (d) => d.nv ?? "");
  const nvB = out.length + 1;
  for (const k of [...g.keys()].sort(theoTen)) nvLine(k ? displayName(k) : "(Chưa rõ NV)", g.get(k)!);
  const nvBar = `D${nvB}:D${out.length}`;
  nvLine("TỔNG", nvRows, C.tong, true);
  out.push([]);

  sec("B. KHO — Kế toán duyệt → Kho bấm Gửi hàng (phiếu xuất kho lần đầu)");
  out.push(["Miền / Người gửi", "Đúng hạn", "Quá hạn", "Tổng xét", "% Đúng hạn", "TB giờ", "Từ AppSheet", "Chờ gửi tại mốc", "Chờ gửi quá hạn", "Số phiếu xuất", "Ghi chú"].map((v) => ({ v, s: S.th })));
  const khoRows = rows.filter((d) => d.kho_kq);
  const khoLine = (label: string, ds: DongThang[], fill?: string, bold = false) => {
    const t = demKho(ds);
    const soPhieu = new Set(ds.filter((d) => d.nhom === "xuat").map((d) => d.phieu_tra)).size;
    out.push([
      tx(label, fill, { b: bold }), n0(t.dat, fill, { color: C.datTx, b: bold }), n0(t.qua, fill, { color: t.qua ? C.quaTx : undefined, b: bold }), n0(t.xet, fill, { b: true }),
      pct(t.ty_le, undefined, bold), n1(t.tb_gio, fill), n0(t.appsheet, fill, { color: C.xam }), n0(t.cho + t.cho_qua, fill),
      n0(t.cho_qua, t.cho_qua ? C.quaFill : fill, t.cho_qua ? { color: C.quaTx, b: true } : {}), n0(soPhieu, fill), tx("Tính theo linh kiện", fill, { color: C.xam, i: true }),
    ]);
  };
  for (const m of [...MIENS, "Khac"]) {
    const ds = khoRows.filter((d) => mienKey(d.mien) === m);
    if (!ds.length) continue;
    khoLine(m === "Khac" ? "Chưa rõ miền" : mienLabel(m), ds, m === "MB" ? C.mb : m === "MN" ? C.mn : C.xamFill, true);
    const gk = nhomTheo(ds, (d) => d.kho_gui ?? "");
    for (const k of [...gk.keys()].sort(theoTen)) khoLine(`    ${k ? displayName(k) : "(Chưa gửi / không rõ người gửi)"}`, gk.get(k)!);
  }
  khoLine("TỔNG", khoRows, C.tong, true);
  out.push([]);
  out.push([{ v: `${NG.lv ? `Giờ làm việc; ngưỡng NV ${NG.nv}h, Kho ${NG.kho}h (SLA bước ở Cài đặt)` : "Giờ SLA tính liên tục, bỏ Chủ nhật; ngưỡng 24 giờ"}. Đang sửa / Chờ gửi = tình trạng tại mốc chốt, không tính vào tỷ lệ. Kho tính trên từng linh kiện của phiếu (phiếu nhiều linh kiện đếm nhiều lần) — cột Số phiếu xuất đếm phiếu.`, s: S.note }]);
  merges.push(`A${out.length}:${colName(NC - 1)}${out.length}`);
  return { name: "Tốc độ NV & Kho", rows: out, merges, heights: { 0: 26, [out.length - 1]: 30 }, widths: [36, 11, 11, 11, 12, 9, 12, 13, 13, 13, 18], tabColor: "AF52DE", freeze: { row: 4, col: 1 }, gridlines: false, dataBars: [{ ref: nvBar, color: "B07CD8" }], print: { landscape: true, fitWidth: true } };
}

// ---------------- Sheet 4: Data chi tiet ----------------
function sheetChiTiet(b: BanChot, rows: DongThang[]): XSheet {
  const NC = COT_CHI_TIET.length;
  const merges: string[] = [];
  const out: XCell[][] = [
    [{ v: `DATA CHI TIẾT — THÁNG ${thangLabel(b.thang)} · chốt đến ${mocLabel(b.moc_chot)} · tạo lúc ${vnDt(b.tao_luc)} · ${rows.length.toLocaleString("vi-VN")} dòng`, s: st(S.title, { sz: 12 }) }],
  ];
  merges.push(`A1:${colName(Math.min(NC, 20) - 1)}1`);
  // Dong nhom cot
  const g: XCell[] = [];
  let i = 0;
  const NHOM_FILL: Record<string, string> = { "Phân loại": "14523E", "Thông tin đơn": "1E6B52", "Người xử lý": "2F7D63", "Mốc thời gian": "0F5C8C", "Tồn & tốc độ": "9C4F00", "KPI Admin BH": "0071E3", "KPI NV sửa chữa": "8240A8", "KPI Kho": "1D8A3C", "Kỳ": "515154" };
  while (i < NC) {
    const n = COT_CHI_TIET[i].nhom_cot;
    let j = i;
    while (j < NC && COT_CHI_TIET[j].nhom_cot === n) j++;
    for (let k = i; k < j; k++) g.push({ v: k === i ? n.toUpperCase() : "", s: st(S.th, { fill: NHOM_FILL[n] ?? C.head }) });
    if (j - i > 1) merges.push(`${colName(i)}2:${colName(j - 1)}2`);
    i = j;
  }
  out.push(g);
  out.push(COT_CHI_TIET.map((c) => ({ v: c.label, s: st(S.th, { fill: NHOM_FILL[c.nhom_cot] ?? C.head }) })));
  const base = (zebra: boolean): XStyle => ({ border: "thin", borderColor: "D0D7D3", fill: zebra ? "EEF5F1" : undefined });
  const BP_TONE: Record<string, XStyle> = {
    "Admin BH": { color: "0F5C8C", fill: "E8F1FC" },
    "KTV bổ sung": { color: "8240A8", fill: "F5EBFC" },
    "NV sửa chữa": { color: C.choTx, fill: C.choFill },
    "Kế toán": { color: "8240A8", fill: "F5EBFC" },
    Kho: { color: "14523E", fill: C.sub },
    "Đã xuất kho": { color: C.datTx, fill: C.datFill },
  };
  rows.forEach((d, ri) => {
    const z = ri % 2 === 1;
    out.push(
      COT_CHI_TIET.map((c) => {
        const v = c.get(d);
        const bs = base(z);
        switch (c.kind) {
          case "time":
            return { v: excelDate(v as string | null), s: st(bs, { fmt: "dd/mm/yyyy hh:mm", h: "center" }) };
          case "num":
            return { v: v as number | null, s: st(bs, { h: "right", fmt: "#,##0" }) };
          case "dec":
            return { v: v as number | null, s: st(bs, { h: "right", fmt: "0.0" }) };
          case "nhom":
            return { v, s: st(bs, d.nhom === "xuat" ? { color: C.datTx, fill: C.datFill, b: true } : { color: C.choTx, fill: C.choFill, b: true }) };
          case "kq_ad":
          case "kq_nv":
          case "kq_kho": {
            const k = c.kind === "kq_ad" ? d.ad_kq : c.kind === "kq_nv" ? d.nv_kq : d.kho_kq;
            return { v, s: k ? st(bs, KQ_STYLE[k]) : bs };
          }
          case "tuoi": {
            const idx = MUC_TUOI.indexOf(d.muc_tuoi);
            return { v, s: d.nhom === "ton" && idx >= 3 ? st(bs, { color: C.quaTx, fill: C.quaFill, b: true }) : d.nhom === "ton" && idx === 2 ? st(bs, { color: C.choTx, fill: C.choFill }) : bs };
          }
          default:
            if (c.key === "bo_phan" || c.key === "gd") return { v, s: st(bs, { ...(BP_TONE[d.bo_phan] ?? {}), b: c.key === "bo_phan" }) };
            if (c.key === "id") return { v, s: st(bs, { b: true }) };
            return { v, s: bs };
        }
      }),
    );
  });
  return {
    name: "Data chi tiết",
    rows: out,
    merges,
    widths: COT_CHI_TIET.map((c) => c.w),
    heights: { 0: 22, 2: 44 },
    freeze: { row: 3, col: 2 },
    autoFilter: `A3:${colName(NC - 1)}${Math.max(3, rows.length + 3)}`,
    tabColor: "0F5C8C",
    gridlines: false,
    print: { landscape: true, titleRows: [3, 3] },
  };
}

// ---------------- Sheet 5: Huong dan ----------------
function sheetHuongDan(b: BanChot): XSheet {
  const merges: string[] = [];
  const out: XCell[][] = [[{ v: "HƯỚNG DẪN ĐỌC BÁO CÁO KPIs THÁNG", s: S.title }], []];
  const heights: Record<number, number> = { 0: 26 };
  const cao = (text: string, chars: number) => {
    const n = Math.ceil(text.length / chars);
    if (n > 1) heights[out.length - 1] = 13.5 * n + 3;
  };
  merges.push("A1:D1");
  const sec = (t: string) => {
    merges.push(`A${out.length + 1}:D${out.length + 1}`);
    out.push([{ v: t, s: S.sec }, { v: "", s: S.sec }, { v: "", s: S.sec }, { v: "", s: S.sec }]);
  };
  const para = (k: string, v: string) => {
    merges.push(`B${out.length + 1}:D${out.length + 1}`);
    out.push([{ v: k, s: S.bodyB }, { v, s: S.body }]);
    cao(v, 115);
  };
  sec("1. THỜI ĐIỂM CHỐT SỐ LIỆU & LƯU BÁO CÁO");
  para("Mốc chốt", "Tải báo cáo của tháng đang chạy → số liệu tính đến đúng lúc bấm tải (hoặc bấm Tính lại). Tải tháng đã qua → tính đến 24:00 ngày cuối tháng. Mọi việc xảy ra từ mốc chốt trở đi coi như chưa xảy ra.");
  para("Bản chốt", "Lần đầu có người bấm tải báo cáo của 1 tháng, hệ thống tính và LƯU lại. Các lần tải sau dùng đúng bản đã lưu, không tự tính lại. Chỉ khi có người bấm \"↻ Tính lại\" thì mới tính lại theo mốc chốt mới (ghi đè bản cũ).");
  para("Bản này", `Tháng ${thangLabel(b.thang)} · chốt đến ${mocLabel(b.moc_chot)} · tạo lúc ${vnDt(b.tao_luc)} bởi ${displayName(b.tao_boi)}.`);
  out.push([]);
  sec("2. PHẠM VI DỮ LIỆU (mỗi dòng = 1 linh kiện)");
  para("Kho xuất", "Linh kiện thuộc phiếu trả mà Kho bấm Gửi hàng LẦN ĐẦU trong tháng báo cáo (trước mốc chốt). Phiếu bị đẩy ngược rồi gửi lại vẫn tính theo lần gửi đầu.");
  para("Tồn", "Linh kiện đã về Kho (Kho nhận thùng; không có thì Admin nhận / lúc tạo) trước mốc chốt và tại mốc chốt chưa xuất, chưa huỷ / từ chối / chuyển kho / kết thúc không gửi. Ví dụ Kho xuất ngày 01/12 thì trong báo cáo tháng 11 linh kiện đó vẫn là Tồn. Thùng còn trên đường về Kho chưa tính.");
  para("Đơn chưa tách", "Đơn Admin chưa xác nhận số lượng (chưa tách linh kiện) hiện 1 dòng, SL = SL khai.");
  para("AppSheet", "Dữ liệu nhập từ AppSheet trước 01/11/2026: chỉ đếm, không tính giờ KPI (cột KQ = \"Từ AppSheet\").");
  out.push([]);
  sec(`3. CÁCH TÍNH KPI (${NG.lv ? "giờ làm việc; ngưỡng = SLA từng bước" : "giờ SLA liên tục, bỏ Chủ nhật; ngưỡng 24 giờ"})`);
  para("Admin BH", `Chấm THEO TỪNG VIỆC, đúng cách của Báo cáo BO theo tháng: tiếp nhận thùng nội bộ (Kho nhận → Admin nhận), xác nhận số lượng (Admin nhận → tách linh kiện), phân loại (vào Chờ phân loại → chuyển bước), xác nhận hoàn tất (NV nộp → Admin xác nhận), duyệt đề xuất linh kiện, lập phiếu trả gửi Kế toán. Mỗi việc làm xong trong tháng (trước mốc chốt) là 1 lần chấm; ${NG.lv ? "không quá SLA của bước tương ứng" : "≤ 24 giờ SLA"} = Đạt. Người chịu = người bấm xong việc. Sheet Tốc độ Admin BH có chi tiết từng việc với mốc bắt đầu, lúc xong, hạn SLA.`);
  para("Mốc SLA", NG.lv ? `Từ 12/2026 mọi KPI so với SLA của bước (giờ làm việc, khung giờ ở Cài đặt › SLA từng bước): Hạn SLA = mốc bắt đầu tính + SLA, chỉ đếm giờ làm việc. NV ${NG.nv}h, Kho ${NG.kho}h, Admin từng việc theo bước. Làm xong trước Hạn SLA = Đạt.` : "Mọi KPI so với mốc 24 giờ SLA: Hạn SLA = mốc bắt đầu tính + 24 giờ, đếm liên tục nhưng bỏ trọn Chủ nhật. Làm xong trước Hạn SLA = Đạt. Các cột hạn SLA (mốc so) cho biết mốc đang so của từng dòng.");
  para("NV sửa chữa", "Lượt đầu: từ lúc giao NV tới lúc NV nộp kết quả. Đang sửa tại mốc chốt = Đang chờ (tính từ lần giao gần nhất). Số lượt > 1 = làm lại.");
  para("Kho", `Từ lần Kế toán duyệt gần nhất tới lúc Kho bấm Gửi hàng lần đầu. ${mocTxt("kho")} = Đúng hạn. Phiếu đã duyệt mà tại mốc chốt Kho chưa gửi = Đang chờ.`);
  para("Tỷ lệ đạt", "= Đạt / (Đạt + Quá). Không xét, Từ AppSheet và Đang chờ không vào tỷ lệ, có cột riêng.");
  para("Tồn", "Số ngày = ngày lịch từ lúc về Kho tới mốc chốt; Giờ ở bước = giờ SLA từ lần chuyển bước gần nhất tới mốc chốt. Bộ phận đang giữ suy từ giai đoạn tại mốc chốt.");
  out.push([]);
  sec("4. MÀU SẮC");
  const mau = (fill: string, color: string, label: string, y: string) => {
    merges.push(`B${out.length + 1}:D${out.length + 1}`);
    out.push([{ v: label, s: st(S.tdC, { fill, color, b: true }) }, { v: y, s: S.body }]);
  };
  mau(C.datFill, C.datTx, "Xanh lá", "Đạt / Đúng hạn; tỷ lệ ≥ 95%; dòng Kho xuất");
  mau(C.choFill, C.choTx, "Cam", "Đang chờ tại mốc; tỷ lệ 85–95%; tồn 3–7 ngày; dòng Tồn");
  mau(C.quaFill, C.quaTx, "Đỏ", "Quá hạn; tỷ lệ < 85%; tồn trên 7 ngày; đang chờ quá hạn");
  mau(C.xamFill, C.xam, "Xám", "Không xét / Từ AppSheet");
  mau(C.mb, "1D1D1F", "Xanh nhạt", "Miền Bắc");
  mau(C.mn, "1D1D1F", "Kem", "Miền Nam");
  out.push([]);
  sec('5. MÔ TẢ CÁC CỘT SHEET "DATA CHI TIẾT"');
  out.push(["Nhóm cột", "Cột", "Ý nghĩa / cách tính", ""].map((v) => ({ v, s: S.th })));
  merges.push(`C${out.length}:D${out.length}`);
  for (const c of COT_CHI_TIET) {
    merges.push(`C${out.length + 1}:D${out.length + 1}`);
    out.push([tx(c.nhom_cot, C.sub, { b: true, color: C.title }), tx(c.label, undefined, { b: true }), tx(c.mo_ta, undefined, { wrap: true }), tx("")]);
    cao(c.mo_ta, 92);
  }
  return { name: "Hướng dẫn", rows: out, merges, widths: [18, 26, 70, 30], heights, tabColor: "86868B", gridlines: false, print: { fitWidth: true } };
}

export async function taiExcelKpiThang(b: BanChot): Promise<Blob> {
  const rows = moDong(b);
  return buildXlsxStyled([sheetTongQuan(b, rows), sheetAdmin(b, rows), sheetNvKho(b, rows), sheetChiTiet(b, rows), sheetHuongDan(b)]);
}
