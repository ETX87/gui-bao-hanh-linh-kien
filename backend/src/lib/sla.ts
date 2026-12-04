// Cong SLA 24h - port dung isOverdue()/gateSla() trong prototype-html/index.html. Backend khong co
// khai niem "mo modal" nhu frontend - route chi tra loi 400 REQUIRE_LY_DO_CHAM neu qua han ma
// request khong kem "ly_do_cham", frontend se hien modal hoi lai.
//
// QUY TAC TINH GIO:
//  - TU 01/12/2026 (v1.200, nguyen van: "SLA từ tháng 12 sửa lại theo từng mốc. tính theo giờ làm việc (8h làm việc - cảnh báo 2h cuối) -
//    các mốc này có thể settings"): "gio SLA" = GIO LAM VIEC - chi dem thoi gian nam trong khung gio hanh chinh (mac dinh T2-T6 08:00-12:00 +
//    13:00-17:00 = 8h/ngay, T7 08:00-12:00, CN nghi; Admin he thong sua o Cai dat > SLA tung buoc). 1 "ngay" SLA = NGAY_LV gio.
//    hoursSince / slaCutoffVn / gioSlaBetween dung luat nay. Khung gio nap tu cau hinh buoc (lib/buoc.ts cauHinhBuoc -> datKhungGio).
//  - TRUOC 12/2026 (chot 04/10/2026, "24h liên tục bỏ qua chủ nhật"): dong ho lien tuc tru Chu nhat = slaHoursBetween - chi con dung cho
//    bao cao cac thang truoc 12/2026 (Bao cao BO, BC KPIs).
// Frontend (frontend/src/lib/format.ts) dung DUNG thuat toan nay - sua 1 ben phai sua ca 2.

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

// Moi cot thoi gian luu dang "YYYY-MM-DD HH:MM:SS" gio VN (lib/vnTime.ts). Parse nhu UTC => epoch
// "gio VN ma hoa nhu UTC" - getUTCDay() chinh la thu trong tuan theo gio VN.
export function parseVn(dateStr: string): number {
  return new Date(dateStr.replace(" ", "T").replace(/Z$/i, "") + "Z").getTime();
}
export function nowVnMs(): number {
  return Date.now() + 7 * HOUR;
}

// Tong so ms nam trong [a, b) roi vao Chu nhat.
function sundayOverlapMs(a: number, b: number): number {
  if (b <= a) return 0;
  let total = 0;
  let d = Math.floor(a / DAY) * DAY;
  const dow = new Date(d).getUTCDay();
  if (dow !== 0) d += (7 - dow) * DAY; // nhay toi Chu nhat dau tien >= ngay cua a
  else if (d < a) {
    total += Math.min(b, d + DAY) - a;
    d += 7 * DAY;
  }
  for (; d < b; d += 7 * DAY) total += Math.min(b, d + DAY) - Math.max(a, d);
  return total;
}

// ---------- GIO LAM VIEC (tu 12/2026) ----------
/** Khung gio lam viec: index 0 = Chu nhat ... 6 = Thu 7; moi phan tu [phut bat dau, phut ket thuc] trong ngay (gio VN). */
export type KhungGio = [number, number][][];
const CA_HC: [number, number][] = [[8 * 60, 12 * 60], [13 * 60, 17 * 60]];
export const KHUNG_GIO_MAC_DINH: KhungGio = [[], CA_HC, CA_HC, CA_HC, CA_HC, CA_HC, [[8 * 60, 12 * 60]]];
/** So gio lam viec quy uoc 1 "ngay" SLA (doi cac nguong cu 24h / 48h / 72h = 1 / 2 / 3 ngay). */
export const NGAY_LV = 8;
/** Ngay ap dung luat gio lam viec (bao cao thang truoc moc nay giu luat cu). */
export const SLA_LV_TU = "2026-12-01 00:00:00";
let KHUNG: KhungGio = KHUNG_GIO_MAC_DINH;
export function datKhungGio(k: KhungGio | null | undefined) {
  KHUNG = k && k.length === 7 ? k : KHUNG_GIO_MAC_DINH;
}
export function khungGioHienTai(): KhungGio {
  return KHUNG;
}
/** Kiem tra + chuan hoa khung gio nhap tu Cai dat (null = sai). */
export function chuanKhungGio(v: unknown): KhungGio | null {
  if (!Array.isArray(v) || v.length !== 7) return null;
  const out: KhungGio = [];
  for (const ngay of v) {
    if (!Array.isArray(ngay) || ngay.length > 4) return null;
    const ds: [number, number][] = [];
    for (const ca of ngay) {
      if (!Array.isArray(ca) || ca.length !== 2) return null;
      const a = Math.round(Number(ca[0]));
      const b = Math.round(Number(ca[1]));
      if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b > 1440 || b <= a) return null;
      ds.push([a, b]);
    }
    ds.sort((x, y) => x[0] - y[0]);
    for (let i = 1; i < ds.length; i++) if (ds[i][0] < ds[i - 1][1]) return null;
    out.push(ds);
  }
  return out.some((d) => d.length) ? out : null;
}

