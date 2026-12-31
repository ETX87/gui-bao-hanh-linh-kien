// TDH-007 · 3TNV-2601268 - Doi chieu cong no linh kien doi tac: ham tinh THUAN (khong doc DB, khong goi mang, khong tu lay gio).
// BRD ban 7 (thiet-ke/doi-chieu-cong-no-doi-tac.html). Moi noi can tinh lech deu goi doiSoat(), khong tinh lai o cho khac.
//   Lech chua ro = Ton 3T + Xac tra sau ngay so lieu + Xac treo - So doi tac bao. Bang 0 la khop.
// Ngay la "YYYY-MM-DD", ky la "YYYY-MM" (thang chay doi chieu; ky 2027-01 lay so den 31/12/2026).

export const TREO_LOAI = ["chua_toi_doi_tac", "doi_tac_chua_tru", "dang_tim", "ba_t_chua_tru", "hang_dang_ve", "cho_dieu_chinh"] as const;
export type TreoLoai = (typeof TREO_LOAI)[number];
export const TREO_TOI_DA_KY = 2; // chot 26/12/2026: sang ky thu 3 phai ket luan
const TON_CU_NGAY = 3;

export interface SoMa { maHang: string; soLuong: number }
export interface Xac { khoa: string; maHang: string; soLuong: number; maCa?: string | null; thung?: string | null }
/** Xac da duyet tra thanh cong, ngayTra = ngay tra tren thung. */
export interface XacDaTra extends Xac { ngayTra: string }
/** Xac chua tra xong: KHONG vao cong thuc, chi dung de goi y ly do. daDuyet = thung Ke toan da duyet, chua duyet tra thanh cong. */
export interface XacChuaTra extends Xac { daDuyet: boolean }
/** Xac luu kho / tieu huy / that lac / khong co xac: cot rieng, khong vao cong thuc. */
export interface XacKhac extends Xac { ketQua: string }

export interface Treo {
  id: string; khoaXac: string; maHang: string; loai: TreoLoai; dau: 1 | -1; soLuong: number; kyTu: string;
}
/** Bang chung ben con thieu (ben) da ghi so cho 1 xac treo vao ngay nao. Khong suy tu con so tong. */
export interface BangChungDong { khoaXac: string; ben: "3t" | "doi_tac"; ngay: string; lyDo: string }

export interface DauVaoDoiSoat {
  doiTac: string;
  ky: string;
  homNay: string;
  /** Moi dong kho x ma (tu cong moi kho). null = khong lay duoc ton. */
  ton: SoMa[] | null;
  ngayTon: string | null;
  /** null = doi tac chua gui so. KHONG duoc dien so 3T thay. */
  soDoiTac: SoMa[] | null;
  ngayDoiTac: string | null;
  xacDaTra: XacDaTra[];
  xacChuaTra: XacChuaTra[];
  xacKhac: XacKhac[];
  treo: Treo[];
  bangChung: BangChungDong[];
}

export interface DeXuatTreo { loai: TreoLoai; canSoLuong: number; ungVien: Xac[] }
export interface DongDoiSoat {
  maHang: string;
  soDoiTac: number | null;
  ton3T: number;
  /** Ton 3T - So doi tac (so am = doi tac ghi nhieu hon). */
  chenhLech: number | null;
  xacTraSau: number;
  xacTreo: number;
  lechChuaRo: number | null;
  xacKhac: number;
  canKiem: string | null;
  lyDo: string;
  deXuatTreo: DeXuatTreo[];
}
export interface TongDoiSoat { soMa: number; soDoiTac: number | null; ton3T: number; xacTraSau: number; xacTreo: number; lechChuaRo: number | null; xacKhac: number; soMaLech: number; soTreo: number }
export type KetQua = "khop" | "co_lech" | "chua_co_so" | "loi_du_lieu";
export interface KetQuaDoiSoat {
  ketQua: KetQua;
  dong: DongDoiSoat[];
  tong: TongDoiSoat;
  /** Xac treo duoc dong trong lan chay nay (dong truoc, tinh lech sau). */
  dongTreo: { id: string; lyDo: string }[];
  /** Xac treo da sang ky thu 3: phai ket luan truoc khi chot. */
  treoQuaHan: string[];
  canhBao: string[];
  loi: string[];
}

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100 || 0; // || 0: bo -0
const dm = (ngay: string) => `${ngay.slice(8, 10)}/${ngay.slice(5, 7)}`;
const cong = (ds: { soLuong: number }[]) => r2(ds.reduce((t, x) => t + x.soLuong, 0));

