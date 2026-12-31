// TDH-007 - phep thu ham doi soat (so lay tu BRD ban 7) + rang buoc bang 0052. Chay: npm test --workspace backend
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { doiSoat, doiTacCuaMa, lichCuaKy, ngayTrongKy, soKyTreo, type DauVaoDoiSoat, type Treo } from "../src/lib/doiChieu.ts";

const goc = (them: Partial<DauVaoDoiSoat>): DauVaoDoiSoat => ({
  doiTac: "BH004", ky: "2027-01", homNay: "2027-01-06", ton: [], ngayTon: "2027-01-06", soDoiTac: [], ngayDoiTac: "2026-12-31",
  xacDaTra: [], xacChuaTra: [], xacKhac: [], treo: [], bangChung: [], ...them,
});
const M = "BH004-007";
const sl = (maHang: string, soLuong: number) => ({ maHang, soLuong });
const xac = (khoa: string, maHang: string, soLuong = 1) => ({ khoa, maHang, soLuong });
const treo = (them: Partial<Treo> = {}): Treo => ({ id: "TR-0007", khoaXac: "X1", maHang: M, loai: "chua_toi_doi_tac", dau: 1, soLuong: 1, kyTu: "2027-01", ...them });
const cot = (d: { soDoiTac: number | null; ton3T: number; xacTraSau: number; xacTreo: number; lechChuaRo: number | null }) => [d.soDoiTac, d.ton3T, d.xacTraSau, d.xacTreo, d.lechChuaRo];

// BH002: 18 ma, doi tac 78, 3T 75, 3 xac tra ngay 02/01.
const bh002 = (soXac: number) => {
  const dt = [sl("BH002-034", 12), sl("BH002-041", 9), sl("BH002-017", 6), ...Array.from({ length: 15 }, (_, i) => sl(`BH002-${100 + i}`, i < 6 ? 4 : 3))];
  const ton = dt.map((x, i) => sl(x.maHang, x.soLuong - (i < 3 ? 1 : 0)));
  return goc({ doiTac: "BH002", ngayTon: "2027-01-05", homNay: "2027-01-05", ton, soDoiTac: dt,
    xacDaTra: ["BH002-034", "BH002-041", "BH002-017"].slice(0, soXac).map((m, i) => ({ ...xac(`D${i}`, m), ngayTra: "2027-01-02" })) });
};

