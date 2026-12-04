import { canhGio, khungGio, NGAY_LV, slaGio } from "./buoc";
// Tien ich dinh dang dung chung - badge SLA theo buoc (v1.200: gio lam viec; xanh trong han, vang 2h cuoi, do qua SLA).
//
// MUI GIO (sua 08/09/2026, Phat hien 1 vong ra soat UX): moi cot thoi gian trong D1 duoc backend ghi
// bang nowVN() = gio VN dang "YYYY-MM-DD HH:MM:SS" KHONG co hau to Z. Ban cu o day them "Z" (ep parse
// nhu UTC) roi so voi Date.now() (UTC that) => lech dung -7h o MOI badge SLA: don vua thao tac hien
// so AM ("-7h"), don qua han that 40h hien "33h" mau nhe, va cong SLA frontend/backend bat dong trong
// khung 24-31h (form be tac). Sua: ep parse chuoi nhu UTC (giu "Z") NHUNG cong 7h vao "now" - KHOP
// dung backend/src/lib/sla.ts (Worker local = UTC nen ben do khong can ep, o trinh duyet phai ep de
// khong phu thuoc mui gio may nguoi dung).
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

// Chuyen chuoi "YYYY-MM-DD HH:MM:SS[.sss][Z]" (gio VN) thanh mot instant epoch on dinh, doc lap mui
// gio trinh duyet: bo mọi hau to Z roi re-add "Z" (ep hieu cac chu so nhu gio UTC).
function parseVnWallClock(iso: string): number {
  return new Date(iso.replace(" ", "T").replace(/Z$/i, "") + "Z").getTime();
}

// QUY TAC (v1.200, tu 12/2026 - "SLA từ tháng 12 sửa lại theo từng mốc. tính theo giờ làm việc (8h làm việc - cảnh báo 2h cuối)"):
// gio SLA = GIO LAM VIEC - chi dem thoi gian trong khung gio hanh chinh (lib/buoc.ts khungGio, tai tu GET /api/buoc; mac dinh T2-T6
// 08:00-12:00 + 13:00-17:00, T7 08:00-12:00, CN nghi). Thuat toan GIONG HET backend/src/lib/sla.ts gioSlaBetween - sua 1 ben phai sua 2.
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
export function gioSlaBetween(fromMs: number, toMs: number): number {
  if (toMs <= fromMs) return 0;
  const k = khungGio();
  let tong = 0;
  for (let d = Math.floor(fromMs / DAY) * DAY; d < toMs; d += DAY) {
    for (const [a, b] of k[new Date(d).getUTCDay()]) {
      const st = Math.max(fromMs, d + a * 60_000);
      const e = Math.min(toMs, d + b * 60_000);
      if (e > st) tong += e - st;
    }
  }
  return tong / HOUR;
}

export function hoursSince(iso: string | null | undefined): number {
  if (!iso) return 0;
  const then = parseVnWallClock(iso);
  if (Number.isNaN(then)) return 0;
  return gioSlaBetween(then, Date.now() + VN_OFFSET_MS);
}

// SLA RIENG tung buoc (lib/buoc.ts). Khong truyen gd -> 1 ngay lam viec.
export function isOverdue(iso: string | null | undefined, gd?: string | null): boolean {
  return hoursSince(iso) > slaGio(gd);
}

// v1.200: 3 muc - ok (xanh) / warn = SAP HET HAN (qua moc canh bao, mac dinh 2h cuoi; vang) / critical = QUA SLA (do).
export type SlaLevel = "ok" | "warn" | "critical";

export function slaLevel(iso: string | null | undefined, gd?: string | null): SlaLevel {
  const h = hoursSince(iso);
  if (h > slaGio(gd)) return "critical";
  if (h > canhGio(gd)) return "warn";
  return "ok";
}

export function fmtHours(iso: string | null | undefined): string {
  const h = Math.floor(hoursSince(iso));
  return `${h}h`;
}

// Thoi gian ton de doc ("5 giờ", "2 ngày LV 3 giờ") - gio lam viec, 1 ngay = NGAY_LV gio (v1.200).
export function fmtTon(iso: string | null | undefined): string {
  const h = Math.max(0, Math.floor(hoursSince(iso)));
  if (h < 1) return "dưới 1 giờ";
  if (h < NGAY_LV) return `${h} giờ`;
  const d = Math.floor(h / NGAY_LV);
  const r = h % NGAY_LV;
  return r ? `${d} ngày LV ${r} giờ` : `${d} ngày LV`;
}

export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(parseVnWallClock(iso));
  if (Number.isNaN(d.getTime())) return iso;
  // timeZone:"UTC" - hien nguyen cac chu so gio VN da luu, khong bi trinh duyet quy doi +7h nua
  // (may nguoi dung o VN truoc day thay moi moc thoi gian lech +7h).
  return d.toLocaleString("vi-VN", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function fmtDateOnly(iso: string | null | undefined): string {
  if (!iso) return "—";
  return iso.slice(0, 10).split("-").reverse().join("/");
}

// Doc anh -> base64 data URL (KHONG dung R2 - quyet dinh da chot cho he nay, xem CLAUDE.md).
// 08/11/2026: co gioi han thoi gian (mac dinh 20s) - FileReader tren iOS co the khong goi onload/onerror
// (anh iCloud chua tai ve may...) -> promise treo, nut "Thêm vào phiếu" ket o trang thai dang gui.
// Khong nhan tham so thoi gian: noi goi dung `.map(fileToDataUrl)` (tham so 2 = chi so mang).
const DOC_ANH_TOI_DA_MS = 20000;
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    const timer = setTimeout(() => {
      try { reader.abort(); } catch { /* bo qua */ }
      reject(new Error("Đọc ảnh quá lâu — bỏ ảnh đó rồi chụp/chọn lại."));
    }, DOC_ANH_TOI_DA_MS);
    reader.onload = () => {
      clearTimeout(timer);
      if (typeof reader.result === "string" && reader.result) resolve(reader.result);
      else reject(new Error("Không đọc được ảnh — bỏ ảnh đó rồi chụp/chọn lại."));
    };
    reader.onerror = () => {
      clearTimeout(timer);
      reject(new Error("Không đọc được ảnh — bỏ ảnh đó rồi chụp/chọn lại."));
    };
    reader.readAsDataURL(file);
  });
}