/** So gio lam viec trong [fromMs, toMs) (ms "gio VN ma hoa nhu UTC"). */
export function gioSlaBetween(fromMs: number, toMs: number): number {
  if (toMs <= fromMs) return 0;
  let tong = 0;
  for (let d = Math.floor(fromMs / DAY) * DAY; d < toMs; d += DAY) {
    for (const [a, b] of KHUNG[new Date(d).getUTCDay()]) {
      const s = Math.max(fromMs, d + a * 60_000);
      const e = Math.min(toMs, d + b * 60_000);
      if (e > s) tong += e - s;
    }
  }
  return tong / HOUR;
}

/** Thoi diem = fromMs cong them `gio` gio lam viec (han SLA). */
export function congGioSla(fromMs: number, gio: number): number {
  let con = gio * HOUR;
  if (con <= 0) return fromMs;
  for (let d = Math.floor(fromMs / DAY) * DAY; d < fromMs + 400 * DAY; d += DAY) {
    for (const [a, b] of KHUNG[new Date(d).getUTCDay()]) {
      const s = Math.max(fromMs, d + a * 60_000);
      const e = d + b * 60_000;
      if (e <= s) continue;
      if (e - s >= con) return s + con;
      con -= e - s;
    }
  }
  return fromMs + gio * HOUR;
}

/** Luat cu (truoc 12/2026): dong ho lien tuc tru Chu nhat. */
export function slaHoursBetween(fromMs: number, toMs: number): number {
  if (toMs <= fromMs) return (toMs - fromMs) / HOUR;
  return (toMs - fromMs - sundayOverlapMs(fromMs, toMs)) / HOUR;
}

// 30/11/2026 (v1.175) - GIO LAM VIEC cho toc do Ke toan duyet xac + canh bao thung xac cho KT 16h. Nguyen van: "bỏ chủ nhật và nửa ngày thứ 7".
// Dong ho lien tuc nhung tru: ca ngay Chu nhat + thu 7 tu 12:00 toi 24:00 (gio VN). Chi dung o 2 cho tren - SLA buoc van theo slaHoursBetween.
export function gioLamViecBetween(fromMs: number, toMs: number): number {
  if (toMs <= fromMs) return (toMs - fromMs) / HOUR;
  let tru = 0;
  for (let d = Math.floor(fromMs / DAY) * DAY; d < toMs; d += DAY) {
    const dow = new Date(d).getUTCDay();
    const s = dow === 0 ? d : dow === 6 ? d + 12 * HOUR : -1;
    if (s < 0) continue;
    tru += Math.max(0, Math.min(toMs, d + DAY) - Math.max(fromMs, s));
  }
  return (toMs - fromMs - tru) / HOUR;
}
export function gioLamViecSince(dateStr: string | null | undefined): number {
  if (!dateStr) return 0;
  const then = parseVn(dateStr);
  return Number.isNaN(then) ? 0 : gioLamViecBetween(then, nowVnMs());
}

/** Gio SLA (gio lam viec) tu dateStr toi bay gio. */
export function hoursSince(dateStr: string | null | undefined): number {
  if (!dateStr) return 0;
  const then = parseVn(dateStr);
  if (Number.isNaN(then)) return 0;
  return gioSlaBetween(then, nowVnMs());
}

export function isOverdue(dateStr: string | null | undefined): boolean {
  return hoursSince(dateStr) > NGAY_LV;
}

// Moc cat cho truy van SQL "qua han": chuoi gio VN "YYYY-MM-DD HH:MM:SS" - ban ghi co moc < chuoi nay thi da troi qua > `hours`
// gio lam viec. Lui dan tu "now" qua cac ca lam viec (SQLite khong tu lam duoc bang datetime()).
export function slaCutoffVn(hours = NGAY_LV): string {
  let con = hours * HOUR;
  const now = nowVnMs();
  let t = now;
  if (con > 0) {
    outer: for (let d = Math.floor(now / DAY) * DAY; d > now - 400 * DAY; d -= DAY) {
      const ca = KHUNG[new Date(d).getUTCDay()];
      for (let i = ca.length - 1; i >= 0; i--) {
        const st = d + ca[i][0] * 60_000;
        const e = Math.min(now, d + ca[i][1] * 60_000);
        if (e <= st) continue;
        if (e - st >= con) {
          t = e - con;
          break outer;
        }
        con -= e - st;
        t = st;
      }
    }
  }
  return new Date(t).toISOString().slice(0, 19).replace("T", " ");
}
