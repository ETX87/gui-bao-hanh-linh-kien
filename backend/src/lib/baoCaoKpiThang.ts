import { congGioSla, gioSlaBetween, parseVn, SLA_LV_TU, slaHoursBetween } from "./sla";
import { slaViecBo, TASK_BY_KEY, thangRange, tinhCaBo } from "./baoCaoBo";
import { cauHinhBuoc } from "./buoc";
import { nowVN } from "./vnTime";

// 03/12/2026 (v1.192) - BC KPIs THANG (ban chot). Nguyen van yeu cau:
//   "tạo 1 menu bc kpis tháng tải về báo cáo KPis tính toán sẵn chia theo tháng. thời gian chốt sẽ là tính đến 00:00 đêm ngày hôm đó
//    nếu tải trong tháng, còn không sẽ tính đến 24h ngày cuối tháng nếu tải tháng cũ. data sẽ tính khi có người tải về sau đó không tự
//    tính lại, chỉ tính lại khi có người ấn tính lại) + có hiện thị thời gian báo cáo được tạo. (data gồm ca kho xuất trong tháng báo
//    cáo + đơn tồn tính theo thời điểm tạo hoặc tháng báo cáo đó - ví dụ 1/12 kho xuất thì 30/11 vẫn tính tồn cho tháng 11)"
//
// MOC CHOT: tai trong thang -> DUNG LUC BAM tai / tinh lai (chot 03/12/2026, v1.193: "Tính tới lúc bấm"); thang cu -> 00:00 ngay 1
// thang sau (= 24h ngay cuoi thang). Moi su kien tu moc tro di coi nhu CHUA xay ra (trang thai, ngay, KPI deu dung tai moc).
// TAP DU LIEU (moi dong = 1 don vi / 1 linh kien; don cha chua tach don vi = 1 dong voi SL khai):
//   - "Kho xuất": don vi thuoc phieu tra co lan Kho bam Gui hang (da_gui) DAU TIEN nam trong [01 thang, moc chot).
//   - "Tồn": don vi da ve Kho (Kho nhan thung / Admin nhan / tao) truoc moc va tai moc CHUA ket thuc (chua Kho xuat, chua huy /
//     tu choi / chuyen kho / ket thuc khong gui). Thung con tren xe (KTV gui, Kho chua nhan) chua tinh ton.
// KPI tren tung dong (cung luat BC KPIs v1.158 - lib/baoCaoKpi.ts, gio SLA lien tuc bo Chu nhat, nguong 24h):
//   Admin BH: MIN(Kho nhan + 2h, Admin nhan thung) -> lan dau roi tay Admin (tru gio cho KTV bo sung; giai trinh ngoai canh -> Khong xet).
//   NV sua chua: giao NV (vao cho_chan_doan) -> nop ket qua, lay luot dau; dang sua tai moc -> Dang cho.
//   Kho: Ke toan duyet (lan vao da_duyet_ke_toan gan nhat truoc khi gui) -> Kho gui lan dau.
// Ket qua luu bang bao_cao_kpi_thang(_phan) (nen gzip), chi tinh khi bam tai lan dau / bam "Tinh lai" (routes/baoCaoKpiThang.ts).

// Phien ban 2 (v1.198, nguoi dung chon "Cách A"): KPI Admin BH cham theo TUNG BUOC dung y Bao cao BO (lib/baoCaoBo.ts tinhCaBo):
// moi viec Admin (nhan thung noi bo, xac nhan SL, phan loai, xac nhan hoan tat, duyet de xuat LK, lap phieu tra gui KT) <= 24h tinh tu luc
// viec sang tay Admin; tinh cac viec lam XONG trong [01 thang, moc chot). Ban chot phien ban 1 (khoang gop) -> man nhac Tinh lai.
// Phien ban 3 (v1.201, 04/12/2026 - "Đổi KPI tháng luôn" sau v1.200 SLA gio lam viec): thang tu 12/2026 tinh GIO LAM VIEC (lib/sla.ts) va so voi
// SLA BUOC (lib/buoc.ts, Cai dat): NV = SLA "NV sửa chữa", Kho = SLA "Kho in phiếu, đóng gói & gửi trả", Admin tung viec = SLA buoc cua viec (= Bao cao BO),
// cot Admin tren dong (khoang gop) = tong SLA tiep nhan noi bo + xac nhan SL + phan loai; "Kho nhan + 2h" = 2 gio lam viec. Thang truoc 12/2026 giu luat cu.
export const KPI_THANG_PHIEN_BAN = 3;
export const KPI_THANG_NGUONG_GIO = 24;
export interface NguongKpi {
  gio_lv: boolean; // true = gio lam viec (tu 12/2026)
  ad: number; // nguong cot Admin tren dong (khoang gop)
  nv: number;
  kho: number;
  viec: Record<string, number>; // SLA tung viec Admin (task -> gio)
}

