import { useCallback, useEffect, useMemo, useState } from "react";
import { api, errorMessage } from "../../lib/api";
import { displayName, useUserNames } from "../../hooks/useUserNames";
import { downloadBlob } from "../../lib/xlsx";
import { Btn, Card, EmptyState, Select, Spinner } from "../../ui/primitives";
import { ThanhViec } from "../../components/ThanhViec";
import { CongCuTren, GiaiThich } from "../../ui/CongCuTren";
import { useLocTaiCho, ThLoc, DongLoc, type CotLoc } from "../../ui/LocTaiCho";
import {
  BO_PHAN, MUC_TUOI, datLuatKpi, demAd, demCa, demKho, demNv, luatKpi, mienKey, moCaAd, mocTxt, quaTxt, VIEC_ADMIN, type CaAd, mocLabel, moDong, nhomTheo, taiExcelKpiThang, thangLabel, tongSl, vnDt,
  type BanChot, type Dem, type DongThang, type MetaBanChot,
} from "./kpiThang";
import { NangSuatVaiTro } from "./NangSuatVaiTro";
import { taiExcelNangSuat, type BaoCaoNs } from "./nangSuat";

// 03/12/2026 (v1.192) - BC KPIs THANG (ban chot). Nguyen van: "tạo 1 menu bc kpis tháng tải về báo cáo KPis tính toán sẵn chia theo
// tháng ... data sẽ tính khi có người tải về sau đó không tự tính lại, chỉ tính lại khi có người ấn tính lại) + có hiện thị thời gian
// báo cáo được tạo". Backend: routes/baoCaoKpiThang.ts + lib/baoCaoKpiThang.ts; Excel 5 sheet: ./kpiThang.ts.

function thangOptions(): string[] {
  const out: string[] = [];
  const now = new Date(Date.now() + 7 * 3600_000);
  let y = now.getUTCFullYear();
  let m = now.getUTCMonth() + 1;
  for (let i = 0; i < 12; i++) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    if (--m === 0) {
      m = 12;
      y--;
    }
  }
  return out;
}
// Moc chot neu tinh bay gio (= backend mocChotCua): thang dang chay = luc bam; thang cu = 00:00 ngay 1 thang sau.
function mocNeuTinhBayGio(thang: string): string {
  const now = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 19).replace("T", " ");
  const [y, m] = thang.split("-").map(Number);
  const den = `${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, "0")}-01 00:00:00`;
  return now < den ? now : den;
}

