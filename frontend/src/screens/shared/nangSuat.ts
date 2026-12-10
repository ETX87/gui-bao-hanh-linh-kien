import { displayName } from "../../hooks/useUserNames";
import { buildXlsxStyled, colName, type XCell, type XSheet, type XStyle } from "../../lib/xlsxStyled";
import { C, S, excelDate, mienLabel, n0, n1, pct, st, thangLabel, tx, vnDt } from "./kpiThang";

// 10/12/2026 (v1.222) - BC KPIs thang, tab "Nang suat theo vai tro" (backend lib/nangSuatVaiTro.ts). Excel 3 sheet: Báo cáo · Chi tiết · Hướng dẫn.

export type VaiNs = "ketoan" | "kho" | "admin" | "nv" | "ktv" | "tra_xac";
export type LoaiKq = "duyet" | "tu_choi" | "khac";
export interface DongNs {
  v: VaiNs;
  l: string;
  t: string;
  k: LoaiKq;
  n: string;
  m: string | null;
  e: string;
  id: string;
  gd: string | null;
  tu: string | null;
  luc: string;
  gio: number | null;
  sla: number | null;
  kq: "dat" | "qua" | null;
  gt: 0 | 1;
}
export interface BaoCaoNs {
  thang: string;
  tu: string;
  den: string;
  tinh_luc: string;
  sla: Record<string, number>;
  buoc: Record<string, string>;
  danh_muc: { v: VaiNs; l: string; t: string; k: LoaiKq; gd: string | null }[];
  rows: DongNs[];
  pham_vi?: VaiNs[] | null; // v1.223: null = moi vai tro; mang = nguoi xem chi duoc xem cac vai tro nay
}

export const VAI_NS: VaiNs[] = ["ketoan", "kho", "admin", "nv", "ktv", "tra_xac"];
export const VAI_NS_LABEL: Record<VaiNs, string> = {
  ketoan: "Kế toán",
  kho: "Kho",
  admin: "Admin BH",
  nv: "NV sửa chữa",
  ktv: "KTV / CTV / Trạm",
  tra_xac: "Gom thùng trả xác",
};
export const VAI_NS_ICON: Record<VaiNs, string> = { ketoan: "💰", kho: "🏬", admin: "🛡", nv: "🔧", ktv: "🧑‍🔧", tra_xac: "♻️" };
export const LOAI_KQ_LABEL: Record<LoaiKq, string> = { duyet: "Duyệt / hoàn thành", tu_choi: "Từ chối / trả lại", khac: "Thao tác khác" };
export const DOI_TUONG_LABEL: Record<string, string> = { phieu_gui: "Thùng", phieu_sc: "Đơn", phieu_sc_ct: "Đơn vị LK", phieu_tra: "Phiếu trả", thung_xac: "Thùng xác" };