export type KqKpi = "dat" | "qua" | "khong_xet" | "appsheet" | "cho" | "cho_qua";
export interface DongThang {
  nhom: "xuat" | "ton";
  id: string; // ma don vi (don cha chua tach: ma don cha)
  don: string; // ma don cha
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
  gd: string; // giai doan tai moc chot
  bo_phan: string; // ben dang giu viec tai moc
  o_buoc_gio: number | null; // gio SLA dung o buoc hien tai (ton)
  tuoi_ngay: number | null; // ngay lich: ve Kho -> Kho xuat (xuat) / -> moc (ton)
  muc_tuoi: string;
  ad_gio: number | null;
  ad_kq: KqKpi | null;
  nv_gio: number | null;
  nv_kq: KqKpi | null;
  nv_luot: number;
  kho_gio: number | null;
  kho_kq: KqKpi | null;
  nv_tu: string | null; // moc bat dau tinh SLA NV (luot dau / lan giao dang sua)
  nv_han: string | null; // han SLA NV = nv_tu + 24h SLA
  kho_han: string | null; // han SLA Kho = KT duyet + 24h SLA
  thang_xong: string | null; // YYYYMM Kho xuat
  tuan: number | null; // tuan ISO cua ngay Kho xuat
  ghi_chu: string | null;
}
export const COT_DONG: (keyof DongThang)[] = [
  "nhom", "id", "don", "thung", "nguon", "mien", "ktv", "case_id", "loai_ma", "lk_a", "lk_b", "lk_c", "sl", "loai_bh", "huong", "loai_doi_tru",
  "kq_nv", "admin", "nv", "kho_gui", "phieu_tra", "t_tao", "t_ktv_gui", "t_kho_nhan", "t_admin_nhan", "t_admin_xong", "t_giao_nv", "t_nv_xong",
  "t_san_sang", "t_len_phieu", "t_kt_duyet", "t_kho_xuat", "t_ktv_nhan", "t_gui_xac", "gd", "bo_phan", "o_buoc_gio", "tuoi_ngay", "muc_tuoi",
  "ad_gio", "ad_kq", "nv_gio", "nv_kq", "nv_luot", "kho_gio", "kho_kq", "nv_tu", "nv_han", "kho_han", "thang_xong", "tuan", "ghi_chu",
];

// 1 viec Admin BH (= 1 "ca" cua Bao cao BO): [task, nguoi, gio SLA, ma, appsheet 0/1, mien, bat dau tinh, luc xong, han SLA, SLA (gio) cua viec - phien ban 3]
export type CaAdmin = [string, string, number, string, number, string | null, string | null, string | null, string | null, number?];

export interface BanChotThang {
  thang: string;
  moc_chot: string;
  tao_luc: string;
  tao_boi: string;
  phien_ban: number;
  nguong_gio: number;
  cols: string[];
  data: unknown[][];
  admin_ca?: CaAdmin[]; // phien ban >= 2
  nguong?: NguongKpi; // phien ban >= 3
}

const HE_THONG = new Set(["hệ thống", "he thong", "system", ""]);
const r1 = (x: number) => Math.round(x * 10) / 10;
const AD_GIU = new Set(["cho_phan_loai", "admin_can_xem_lai"]);
const AD_CHO = new Set(["thung_cho_admin_nhan", "cho_xac_nhan_so_luong", "cho_phan_loai", "admin_can_xem_lai"]);
const KTV_BO_SUNG = "cho_bo_sung_tt";
const NV_XONG = new Set(["cho_admin_xac_nhan", "san_sang_gom_phieu_tra", "admin_can_xem_lai"]);
const GD_ADMIN = ["thung_cho_admin_nhan", "cho_xac_nhan_so_luong", "cho_phan_loai", "admin_can_xem_lai"];
const TRA_DA_XUAT = new Set(["da_gui", "ktv_da_nhan", "khieu_nai_van_chuyen", "gui_that_bai"]);
const GD_KET_THUC = new Set(["ket_thuc_tu_choi", "ket_thuc_chuyen_kho", "tra_ket_thuc_khong_gui", "tra_da_gui", "tra_ktv_da_nhan", "tra_khieu_nai_van_chuyen", "tra_gui_that_bai"]);

export const BO_PHAN_CUA_GD: Record<string, string> = {
  thung_cho_admin_nhan: "Admin BH",
  cho_xac_nhan_so_luong: "Admin BH",
  cho_phan_loai: "Admin BH",
  admin_can_xem_lai: "Admin BH",
  cho_admin_xac_nhan: "Admin BH",
  san_sang_gom_phieu_tra: "Admin BH",
  tra_nhap: "Admin BH",
  cho_bo_sung_tt: "KTV bổ sung",
  cho_chan_doan: "NV sửa chữa",
  tra_cho_ke_toan_duyet: "Kế toán",
  tra_da_duyet_ke_toan: "Kho",
};

export function mocChotCua(thang: string, now = nowVN()): { moc: string; trong_thang: boolean } | null {
  const r = thangRange(thang);
  if (!r || now < r.tu) return null;
  if (now < r.den) return { moc: now, trong_thang: true };
  return { moc: r.den, trong_thang: false };
}