export const chuanMaHang = (ma: string) => ma.trim().toUpperCase();
/** Doi tac cua ma hang = phan truoc dau "-" dau tien (BH002-034-C -> BH002). null = ma khong nhan ra. */
export function doiTacCuaMa(ma: string): string | null {
  return chuanMaHang(ma).match(/^([A-Z]+\d+)-\S/)?.[1] ?? null;
}

// ---- Lich ----
export interface Lich { ngayGui: number; ngayHanSo: number; ngayChot: number; ngayEo: number; doiChuNhat: boolean }
/** Ngay trong thang cua ky; thang khong co ngay do -> ngay cuoi thang; trung Chu nhat -> thu Hai (co the sang thang sau). */
export function ngayTrongKy(ky: string, ngay: number, doiChuNhat: boolean): string {
  const [nam, thang] = ky.split("-").map(Number);
  const cuoiThang = new Date(Date.UTC(nam, thang, 0)).getUTCDate();
  const d = new Date(Date.UTC(nam, thang - 1, Math.min(ngay, cuoiThang)));
  if (doiChuNhat && d.getUTCDay() === 0) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
/** Ngay so lieu mac dinh xin doi tac: ngay cuoi thang truoc cua ky. */
export function ngayCuoiThangTruoc(ky: string): string {
  const [nam, thang] = ky.split("-").map(Number);
  return new Date(Date.UTC(nam, thang - 1, 0)).toISOString().slice(0, 10);
}
export function lichCuaKy(ky: string, l: Lich) {
  const n = (ngay: number) => ngayTrongKy(ky, ngay, l.doiChuNhat);
  return { ngayGui: n(l.ngayGui), hanSo: n(l.ngayHanSo), hanChot: n(l.ngayChot), hanEo: n(l.ngayEo) };
}

// ---- Xac treo ----
/** Treo toi ky nay la ky thu may (ky bat dau treo = 1). */
export function soKyTreo(kyTu: string, ky: string): number {
  const so = (k: string) => Number(k.slice(0, 4)) * 12 + Number(k.slice(5, 7));
  return so(ky) - so(kyTu) + 1;
}

/** Dong truoc, tinh lech sau: chi dong khi ben con thieu da ghi so khong muon hon ngay so lieu cua ben do. Chua co so doi tac thi chua dong gi. */
function xetDongTreo(v: DauVaoDoiSoat) {
  const bc = new Map(v.bangChung.map((b) => [b.khoaXac, b]));
  const con: Treo[] = [];
  const dong: { treo: Treo; lyDo: string }[] = [];
  for (const t of v.treo) {
    const b = bc.get(t.khoaXac);
    const moc = b?.ben === "3t" ? v.ngayTon : v.ngayDoiTac;
    if (b && v.soDoiTac && moc && b.ngay <= moc) dong.push({ treo: t, lyDo: b.lyDo });
    else con.push(t);
  }
  return { con, dong };
}

// ---- Doi soat ----
function kiemTraDauVao(v: DauVaoDoiSoat): string[] {
  const loi: string[] = [];
  if (!v.ton || !v.ngayTon) loi.push("Không lấy được tồn 3T");
  for (const t of v.ton ?? []) if (!Number.isFinite(t.soLuong)) loi.push(`Tồn 3T của ${t.maHang} không phải số`);
  if (v.soDoiTac) {
    if (!v.ngayDoiTac) loi.push("Thiếu ngày số liệu của đối tác");
    if (!v.soDoiTac.length) loi.push("Số đối tác không có dòng nào");
    const daCo = new Set<string>();
    for (const s of v.soDoiTac) {
      const ma = chuanMaHang(s.maHang);
      const dt = doiTacCuaMa(ma);
      if (!dt) loi.push(`Mã không nhận ra: ${s.maHang || "(trống)"}`);
      else if (dt !== v.doiTac) loi.push(`Mã của đối tác khác: ${ma}`);
      if (daCo.has(ma)) loi.push(`Trùng mã: ${ma}`);
      daCo.add(ma);
      if (!Number.isFinite(s.soLuong) || s.soLuong < 0) loi.push(`Số lượng trống hoặc âm: ${ma}`);
    }
  }
  return loi;
}

export function doiSoat(v: DauVaoDoiSoat): KetQuaDoiSoat {
  const loi = kiemTraDauVao(v);
  const canhBao: string[] = [];
  const rong: TongDoiSoat = { soMa: 0, soDoiTac: null, ton3T: 0, xacTraSau: 0, xacTreo: 0, lechChuaRo: null, xacKhac: 0, soMaLech: 0, soTreo: 0 };
  if (loi.length || !v.ton || !v.ngayTon) return { ketQua: "loi_du_lieu", dong: [], tong: rong, dongTreo: [], treoQuaHan: [], canhBao, loi };

  const ngayTon = v.ngayTon;
  const coSo = v.soDoiTac !== null;
  // Chua co so: tam lay ngay cuoi thang truoc (ngay da hen trong email xin so) de van hien duoc xac tra sau.
  const ngayDT = coSo ? v.ngayDoiTac! : ngayCuoiThangTruoc(v.ky);
  const cuaMinh = <T extends { maHang: string }>(ds: T[]) => ds.map((x) => ({ ...x, maHang: chuanMaHang(x.maHang) })).filter((x) => doiTacCuaMa(x.maHang) === v.doiTac);

  const tuoiTon = Math.round((Date.parse(v.homNay) - Date.parse(ngayTon)) / 86400000);
  if (tuoiTon > TON_CU_NGAY) canhBao.push(`Tồn 3T đã cũ ${tuoiTon} ngày (đến ${dm(ngayTon)})`);
  if (coSo && ngayDT !== ngayTon) canhBao.push(`Tồn 3T đến ${dm(ngayTon)}, số đối tác đến ${dm(ngayDT)}: khác ngày`);

  const { con: treoCon, dong: treoDong } = xetDongTreo({ ...v, treo: cuaMinh(v.treo) });

  // Moi xac chi nam 1 cho: da treo (ke ca vua dong o lan nay) thi khong tinh o "tra sau ngay so lieu".
  const khoaTreo = new Set([...treoCon, ...treoDong.map((d) => d.treo)].map((t) => t.khoaXac));
  const daTra = cuaMinh(v.xacDaTra).filter((x) => !khoaTreo.has(x.khoa));
  const chuaTra = cuaMinh(v.xacChuaTra).filter((x) => !khoaTreo.has(x.khoa));
  const khac = cuaMinh(v.xacKhac);
  /** +1: 3T da tru, so doi tac chua kip tru; -1: so doi tac moi hon ton 3T; 0: ngoai khoang giua hai ngay. */
  const dauTraSau = (ngay: string) => (ngay > ngayDT && ngay <= ngayTon ? 1 : ngay > ngayTon && ngay <= ngayDT ? -1 : 0);

  const ton = cuaMinh(v.ton);
  const soDT = coSo ? cuaMinh(v.soDoiTac!) : [];
  const dsMa = [...new Set([...ton, ...soDT, ...treoCon, ...treoDong.map((d) => d.treo), ...daTra.filter((x) => dauTraSau(x.ngayTra) !== 0)].map((x) => x.maHang))].sort();

  const chuaDong = new Set<string>(); // "cho dieu chinh so" chi dong khi vua co xac nhan vua khop so; chua khop thi giu treo nhung khong tinh vao cot Treo
  const dong = dsMa.map((ma): DongDoiSoat => {
    const cua = <T extends { maHang: string }>(ds: T[]) => ds.filter((x) => x.maHang === ma);
    const ton3T = cong(cua(ton));
    const soDoiTac = coSo ? cong(cua(soDT)) : null;
    const traSau = cua(daTra).filter((x) => dauTraSau(x.ngayTra) !== 0);
    const xacTraSau = r2(traSau.reduce((t, x) => t + dauTraSau(x.ngayTra) * x.soLuong, 0));
    const treoMa = cua(treoCon);
    const xacTreo = r2(treoMa.reduce((t, x) => t + x.dau * x.soLuong, 0));
    const khacMa = cua(khac);
    const xacKhac = cong(khacMa);
    const chenhLech = soDoiTac === null ? null : r2(ton3T - soDoiTac);
    const lech = soDoiTac === null ? null : r2(ton3T + xacTraSau + xacTreo - soDoiTac);

    // Mau thuan giua so va bang chung: hoi Ke toan, khong tu dong / tu chon ho.
    let canKiem: string | null = null;
    const choDieuChinh = lech ? treoDong.filter((d) => d.treo.maHang === ma && d.treo.loai === "cho_dieu_chinh") : [];
    for (const d of choDieuChinh) chuaDong.add(d.treo.id);
    const vuaDong = r2(treoDong.filter((d) => d.treo.maHang === ma).reduce((t, d) => t + d.treo.dau * d.treo.soLuong, 0));
    const trongKhoang = (n: number, moc: number) => n !== 0 && moc !== 0 && Math.sign(n) === Math.sign(moc) && Math.abs(n) <= Math.abs(moc);
    if (lech !== null && trongKhoang(lech, xacTreo)) canKiem = "Số cho thấy xác treo có thể đã xong nhưng chưa có bằng chứng. Xác nào đã xong?";
    else if (choDieuChinh.length) canKiem = "Đã báo điều chỉnh sổ nhưng số hai bên chưa khớp, chưa đóng treo.";
    else if (lech !== null && trongKhoang(-lech, vuaDong)) canKiem = "Xác treo vừa đóng theo bằng chứng nhưng số hai bên chưa khớp. Kiểm lại hoặc là lệch mới.";

    const phan: string[] = [];
    if (traSau.length) phan.push(xacTraSau < 0 ? `${cong(traSau)} xác trả sau ngày tồn 3T ${dm(ngayTon)}` : `${cong(traSau)} xác trả sau ${dm(ngayDT)}`);
    if (treoMa.length) phan.push(`${cong(treoMa)} xác treo`);
    const deXuatTreo: DeXuatTreo[] = [];
    if (lech !== null && lech < 0) {
      const theoKq = new Map<string, number>();
      for (const x of khacMa) theoKq.set(x.ketQua, r2((theoKq.get(x.ketQua) ?? 0) + x.soLuong));
      for (const [kq, sl] of theoKq) phan.push(`${sl} xác ${kq}, có thể đã trừ tồn`);
      const chua = cua(chuaTra);
      if (chua.length) {
        const thung = [...new Set(chua.map((x) => x.thung).filter(Boolean))];
        phan.push(`AMIS trừ trước khi trả xong: còn ${cong(chua)} xác chưa trả${thung.length ? ` (${thung.join(", ")})` : ""}`);
        deXuatTreo.push({ loai: "chua_toi_doi_tac", canSoLuong: -lech, ungVien: chua });
      }
      const daNhan = cua(daTra).filter((x) => x.ngayTra <= ngayDT);
      if (daNhan.length) deXuatTreo.push({ loai: "doi_tac_chua_tru", canSoLuong: -lech, ungVien: daNhan });
      if (!khacMa.length && !chua.length) phan.push("Đối tác chưa trừ xác đã nhận, hoặc hàng đang về chưa nhập kho");
    } else if (lech !== null && lech > 0) {
      const ungVien = [...cua(chuaTra).filter((x) => x.daDuyet), ...cua(daTra).filter((x) => dauTraSau(x.ngayTra) === 0)];
      if (ungVien.length) deXuatTreo.push({ loai: "ba_t_chua_tru", canSoLuong: lech, ungVien });
      phan.push("Đã trả xác nhưng AMIS chưa trừ, hàng nhập kho sau ngày số liệu, hoặc đối tác giao hàng chưa ghi");
    }
    const dau = lech === null ? "Chưa có số đối tác" : lech === 0 ? "Khớp" : "";
    return { maHang: ma, soDoiTac, ton3T, chenhLech, xacTraSau, xacTreo, lechChuaRo: lech, xacKhac, canKiem, lyDo: [dau, ...phan].filter(Boolean).join(" · "), deXuatTreo };
  });

  const tongCot = (k: "ton3T" | "xacTraSau" | "xacTreo" | "xacKhac") => r2(dong.reduce((t, d) => t + d[k], 0));
  const soMaLech = dong.filter((d) => d.lechChuaRo).length; // lech tung ma, khong bu tru giua cac ma
  const tong: TongDoiSoat = {
    soMa: dong.length,
    soDoiTac: coSo ? r2(dong.reduce((t, d) => t + d.soDoiTac!, 0)) : null,
    ton3T: tongCot("ton3T"), xacTraSau: tongCot("xacTraSau"), xacTreo: tongCot("xacTreo"),
    lechChuaRo: coSo ? r2(dong.reduce((t, d) => t + d.lechChuaRo!, 0)) : null,
    xacKhac: tongCot("xacKhac"), soMaLech, soTreo: treoCon.length + chuaDong.size,
  };
  return {
    ketQua: !coSo ? "chua_co_so" : soMaLech ? "co_lech" : "khop",
    dong, tong, dongTreo: treoDong.filter((d) => !chuaDong.has(d.treo.id)).map((d) => ({ id: d.treo.id, lyDo: d.lyDo })), treoQuaHan: [...treoCon, ...treoDong.map((d) => d.treo).filter((t) => chuaDong.has(t.id))].filter((t) => soKyTreo(t.kyTu, v.ky) > TREO_TOI_DA_KY).map((t) => t.id),
    canhBao, loi,
  };
}
