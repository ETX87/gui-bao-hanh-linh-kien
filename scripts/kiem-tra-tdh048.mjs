// Kiem tra TDH-048 (nhan thung, bao lech, goi y, gom phieu, luu MISA + duyet) tren SQLite trong bo nho: node scripts/kiem-tra-tdh048.mjs
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tdh048bh-"));
await build({ stdin: { contents: `export * from "./backend/src/lib/tuDongHoa"; export { nowVN } from "./backend/src/lib/vnTime"; export { tinhNangSuat } from "./backend/src/lib/nangSuatVaiTro"; export { signSession } from "./backend/src/lib/jwt"; export { default as pt, tuGomPhieuTra } from "./backend/src/routes/phieuTra"; export { default as ad } from "./backend/src/routes/adminBH"; export { default as kho } from "./backend/src/routes/kho"; export { default as pk } from "./backend/src/routes/partnerKho"; export { default as tdh } from "./backend/src/routes/tuDongHoa";`, resolveDir: GOC, loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: path.join(tmp, "m.mjs"), logLevel: "error" });
const m = await import(pathToFileURL(path.join(tmp, "m.mjs")).href);
globalThis.fetch = async () => { throw new Error("chan mang trong kiem tra"); }; const loiThat = console.error; console.error = () => {};
const sq = new DatabaseSync(":memory:"); sq.exec("PRAGMA foreign_keys = OFF"); const loi = [];
for (const f of fs.readdirSync(path.join(GOC, "migrations")).sort()) try { sq.exec(fs.readFileSync(path.join(GOC, "migrations", f), "utf8")); } catch (e) { loi.push(`${f}: ${e.message}`); }
if (loi.length) console.log("migration loi:", loi);
sq.exec("PRAGMA foreign_keys = OFF");
const st = (sql, b = []) => ({ bind: (...x) => st(sql, x), chay() { const s = sq.prepare(sql); const p = b.map((v) => (v === undefined ? null : typeof v === "boolean" ? +v : v)); if (/^\s*(SELECT|WITH|PRAGMA)/i.test(sql) || /RETURNING/i.test(sql)) return { results: s.all(...p).map((r) => ({ ...r })), meta: {} }; return { results: [], meta: { changes: Number(s.run(...p).changes) } }; }, async all() { return this.chay(); }, async run() { return this.chay(); }, async first(c) { const r = this.chay().results[0] ?? null; return c && r ? r[c] : r; } });
const db = { prepare: (s) => st(s), async batch(ds) { return ds.map((d) => d.chay()); } };
const env = { DB: db, SESSION_SECRET: "thu", KHOVAN_PARTNER_API_KEY: "kv", KHOVAN_SYNC_BASE_URL: "http://khong-co", KHOVAN_PUSH_BASE_URL: "http://khong-co", FRONTEND_URL: "http://khong-co" };
const q = (s, ...b) => sq.prepare(s).all(...b).map((r) => ({ ...r }));
// Du lieu mau chen voi FK tat (khong dung du bang danh muc); ma that cua app chay voi FK bat nhu D1.
const chen = (bang, o) => { sq.exec("PRAGMA foreign_keys = OFF"); const x = { ...o }; for (const c of q(`PRAGMA table_info(${bang})`)) if (c.notnull && c.dflt_value === null && !(c.name in x) && !c.pk) x[c.name] = /INT|REAL|NUM/i.test(c.type) ? 0 : ""; sq.prepare(`INSERT INTO ${bang} (${Object.keys(x)}) VALUES (${Object.keys(x).map(() => "?")})`).run(...Object.values(x)); sq.exec("PRAGMA foreign_keys = ON"); };
let dem = 0; const ok = (ten, f) => { f(); dem++; console.log("  ✓", ten); };
const nay = m.nowVN();
for (const u of [{ email: "kho@t", la_kho: 1 }, { email: "ad@t", la_admin_bh: 1 }, { email: "kt@t", la_ke_toan: 1 }, { email: "qt@t", la_qtri: 1 }, { email: "ktv@t", la_ktv_dvbh: 1 }, { email: "ktv2@t", la_ktv_dvbh: 1 }]) chen("users", { ten: u.email, trang_thai_duyet: "Da duyet", ...u });
const { Hono } = await import("hono"); const app = new Hono();
for (const [d, r] of [["phieu-tra", m.pt], ["admin", m.ad], ["kho", m.kho], ["partner/kho-action", m.pk], ["tu-dong-hoa", m.tdh]]) app.route(`/api/${d}`, r);
const nen = []; const ctx = { waitUntil: (p) => nen.push(Promise.resolve(p).catch(() => {})), passThroughOnException() {} };
const goi = async (e, method, d, body, h = {}) => { const r = await app.request(`/api${d}`, { method, headers: { Cookie: e ? `suachua_session=${await m.signSession({ email: e }, "thu", 72 * 3600)}` : "", "Content-Type": "application/json", ...h }, body: body ? JSON.stringify(body) : undefined }, env, ctx); const o = { ma: r.status, d: await r.json().catch(() => null) }; while (nen.length) await nen.shift(); return o; };
const thung = (id, sl = 2, ktv = "ktv@t", lk = "LK1") => { chen("phieu_gui_bh", { id, nguoi_tao: ktv, trang_thai: "da_gui", admin_tiep_nhan: 0, created_at: nay, updated_at: nay }); chen("phieu_sua_chua_bh", { id: `DH-${id}`, phieu_gui_id: id, case_id: `C-${id}`, nguon_tao: "ktv", ma_lk: lk, so_luong_khai: sl, trang_thai_cha: "cho_xac_nhan_so_luong", loai_doi_tru_de_xuat: "doi_tra", created_at: nay }); };
const dv = (t) => q("SELECT id, trang_thai FROM phieu_sua_chua_bh_ct WHERE parent_id = ? ORDER BY so_thu_tu", `DH-${t}`);

console.log("1. Nhan thung");
thung("T1"); await goi("kho@t", "POST", "/kho/phieu-gui/T1/tiep-nhan", {}); ok("TAT: nhu cu, cho Admin nhan", () => { assert.equal(q("SELECT admin_tiep_nhan v FROM phieu_gui_bh WHERE id='T1'")[0].v, 0); assert.equal(dv("T1").length, 0); });
await m.ghiCongTac(db, "nhan_thung", "thu", "x", "qt@t"); thung("T2"); await goi("kho@t", "POST", "/kho/phieu-gui/T2/tiep-nhan", {}); ok("CHAY THU: nhat ky, du lieu nhu cu", () => { assert.equal(dv("T2").length, 0); assert.equal(q("SELECT * FROM tu_dong_hoa_log WHERE quy_tac='nhan_thung'").length, 1); });
await m.ghiCongTac(db, "nhan_thung", "bat", "x", "qt@t"); thung("T3", 3); const n3 = await goi("kho@t", "POST", "/kho/phieu-gui/T3/tiep-nhan", {});
ok("BAT: vao thang Cho phan loai, SL = khai, Kho van la nguoi nhan", () => { assert.deepEqual([n3.ma, n3.d.da_vao_phan_loai], [200, true], JSON.stringify(n3.d)); assert.deepEqual(dv("T3").map((u) => u.trang_thai), Array(3).fill("cho_phan_loai")); const g = q("SELECT * FROM phieu_gui_bh WHERE id='T3'")[0]; assert.equal(g.nguoi_nhan_kho, "kho@t"); assert.equal(g.admin_nguoi_nhan, m.NGUOI_MAY); });
thung("T4"); const n4 = await goi(null, "POST", "/partner/kho-action/phieu-gui/T4/tiep-nhan", { actor_label: "Kho A" }, { "X-Khovan-Key": "kv" }); ok("khovan tiep nhan cung vao thang", () => { assert.equal(n4.ma, 200, JSON.stringify(n4.d)); assert.equal(dv("T4").length, 2); });
thung("T5"); await goi(null, "POST", "/partner/kho-action/phieu-gui/T5/tiep-nhan", { actor_label: "Kho A", bao_su_co: { ly_do: "Móp thùng" } }, { "X-Khovan-Key": "kv" }); ok("co su co -> de Admin", () => assert.equal(dv("T5").length, 0));

console.log("2. Bao lech SL");
const l1 = await goi("kho@t", "POST", "/admin/don-cha/DH-T3/bao-lech", { so_luong: 2, ly_do: "thiếu 1" }); ok("thieu: don vi thua -> huy 'Khong co hang'", () => { assert.equal(l1.ma, 200, JSON.stringify(l1.d)); assert.deepEqual(dv("T3").map((u) => u.trang_thai), ["cho_phan_loai", "cho_phan_loai", "ket_thuc_tu_choi"]); });
const l2 = await goi("ad@t", "POST", "/admin/don-cha/DH-T4/bao-lech", { so_luong: 3, ly_do: "dư 1" }); ok("du: them don vi", () => { assert.equal(l2.ma, 200, JSON.stringify(l2.d)); assert.equal(dv("T4").length, 3); });
const l3 = await goi("ad@t", "POST", "/admin/don-cha/DH-T4/bao-lech", { so_luong: 1 }), l4 = await goi("ktv@t", "POST", "/admin/don-cha/DH-T4/bao-lech", { so_luong: 1, ly_do: "x" }), l5 = await goi("ad@t", "POST", "/admin/don-cha/DH-T3/bao-lech", { so_luong: 1, ly_do: "x" });
ok("bat buoc ly do; KTV khong duoc; da xu ly 1 phan thi chan", () => { assert.equal(l3.ma, 400); assert.equal(l4.ma, 403); assert.equal(l5.d.error, "DA_PHAN_LOAI"); });

console.log("3. Goi y");
const lichSu = (lk, ds) => { chen("phieu_sua_chua_bh", { id: `LS-${lk}`, case_id: "x", nguon_tao: "ktv", ma_lk: lk, so_luong_khai: 1, trang_thai_cha: "da_tach", created_at: nay }); ds.forEach(([bh, h, xac], i) => chen("phieu_sua_chua_bh_ct", { id: `LS-${lk}-${i}`, parent_id: `LS-${lk}`, so_thu_tu: i, trang_thai: "ket_thuc", loai_bao_hanh: bh, huong_xu_ly: h, xu_ly_xac: xac, created_at: nay, updated_at: nay })); };
const DM = ["trong_bh", "doi_moi", "tra_doi_tac"];
lichSu("LK1", [...Array(19).fill(DM), ["trong_bh", "tu_choi", null]]); lichSu("LK2", Array(9).fill(DM)); lichSu("LK3", [...Array(8).fill(DM), ...Array(4).fill(["trong_bh", "tu_choi", null])]); lichSu("LK4", Array(20).fill(["trong_bh", "tu_choi", null]));
const gy = await m.docGoiY(db, ["LK1", "LK2", "LK3", "LK4"]); ok("chi goi y khi >= 10 don va >= 90% doi moi / tru no", () => { assert.deepEqual([...gy.keys()], ["LK1"]); assert.equal(gy.get("LK1").ty_le, 0.95); });
thung("T6", 1, "ktv@t", "LK2"); await goi("kho@t", "POST", "/kho/phieu-gui/T6/tiep-nhan", {});
const idsG = ["DH-T4-1", "DH-T4-2", "DH-T6-1"]; const d0 = await goi("ad@t", "POST", "/admin/don-vi/duyet-goi-y", { ids: idsG }); ok("tat -> chan", () => assert.equal(d0.ma, 409));
await m.ghiCongTac(db, "goi_y", "bat", "x", "qt@t"); const d1 = await goi("ad@t", "POST", "/admin/don-vi/duyet-goi-y", { ids: idsG });
ok("duyet dung don co goi y, don khong co goi y dung yen", () => { assert.equal(d1.d.applied, 2, JSON.stringify(d1.d)); const u = q("SELECT * FROM phieu_sua_chua_bh_ct WHERE id='DH-T4-1'")[0]; assert.deepEqual([u.trang_thai, u.huong_xu_ly, u.loai_bao_hanh, u.xu_ly_xac], ["san_sang_gom_phieu_tra", "doi_moi", "trong_bh", "tra_doi_tac"]); assert.ok(u.phieu_tra_id); assert.equal(dv("T6")[0].trang_thai, "cho_phan_loai"); });
await m.ghiCongTac(db, "goi_y", "thu", "x", "qt@t"); await goi("ad@t", "POST", "/admin/don-vi/DH-T4-3/phan-loai", { loai_bao_hanh: "trong_bh", huong_xu_ly: "tu_choi", ly_do_tu_choi: "Khác", loai_doi_tru: "doi_tra" }); ok("CHAY THU: Admin chon khac -> ghi lech", () => assert.equal(q("SELECT ket_qua v FROM tu_dong_hoa_log WHERE doi_tuong='DH-T4-3'")[0]?.v, "lech"));

console.log("4. Gom phieu 16:00");
const sanSang = (id, t, ktv) => { thung(t, 1, ktv); chen("phieu_sua_chua_bh_ct", { id, parent_id: `DH-${t}`, so_thu_tu: 1, trang_thai: "san_sang_gom_phieu_tra", loai_doi_tru: "doi_tra", created_at: nay, updated_at: nay }); };
sanSang("LE-1", "T7", "ktv2@t"); chen("phieu_tra_bh", { id: "TR-X", ktv_nhan: "ktv@t", trang_thai: "nhap", loai_doi_tru: "tru_cong_no", ly_do_tu_choi_kt: "sai mã", created_at: nay, updated_at: nay }); sanSang("X-1", "T8", "ktv@t"); sq.exec("UPDATE phieu_sua_chua_bh_ct SET phieu_tra_id='TR-X' WHERE id='X-1'");
chen("phieu_tra_bh", { id: "TR-KL", ktv_nhan: "__khach_le__", trang_thai: "nhap", loai_doi_tru: "doi_tra", created_at: nay, updated_at: nay }); sanSang("KL-1", "T9", "ktv@t"); sq.exec("UPDATE phieu_sua_chua_bh_ct SET phieu_tra_id='TR-KL' WHERE id='KL-1'");
await m.ghiCongTac(db, "gom_phieu", "bat", "x", "qt@t"); const T2 = "2027-01-04";
const g0 = await m.tuGomPhieuTra(db, `${T2} 15:45:00`), gCn = await m.tuGomPhieuTra(db, "2027-01-03 16:15:00"); ok("truoc 16h / Chu nhat -> khong chay", () => { assert.equal(g0.gui + gCn.gui, 0); });
const g1 = await m.tuGomPhieuTra(db, `${T2} 16:00:00`); ok("gom don le + gui phieu KTV; giu khach le + phieu bi tra ve", () => { assert.deepEqual(g1, { gui: 2, giu: 2 }); const p = q("SELECT t.trang_thai, t.ktv_nhan FROM phieu_tra_bh t JOIN phieu_sua_chua_bh_ct u ON u.phieu_tra_id = t.id WHERE u.id='LE-1'")[0]; assert.deepEqual(p, { trang_thai: "cho_ke_toan_duyet", ktv_nhan: "ktv2@t" }); for (const i of ["TR-X", "TR-KL"]) assert.equal(q("SELECT trang_thai v FROM phieu_tra_bh WHERE id=?", i)[0].v, "nhap"); });
sanSang("LE-2", "T10", "ktv2@t"); const g2 = await m.tuGomPhieuTra(db, `${T2} 16:15:00`); ok("moi ngay 1 lan", () => assert.equal(g2.gui, 0));

console.log("5. Ke toan luu MISA + duyet, Kho gui");
const tr = q("SELECT phieu_tra_id v FROM phieu_sua_chua_bh_ct WHERE id='LE-1'")[0].v; const tt = () => q("SELECT * FROM phieu_tra_bh WHERE id=?", tr)[0];
const m0 = await goi("kt@t", "POST", `/phieu-tra/${tr}/ma-misa`, { ma_misa: "M1", duyet: true }); ok("tat -> chan, khong luu nua voi", () => { assert.equal(m0.ma, 409); assert.equal(tt().ma_misa, null); });
await m.ghiCongTac(db, "duyet_misa", "bat", "x", "qt@t"); const m1 = await goi("kt@t", "POST", `/phieu-tra/${tr}/ma-misa`, { ma_misa: "M1" }); ok("chi luu -> chua duyet", () => { assert.equal(m1.ma, 200); assert.equal(tt().trang_thai, "cho_ke_toan_duyet"); });
const m2 = await goi("kt@t", "POST", `/phieu-tra/${tr}/ma-misa`, { ma_misa: "M1", duyet: true }); ok("luu va duyet (ma khong doi van duyet)", () => { assert.equal(m2.d.da_duyet, true, JSON.stringify(m2.d)); assert.equal(tt().trang_thai, "da_duyet_ke_toan"); });
const m3 = await goi("ad@t", "POST", `/phieu-tra/${tr}/ma-misa`, { ma_misa: "M2", duyet: true }); ok("Admin BH khong duyet thay Ke toan", () => assert.equal(m3.ma, 403));
await m.ghiCongTac(db, "in_phieu", "bat", "x", "qt@t"); const k1 = await goi("kho@t", "POST", `/phieu-tra/${tr}/gui`, {}); ok("Kho gui -> tu danh dau da in", () => { assert.equal(k1.ma, 200, JSON.stringify(k1.d)); assert.deepEqual([tt().trang_thai, tt().kho_da_in], ["da_gui", 1]); });
const x2 = await goi("ad@t", "PUT", "/tu-dong-hoa/goi_y", { che_do: "tat", ly_do: "x" }), x3 = await goi("qt@t", "PUT", "/tu-dong-hoa/goi_y", { che_do: "tat", ly_do: "x" }), x4 = await goi("ad@t", "GET", "/tu-dong-hoa"); ok("chi Admin he thong doi cong tac; Admin BH xem", () => { assert.equal(x2.ma, 403); assert.equal(x3.ma, 200); assert.equal(x4.ma, 200); assert.equal(x4.d.quy_tac.length, 5); });
console.log("6. Bao cao nang suat");
const T = nay.slice(0, 7), D1 = (gio) => `${T}-01 00:00:${gio}`;
const nk = (id, ds) => { chen("phieu_tra_bh", { id, ktv_nhan: "ktv@t", trang_thai: "da_duyet_ke_toan", loai_doi_tru: "doi_tra", created_at: D1("01"), updated_at: D1("01") }); for (const [tu, den, ng, gio, ghi] of ds) chen("logs_bh", { entity_type: "phieu_tra", entity_id: id, tu_trang_thai: tu, den_trang_thai: den, nguoi_thuc_hien: ng, thoi_gian: D1(gio), ghi_chu: ghi }); };
const luong = (ng) => [[null, "nhap", ng, "01", "Tạo phiếu trả mới"], ["nhap", "cho_ke_toan_duyet", ng, "02", "Gửi duyệt kế toán"], ["cho_ke_toan_duyet", "da_duyet_ke_toan", "kt@t", "03", "Kế toán duyệt"]];
nk("NS-MAY", [...luong(m.NGUOI_MAY), ["da_duyet_ke_toan", "da_duyet_ke_toan", m.NGUOI_MAY, "04", "Kho đã in phiếu (hệ thống đánh dấu khi Kho gửi hàng)"]]); nk("NS-NG", luong("ad@t"));
sq.exec(`UPDATE logs_bh SET thoi_gian = '${D1("05")}' WHERE entity_id = 'DH-T3-3'`); // lui ve qua khu: ky bao cao khong tinh dung giay hien tai
const ns = await m.tinhNangSuat(db, T), cua = (id) => ns.rows.filter((r) => r.id === id);
ok("may lap + gui + danh dau in -> khong dem; Ke toan duyet van dem, tinh tu luc may gui", () => assert.deepEqual(cua("NS-MAY").map((r) => [r.v, r.tu]), [["ketoan", D1("02")]]));
const lechDv = ns.rows.filter((r) => r.id === "DH-T3-3"); ok("Kho bao lech -> khong bi dem thanh Admin tu choi / phan loai", () => { assert.equal(q("SELECT count(*) n FROM logs_bh WHERE entity_id='DH-T3-3' AND den_trang_thai='ket_thuc_tu_choi'")[0].n, 1); assert.deepEqual(lechDv.map((r) => r.t), []); });
ok("Admin tu lam -> van dem du", () => assert.deepEqual(cua("NS-NG").map((r) => r.v), ["admin", "admin", "ketoan"]));
console.error = loiThat; fs.rmSync(tmp, { recursive: true, force: true }); console.log(`\nDAT ${dem} kiem tra`); process.exit(0);