export interface TongNs {
  tong: number;
  doi_tuong: number;
  duyet: number;
  tu_choi: number;
  khac: number;
  dat: number;
  qua: number;
  qua_gt: number;
  qua_khong_gt: number;
  xet: number;
  ty_le: number | null;
  tb_gio: number | null;
}
export function tongNs(rows: DongNs[]): TongNs {
  let duyet = 0, tu_choi = 0, khac = 0, dat = 0, qua = 0, qua_gt = 0, sumGio = 0, nGio = 0;
  const dt = new Set<string>();
  for (const r of rows) {
    dt.add(`${r.e}|${r.id}`);
    if (r.k === "duyet") duyet++;
    else if (r.k === "tu_choi") tu_choi++;
    else khac++;
    if (r.kq === "dat") dat++;
    else if (r.kq === "qua") {
      qua++;
      if (r.gt) qua_gt++;
    }
    if (r.gio != null) {
      sumGio += r.gio;
      nGio++;
    }
  }
  const xet = dat + qua;
  return { tong: rows.length, doi_tuong: dt.size, duyet, tu_choi, khac, dat, qua, qua_gt, qua_khong_gt: qua - qua_gt, xet, ty_le: xet ? dat / xet : null, tb_gio: nGio ? Math.round((sumGio / nGio) * 10) / 10 : null };
}
export function nhom<K>(rows: DongNs[], key: (r: DongNs) => K): Map<K, DongNs[]> {
  const m = new Map<K, DongNs[]>();
  for (const r of rows) {
    const k = key(r);
    (m.get(k) ?? m.set(k, []).get(k)!).push(r);
  }
  return m;
}
/** Dong tong hop vai x luong x thao tac (theo thu tu danh muc). */
export interface DongTt { v: VaiNs; l: string; t: string; k: LoaiKq; gd: string | null; s: TongNs }
export function dongThaoTac(b: BaoCaoNs, rows = b.rows): DongTt[] {
  const g = nhom(rows, (r) => `${r.v}|${r.l}|${r.t}`);
  const out: DongTt[] = [];
  const thuTu = (k: string) => {
    const i = b.danh_muc.findIndex((d) => `${d.v}|${d.l}|${d.t}` === k);
    return i < 0 ? 999 : i;
  };
  for (const [k, ds] of [...g].sort((a, c) => VAI_NS.indexOf(a[1][0].v) - VAI_NS.indexOf(c[1][0].v) || thuTu(a[0]) - thuTu(c[0]))) {
    const r0 = ds[0];
    out.push({ v: r0.v, l: r0.l, t: r0.t, k: r0.k, gd: r0.gd, s: tongNs(ds) });
  }
  return out;
}
export interface DongNguoi { v: VaiNs; n: string; s: TongNs }
export function dongNguoi(rows: DongNs[]): DongNguoi[] {
  const g = nhom(rows, (r) => `${r.v}|${r.n}`);
  return [...g.values()]
    .map((ds) => ({ v: ds[0].v, n: ds[0].n, s: tongNs(ds) }))
    .sort((a, b) => VAI_NS.indexOf(a.v) - VAI_NS.indexOf(b.v) || b.s.tong - a.s.tong || displayName(a.n).localeCompare(displayName(b.n), "vi"));
}
export const kqLabel = (r: DongNs) => (r.kq === "dat" ? "Trong SLA" : r.kq === "qua" ? (r.gt ? "Quá hạn — có giải trình" : "Quá hạn — KHÔNG giải trình") : "Không xét SLA");

// ---------------- Excel ----------------
const VAI_FILL: Record<VaiNs, string> = { ketoan: "8240A8", kho: "14523E", admin: "0F5C8C", nv: "9C4F00", ktv: "515154", tra_xac: "1D8A3C" };
const VAI_NHAT: Record<VaiNs, string> = { ketoan: "F5EBFC", kho: "E2F2EA", admin: "E8F1FC", nv: "FFF1DC", ktv: "F2F2F2", tra_xac: "E2F6E7" };
export const kyTxt = (b: BaoCaoNs) =>
  `Tháng ${thangLabel(b.thang)} · nhật ký ${b.den === b.tinh_luc ? `từ đầu tháng đến lúc tính` : "cả tháng"} · tính lúc ${vnDt(b.tinh_luc)}`;

function header(b: BaoCaoNs, title: string, nc: number, merges: string[]): XCell[][] {
  merges.push(`A1:${colName(nc - 1)}1`, `A2:${colName(nc - 1)}2`, `A3:${colName(nc - 1)}3`);
  return [
    [{ v: title, s: S.title }],
    [{ v: kyTxt(b) + (b.pham_vi ? ` · Phạm vi: ${b.pham_vi.map((v) => VAI_NS_LABEL[v]).join(", ")}` : ""), s: S.meta }],
    [{ v: "Mỗi dòng nhật ký khớp danh mục thao tác = 1 lượt xử lý 1 đối tượng (thùng / đơn / đơn vị LK / phiếu trả / thùng xác). Tốc độ so với SLA của bước (giờ làm việc từ 12/2026). Xem sheet Hướng dẫn.", s: S.meta }],
    [],
  ];
}
const COT_TONG = ["Tổng thao tác", "Số đối tượng", "Duyệt / hoàn thành", "Từ chối / trả lại", "Thao tác khác", "Có xét SLA", "Trong SLA", "Quá hạn", "Tỷ lệ trong SLA", "Quá hạn có giải trình", "Quá hạn KHÔNG giải trình", "TB giờ / lượt"];
function oTong(s: TongNs, fill?: string, b = false): XCell[] {
  const x: XStyle = b ? { b: true } : {};
  return [
    n0(s.tong, fill, { b: true }),
    n0(s.doi_tuong, fill, x),
    n0(s.duyet, fill, { ...x, color: C.datTx }),
    n0(s.tu_choi, fill, { ...x, color: C.quaTx }),
    n0(s.khac, fill, x),
    n0(s.xet, fill, x),
    n0(s.dat, fill, { ...x, color: C.datTx }),
    n0(s.qua, fill, { ...x, color: C.quaTx }),
    pct(s.ty_le),
    n0(s.qua_gt, fill, x),
    n0(s.qua_khong_gt, s.qua_khong_gt ? C.quaFill : fill, { b: true, color: s.qua_khong_gt ? C.quaTx : undefined }),
    n1(s.tb_gio, fill, x),
  ];
}