test("BH002 78 / 75, 3 xác trả 02/01 → Khớp", () => {
  const k = doiSoat(bh002(3));
  assert.equal(k.ketQua, "khop");
  assert.deepEqual([k.tong.soMa, ...cot(k.tong)], [18, 78, 75, 3, 0, 0]);
  assert.equal(k.dong.find((d) => d.maHang === "BH002-034")!.lyDo, "Khớp · 1 xác trả sau 31/12");
});
test("Bỏ 1 xác → đúng mã đó lệch −1", () => {
  const k = doiSoat(bh002(2));
  assert.equal(k.ketQua, "co_lech");
  assert.deepEqual(k.dong.filter((d) => d.lechChuaRo).map((d) => [d.maHang, d.lechChuaRo]), [["BH002-017", -1]]);
});
test("Hai số cùng ngày 75 · 75 → Khớp, không cộng bù", () => {
  const v = bh002(3);
  const k = doiSoat({ ...v, soDoiTac: v.ton, ngayDoiTac: v.ngayTon });
  assert.equal(k.ketQua, "khop");
  assert.equal(k.tong.xacTraSau, 0);
});
test("BH004 trong BRD: thất lạc −1 không cộng bù, 007 có trả sau + treo thì khớp", () => {
  const k = doiSoat(goc({
    soDoiTac: [sl("BH004-021", 5), sl(M, 10), sl("BH004-012", 7), sl("BH004-099", 98)], ton: [sl("BH004-021", 4), sl(M, 8), sl("BH004-012", 6), sl("BH004-099", 98)],
    xacDaTra: [{ ...xac("A", M), ngayTra: "2027-01-02" }, { ...xac("B", "BH004-012"), ngayTra: "2027-01-02" }],
    xacKhac: [{ ...xac("C", "BH004-021"), ketQua: "thất lạc" }], treo: [treo()],
  }));
  assert.deepEqual([...cot(k.tong), k.tong.xacKhac, k.tong.soTreo], [120, 116, 2, 1, -1, 1, 1]);
  assert.match(k.dong.find((d) => d.maHang === "BH004-021")!.lyDo, /1 xác thất lạc/);
  assert.equal(k.ketQua, "co_lech");
});
test("Bảng treo qua các kỳ trong BRD (5 dòng)", () => {
  const chay = (ky: string, dt: number, ton: number, co: boolean, bc: boolean) => {
    const cuoi = { "2027-02": "2027-01-31", "2027-03": "2027-02-28" }[ky] ?? "2026-12-31";
    const k = doiSoat(goc({ ky, homNay: `${ky}-06`, ngayTon: `${ky}-06`, ngayDoiTac: cuoi, soDoiTac: [sl(M, dt)], ton: [sl(M, ton)], treo: co ? [treo()] : [],
      xacDaTra: ky === "2027-01" ? [{ ...xac("A", M), ngayTra: "2027-01-02" }] : [], bangChung: bc ? [{ khoaXac: "X1", ben: "doi_tac", ngay: cuoi, lyDo: "Đối tác đánh dấu đã trừ" }] : [] }));
    return [k.dong[0].xacTraSau, k.dong[0].xacTreo, k.dong[0].lechChuaRo, k.dongTreo.length, k.ketQua];
  };
  assert.deepEqual(chay("2027-01", 10, 8, true, false), [1, 1, 0, 0, "khop"]);
  assert.deepEqual(chay("2027-02", 9, 8, true, false), [0, 1, 0, 0, "khop"]);
  assert.deepEqual(chay("2027-02", 9, 7, true, false), [0, 1, -1, 0, "co_lech"]);
  assert.deepEqual(chay("2027-03", 8, 7, true, true), [0, 0, -1, 1, "co_lech"]); // treo khong che lech moi
  assert.deepEqual(chay("2027-03", 8, 8, true, true), [0, 0, 0, 1, "khop"]);
});
test("Xác chờ gom / trong thùng / KT đã duyệt mà chưa trả không đổi kết quả", () => {
  const v = goc({ soDoiTac: [sl(M, 8)], ton: [sl(M, 8)] });
  const k = doiSoat({ ...v, xacChuaTra: [{ ...xac("A", M), daDuyet: false }, { ...xac("B", M), daDuyet: true }] });
  assert.deepEqual(k, doiSoat(v));
  assert.equal(k.ketQua, "khop");
});
test("AMIS trừ trước khi trả xong → lệch âm, đúng lý do, đề xuất treo; treo xong → Khớp", () => {
  const v = goc({ soDoiTac: [sl(M, 10)], ton: [sl(M, 7)], xacChuaTra: ["A", "B", "C"].map((k) => ({ ...xac(k, M), daDuyet: true, thung: "TX-000101" })) });
  const k = doiSoat(v);
  assert.equal(k.dong[0].lechChuaRo, -3);
  assert.match(k.dong[0].lyDo, /AMIS trừ trước khi trả xong.*TX-000101/);
  assert.deepEqual(k.dong[0].deXuatTreo.map((d) => [d.loai, d.canSoLuong, d.ungVien.length]), [["chua_toi_doi_tac", 3, 3]]);
  const k2 = doiSoat({ ...v, treo: ["A", "B", "C"].map((x) => treo({ id: x, khoaXac: x })) });
  assert.deepEqual([k2.ketQua, k2.tong.soTreo], ["khop", 3]);
});
test("Số đối tác mới hơn tồn 3T → trừ ngược; biên ngày tính đúng", () => {
  const k = doiSoat(goc({ ngayTon: "2026-12-30", homNay: "2026-12-31", ngayDoiTac: "2026-12-31", soDoiTac: [sl(M, 7)], ton: [sl(M, 8)], xacDaTra: [{ ...xac("A", M), ngayTra: "2026-12-31" }] }));
  assert.deepEqual([k.dong[0].xacTraSau, k.ketQua], [-1, "khop"]);
  const bien = (ngayTra: string) => doiSoat(goc({ soDoiTac: [sl(M, 8)], ton: [sl(M, 8)], xacDaTra: [{ ...xac("A", M), ngayTra }] })).dong[0].xacTraSau;
  assert.deepEqual(["2026-12-31", "2027-01-01", "2027-01-06", "2027-01-07"].map(bien), [0, 1, 1, 0]);
});
test("Đã treo thì không tính ở trả sau, kể cả vừa đóng", () => {
  const v = goc({ soDoiTac: [sl(M, 9)], ton: [sl(M, 8)], treo: [treo()], xacDaTra: [{ ...xac("X1", M), ngayTra: "2027-01-02" }] });
  assert.deepEqual(cot(doiSoat(v).dong[0]), [9, 8, 0, 1, 0]);
  // doi tac tru truoc, 3T moi duyet tra 02/01: dong treo dau tru, khong cong bu nguoc
  const k = doiSoat({ ...v, soDoiTac: [sl(M, 8)], treo: [treo({ loai: "ba_t_chua_tru", dau: -1 })], bangChung: [{ khoaXac: "X1", ben: "3t", ngay: "2027-01-02", lyDo: "AMIS đã trừ" }] });
  assert.deepEqual([k.dong[0].xacTraSau, k.dong[0].xacTreo, k.ketQua, k.dongTreo.length], [0, 0, "khop", 1]);
});
test("Bằng chứng muộn hơn ngày số liệu thì chưa đóng", () => {
  const k = doiSoat(goc({ soDoiTac: [sl(M, 9)], ton: [sl(M, 8)], treo: [treo()], bangChung: [{ khoaXac: "X1", ben: "doi_tac", ngay: "2027-01-03", lyDo: "x" }] }));
  assert.deepEqual([k.dongTreo.length, k.ketQua], [0, "khop"]);
});
test("Nhiều xác treo, số chỉ giảm một phần → hỏi, không tự chọn", () => {
  const k = doiSoat(goc({ soDoiTac: [sl(M, 9)], ton: [sl(M, 7)], treo: ["A", "B", "C"].map((x) => treo({ id: x, khoaXac: x })) }));
  assert.equal(k.dong[0].lechChuaRo, 1);
  assert.ok(k.dong[0].canKiem);
  assert.equal(k.dongTreo.length, 0);
});
test("Chờ điều chỉnh sổ: có xác nhận mà số chưa khớp → giữ treo, vẫn báo lệch", () => {
  const v = goc({ ky: "2027-02", homNay: "2027-02-05", ngayTon: "2027-02-05", ngayDoiTac: "2027-01-31", ton: [sl(M, 7)], treo: [treo({ loai: "cho_dieu_chinh" })],
    bangChung: [{ khoaXac: "X1", ben: "doi_tac", ngay: "2027-01-20", lyDo: "Đã trừ sổ" }] });
  const lech = doiSoat({ ...v, soDoiTac: [sl(M, 8)] });
  assert.deepEqual([lech.dong[0].lechChuaRo, lech.dongTreo.length, lech.tong.soTreo, !!lech.dong[0].canKiem], [-1, 0, 1, true]);
  const khop = doiSoat({ ...v, soDoiTac: [sl(M, 7)] });
  assert.deepEqual([khop.ketQua, khop.dongTreo.length, khop.tong.soTreo], ["khop", 1, 0]);
});
test("Treo quá 2 kỳ phải kết luận", () => {
  assert.equal(soKyTreo("2026-11", "2027-01"), 3);
  const q = (kyTu: string) => doiSoat(goc({ soDoiTac: [sl(M, 9)], ton: [sl(M, 8)], treo: [treo({ kyTu })] })).treoQuaHan;
  assert.deepEqual([q("2026-12"), q("2026-11")], [[], ["TR-0007"]]);
});
test("Hai mã lệch ngược nhau, tổng 0 → vẫn Có lệch; mã chỉ có một bên vẫn hiện", () => {
  const k = doiSoat(goc({ soDoiTac: [sl(M, 1)], ton: [sl("BH004-008", 1)] }));
  assert.deepEqual([k.ketQua, k.tong.lechChuaRo, k.tong.soMaLech, k.dong.length], ["co_lech", 0, 2, 2]);
});
test("Chưa có số đối tác → không báo Khớp, không điền thay, vẫn hiện xác trả sau", () => {
  const k = doiSoat(goc({ soDoiTac: null, ngayDoiTac: null, ton: [sl(M, 8)], xacDaTra: [{ ...xac("A", M), ngayTra: "2027-01-02" }] }));
  assert.equal(k.ketQua, "chua_co_so");
  assert.deepEqual(cot(k.dong[0]), [null, 8, 1, 0, null]);
});
test("Cộng mọi kho, bỏ mã đối tác khác, -C là dòng riêng, làm tròn 2 số", () => {
  const k = doiSoat(goc({ soDoiTac: [sl(M, 0.3), sl(`${M}-C`, 2)], ton: [sl(M, 0.1), sl(" bh004-007 ", 0.2), sl(`${M}-C`, 2), sl("BH002-034", 5), sl("2013010021", 9)] }));
  assert.deepEqual([k.ketQua, k.dong.map((d) => d.maHang)], ["khop", [M, `${M}-C`]]);
  assert.deepEqual([doiTacCuaMa("BH002-034-C"), doiTacCuaMa("2013010021")], ["BH002", null]);
});
test("Dữ liệu lỗi → Lỗi dữ liệu, nêu đúng mã", () => {
  const k = doiSoat(goc({ ton: [], soDoiTac: [sl("BH002-034", 1), sl(M, 1), sl(M, 2), sl("BH004-008", -1), sl("ABC", 1)] }));
  assert.equal(k.ketQua, "loi_du_lieu");
  assert.equal(k.loi.length, 4);
  assert.equal(doiSoat(goc({ ton: null, ngayTon: null })).ketQua, "loi_du_lieu");
  assert.equal(doiSoat(goc({ soDoiTac: [] })).ketQua, "loi_du_lieu");
});
test("Tồn cũ quá 3 ngày → cảnh báo, vẫn lập báo cáo", () => {
  const k = doiSoat(goc({ homNay: "2027-01-10", soDoiTac: [sl(M, 1)], ton: [sl(M, 1)] }));
  assert.equal(k.ketQua, "khop");
  assert.match(k.canhBao.join(), /cũ 4 ngày/);
});
test("Lịch: 5 / 8 / 12 / 15, Chủ nhật sang thứ Hai, tháng thiếu ngày lấy cuối tháng", () => {
  const chung = { ngayGui: 5, ngayHanSo: 8, ngayChot: 12, ngayEo: 15, doiChuNhat: true };
  assert.deepEqual(lichCuaKy("2027-01", chung), { ngayGui: "2027-01-05", hanSo: "2027-01-08", hanChot: "2027-01-12", hanEo: "2027-01-15" });
  assert.equal(lichCuaKy("2027-01", { ...chung, ngayHanSo: 10 }).hanSo, "2027-01-11"); // 10/01/2027 la Chu nhat (BH004)
  assert.equal(ngayTrongKy("2027-02", 31, false), "2027-02-28");
  assert.equal(ngayTrongKy("2027-02", 31, true), "2027-03-01"); // 28/02/2027 la Chu nhat
});