function cong(vn: string, gio: number): string {
  return new Date(parseVn(vn) + gio * 3600_000).toISOString().slice(0, 19).replace("T", " ");
}
function gioSla(a: string | null, b: string | null, lv = false): number | null {
  if (!a || !b) return null;
  const x = parseVn(a);
  const y = parseVn(b);
  if (Number.isNaN(x) || Number.isNaN(y)) return null;
  return y <= x ? 0 : lv ? gioSlaBetween(x, y) : slaHoursBetween(x, y);
}
const vnStr = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
// Han SLA = moc bat dau + 24 gio SLA (dem lien tuc, bo tron Chu nhat - cung luat lib/sla.ts). v1.198 "báo cáo thêm cột mốc sla đang so sánh".
export function hanSla(tu: string | null, gio = KPI_THANG_NGUONG_GIO, lv = false): string | null {
  if (!tu) return null;
  let t = parseVn(tu);
  if (Number.isNaN(t)) return null;
  if (lv) return vnStr(congGioSla(t, gio));
  let con = gio * 3600_000;
  while (con > 0) {
    const ngay = Math.floor(t / 86400_000) * 86400_000;
    if (new Date(ngay).getUTCDay() === 0) {
      t = ngay + 86400_000;
      continue;
    }
    const buoc = Math.min(con, ngay + 86400_000 - t);
    t += buoc;
    con -= buoc;
  }
  return new Date(t).toISOString().slice(0, 19).replace("T", " ");
}
function ngayLich(a: string | null, b: string | null): number | null {
  if (!a || !b) return null;
  const x = parseVn(a);
  const y = parseVn(b);
  if (Number.isNaN(x) || Number.isNaN(y)) return null;
  return r1(Math.max(0, (y - x) / 86400_000));
}
export function mucTuoi(ngay: number | null): string {
  if (ngay == null) return "Không rõ";
  if (ngay < 1) return "Dưới 1 ngày";
  if (ngay < 3) return "1–3 ngày";
  if (ngay < 7) return "3–7 ngày";
  if (ngay < 30) return "7–30 ngày";
  return "Trên 30 ngày";
}
function tuanIso(vn: string): number {
  const d = new Date(Date.UTC(+vn.slice(0, 4), +vn.slice(5, 7) - 1, +vn.slice(8, 10)));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - y0.getTime()) / 86400_000 + 1) / 7);
}
const truoc = (t: string | null | undefined, moc: string) => (t && t < moc ? t : null);
const nguoiThat = (n: string | null | undefined) => (n && !HE_THONG.has(n.trim().toLowerCase()) ? n : null);

interface LogRow {
  entity_id: string;
  tu: string | null;
  den: string | null;
  nguoi: string;
  thoi_gian: string;
  appsheet: number;
}
interface UnitRow {
  id: string;
  parent_id: string;
  trang_thai: string;
  created_at: string;
  updated_at: string;
  nguoi_sua_chua: string | null;
  phieu_tra_id: string | null;
  loai_bao_hanh: string | null;
  huong_xu_ly: string | null;
  loai_doi_tru: string | null;
  ket_qua_nv: string | null;
  ma_lk_nhan: string | null;
  ma_lk_thuc_te: string | null;
  thung_xac_id: string | null;
  xac_xl_luc: string | null;
  case_id: string | null;
  loai_ma: string | null;
  ma_lk: string | null;
  mien: string | null;
  p_created: string;
  g_id: string | null;
  ktv: string | null;
  ngay_gui_xe: string | null;
  kho_nhan: string | null;
  ad_nhan: string | null;
  ad_nguoi: string | null;
  appsheet: number;
}

// Doc log theo lo ma (json_each) - tranh gioi han 100 tham so cua D1.
async function logsTheoMa(db: D1Database, type: string, ids: string[]): Promise<Map<string, LogRow[]>> {
  const out = new Map<string, LogRow[]>();
  for (let i = 0; i < ids.length; i += 400) {
    const { results } = await db
      .prepare(
        `SELECT entity_id, tu_trang_thai AS tu, den_trang_thai AS den, nguoi_thuc_hien AS nguoi, thoi_gian,
                CASE WHEN ghi_chu LIKE '%AppSheet%' THEN 1 ELSE 0 END AS appsheet
         FROM logs_bh WHERE entity_type = ? AND entity_id IN (SELECT value FROM json_each(?))
           AND (tu_trang_thai IS NULL OR den_trang_thai IS NULL OR tu_trang_thai <> den_trang_thai)
         ORDER BY entity_id, thoi_gian, id`,
      )
      .bind(type, JSON.stringify(ids.slice(i, i + 400)))
      .all<LogRow>();
    for (const l of results) (out.get(l.entity_id) ?? out.set(l.entity_id, []).get(l.entity_id)!).push(l);
  }
  return out;
}

const UNIT_SELECT = `SELECT u.id, u.parent_id, u.trang_thai, u.created_at, u.updated_at, u.nguoi_sua_chua, u.phieu_tra_id, u.loai_bao_hanh,
    u.huong_xu_ly, u.loai_doi_tru, u.ket_qua_nv, u.ma_lk_nhan, u.ma_lk_thuc_te, u.thung_xac_id, u.xac_xl_luc,
    p.case_id, p.loai_ma, p.ma_lk, COALESCE(p.mien, g.mien) AS mien, p.created_at AS p_created,
    g.id AS g_id, g.nguoi_tao AS ktv, g.ngay_gui_xe, g.thoi_gian_nhan_kho AS kho_nhan, g.admin_thoi_gian_nhan AS ad_nhan, g.admin_nguoi_nhan AS ad_nguoi,
    CASE WHEN p.ghi_chu LIKE '%AppSheet ID%' THEN 1 ELSE 0 END AS appsheet
  FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id LEFT JOIN phieu_gui_bh g ON g.id = p.phieu_gui_id
  LEFT JOIN phieu_tra_bh t ON t.id = u.phieu_tra_id`;