function sheetBaoCao(b: BaoCaoNs): XSheet {
  const merges: string[] = [];
  const NC = 3 + COT_TONG.length;
  const out = header(b, `BÁO CÁO NĂNG SUẤT XỬ LÝ THEO VAI TRÒ — THÁNG ${thangLabel(b.thang)}`, NC, merges);
  const heights: Record<number, number> = { 0: 26 };
  const sec = (t: string) => {
    merges.push(`A${out.length + 1}:${colName(NC - 1)}${out.length + 1}`);
    heights[out.length] = 20;
    out.push([{ v: t, s: S.sec }, ...Array(NC - 1).fill({ v: "", s: S.sec })]);
  };
  const th = (cols: string[]) => {
    heights[out.length] = 44;
    out.push(cols.map((v) => ({ v, s: S.th })));
  };

  sec("1. TỔNG HỢP THEO VAI TRÒ");
  th(["Vai trò", "", "", ...COT_TONG]);
  merges.push(`A${out.length}:C${out.length}`);
  const theoVai = nhom(b.rows, (r) => r.v);
  for (const v of VAI_NS) {
    const ds = theoVai.get(v);
    if (!ds) continue;
    merges.push(`A${out.length + 1}:C${out.length + 1}`);
    out.push([tx(VAI_NS_LABEL[v], VAI_NHAT[v], { b: true, color: VAI_FILL[v] }), tx("", VAI_NHAT[v]), tx("", VAI_NHAT[v]), ...oTong(tongNs(ds), VAI_NHAT[v])]);
  }
  merges.push(`A${out.length + 1}:C${out.length + 1}`);
  out.push([tx("TỔNG", C.tong, { b: true }), tx("", C.tong), tx("", C.tong), ...oTong(tongNs(b.rows), C.tong, true)]);
  out.push([]);

  sec("2. THEO VAI TRÒ × LUỒNG × THAO TÁC");
  th(["Vai trò", "Luồng", "Thao tác", ...COT_TONG]);
  for (const d of dongThaoTac(b)) out.push([tx(VAI_NS_LABEL[d.v], VAI_NHAT[d.v], { b: true, color: VAI_FILL[d.v] }), tx(d.l), tx(d.t, undefined, { color: d.k === "tu_choi" ? C.quaTx : undefined }), ...oTong(d.s)]);
  out.push([]);

  sec("3. THEO VAI TRÒ × NGƯỜI XỬ LÝ");
  th(["Vai trò", "Người xử lý", "Email", ...COT_TONG]);
  for (const d of dongNguoi(b.rows)) out.push([tx(VAI_NS_LABEL[d.v], VAI_NHAT[d.v], { b: true, color: VAI_FILL[d.v] }), tx(displayName(d.n), undefined, { b: true }), tx(d.n, undefined, { color: C.xam }), ...oTong(d.s)]);

  return { name: "Báo cáo", rows: out, merges, heights, widths: [20, 22, 34, ...COT_TONG.map(() => 12)], freeze: { row: 4, col: 3 }, tabColor: C.head, gridlines: false, print: { landscape: true, fitWidth: true } };
}