function TyLe({ v }: { v: number | null }) {
  if (v == null) return <span className="text-[var(--ink-faint)]">—</span>;
  const p = v * 100;
  const tone = p >= 95 ? "text-[var(--green-700)]" : p >= 85 ? "text-[var(--amber-700)]" : "text-[var(--red-600)]";
  return <span className={`font-bold tabular-nums ${tone}`}>{p.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%</span>;
}

function TheKpi({ label, t, don }: { label: string; t: Dem; don: string }) {
  return (
    <div className="rounded-2xl bg-[var(--surface-2)] p-3">
      <div className="text-xs font-semibold text-[var(--ink-soft)]">{label}</div>
      <div className="mt-1 text-2xl">
        <TyLe v={t.ty_le} />
      </div>
      <div className="text-[11px] tabular-nums text-[var(--ink-faint)]">
        {t.dat.toLocaleString("vi-VN")}/{t.xet.toLocaleString("vi-VN")} {don}
        {t.cho_qua > 0 && <span className="ml-1 font-semibold text-[var(--red-600)]">· {t.cho_qua} đang chờ quá hạn</span>}
      </div>
    </div>
  );
}

// Bang KPI tren man (giong sheet Excel): dong nhom (mien) dam + dong nguoi thut vao + dong TONG.
type DongKpi = { label: string; t: Dem; cap: 0 | 1 | 2; nhom?: string };
// 08/12/2026 (v1.217): loc + sap xep tieu de cot (tai cho). Dang loc / sap xep -> chi hien dong tung NGUOI (kem mien) theo thu tu loc,
// an dong nhom mien; dong TONG luon giu nguyen (tinh tren toan bo, khong theo loc).
function BangKpi({ dong, cotNguoi, datL, quaL, coKx, mocL }: { dong: DongKpi[]; cotNguoi: string; datL: string; quaL: string; coKx?: boolean; mocL: string }) {
  const so = (n: number) => (n ? n.toLocaleString("vi-VN") : "—");
  const cots = useMemo<CotLoc<DongKpi>[]>(
    () => [
      { key: "ten", label: cotNguoi, kieu: "text", get: (d) => d.label },
      { key: "nhom", label: "Miền", kieu: "multi", get: (d) => d.nhom || "" },
      { key: "dat", label: datL, kieu: "number", get: (d) => d.t.dat },
      { key: "qua", label: quaL, kieu: "number", get: (d) => d.t.qua },
      { key: "kx", label: "Không xét", kieu: "number", get: (d) => d.t.khong_xet },
      { key: "xet", label: "Tổng xét", kieu: "number", get: (d) => d.t.xet },
      { key: "tyle", label: "Tỷ lệ đạt", kieu: "number", get: (d) => d.t.ty_le },
      { key: "tb", label: "TB giờ", kieu: "number", get: (d) => d.t.tb_gio },
      { key: "cho", label: "Đang chờ quá hạn", kieu: "number", get: (d) => d.t.cho_qua },
    ],
    [cotNguoi, datL, quaL],
  );
  const L = useLocTaiCho(useMemo(() => dong.filter((d) => d.cap === 1), [dong]), cots);
  const theoLoc = L.dangLoc || !!L.flt.sort;
  const hien: DongKpi[] = theoLoc ? [...L.rows, ...dong.filter((d) => d.cap === 2)] : dong;
  return (
    <>
    <DongLoc L={L} donVi="người" />
    <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
      <table className="tbl w-full whitespace-nowrap">
        <thead>
          <tr className="bg-[var(--surface-2)]">
            <ThLoc L={L} k="ten" className="text-left" />
            <th className="text-center" title="Mốc SLA đang so (từ 12/2026: SLA từng bước, giờ làm việc; trước đó 24 giờ liên tục bỏ Chủ nhật)">Mốc SLA</th>
            <ThLoc L={L} k="dat" className="text-right" />
            <ThLoc L={L} k="qua" className="text-right" />
            {coKx && <ThLoc L={L} k="kx" className="text-right" />}
            <ThLoc L={L} k="xet" className="text-right" />
            <ThLoc L={L} k="tyle" className="text-right" />
            <ThLoc L={L} k="tb" className="text-right" />
            <ThLoc L={L} k="cho" className="text-right" />
            <ThLoc L={L} k="nhom" className="w-full text-left" />
          </tr>
        </thead>
        <tbody>
          {hien.map((d, i) => (
            <tr key={i} className={`border-t border-[var(--line)] ${d.cap === 0 ? "bg-[var(--surface-2)] font-semibold" : d.cap === 2 ? "font-bold" : ""}`}>
              <td className={d.cap === 1 && !theoLoc ? "pl-6" : ""}>{d.label}</td>
              <td className="text-center text-xs font-semibold text-[var(--ink-soft)]">{mocL}</td>
              <td className="text-right tabular-nums text-[var(--green-700)]">{so(d.t.dat)}</td>
              <td className="text-right tabular-nums text-[var(--red-600)]">{so(d.t.qua)}</td>
              {coKx && <td className="text-right tabular-nums text-[var(--ink-soft)]">{so(d.t.khong_xet)}</td>}
              <td className="text-right tabular-nums">{so(d.t.xet)}</td>
              <td className="text-right">
                <TyLe v={d.t.ty_le} />
              </td>
              <td className="text-right tabular-nums">{d.t.tb_gio == null ? "—" : d.t.tb_gio.toLocaleString("vi-VN")}</td>
              <td className={`text-right tabular-nums ${d.t.cho_qua ? "font-semibold text-[var(--red-600)]" : ""}`}>{so(d.t.cho_qua)}</td>
              <td className="text-xs text-[var(--ink-soft)]">{d.cap === 1 ? d.nhom : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}

// 08/12/2026 (v1.217): bang "Admin BH theo tung viec" - loc + sap xep tieu de cot (tai cho).
type DongViec = { key: string; label: string; tu_den: string; moc: string; t: Dem };
function BangViecAdmin({ caAd, mocCua }: { caAd: CaAd[]; mocCua: (k: string) => string }) {
  const dong = useMemo<DongViec[]>(
    () => VIEC_ADMIN.filter((v) => caAd.some((c) => c.task === v.key)).map((v) => ({ key: v.key, label: v.label, tu_den: v.tu_den, moc: mocCua(v.key), t: demCa(caAd.filter((c) => c.task === v.key)) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [caAd],
  );
  const L = useLocTaiCho(dong, COT_VIEC);
  return (
    <>
      <DongLoc L={L} donVi="việc" />
      <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
        <table className="tbl w-full whitespace-nowrap">
          <thead>
            <tr className="bg-[var(--surface-2)]">
              <ThLoc L={L} k="viec" className="text-left" />
              <ThLoc L={L} k="tuden" className="text-left" />
              <ThLoc L={L} k="moc" className="text-center" />
              <ThLoc L={L} k="dat" className="text-right" />
              <ThLoc L={L} k="qua" className="text-right" />
              <ThLoc L={L} k="xet" className="text-right" />
              <ThLoc L={L} k="tyle" className="text-right" />
              <ThLoc L={L} k="tb" className="text-right" />
              <th className="w-full" aria-hidden="true" />
            </tr>
          </thead>
          <tbody>
            {L.rows.map(({ key, label, tu_den, moc, t }) => (
              <tr key={key} className="border-t border-[var(--line)]">
                <td className="font-semibold">{label}</td>
                <td className="text-xs text-[var(--ink-soft)]">{tu_den}</td>
                <td className="text-center text-xs font-semibold text-[var(--ink-soft)]">{moc}</td>
                <td className="text-right tabular-nums text-[var(--green-700)]">{t.dat.toLocaleString("vi-VN")}</td>
                <td className="text-right tabular-nums text-[var(--red-600)]">{t.qua ? t.qua.toLocaleString("vi-VN") : "—"}</td>
                <td className="text-right tabular-nums">{t.xet.toLocaleString("vi-VN")}</td>
                <td className="text-right">
                  <TyLe v={t.ty_le} />
                </td>
                <td className="text-right tabular-nums">{t.tb_gio == null ? "—" : t.tb_gio.toLocaleString("vi-VN")}</td>
                <td aria-hidden="true" />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
const COT_VIEC: CotLoc<DongViec>[] = [
  { key: "viec", label: "Việc", kieu: "multi", get: (d) => d.label },
  { key: "tuden", label: "Tính từ → đến", kieu: "text", get: (d) => d.tu_den },
  { key: "moc", label: "Mốc SLA", kieu: "multi", get: (d) => d.moc },
  { key: "dat", label: "Đạt", kieu: "number", get: (d) => d.t.dat },
  { key: "qua", label: "Quá hạn", kieu: "number", get: (d) => d.t.qua },
  { key: "xet", label: "Tổng việc", kieu: "number", get: (d) => d.t.xet },
  { key: "tyle", label: "Tỷ lệ đạt", kieu: "number", get: (d) => d.t.ty_le },
  { key: "tb", label: "TB giờ", kieu: "number", get: (d) => d.t.tb_gio },
];

// 08/12/2026 (v1.217): bang "Ton tai moc chot - bo phan x so ngay" - loc + sap xep tieu de cot (tai cho); dong TONG giu nguyen.
type DongTon = { bp: string; muc: number[]; tong: number };
function BangTon({ ton }: { ton: DongThang[] }) {
  const dong = useMemo<DongTon[]>(
    () =>
      BO_PHAN.map((bp) => {
        const ds = ton.filter((d) => d.bo_phan === bp);
        return { bp, muc: MUC_TUOI.map((m) => tongSl(ds.filter((d) => d.muc_tuoi === m))), tong: tongSl(ds) };
      }),
    [ton],
  );
  const cots = useMemo<CotLoc<DongTon>[]>(
    () => [
      { key: "bp", label: "Bộ phận đang giữ", kieu: "multi", get: (d) => d.bp },
      ...MUC_TUOI.map((m, i): CotLoc<DongTon> => ({ key: `m${i}`, label: m, kieu: "number", get: (d) => d.muc[i] })),
      { key: "tong", label: "Tổng", kieu: "number", get: (d) => d.tong },
    ],
    [],
  );
  const L = useLocTaiCho(dong, cots);
  const tongDong: DongTon = { bp: "TỔNG", muc: MUC_TUOI.map((m) => tongSl(ton.filter((d) => d.muc_tuoi === m))), tong: tongSl(ton) };
  return (
    <>
      <DongLoc L={L} donVi="bộ phận" />
      <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
        <table className="tbl w-full whitespace-nowrap">
          <thead>
            <tr className="bg-[var(--surface-2)]">
              <ThLoc L={L} k="bp" className="text-left" />
              {MUC_TUOI.map((m, i) => (
                <ThLoc key={m} L={L} k={`m${i}`} className="text-right" />
              ))}
              <ThLoc L={L} k="tong" className="text-right" />
              <th className="w-full" aria-hidden="true" />
            </tr>
          </thead>
          <tbody>
            {[...L.rows, tongDong].map((d) => (
              <tr key={d.bp} className={`border-t border-[var(--line)] ${d.bp === "TỔNG" ? "font-bold" : ""}`}>
                <td>{d.bp}</td>
                {d.muc.map((v, i) => (
                  <td key={i} className={`text-right tabular-nums ${v && i >= 3 ? "font-semibold text-[var(--red-600)]" : v && i === 2 ? "text-[var(--amber-700)]" : ""}`}>
                    {v ? v.toLocaleString("vi-VN") : "—"}
                  </td>
                ))}
                <td className="text-right font-semibold tabular-nums">{d.tong.toLocaleString("vi-VN")}</td>
                <td aria-hidden="true" />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

const MIEN_TEN: Record<string, string> = { MB: "Miền Bắc", MN: "Miền Nam", Khac: "Chưa rõ miền" };
function dongTheoMien(rows: DongThang[], dem: (r: DongThang[]) => Dem, nguoi: (d: DongThang) => string | null, trong: string) {
  const out: DongKpi[] = [];
  for (const m of ["MB", "MN", "Khac"]) {
    const ds = rows.filter((d) => mienKey(d.mien) === m);
    if (!ds.length) continue;
    out.push({ label: MIEN_TEN[m], t: dem(ds), cap: 0 });
    const g = nhomTheo(ds, (d) => nguoi(d) ?? "");
    for (const k of [...g.keys()].sort((a, b) => displayName(a).localeCompare(displayName(b), "vi"))) out.push({ label: k ? displayName(k) : trong, t: dem(g.get(k)!), cap: 1, nhom: MIEN_TEN[m] });
  }
  out.push({ label: "TỔNG", t: dem(rows), cap: 2 });
  return out;
}

// Admin theo tung viec (v1.198): mien x nguoi.
function dongCaTheoMien(ca: CaAd[]) {
  const out: DongKpi[] = [];
  for (const m of ["MB", "MN", "Khac"]) {
    const ds = ca.filter((c) => mienKey(c.mien) === m);
    if (!ds.length) continue;
    out.push({ label: MIEN_TEN[m], t: demCa(ds), cap: 0 });
    const g = new Map<string, CaAd[]>();
    for (const c of ds) (g.get(c.nguoi) ?? g.set(c.nguoi, []).get(c.nguoi)!).push(c);
    for (const k of [...g.keys()].sort((a, b) => displayName(a).localeCompare(displayName(b), "vi"))) out.push({ label: displayName(k), t: demCa(g.get(k)!), cap: 1, nhom: MIEN_TEN[m] });
  }
  out.push({ label: "TỔNG", t: demCa(ca), cap: 2 });
  return out;
}

export function BaoCaoKpiThangScreen() {
  useUserNames();
  const opts = useMemo(thangOptions, []);
  const [thang, setThang] = useState(opts[0]);
  const [ds, setDs] = useState<MetaBanChot[] | null>(null);
  const [data, setData] = useState<BanChot | null>(null);
  const [dang, setDang] = useState<"" | "tai" | "tinh" | "xem">("");
  const [err, setErr] = useState<string | null>(null);
  // 10/12/2026 (v1.222): tab "Nang suat theo vai tro" (tinh truc tiep tu nhat ky, khong luu ban chot).
  const [tab, setTab] = useState<"kpi" | "ns">(() => (location.hash.includes("tab=ns") ? "ns" : "kpi"));
  const [ns, setNs] = useState<BaoCaoNs | null>(null);
  const [dangNs, setDangNs] = useState(false);
  const taiNs = useCallback((t: string) => {
    setDangNs(true);
    setErr(null);
    return api
      .get<BaoCaoNs>(`/bao-cao-kpi-thang/nang-suat?thang=${t}`)
      .then((r) => {
        setNs(r);
        return r;
      })
      .catch((e) => {
        setErr(errorMessage(e));
        return null;
      })
      .finally(() => setDangNs(false));
  }, []);
  useEffect(() => {
    if (tab === "ns" && (!ns || ns.thang !== thang)) void taiNs(thang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, thang]);
  const taiExcelNs = async () => {
    const b = ns && ns.thang === thang ? ns : await taiNs(thang);
    if (b) downloadBlob(await taiExcelNangSuat(b), `BC-Nang-suat-vai-tro-${b.thang}_${b.tinh_luc.slice(0, 10)}.xlsx`);
  };

  const taiDs = useCallback(() => {
    api
      .get<{ items: MetaBanChot[] }>("/bao-cao-kpi-thang/danh-sach")
      .then((r) => setDs(r.items))
      .catch((e) => setErr(errorMessage(e)));
  }, []);
  useEffect(taiDs, [taiDs]);
  // v1.197: mo man -> tu chon thang co ban chot moi nhat (thang hien tai chua chot thi khong bat nguoi dung bam lai).
  const [daChonMacDinh, setDaChonMacDinh] = useState(false);
  useEffect(() => {
    if (!ds || daChonMacDinh) return;
    setDaChonMacDinh(true);
    if (!ds.some((x) => x.thang === thang) && ds.length && opts.includes(ds[0].thang)) setThang(ds[0].thang);
  }, [ds, daChonMacDinh, thang, opts]);

  const meta = ds?.find((x) => x.thang === thang) ?? null;
  const mocMoi = mocNeuTinhBayGio(thang);
  const cu = meta && (mocMoi.endsWith("00:00:00") ? meta.moc_chot < mocMoi : meta.moc_chot.slice(0, 10) < mocMoi.slice(0, 10));

  // Xem tom tat ban chot da luu (khong tinh) khi doi thang.
  useEffect(() => {
    setData((d) => (d && d.thang === thang ? d : null));
    if (!meta || (data && data.thang === thang && data.tao_luc === meta.tao_luc)) return;
    setDang("xem");
    api
      .get<BanChot | { chua_co: true }>(`/bao-cao-kpi-thang?thang=${thang}`)
      .then((r) => ("chua_co" in r ? null : setData(r)))
      .catch((e) => setErr(errorMessage(e)))
      .finally(() => setDang(""));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thang, meta?.tao_luc]);

  const chay = async (tinhLai: boolean) => {
    if (tinhLai && meta && !confirm(`Tính lại BC KPIs tháng ${thangLabel(thang)}?\nBản chốt cũ (tạo lúc ${vnDt(meta.tao_luc)}) sẽ bị thay bằng số liệu chốt đến ${mocMoi.endsWith("00:00:00") ? mocLabel(mocMoi) : "lúc bấm"}.`)) return;
    setDang(tinhLai ? "tinh" : "tai");
    setErr(null);
    try {
      const b = data && data.thang === thang && !tinhLai ? data : await api.post<BanChot>("/bao-cao-kpi-thang/tinh", { thang, tinh_lai: tinhLai });
      setData(b);
      if (!tinhLai) downloadBlob(await taiExcelKpiThang(b), `BC-KPIs-thang-${b.thang}_chot-${b.moc_chot.slice(0, 10)}.xlsx`);
      taiDs();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setDang("");
    }
  };

  const rows = useMemo(() => (data && data.thang === thang ? moDong(data) : null), [data, thang]);
  const caAd = useMemo(() => (data && data.thang === thang ? moCaAd(data) : null), [data, thang]);
  if (data) datLuatKpi(data); // v1.201: nhan nguong theo ban chot dang xem
  const ton = rows?.filter((d) => d.nhom === "ton") ?? [];

  return (
    <div className="space-y-3">
      <Card
        title={tab === "ns" ? "👥 BC KPIs tháng — Năng suất theo vai trò" : "📅 BC KPIs tháng (bản chốt)"}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* v1.208 (V9): chon thang + Giai thich -> thanh tren */}
            <CongCuTren>
            <span className="gd-p">
              <span className="seg" role="tablist">
                <button type="button" role="tab" className={tab === "kpi" ? "on" : ""} onClick={() => setTab("kpi")}>
                  📅 Tốc độ KPIs
                </button>
                <button type="button" role="tab" className={tab === "ns" ? "on" : ""} onClick={() => setTab("ns")}>
                  👥 Năng suất vai trò
                </button>
              </span>
            </span>
            <Select value={thang} onChange={(e) => setThang(e.target.value)} className="!w-auto">
              {opts.map((o) => (
                <option key={o} value={o}>
                  Tháng {thangLabel(o)}
                  {ds?.some((x) => x.thang === o) ? " ✓" : ""}
                </option>
              ))}
            </Select>
            {tab === "ns" ? (
            <GiaiThich tieuDe="Cách tính Năng suất theo vai trò">
              <p>
                Đếm từ <b>nhật ký thao tác</b> trong tháng: mỗi lần 1 người bấm 1 thao tác xử lý (duyệt phiếu, từ chối, tiếp nhận thùng, phân loại, nộp kết quả…) trên 1
                thùng / đơn / đơn vị LK / phiếu trả / thùng xác = 1 lượt. Ghi chú, đổi miền, hệ thống tự chạy không đếm. Vai trò theo thao tác, người = người bấm.
              </p>
              <p>
                <b>Trong SLA</b>: từ lúc đối tượng vào bước tới lúc bấm ≤ SLA của bước (giờ làm việc từ 12/2026). <b>Quá hạn không giải trình</b>: quá SLA mà bước đó không có
                giải trình (lý do chậm / nút Giải trình). Thao tác không gắn bước = không xét SLA.
              </p>
              <p>Tính trực tiếp mỗi lần mở (không lưu bản chốt). File Excel 3 sheet: Báo cáo · Chi tiết · Hướng dẫn (có danh mục thao tác được đếm).</p>
            </GiaiThich>
            ) : (
            <GiaiThich tieuDe="Cách tính BC KPIs tháng">
              <p>
                Mốc chốt: tháng đang chạy → tính đến đúng lúc bấm tải / tính lại; tháng đã qua → tính đến 24:00 ngày cuối tháng. Dữ liệu = linh kiện <b>Kho xuất</b> trong tháng +
                linh kiện <b>Tồn</b> tại mốc chốt (VD Kho xuất 01/12 thì tháng 11 vẫn tính Tồn). Bản chốt lưu lại, các lần tải sau dùng đúng bản đó — chỉ tính lại khi bấm
                "↻ Tính lại". File Excel 5 sheet: Tổng quan KPIs · Tốc độ Admin BH · Tốc độ NV &amp; Kho · Data chi tiết · Hướng dẫn.
              </p>
            </GiaiThich>
            )}
            </CongCuTren>
            {/* v1.207: Tai / Tinh lai (tac dong) -> thanh viec day co dinh */}
            {tab === "ns" ? (
            <ThanhViec
              buoc={`Năng suất vai trò ${thangLabel(thang)}`}
              moTa={dangNs ? "Đang tính…" : ns && ns.thang === thang ? `Tính lúc ${vnDt(ns.tinh_luc)} · ${ns.rows.length.toLocaleString("vi-VN")} lượt xử lý` : "Tính trực tiếp từ nhật ký"}
              chinh={{ label: "⬇ Tải báo cáo Excel", onClick: () => void taiExcelNs(), tat: dangNs }}
              phu={[{ label: "↻ Tính lại", onClick: () => !dangNs && void taiNs(thang), title: "Tính lại theo nhật ký mới nhất" }]}
            />
            ) : (
            <ThanhViec
              buoc={`BC KPIs tháng ${thangLabel(thang)}`}
              moTa={dang === "tai" ? (meta ? "Đang tải…" : "Đang tính…") : dang === "tinh" ? "Đang tính lại…" : meta ? "Có bản chốt — tải ngay, hoặc Tính lại theo mốc hiện tại" : "Chưa có bản chốt — bấm Tải để tính lần đầu"}
              chinh={{ label: "⬇ Tải báo cáo Excel", onClick: () => chay(false), tat: !!dang }}
              phu={meta ? [{ label: "↻ Tính lại", onClick: () => !dang && chay(true), title: "Tính lại theo mốc chốt hiện tại, ghi đè bản cũ" }] : []}
            />
            )}
          </div>
        }
      >
        <div className="space-y-1.5 text-[13px]">
          {tab === "ns" ? (
            <div className="rounded-xl bg-[var(--surface-2)] px-3 py-2">
              Đếm số lượt xử lý của từng vai trò (Kế toán, Kho, Admin BH, NV sửa chữa, KTV, gom thùng trả xác) theo từng luồng và thao tác trong tháng {thangLabel(thang)}, kèm tỷ lệ
              trong SLA và số lượt quá hạn không giải trình.
            </div>
          ) : meta ? (
            <div className="rounded-xl bg-[var(--green-50,#e2f6e7)] px-3 py-2">
              <b>Bản chốt tháng {thangLabel(thang)}</b> — số liệu tính đến <b>{mocLabel(meta.moc_chot)}</b> · báo cáo tạo lúc <b>{vnDt(meta.tao_luc)}</b> bởi{" "}
              {displayName(meta.tao_boi)} · {meta.so_dong.toLocaleString("vi-VN")} dòng.
              {cu && (
                <div className="mt-1 text-[var(--amber-700)]">
                  ⚠ Bản chốt đã cũ (bấm Tính lại sẽ chốt đến {mocMoi.endsWith("00:00:00") ? mocLabel(mocMoi) : "lúc bấm"}). Bản lưu không tự cập nhật — bấm <b>↻ Tính lại</b> nếu cần số mới.
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl bg-[var(--amber-50,#fff1dc)] px-3 py-2 text-[var(--amber-700)]">
              Tháng {thangLabel(thang)} chưa có bản chốt. Bấm <b>⬇ Tải báo cáo Excel</b> — hệ thống tính lần đầu (chốt đến {mocMoi.endsWith("00:00:00") ? mocLabel(mocMoi) : "đúng lúc bấm"}), lưu lại rồi tải file.
            </div>
          )}
        </div>
      </Card>

      {err && <EmptyState text={`Lỗi: ${err}`} />}
      {tab === "ns" && dangNs && !(ns && ns.thang === thang) && <Spinner />}
      {tab === "ns" && ns && ns.thang === thang && <NangSuatVaiTro b={ns} />}

      {tab === "kpi" && dang === "xem" && !rows && <Spinner />}

      {tab === "kpi" && rows && data && (
        <>
          {data.thang >= "2026-12" && !data.nguong?.gio_lv && (
            <p className="rounded-xl bg-[var(--amber-50,#fff1dc)] px-3 py-2 text-[13px] text-[var(--amber-700)]">
              Bản chốt này tính theo luật cũ (24 giờ liên tục, bỏ Chủ nhật). Từ tháng 12/2026 KPI chấm theo <b>giờ làm việc + SLA từng bước</b> — bấm <b>↻ Tính lại</b> để cập nhật.
            </p>
          )}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <TheKpi label={caAd ? `🛡 Admin BH — mỗi việc ${mocTxt("viec")}` : `🛡 Admin BH ${mocTxt("ad")}`} t={caAd ? demCa(caAd) : demAd(rows)} don={caAd ? "việc" : "linh kiện"} />
            <TheKpi label={`🔧 NV sửa chữa ${mocTxt("nv")}`} t={demNv(rows)} don="lượt sửa" />
            <TheKpi label={`🏬 Kho gửi ${mocTxt("kho")} sau KT duyệt`} t={demKho(rows)} don="linh kiện" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { l: "Kho xuất trong tháng", v: tongSl(rows.filter((d) => d.nhom === "xuat")), tone: "" },
              { l: "Tồn tại mốc chốt", v: tongSl(ton), tone: "" },
              { l: "Tồn trên 7 ngày", v: tongSl(ton.filter((d) => (d.tuoi_ngay ?? 0) >= 7)), tone: "text-[var(--red-600)]" },
              { l: "Tồn trên 30 ngày", v: tongSl(ton.filter((d) => (d.tuoi_ngay ?? 0) >= 30)), tone: "text-[var(--red-600)]" },
            ].map((x) => (
              <div key={x.l} className="rounded-2xl bg-[var(--surface-2)] p-3">
                <div className="text-xs font-semibold text-[var(--ink-soft)]">{x.l}</div>
                <div className={`mt-1 text-2xl font-bold tabular-nums ${x.v ? x.tone : ""}`}>{x.v.toLocaleString("vi-VN")}</div>
              </div>
            ))}
          </div>
          {caAd ? (
            <>
              <Card title={`🛡 Tốc độ xử lý Admin BH — theo miền × người (mỗi việc ${mocTxt("viec")}, như Báo cáo BO)`}>
                <BangKpi dong={dongCaTheoMien(caAd)} cotNguoi="Miền / Admin BH" datL={`Đạt (${mocTxt("viec")})`} quaL={quaTxt("viec")} mocL={mocTxt("viec")} />
              </Card>
              <Card title="🧩 Admin BH — theo từng việc (mốc SLA đang so)">
                <BangViecAdmin caAd={caAd} mocCua={(k) => mocTxt("viec", k)} />
                <p className="mt-1 text-[11px] text-[var(--ink-faint)]">Hạn SLA = mốc bắt đầu + SLA của việc ({luatKpi().lv ? "giờ làm việc" : "24 giờ, bỏ Chủ nhật"}). Chi tiết từng việc (bắt đầu, xong, hạn SLA, vượt bao nhiêu giờ) ở sheet "Tốc độ Admin BH" của file Excel.</p>
              </Card>
            </>
          ) : (
            <Card title="🛡 Tốc độ xử lý Admin BH — theo miền × người (bản chốt cũ)">
              <p className="mb-2 rounded-xl bg-[var(--amber-50,#fff1dc)] px-3 py-2 text-[13px] text-[var(--amber-700)]">
                Bản chốt này tạo trước khi đổi cách chấm (khoảng gộp nhận → rời tay Admin). Bấm <b>↻ Tính lại</b> để chấm Admin theo từng việc như Báo cáo BO.
              </p>
              <BangKpi dong={dongTheoMien(rows.filter((d) => d.ad_kq), demAd, (d) => d.admin, "(Chưa xử lý — đang chờ Admin)")} cotNguoi="Miền / Admin BH" datL={`Đạt (${mocTxt("ad")})`} quaL={quaTxt("ad")} mocL={mocTxt("ad")} coKx />
            </Card>
          )}
          <Card title="🔧 NV sửa chữa — giao NV → nộp kết quả (lượt đầu)">
            <BangKpi
              dong={[
                ...[...nhomTheo(rows.filter((d) => d.nv_kq), (d) => d.nv ?? "")].sort((a, b) => displayName(a[0]).localeCompare(displayName(b[0]), "vi")).map(([k, ds2]) => ({ label: k ? displayName(k) : "(Chưa rõ NV)", t: demNv(ds2), cap: 1 as const })),
                { label: "TỔNG", t: demNv(rows.filter((d) => d.nv_kq)), cap: 2 as const },
              ]}
              cotNguoi="NV sửa chữa"
              datL={`Đạt (${mocTxt("nv")})`}
              quaL={quaTxt("nv")}
              mocL={mocTxt("nv")}
            />
          </Card>
          <Card title="🏬 Kho — Kế toán duyệt → Kho gửi hàng">
            <BangKpi dong={dongTheoMien(rows.filter((d) => d.kho_kq), demKho, (d) => d.kho_gui, "(Chưa gửi / không rõ người gửi)")} cotNguoi="Miền / Người gửi" datL="Đúng hạn" quaL="Quá hạn" mocL={mocTxt("kho")} />
          </Card>
          <Card title={`📦 Tồn tại mốc chốt (${mocLabel(data.moc_chot)}) — bộ phận × số ngày từ lúc về Kho`}>
            <BangTon ton={ton} />
            <p className="mt-1 text-[11px] text-[var(--ink-faint)]">Chi tiết theo người, miền, giai đoạn và từng linh kiện có trong file Excel.</p>
          </Card>
        </>
      )}

      {tab === "kpi" && ds && ds.length > 0 && (
        <Card title="🗂 Các tháng đã có bản chốt">
          <div className="flex flex-wrap gap-2">
            {ds.map((x) => (
              <button
                key={x.thang}
                type="button"
                onClick={() => setThang(x.thang)}
                className={`rounded-full px-3 py-1.5 text-left text-xs ${x.thang === thang ? "bg-[#1d1d1f] text-white" : "bg-black/[.05] text-[var(--ink)] hover:bg-[var(--line)]"}`}
                title={`Chốt đến ${mocLabel(x.moc_chot)} · ${x.so_dong} dòng · ${displayName(x.tao_boi)}`}
              >
                <b>Tháng {thangLabel(x.thang)}</b> · tạo {vnDt(x.tao_luc)}
              </button>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