export async function tinhKpiThang(db: D1Database, thang: string, nguoi: string): Promise<BanChotThang | null> {
  const r = thangRange(thang);
  const mc = mocChotCua(thang);
  if (!r || !mc) return null;
  const moc = mc.moc;
  // v1.201: luat theo thang (tu 12/2026 gio lam viec + SLA buoc).
  const lv = r.tu >= SLA_LV_TU;
  const chB = await cauHinhBuoc(db);
  const sv = await slaViecBo(db, r.tu);
  const NG: NguongKpi = lv
    ? {
        gio_lv: true,
        ad: (chB.sla.thung_cho_admin_nhan ?? 4) + (chB.sla.cho_xac_nhan_so_luong ?? 4) + (chB.sla.cho_phan_loai ?? 4),
        nv: chB.sla.cho_chan_doan ?? 16,
        kho: chB.sla.tra_da_duyet_ke_toan ?? 8,
        viec: sv.sla,
      }
    : { gio_lv: false, ad: KPI_THANG_NGUONG_GIO, nv: KPI_THANG_NGUONG_GIO, kho: KPI_THANG_NGUONG_GIO, viec: sv.sla };
  const gs = (a: string | null, b: string | null) => gioSla(a, b, lv);
  const cg = (vn: string, gio: number) => (lv ? vnStr(congGioSla(parseVn(vn), gio)) : cong(vn, gio));

  // ---- Phieu tra: lan Kho gui dau tien ----
  const { results: guiLog } = await db
    .prepare(
      `SELECT entity_id AS id, MIN(thoi_gian) AS xuat FROM logs_bh
       WHERE entity_type = 'phieu_tra' AND den_trang_thai = 'da_gui' GROUP BY entity_id`,
    )
    .all<{ id: string; xuat: string }>();
  const { results: dsPhieu } = await db
    .prepare("SELECT id, trang_thai, created_at, updated_at, mien FROM phieu_tra_bh")
    .all<{ id: string; trang_thai: string; created_at: string; updated_at: string; mien: string | null }>();
  const phieuMap = new Map(dsPhieu.map((p) => [p.id, p]));
  const xuatMap = new Map(guiLog.map((g) => [g.id, g.xuat]));
  for (const p of dsPhieu) if (!xuatMap.has(p.id) && TRA_DA_XUAT.has(p.trang_thai)) xuatMap.set(p.id, p.updated_at); // khong co nhat ky
  const phieuXuat = [...xuatMap].filter(([, t]) => t >= r.tu && t < moc).map(([id]) => id);

  // ---- Don vi: xuat trong thang + ung vien ton ----
  const { results: units } = await db
    .prepare(
      `${UNIT_SELECT}
       WHERE u.phieu_tra_id IN (SELECT value FROM json_each(?))
          OR (COALESCE(g.thoi_gian_nhan_kho, g.admin_thoi_gian_nhan, u.created_at) < ? AND (
                (u.phieu_tra_id IS NULL AND (u.trang_thai NOT IN ('ket_thuc_tu_choi', 'ket_thuc_chuyen_kho') OR u.updated_at >= ?))
             OR (u.phieu_tra_id IS NOT NULL AND (t.trang_thai IN ('nhap', 'cho_ke_toan_duyet', 'da_duyet_ke_toan') OR t.updated_at >= ?))))`,
    )
    .bind(JSON.stringify(phieuXuat), moc, moc, moc)
    .all<UnitRow>();

  // ---- Don cha chua tach don vi, thung Kho da nhan truoc moc ----
  const { results: chaChuaTach } = await db
    .prepare(
      `SELECT p.id, p.case_id, p.loai_ma, p.ma_lk, COALESCE(p.mien, g.mien) AS mien, p.created_at, COALESCE(p.so_luong_khai, 1) AS sl,
              g.id AS g_id, g.nguoi_tao AS ktv, g.ngay_gui_xe, g.thoi_gian_nhan_kho AS kho_nhan, g.admin_thoi_gian_nhan AS ad_nhan,
              CASE WHEN p.ghi_chu LIKE '%AppSheet ID%' THEN 1 ELSE 0 END AS appsheet
       FROM phieu_sua_chua_bh p JOIN phieu_gui_bh g ON g.id = p.phieu_gui_id
       WHERE NOT EXISTS (SELECT 1 FROM phieu_sua_chua_bh_ct u WHERE u.parent_id = p.id)
         AND COALESCE(p.trang_thai_cha, '') <> 'huy_thung' AND g.tu_choi_tt IS NULL
         AND g.trang_thai = 'da_tiep_nhan' AND g.thoi_gian_nhan_kho IS NOT NULL AND g.thoi_gian_nhan_kho < ?`,
    )
    .bind(moc)
    .all<{
      id: string; case_id: string | null; loai_ma: string | null; ma_lk: string | null; mien: string | null; created_at: string; sl: number;
      g_id: string; ktv: string | null; ngay_gui_xe: string | null; kho_nhan: string; ad_nhan: string | null; appsheet: number;
    }>();

  const unitLogs = await logsTheoMa(db, "phieu_sc_ct", units.map((u) => u.id));
  const phieuIds = [...new Set(units.map((u) => u.phieu_tra_id).filter((x): x is string => !!x))];
  const phieuLogs = await logsTheoMa(db, "phieu_tra", phieuIds);

  const { results: gt } = await db
    .prepare(
      `SELECT entity_id, ly_do FROM giai_trinh_bh WHERE ben = 'ngoai_canh' AND luc < ?
         AND giai_doan IN (${GD_ADMIN.map(() => "?").join(",")})`,
    )
    .bind(moc, ...GD_ADMIN)
    .all<{ entity_id: string; ly_do: string }>()
    .catch(() => ({ results: [] as { entity_id: string; ly_do: string }[] }));
  const gtMap = new Map(gt.map((x) => [x.entity_id, x.ly_do]));
  const { results: thungXac } = await db
    .prepare("SELECT id, gui_kt_luc, kt_luc FROM thung_xac_bh")
    .all<{ id: string; gui_kt_luc: string | null; kt_luc: string | null }>()
    .catch(() => ({ results: [] as { id: string; gui_kt_luc: string | null; kt_luc: string | null }[] }));
  const xacMap = new Map(thungXac.map((x) => [x.id, x.kt_luc ?? x.gui_kt_luc]));

  const rows: DongThang[] = [];
  const phieuXuatSet = new Set(phieuXuat);

  for (const u of units) {
    const all = unitLogs.get(u.id) ?? [];
    const ls = all.filter((l) => l.thoi_gian < moc);
    const pid = u.phieu_tra_id;
    const ph = pid ? phieuMap.get(pid) : undefined;
    const pls = pid ? (phieuLogs.get(pid) ?? []).filter((l) => l.thoi_gian < moc) : [];
    const xuat = pid ? truoc(xuatMap.get(pid), moc) : null;
    const laXuat = !!pid && phieuXuatSet.has(pid);

    // Trang thai don vi tai moc
    let st: string;
    if (u.created_at >= moc) st = "thung_cho_admin_nhan";
    else if (ls.length) st = [...ls].reverse().find((l) => l.den)?.den ?? u.trang_thai;
    else if (all.length) st = all[0].tu ?? "cho_xac_nhan_so_luong";
    else st = u.trang_thai;
    let gd = st;
    let gdTu: string | null = ls.length ? ls[ls.length - 1].thoi_gian : null;
    if (st === "san_sang_gom_phieu_tra" && ph && ph.created_at < moc) {
      const lastP = [...pls].reverse().find((l) => l.den);
      gd = `tra_${lastP?.den ?? "nhap"}`;
      gdTu = lastP?.thoi_gian ?? ph.created_at;
    }
    if (!laXuat && (GD_KET_THUC.has(gd) || xuat)) continue; // da ket thuc truoc moc, khong ton

    const veKho = u.kho_nhan ?? u.ad_nhan ?? u.created_at;
    // ---- Admin BH ----
    let end: LogRow | null = null;
    let boSung = 0;
    let bsTu: string | null = null;
    for (const l of ls) {
      if (bsTu) {
        boSung += gs(bsTu, l.thoi_gian) ?? 0;
        bsTu = null;
      }
      if (l.den === KTV_BO_SUNG) {
        bsTu = l.thoi_gian;
        continue;
      }
      if (l.den && !AD_GIU.has(l.den)) {
        end = l;
        break;
      }
    }
    if (bsTu && st === KTV_BO_SUNG) boSung += gs(bsTu, moc) ?? 0;
    const fast = !end && all.length === 0 && u.created_at < moc && !AD_GIU.has(u.trang_thai) && u.trang_thai !== KTV_BO_SUNG && u.trang_thai !== "cho_xac_nhan_so_luong";
    const adXong = end?.thoi_gian ?? (fast ? u.created_at : null);
    const adTuRaw = u.g_id ? (u.ad_nhan ? (u.kho_nhan && cg(u.kho_nhan, 2) < u.ad_nhan ? cg(u.kho_nhan, 2) : u.ad_nhan) : u.created_at) : u.p_created;
    const adTu = truoc(adTuRaw, moc);
    const asAd = u.appsheet === 1 || end?.appsheet === 1;
    let adGio: number | null = null;
    let adKq: KqKpi | null = null;
    const ghi: string[] = [];
    if (adXong && adTu) {
      const g0 = gs(adTu, adXong);
      adGio = g0 == null ? null : Math.max(0, g0 - boSung);
      const lyDo = gtMap.get(u.id) ?? gtMap.get(u.parent_id) ?? (u.g_id ? gtMap.get(u.g_id) : undefined);
      if (asAd) adKq = "appsheet";
      else if (adGio != null && adGio <= NG.ad) adKq = "dat";
      else if (lyDo) {
        adKq = "khong_xet";
        ghi.push(`Admin: giải trình ngoại cảnh "${lyDo}"`);
      } else adKq = "qua";
    } else if (adTu && AD_CHO.has(gd)) {
      const g0 = gs(adTu, moc);
      adGio = g0 == null ? null : Math.max(0, g0 - boSung);
      adKq = asAd ? "appsheet" : adGio != null && adGio > NG.ad ? "cho_qua" : "cho";
    }
    if (boSung > 0 && adKq && adKq !== "appsheet") ghi.push(`Trừ ${r1(boSung)} giờ chờ KTV bổ sung`);
    const adNguoi = nguoiThat(end?.nguoi) ?? u.ad_nguoi ?? end?.nguoi ?? null;

    // ---- NV sua chua: luot dau (giao -> nop) / dang sua tai moc ----
    let giao: LogRow | null = null;
    let giaoDau: string | null = null;
    let nvXong: LogRow | null = null;
    let nvGiao: LogRow | null = null;
    let luot = 0;
    for (const l of ls) {
      if (l.den === "cho_chan_doan") {
        giao = l;
        luot++;
        giaoDau ??= l.thoi_gian;
        continue;
      }
      if (giao && l.tu === "cho_chan_doan") {
        if (!nvXong && l.den && NV_XONG.has(l.den)) {
          nvXong = l;
          nvGiao = giao;
        }
        giao = null;
      }
    }
    let nvGio: number | null = null;
    let nvKq: KqKpi | null = null;
    let nvNguoi: string | null = null;
    let nvTu: string | null = null;
    if (gd === "cho_chan_doan") {
      const tu = giao?.thoi_gian ?? gdTu;
      nvTu = tu;
      nvGio = gs(tu, moc);
      nvKq = giao?.appsheet === 1 ? "appsheet" : nvGio != null && nvGio > NG.nv ? "cho_qua" : "cho";
      nvNguoi = u.nguoi_sua_chua;
    } else if (nvXong && nvGiao) {
      nvTu = nvGiao.thoi_gian;
      nvGio = gs(nvGiao.thoi_gian, nvXong.thoi_gian);
      nvKq = nvGiao.appsheet === 1 || nvXong.appsheet === 1 ? "appsheet" : nvGio != null && nvGio <= NG.nv ? "dat" : "qua";
      nvNguoi = nguoiThat(nvXong.nguoi) ?? u.nguoi_sua_chua;
      if (nvXong.den === "admin_can_xem_lai") ghi.push("NV báo không sửa được (trả Admin)");
    }
    if (luot > 1) ghi.push(`NV sửa ${luot} lượt`);

    // ---- Kho: KT duyet -> Kho gui ----
    let ktDuyet: LogRow | null = null;
    let khoLog: LogRow | null = null;
    for (const l of pls) {
      if (l.den === "da_duyet_ke_toan" && !khoLog) ktDuyet = l;
      if (l.den === "da_gui" && !khoLog) khoLog = l;
    }
    let khoGio: number | null = null;
    let khoKq: KqKpi | null = null;
    if (xuat && ktDuyet) {
      khoGio = gs(ktDuyet.thoi_gian, xuat);
      khoKq = ktDuyet.appsheet === 1 || khoLog?.appsheet === 1 ? "appsheet" : khoGio != null && khoGio <= NG.kho ? "dat" : "qua";
    } else if (xuat) {
      khoKq = "appsheet";
      ghi.push("Kho: không có nhật ký Kế toán duyệt — không tính giờ");
    } else if (gd === "tra_da_duyet_ke_toan" && ktDuyet) {
      khoGio = gs(ktDuyet.thoi_gian, moc);
      khoKq = khoGio != null && khoGio > NG.kho ? "cho_qua" : "cho";
    }

    const ktvNhan = pls.find((l) => l.den === "ktv_da_nhan")?.thoi_gian ?? null;
    const sanSang = ls.find((l) => l.den === "san_sang_gom_phieu_tra")?.thoi_gian ?? null;
    const guiXac = truoc((u.thung_xac_id ? xacMap.get(u.thung_xac_id) : null) ?? u.xac_xl_luc, moc);
    const tuoi = ngayLich(truoc(veKho, moc), laXuat ? xuat : moc);
    const lkB = u.ma_lk_nhan ?? u.ma_lk;
    rows.push({
      nhom: laXuat ? "xuat" : "ton",
      id: u.id,
      don: u.parent_id,
      thung: u.g_id,
      nguon: u.appsheet === 1 ? "appsheet" : "app",
      mien: u.mien ?? ph?.mien ?? null,
      ktv: u.ktv,
      case_id: u.case_id,
      loai_ma: u.loai_ma,
      lk_a: u.ma_lk,
      lk_b: lkB,
      lk_c: u.ma_lk_thuc_te ?? lkB,
      sl: 1,
      loai_bh: u.loai_bao_hanh,
      huong: u.huong_xu_ly,
      loai_doi_tru: u.loai_doi_tru,
      kq_nv: nvXong || gd !== "cho_chan_doan" ? u.ket_qua_nv : null,
      admin: adXong ? adNguoi : null,
      nv: nvNguoi,
      kho_gui: xuat ? (khoLog?.nguoi ?? null) : null,
      phieu_tra: pid && ph && ph.created_at < moc ? pid : null,
      t_tao: truoc(u.p_created, moc),
      t_ktv_gui: truoc(u.ngay_gui_xe, moc),
      t_kho_nhan: truoc(u.kho_nhan, moc),
      t_admin_nhan: truoc(u.ad_nhan, moc),
      t_admin_xong: adXong,
      t_giao_nv: giaoDau,
      t_nv_xong: nvXong?.thoi_gian ?? null,
      t_san_sang: sanSang,
      t_len_phieu: pid && ph ? truoc(ph.created_at, moc) : null,
      t_kt_duyet: ktDuyet?.thoi_gian ?? null,
      t_kho_xuat: xuat,
      t_ktv_nhan: ktvNhan,
      t_gui_xac: guiXac,
      gd: laXuat ? "tra_da_gui" : gd,
      bo_phan: laXuat ? "Đã xuất kho" : (BO_PHAN_CUA_GD[gd] ?? "Khác"),
      o_buoc_gio: laXuat ? null : (() => {
        const g = gs(gdTu ?? truoc(veKho, moc), moc);
        return g == null ? null : r1(g);
      })(),
      tuoi_ngay: tuoi,
      muc_tuoi: mucTuoi(tuoi),
      ad_gio: adGio == null ? null : r1(adGio),
      ad_kq: adKq,
      nv_gio: nvGio == null ? null : r1(nvGio),
      nv_kq: nvKq,
      nv_luot: luot,
      kho_gio: khoGio == null ? null : r1(khoGio),
      kho_kq: khoKq,
      nv_tu: nvTu,
      nv_han: hanSla(nvTu, NG.nv, lv),
      kho_han: khoKq ? hanSla(ktDuyet?.thoi_gian ?? null, NG.kho, lv) : null,
      thang_xong: laXuat && xuat ? xuat.slice(0, 7).replace("-", "") : null,
      tuan: laXuat && xuat ? tuanIso(xuat) : null,
      ghi_chu: ghi.length ? ghi.join(" · ") : null,
    });
  }

  // Don cha chua tach don vi (Admin chua nhan / chua xac nhan SL) - 1 dong voi SL khai.
  for (const p of chaChuaTach) {
    const adTuRaw = p.ad_nhan ? (cg(p.kho_nhan, 2) < p.ad_nhan ? cg(p.kho_nhan, 2) : p.ad_nhan) : p.kho_nhan;
    const adTu = truoc(adTuRaw, moc);
    const adGio = adTu ? gs(adTu, moc) : null;
    const gd = p.ad_nhan && p.ad_nhan < moc ? "cho_xac_nhan_so_luong" : "thung_cho_admin_nhan";
    const tuoi = ngayLich(p.kho_nhan, moc);
    rows.push({
      nhom: "ton", id: p.id, don: p.id, thung: p.g_id, nguon: p.appsheet === 1 ? "appsheet" : "app", mien: p.mien, ktv: p.ktv,
      case_id: p.case_id, loai_ma: p.loai_ma, lk_a: p.ma_lk, lk_b: null, lk_c: null, sl: p.sl || 1, loai_bh: null, huong: null,
      loai_doi_tru: null, kq_nv: null, admin: null, nv: null, kho_gui: null, phieu_tra: null, t_tao: truoc(p.created_at, moc),
      t_ktv_gui: truoc(p.ngay_gui_xe, moc), t_kho_nhan: p.kho_nhan, t_admin_nhan: truoc(p.ad_nhan, moc), t_admin_xong: null, t_giao_nv: null,
      t_nv_xong: null, t_san_sang: null, t_len_phieu: null, t_kt_duyet: null, t_kho_xuat: null, t_ktv_nhan: null, t_gui_xac: null, gd,
      bo_phan: "Admin BH", o_buoc_gio: adGio == null ? null : r1(adGio), tuoi_ngay: tuoi, muc_tuoi: mucTuoi(tuoi),
      ad_gio: adGio == null ? null : r1(adGio),
      ad_kq: p.appsheet === 1 ? "appsheet" : adGio == null ? null : adGio > NG.ad ? "cho_qua" : "cho",
      nv_gio: null, nv_kq: null, nv_luot: 0, kho_gio: null, kho_kq: null, nv_tu: null, nv_han: null, kho_han: null, thang_xong: null, tuan: null,
      ghi_chu: "Đơn chưa tách linh kiện (Admin chưa xác nhận số lượng)",
    });
  }

  // ---- KPI Admin BH theo tung buoc (dung so Bao cao BO) ----
  // v1.201: tinhCaBo tu chon luat theo thang (tu 12/2026 gio lam viec + SLA tung viec).
  const caBo = (await tinhCaBo(db, { tu: r.tu, den: moc })).filter((c) => TASK_BY_KEY.get(c.task)?.vai_tro === "admin");
  const mienMa = new Map<string, string | null>();
  const tra = async (sql: string, ids: string[]) => {
    for (let i = 0; i < ids.length; i += 400) {
      const { results } = await db.prepare(sql).bind(JSON.stringify(ids.slice(i, i + 400))).all<{ id: string; mien: string | null }>();
      for (const x of results) mienMa.set(x.id, x.mien);
    }
  };
  const idsCua = (tasks: string[]) => [...new Set(caBo.filter((c) => tasks.includes(c.task)).map((c) => c.id))];
  await tra("SELECT id, mien FROM phieu_gui_bh WHERE id IN (SELECT value FROM json_each(?))", idsCua(["ad_noi_bo"]));
  await tra("SELECT id, mien FROM phieu_sua_chua_bh WHERE id IN (SELECT value FROM json_each(?))", idsCua(["ad_xac_nhan_sl"]));
  await tra(
    "SELECT u.id, p.mien FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE u.id IN (SELECT value FROM json_each(?))",
    idsCua(["ad_phan_loai", "ad_hoan_tat"]),
  );
  await tra("SELECT id, mien FROM phieu_tra_bh WHERE id IN (SELECT value FROM json_each(?))", idsCua(["ad_gui_kt"]));
  await tra(
    `SELECT d.id, p.mien FROM de_xuat_linh_kien_bh d LEFT JOIN phieu_sua_chua_bh_ct u ON u.id = d.unit_id
     LEFT JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE d.id IN (SELECT value FROM json_each(?))`,
    idsCua(["ad_cap_lk"]),
  ).catch(() => undefined);
  const adminCa: CaAdmin[] = caBo.map((c) => [c.task, c.nguoi, r1(c.gio), c.id, c.appsheet ? 1 : 0, mienMa.get(c.id) ?? null, c.tu ?? null, c.den ?? null, hanSla(c.tu ?? null, c.sla ?? NG.ad, lv), c.sla ?? 24]);

  rows.sort((a, b) => (a.nhom === b.nhom ? 0 : a.nhom === "xuat" ? -1 : 1) || (a.t_kho_xuat ?? a.t_kho_nhan ?? "").localeCompare(b.t_kho_xuat ?? b.t_kho_nhan ?? "") || a.id.localeCompare(b.id));
  return {
    thang,
    moc_chot: moc,
    tao_luc: nowVN(),
    tao_boi: nguoi,
    phien_ban: KPI_THANG_PHIEN_BAN,
    nguong_gio: NG.nv,
    nguong: NG,
    cols: COT_DONG as string[],
    data: rows.map((d) => COT_DONG.map((k) => d[k])),
    admin_ca: adminCa,
  };
}