const COT_CT: { label: string; w: number; get: (r: DongNs, b: BaoCaoNs) => XCell }[] = [
  { label: "Lúc thao tác", w: 16, get: (r) => ({ v: excelDate(r.luc), s: { fmt: "dd/mm/yyyy hh:mm", h: "center" } }) },
  { label: "Vai trò", w: 16, get: (r) => ({ v: VAI_NS_LABEL[r.v], s: { b: true, color: VAI_FILL[r.v], fill: VAI_NHAT[r.v] } }) },
  { label: "Luồng", w: 16, get: (r) => r.l },
  { label: "Thao tác", w: 30, get: (r) => ({ v: r.t, s: r.k === "tu_choi" ? { color: C.quaTx } : {} }) },
  { label: "Loại", w: 16, get: (r) => LOAI_KQ_LABEL[r.k] },
  { label: "Người xử lý", w: 22, get: (r) => displayName(r.n) },
  { label: "Email", w: 26, get: (r) => r.n },
  { label: "Miền", w: 10, get: (r) => mienLabel(r.m) },
  { label: "Đối tượng", w: 11, get: (r) => DOI_TUONG_LABEL[r.e] ?? r.e },
  { label: "Mã", w: 18, get: (r) => ({ v: r.id, s: { b: true } }) },
  { label: "Bước tính SLA", w: 34, get: (r, b) => (r.gd ? (b.buoc[r.gd] ?? r.gd) : "") },
  { label: "Vào bước lúc", w: 16, get: (r) => ({ v: excelDate(r.tu), s: { fmt: "dd/mm/yyyy hh:mm", h: "center" } }) },
  { label: "Giờ đã dùng", w: 10, get: (r) => ({ v: r.gio, s: { fmt: "0.0", h: "right" } }) },
  { label: "SLA (giờ)", w: 9, get: (r) => ({ v: r.sla, s: { fmt: "0.0", h: "right" } }) },
  {
    label: "Kết quả SLA",
    w: 24,
    get: (r) => ({ v: kqLabel(r), s: r.kq === "dat" ? { color: C.datTx, fill: C.datFill, b: true } : r.kq === "qua" ? { color: C.quaTx, fill: r.gt ? C.choFill : C.quaFill, b: true } : { color: C.xam } }),
  },
];
function sheetChiTiet(b: BaoCaoNs): XSheet {
  const NC = COT_CT.length;
  const merges = [`A1:${colName(NC - 1)}1`];
  const out: XCell[][] = [[{ v: `CHI TIẾT TỪNG LƯỢT XỬ LÝ — ${kyTxt(b)} · ${b.rows.length.toLocaleString("vi-VN")} dòng`, s: st(S.title, { sz: 12 }) }], COT_CT.map((c) => ({ v: c.label, s: S.th }))];
  b.rows.forEach((r, i) => {
    const bs: XStyle = { border: "thin", borderColor: "D0D7D3", v: "center", fill: i % 2 ? "EEF5F1" : undefined };
    out.push(
      COT_CT.map((c) => {
        const v = c.get(r, b);
        if (v != null && typeof v === "object") return { v: v.v, s: { ...bs, ...(v.s ?? {}) } };
        return { v, s: bs };
      }),
    );
  });
  return { name: "Chi tiết", rows: out, merges, widths: COT_CT.map((c) => c.w), heights: { 0: 22, 1: 32 }, freeze: { row: 2, col: 1 }, autoFilter: `A2:${colName(NC - 1)}${Math.max(2, b.rows.length + 2)}`, tabColor: "0F5C8C", gridlines: false, print: { landscape: true, titleRows: [2, 2] } };
}

