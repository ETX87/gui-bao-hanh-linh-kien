import { useCallback, useEffect, useMemo, useState } from "react";
import { api, errorMessage } from "../../lib/api";
import { displayName, useUserNames } from "../../hooks/useUserNames";
import { downloadBlob } from "../../lib/xlsx";
import { Btn, Card, EmptyState, Select, Spinner } from "../../ui/primitives";
import { ThanhViec } from "../../components/ThanhViec";
import { CongCuTren, GiaiThich } from "../../ui/CongCuTren";
import {
  BO_PHAN, MUC_TUOI, datLuatKpi, demAd, demCa, demKho, demNv, luatKpi, mienKey, moCaAd, mocTxt, quaTxt, VIEC_ADMIN, type CaAd, mocLabel, moDong, nhomTheo, taiExcelKpiThang, thangLabel, tongSl, vnDt,
  type BanChot, type Dem, type DongThang, type MetaBanChot,
} from "./kpiThang";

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
function BangKpi({ dong, cotNguoi, datL, quaL, coKx, mocL }: { dong: { label: string; t: Dem; cap: 0 | 1 | 2 }[]; cotNguoi: string; datL: string; quaL: string; coKx?: boolean; mocL: string }) {
  const so = (n: number) => (n ? n.toLocaleString("vi-VN") : "—");
  return (
    <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
      <table className="tbl w-full whitespace-nowrap">
        <thead>
          <tr className="bg-[var(--surface-2)]">
            <th className="text-left">{cotNguoi}</th>
            <th className="text-center" title="Mốc SLA đang so (từ 12/2026: SLA từng bước, giờ làm việc; trước đó 24 giờ liên tục bỏ Chủ nhật)">Mốc SLA</th>
            <th className="text-right">{datL}</th>
            <th className="text-right">{quaL}</th>
            {coKx && <th className="text-right" title="Quá hạn nhưng có giải trình ngoại cảnh ở bước Admin">Không xét</th>}
            <th className="text-right">Tổng xét</th>
            <th className="text-right">Tỷ lệ đạt</th>
            <th className="text-right">TB giờ</th>
            <th className="text-right" title="Tại mốc chốt còn đang chờ, đã quá hạn (không tính vào tỷ lệ)">Đang chờ quá hạn</th>
            <th className="w-full" aria-hidden="true" />
          </tr>
        </thead>
        <tbody>
          {dong.map((d, i) => (
            <tr key={i} className={`border-t border-[var(--line)] ${d.cap === 0 ? "bg-[var(--surface-2)] font-semibold" : d.cap === 2 ? "font-bold" : ""}`}>
              <td className={d.cap === 1 ? "pl-6" : ""}>{d.label}</td>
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
              <td aria-hidden="true" />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const MIEN_TEN: Record<string, string> = { MB: "Miền Bắc", MN: "Miền Nam", Khac: "Chưa rõ miền" };
function dongTheoMien(rows: DongThang[], dem: (r: DongThang[]) => Dem, nguoi: (d: DongThang) => string | null, trong: string) {
  const out: { label: string; t: Dem; cap: 0 | 1 | 2 }[] = [];
  for (const m of ["MB", "MN", "Khac"]) {
    const ds = rows.filter((d) => mienKey(d.mien) === m);
    if (!ds.length) continue;
    out.push({ label: MIEN_TEN[m], t: dem(ds), cap: 0 });
    const g = nhomTheo(ds, (d) => nguoi(d) ?? "");
    for (const k of [...g.keys()].sort((a, b) => displayName(a).localeCompare(displayName(b), "vi"))) out.push({ label: k ? displayName(k) : trong, t: dem(g.get(k)!), cap: 1 });
  }
  out.push({ label: "TỔNG", t: dem(rows), cap: 2 });
  return out;
}

// Admin theo tung viec (v1.198): mien x nguoi.
function dongCaTheoMien(ca: CaAd[]) {
  const out: { label: string; t: Dem; cap: 0 | 1 | 2 }[] = [];
  for (const m of ["MB", "MN", "Khac"]) {
    const ds = ca.filter((c) => mienKey(c.mien) === m);
    if (!ds.length) continue;
    out.push({ label: MIEN_TEN[m], t: demCa(ds), cap: 0 });
    const g = new Map<string, CaAd[]>();
    for (const c of ds) (g.get(c.nguoi) ?? g.set(c.nguoi, []).get(c.nguoi)!).push(c);
    for (const k of [...g.keys()].sort((a, b) => displayName(a).localeCompare(displayName(b), "vi"))) out.push({ label: displayName(k), t: demCa(g.get(k)!), cap: 1 });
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
        title="📅 BC KPIs tháng (bản chốt)"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* v1.208 (V9): chon thang + Giai thich -> thanh tren */}
            <CongCuTren>
            <Select value={thang} onChange={(e) => setThang(e.target.value)} className="!w-auto">
              {opts.map((o) => (
                <option key={o} value={o}>
                  Tháng {thangLabel(o)}
                  {ds?.some((x) => x.thang === o) ? " ✓" : ""}
                </option>
              ))}
            </Select>
            <GiaiThich tieuDe="Cách tính BC KPIs tháng">
              <p>
                Mốc chốt: tháng đang chạy → tính đến đúng lúc bấm tải / tính lại; tháng đã qua → tính đến 24:00 ngày cuối tháng. Dữ liệu = linh kiện <b>Kho xuất</b> trong tháng +
                linh kiện <b>Tồn</b> tại mốc chốt (VD Kho xuất 01/12 thì tháng 11 vẫn tính Tồn). Bản chốt lưu lại, các lần tải sau dùng đúng bản đó — chỉ tính lại khi bấm
                "↻ Tính lại". File Excel 5 sheet: Tổng quan KPIs · Tốc độ Admin BH · Tốc độ NV &amp; Kho · Data chi tiết · Hướng dẫn.
              </p>
            </GiaiThich>
            </CongCuTren>
            {/* v1.207: Tai / Tinh lai (tac dong) -> thanh viec day co dinh */}
            <ThanhViec
              buoc={`BC KPIs tháng ${thangLabel(thang)}`}
              moTa={dang === "tai" ? (meta ? "Đang tải…" : "Đang tính…") : dang === "tinh" ? "Đang tính lại…" : meta ? "Có bản chốt — tải ngay, hoặc Tính lại theo mốc hiện tại" : "Chưa có bản chốt — bấm Tải để tính lần đầu"}
              chinh={{ label: "⬇ Tải báo cáo Excel", onClick: () => chay(false), tat: !!dang }}
              phu={meta ? [{ label: "↻ Tính lại", onClick: () => !dang && chay(true), title: "Tính lại theo mốc chốt hiện tại, ghi đè bản cũ" }] : []}
            />
          </div>
        }
      >
        <div className="space-y-1.5 text-[13px]">
          {meta ? (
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
      {dang === "xem" && !rows && <Spinner />}

      {rows && data && (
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
                <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
                  <table className="tbl w-full whitespace-nowrap">
                    <thead>
                      <tr className="bg-[var(--surface-2)]">
                        <th className="text-left">Việc</th>
                        <th className="text-left">Tính từ → đến</th>
                        <th className="text-center">Mốc SLA</th>
                        <th className="text-right">Đạt</th>
                        <th className="text-right">Quá hạn</th>
                        <th className="text-right">Tổng việc</th>
                        <th className="text-right">Tỷ lệ đạt</th>
                        <th className="text-right">TB giờ</th>
                        <th className="w-full" aria-hidden="true" />
                      </tr>
                    </thead>
                    <tbody>
                      {VIEC_ADMIN.filter((v) => caAd.some((c) => c.task === v.key)).map((v) => {
                        const t = demCa(caAd.filter((c) => c.task === v.key));
                        return (
                          <tr key={v.key} className="border-t border-[var(--line)]">
                            <td className="font-semibold">{v.label}</td>
                            <td className="text-xs text-[var(--ink-soft)]">{v.tu_den}</td>
                            <td className="text-center text-xs font-semibold text-[var(--ink-soft)]">{mocTxt("viec", v.key)}</td>
                            <td className="text-right tabular-nums text-[var(--green-700)]">{t.dat.toLocaleString("vi-VN")}</td>
                            <td className="text-right tabular-nums text-[var(--red-600)]">{t.qua ? t.qua.toLocaleString("vi-VN") : "—"}</td>
                            <td className="text-right tabular-nums">{t.xet.toLocaleString("vi-VN")}</td>
                            <td className="text-right">
                              <TyLe v={t.ty_le} />
                            </td>
                            <td className="text-right tabular-nums">{t.tb_gio == null ? "—" : t.tb_gio.toLocaleString("vi-VN")}</td>
                            <td aria-hidden="true" />
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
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
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="tbl w-full whitespace-nowrap">
                <thead>
                  <tr className="bg-[var(--surface-2)]">
                    <th className="text-left">Bộ phận đang giữ</th>
                    {MUC_TUOI.map((m) => (
                      <th key={m} className="text-right">
                        {m}
                      </th>
                    ))}
                    <th className="text-right">Tổng</th>
                    <th className="w-full" aria-hidden="true" />
                  </tr>
                </thead>
                <tbody>
                  {[...BO_PHAN, "TỔNG"].map((bp) => {
                    const dsBp = bp === "TỔNG" ? ton : ton.filter((d) => d.bo_phan === bp);
                    return (
                      <tr key={bp} className={`border-t border-[var(--line)] ${bp === "TỔNG" ? "font-bold" : ""}`}>
                        <td>{bp}</td>
                        {MUC_TUOI.map((m, i) => {
                          const v = tongSl(dsBp.filter((d) => d.muc_tuoi === m));
                          return (
                            <td key={m} className={`text-right tabular-nums ${v && i >= 3 ? "font-semibold text-[var(--red-600)]" : v && i === 2 ? "text-[var(--amber-700)]" : ""}`}>
                              {v ? v.toLocaleString("vi-VN") : "—"}
                            </td>
                          );
                        })}
                        <td className="text-right font-semibold tabular-nums">{tongSl(dsBp).toLocaleString("vi-VN")}</td>
                        <td aria-hidden="true" />
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-1 text-[11px] text-[var(--ink-faint)]">Chi tiết theo người, miền, giai đoạn và từng linh kiện có trong file Excel.</p>
          </Card>
        </>
      )}

      {ds && ds.length > 0 && (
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