test("Bảng 0052: chỉ ghi thêm, treo thiếu thông tin bị chặn", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE id_counters (ten_bang TEXT PRIMARY KEY, gia_tri_hien_tai INTEGER)");
  const sql = readFileSync(new URL("../../migrations/0052_doi_chieu_cong_no.sql", import.meta.url), "utf8");
  db.exec(sql);
  db.exec(sql); // chay lai khong loi, khong nhan doi lich
  assert.deepEqual(db.prepare("SELECT pham_vi, bat, ngay_gui, ngay_han_so, ngay_chot, ngay_eo FROM dccn_lich ORDER BY pham_vi").all().map((r) => Object.values(r)), [["BH004", 0, 6, 10, 14, 15], ["chung", 0, 5, 8, 12, 15]]);
  db.exec(`INSERT INTO dccn_doi_tac (ma, created_at, updated_at) VALUES ('BH004', 'x', 'x');
    INSERT INTO dccn_ky (id, ky, doi_tac, ngay_gui, han_so, han_chot, han_eo, created_at, updated_at) VALUES ('2027-01_BH004', '2027-01', 'BH004', 'x', 'x', 'x', 'x', 'x', 'x');
    INSERT INTO dccn_ban (ky_id, ban, ket_qua, tong, tao_boi, tao_luc) VALUES ('2027-01_BH004', 1, 'khop', '{}', 'he-thong', 'x');
    INSERT INTO dccn_dong (ky_id, ban, ma_hang, so_doi_tac, ton_3t, xac_tra_sau, xac_treo, lech_chua_ro) VALUES ('2027-01_BH004', 1, '${M}', 10, 8, 1, 1, 0);
    INSERT INTO dccn_nhat_ky (luc, ai, doi_tuong, doi_id, hanh_dong) VALUES ('x', 'a', 'ky', '1', 'x');`);
  const themTreo = (o: Record<string, string | number | null>) => {
    const d = { id: "TR-0001", doi_tac: "BH004", ma_hang: M, khoa_xac: "X1", ma_ca: "SC1", loai: "chua_toi_doi_tac", dau: 1, so_luong: 1, ky_tu: "2027-01", vi_tri: "Trên xe", nguoi_giu: "NV kho", ngay_hen: "2027-01-15", tao_boi: "a", created_at: "x", updated_at: "x", ...o };
    db.prepare(`INSERT INTO dccn_treo (${Object.keys(d).join(",")}) VALUES (${Object.keys(d).map(() => "?").join(",")})`).run(...Object.values(d));
  };
  themTreo({});
  const chan = (f: () => unknown, mau: RegExp) => assert.throws(f, mau);
  chan(() => db.exec("UPDATE dccn_dong SET so_doi_tac = 9, lech_chua_ro = 1"), /khong sua duoc/);
  chan(() => db.exec("DELETE FROM dccn_dong"), /khong xoa duoc/);
  chan(() => db.exec("UPDATE dccn_ban SET ket_qua = 'co_lech'"), /khong sua duoc/);
  chan(() => db.exec("UPDATE dccn_nhat_ky SET ai = 'b'"), /chi ghi them/);
  chan(() => db.exec("DELETE FROM dccn_nhat_ky"), /chi ghi them/);
  chan(() => db.exec("DELETE FROM dccn_treo"), /chi dong/);
  chan(() => db.exec("INSERT INTO dccn_ban (ky_id, ban, ket_qua, tong, tao_boi, tao_luc) VALUES ('2027-01_BH004', 2, 'khop', '{}', 'a', 'x')"), /CHECK/); // chay lai phai co EO
  chan(() => db.exec(`INSERT INTO dccn_dong (ky_id, ban, ma_hang, so_doi_tac, ton_3t, xac_tra_sau, xac_treo, lech_chua_ro) VALUES ('2027-01_BH004', 1, 'BH004-008', 10, 8, 0, 0, 0)`), /CHECK/);
  chan(() => themTreo({ id: "TR-0002" }), /UNIQUE/);
  for (const thieu of [{ ma_ca: null }, { nguoi_giu: " " }, { ngay_hen: "" }, { dau: -1 }]) chan(() => themTreo({ id: "TR-0003", khoa_xac: "X3", ...thieu }), /CHECK/);
  chan(() => db.exec("UPDATE dccn_treo SET trang_thai = 'da_dong'"), /CHECK/); // dong phai co ly do, ky, nguoi
  chan(() => db.exec("INSERT INTO dccn_ky (id, ky, doi_tac, ngay_gui, han_so, han_chot, han_eo, created_at, updated_at) VALUES ('k2', '2027-01', 'BH004', 'x', 'x', 'x', 'x', 'x', 'x')"), /UNIQUE/);
});