function sheetHuongDan(b: BaoCaoNs): XSheet {
  const merges: string[] = ["A1:F1"];
  const out: XCell[][] = [[{ v: "HƯỚNG DẪN ĐỌC BÁO CÁO NĂNG SUẤT THEO VAI TRÒ", s: S.title }], []];
  const heights: Record<number, number> = { 0: 26 };
  const sec = (t: string) => {
    merges.push(`A${out.length + 1}:F${out.length + 1}`);
    out.push([{ v: t, s: S.sec }, ...Array(5).fill({ v: "", s: S.sec })]);
  };
  const para = (k: string, v: string) => {
    merges.push(`B${out.length + 1}:F${out.length + 1}`);
    out.push([{ v: k, s: S.bodyB }, { v, s: S.body }]);
    const n = Math.ceil(v.length / 120);
    if (n > 1) heights[out.length - 1] = 13.5 * n + 3;
  };
  sec("1. DỮ LIỆU LẤY Ở ĐÂU");
  para("Nguồn", "Nhật ký thao tác của app (lịch sử từng thùng / đơn / đơn vị linh kiện / phiếu trả) và nhật ký thùng trả xác, các dòng có thời gian trong tháng báo cáo. Tháng đang chạy tính đến đúng lúc mở / tải báo cáo. Báo cáo tính trực tiếp mỗi lần mở, không lưu bản chốt.");
  para("1 lượt xử lý", "Mỗi dòng nhật ký khớp DANH MỤC THAO TÁC (mục 4) = 1 lượt xử lý 1 đối tượng. Thao tác hàng loạt (VD duyệt nhiều phiếu) đếm theo từng phiếu. Dòng ghi chú, đổi miền, sửa thông tin, hệ thống tự chạy… không đếm.");
  para("Số đối tượng", "Số thùng / đơn / phiếu khác nhau đã được xử lý (1 phiếu bị từ chối rồi duyệt lại = 2 lượt, 1 đối tượng).");
  para("Vai trò & người", "Vai trò theo thao tác (VD \"Tiếp nhận thùng\" là việc của Kho, kể cả khi Admin BH bấm nhận hộ); người = người bấm thao tác.");
  out.push([]);
  sec("2. CÁCH TÍNH TỐC ĐỘ (SLA)");
  para("Giờ đã dùng", "Từ lúc đối tượng VÀO bước (dòng nhật ký gần nhất chuyển sang trạng thái đó; không có thì lúc tạo) tới lúc bấm thao tác. Từ 12/2026 chỉ đếm giờ làm việc (khung giờ ở Cài đặt › SLA từng bước), so với SLA của bước; trước 12/2026: 24 giờ đếm liên tục, bỏ Chủ nhật. Thùng trả xác chờ Kế toán: 16 giờ làm việc.");
  para("Trong SLA", "Giờ đã dùng ≤ SLA của bước. Tỷ lệ trong SLA = Trong SLA / (Trong SLA + Quá hạn). Thao tác không gắn bước (Thao tác khác, tạo phiếu…) = Không xét SLA, không vào tỷ lệ.");
  para("Giải trình", "Quá hạn có giải trình = cùng đối tượng + cùng bước có giải trình (chọn lý do chậm khi thao tác, hoặc nút Giải trình) từ lúc vào bước. Không có = Quá hạn KHÔNG giải trình — con số cần nhắc nhở.");
  para("Lưu ý", "Thời gian tạm dừng chờ hàng (thiếu linh kiện) và gia hạn do giải trình ngoại cảnh KHÔNG trừ ra ở báo cáo này — các trường hợp đó thường đã có giải trình nên nằm ở cột \"có giải trình\".");
  out.push([]);
  sec("3. MÀU SẮC");
  const mau = (fill: string, color: string, label: string, y: string) => {
    merges.push(`B${out.length + 1}:F${out.length + 1}`);
    out.push([{ v: label, s: st(S.tdC, { fill, color, b: true }) }, { v: y, s: S.body }]);
  };
  mau(C.datFill, C.datTx, "Xanh lá", "Trong SLA; tỷ lệ ≥ 95%");
  mau(C.choFill, C.choTx, "Cam", "Tỷ lệ 85–95%; quá hạn có giải trình");
  mau(C.quaFill, C.quaTx, "Đỏ", "Tỷ lệ < 85%; quá hạn KHÔNG giải trình; thao tác từ chối / trả lại");
  out.push([]);
  sec("4. DANH MỤC THAO TÁC ĐƯỢC ĐẾM");
  out.push(["Vai trò", "Luồng", "Thao tác", "Loại", "Bước tính SLA", "SLA (giờ)"].map((v) => ({ v, s: S.th })));
  for (const d of b.danh_muc) {
    out.push([
      tx(VAI_NS_LABEL[d.v], VAI_NHAT[d.v], { b: true, color: VAI_FILL[d.v] }),
      tx(d.l),
      tx(d.t),
      tx(LOAI_KQ_LABEL[d.k]),
      tx(d.gd ? (b.buoc[d.gd] ?? d.gd) : "— (không xét SLA)", undefined, { color: d.gd ? undefined : C.xam }),
      n1(d.gd ? (b.sla[d.gd] ?? null) : null),
    ]);
  }
  return { name: "Hướng dẫn", rows: out, merges, widths: [20, 26, 36, 20, 42, 10], heights, tabColor: "86868B", gridlines: false, print: { fitWidth: true } };
}

export async function taiExcelNangSuat(b: BaoCaoNs): Promise<Blob> {
  return buildXlsxStyled([sheetBaoCao(b), sheetChiTiet(b), sheetHuongDan(b)]);
}