// ---------------- Luu / doc ban chot (gzip + base64, cat phan) ----------------
const PHAN_MAX = 1_500_000;

async function nen(s: string): Promise<string> {
  const stream = new Blob([s]).stream().pipeThrough(new CompressionStream("gzip"));
  const buf = new Uint8Array(await new Response(stream).arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
}
async function giaiNen(b64: string): Promise<string> {
  const bin = atob(b64);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).text();
}

export interface MetaBanChot {
  thang: string;
  moc_chot: string;
  tao_luc: string;
  tao_boi: string;
  so_dong: number;
  phien_ban: number;
}

export async function luuBanChot(db: D1Database, b: BanChotThang): Promise<void> {
  const { cols, data, ...meta } = b;
  const s = await nen(JSON.stringify({ ...meta, cols, data }));
  const phan: string[] = [];
  for (let i = 0; i < s.length; i += PHAN_MAX) phan.push(s.slice(i, i + PHAN_MAX));
  await db.batch([
    db.prepare("DELETE FROM bao_cao_kpi_thang_phan WHERE thang = ?").bind(b.thang),
    ...phan.map((p, i) => db.prepare("INSERT INTO bao_cao_kpi_thang_phan (thang, phan, du_lieu) VALUES (?, ?, ?)").bind(b.thang, i, p)),
    db
      .prepare(
        `INSERT OR REPLACE INTO bao_cao_kpi_thang (thang, moc_chot, tao_luc, tao_boi, so_dong, so_phan, phien_ban) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(b.thang, b.moc_chot, b.tao_luc, b.tao_boi, data.length, phan.length, b.phien_ban),
  ]);
}

export async function docBanChot(db: D1Database, thang: string): Promise<BanChotThang | null> {
  const meta = await db.prepare("SELECT so_phan FROM bao_cao_kpi_thang WHERE thang = ?").bind(thang).first<{ so_phan: number }>();
  if (!meta) return null;
  const { results } = await db
    .prepare("SELECT du_lieu FROM bao_cao_kpi_thang_phan WHERE thang = ? ORDER BY phan")
    .bind(thang)
    .all<{ du_lieu: string }>();
  if (results.length !== meta.so_phan) return null;
  return JSON.parse(await giaiNen(results.map((r) => r.du_lieu).join(""))) as BanChotThang;
}

export async function dsBanChot(db: D1Database): Promise<MetaBanChot[]> {
  const { results } = await db
    .prepare("SELECT thang, moc_chot, tao_luc, tao_boi, so_dong, phien_ban FROM bao_cao_kpi_thang ORDER BY thang DESC")
    .all<MetaBanChot>();
  return results;
}
