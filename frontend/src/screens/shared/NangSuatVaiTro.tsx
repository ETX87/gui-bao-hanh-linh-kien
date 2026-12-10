import { useMemo } from "react";
import { displayName } from "../../hooks/useUserNames";
import { Card } from "../../ui/primitives";
import { useLocTaiCho, ThLoc, DongLoc, type CotLoc, type LocCoBan } from "../../ui/LocTaiCho";
import { dongNguoi, dongThaoTac, kyTxt, nhom, tongNs, VAI_NS, VAI_NS_ICON, VAI_NS_LABEL, type BaoCaoNs, type DongNguoi, type DongTt, type TongNs } from "./nangSuat";

// 10/12/2026 (v1.222) - tab "Nang suat theo vai tro" cua BC KPIs thang. Du lieu: GET /bao-cao-kpi-thang/nang-suat (tinh truc tiep tu nhat ky).

const so = (n: number) => (n ? n.toLocaleString("vi-VN") : "—");
function TyLe({ v }: { v: number | null }) {
  if (v == null) return <span className="text-[var(--ink-faint)]">—</span>;
  const p = v * 100;
  const tone = p >= 95 ? "text-[var(--green-700)]" : p >= 85 ? "text-[var(--amber-700)]" : "text-[var(--red-600)]";
  return <span className={`font-bold tabular-nums ${tone}`}>{p.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%</span>;
}

function TheVai({ label, icon, s, top }: { label: string; icon: string; s: TongNs; top: { t: string; n: number; tc: boolean }[] }) {
  return (
    <div className="rounded-2xl bg-[var(--surface-2)] p-3">
      <div className="flex items-baseline justify-between gap-2">
        <div className="text-[13px] font-bold">
          {icon} {label}
        </div>
        <div className="text-[11px] text-[var(--ink-faint)]">{s.doi_tuong.toLocaleString("vi-VN")} đối tượng</div>
      </div>
      <div className="mt-1 flex items-end gap-3">
        <div>
          <div className="text-2xl font-bold tabular-nums">{s.tong.toLocaleString("vi-VN")}</div>
          <div className="text-[11px] text-[var(--ink-soft)]">tổng thao tác</div>
        </div>
        <div>
          <div className="text-2xl">
            <TyLe v={s.ty_le} />
          </div>
          <div className="text-[11px] text-[var(--ink-soft)]">trong SLA ({s.dat.toLocaleString("vi-VN")}/{s.xet.toLocaleString("vi-VN")})</div>
        </div>
        <div>
          <div className={`text-2xl font-bold tabular-nums ${s.qua_khong_gt ? "text-[var(--red-600)]" : "text-[var(--ink-faint)]"}`}>{s.qua_khong_gt.toLocaleString("vi-VN")}</div>
          <div className="text-[11px] text-[var(--ink-soft)]">quá hạn không giải trình</div>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {top.map((x) => (
          <span key={x.t} className={`rounded-full px-2 py-0.5 text-[11px] ${x.tc ? "bg-[var(--red-50,#ffe7e5)] text-[var(--red-600)]" : "bg-black/[.05] text-[var(--ink-body)]"}`}>
            {x.t} <b className="tabular-nums">{x.n.toLocaleString("vi-VN")}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

// Cot so dung chung 2 bang.
function cotSo<T extends { s: TongNs }>(): CotLoc<T>[] {
  return [
    { key: "tong", label: "Tổng thao tác", kieu: "number", get: (d) => d.s.tong },
    { key: "dt", label: "Số đối tượng", kieu: "number", get: (d) => d.s.doi_tuong },
    { key: "duyet", label: "Duyệt / xong", kieu: "number", get: (d) => d.s.duyet },
    { key: "tc", label: "Từ chối", kieu: "number", get: (d) => d.s.tu_choi },
    { key: "khac", label: "Khác", kieu: "number", get: (d) => d.s.khac },
    { key: "dat", label: "Trong SLA", kieu: "number", get: (d) => d.s.dat },
    { key: "qua", label: "Quá hạn", kieu: "number", get: (d) => d.s.qua },
    { key: "tyle", label: "Tỷ lệ SLA", kieu: "number", get: (d) => d.s.ty_le },
    { key: "kgt", label: "Quá hạn không GT", kieu: "number", get: (d) => d.s.qua_khong_gt },
    { key: "tb", label: "TB giờ", kieu: "number", get: (d) => d.s.tb_gio },
  ];
}
function ThSo({ L }: { L: LocCoBan }) {
  return (
    <>
      {["tong", "dt", "duyet", "tc", "khac", "dat", "qua", "tyle", "kgt", "tb"].map((k) => (
        <ThLoc key={k} L={L} k={k} className="text-right" />
      ))}
    </>
  );
}
function TdSo({ s, dam }: { s: TongNs; dam?: boolean }) {
  return (
    <>
      <td className="text-right font-semibold tabular-nums">{s.tong.toLocaleString("vi-VN")}</td>
      <td className="text-right tabular-nums">{so(s.doi_tuong)}</td>
      <td className="text-right tabular-nums text-[var(--green-700)]">{so(s.duyet)}</td>
      <td className="text-right tabular-nums text-[var(--red-600)]">{so(s.tu_choi)}</td>
      <td className="text-right tabular-nums text-[var(--ink-soft)]">{so(s.khac)}</td>
      <td className="text-right tabular-nums text-[var(--green-700)]">{so(s.dat)}</td>
      <td className="text-right tabular-nums text-[var(--red-600)]">{so(s.qua)}</td>
      <td className="text-right">
        <TyLe v={s.ty_le} />
      </td>
      <td className={`text-right tabular-nums ${s.qua_khong_gt ? "font-bold text-[var(--red-600)]" : ""} ${dam ? "font-bold" : ""}`}>{so(s.qua_khong_gt)}</td>
      <td className="text-right tabular-nums">{s.tb_gio == null ? "—" : s.tb_gio.toLocaleString("vi-VN")}</td>
    </>
  );
}

function BangThaoTac({ b }: { b: BaoCaoNs }) {
  const dong = useMemo(() => dongThaoTac(b), [b]);
  const cots = useMemo<CotLoc<DongTt>[]>(
    () => [
      { key: "vai", label: "Vai trò", kieu: "multi", get: (d) => VAI_NS_LABEL[d.v] },
      { key: "luong", label: "Luồng", kieu: "multi", get: (d) => d.l },
      { key: "tt", label: "Thao tác", kieu: "text", get: (d) => d.t },
      { key: "buoc", label: "Bước tính SLA", kieu: "multi", get: (d) => (d.gd ? (b.buoc[d.gd] ?? d.gd) : "— không xét SLA") },
      ...cotSo<DongTt>(),
    ],
    [b],
  );
  const L = useLocTaiCho(dong, cots);
  const tong = tongNs(b.rows);
  return (
    <>
      <DongLoc L={L} donVi="thao tác" />
      <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
        <table className="tbl w-full whitespace-nowrap">
          <thead>
            <tr className="bg-[var(--surface-2)]">
              <ThLoc L={L} k="vai" className="text-left" />
              <ThLoc L={L} k="luong" className="text-left" />
              <ThLoc L={L} k="tt" className="text-left" />
              <ThSo L={L} />
              <ThLoc L={L} k="buoc" className="w-full text-left" />
            </tr>
          </thead>
          <tbody>
            {L.rows.map((d) => (
              <tr key={`${d.v}|${d.l}|${d.t}`} className="border-t border-[var(--line)]">
                <td className="font-semibold">
                  {VAI_NS_ICON[d.v]} {VAI_NS_LABEL[d.v]}
                </td>
                <td className="text-xs text-[var(--ink-soft)]">{d.l}</td>
                <td className={d.k === "tu_choi" ? "text-[var(--red-600)]" : ""}>{d.t}</td>
                <TdSo s={d.s} />
                <td className="text-xs text-[var(--ink-soft)]">{d.gd ? `${b.buoc[d.gd] ?? d.gd} · SLA ${b.sla[d.gd] ?? "—"}h` : "—"}</td>
              </tr>
            ))}
            <tr className="border-t border-[var(--line)] bg-[var(--surface-2)] font-bold">
              <td colSpan={3}>TỔNG (toàn bộ)</td>
              <TdSo s={tong} dam />
              <td />
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}

function BangNguoi({ b }: { b: BaoCaoNs }) {
  const dong = useMemo(() => dongNguoi(b.rows), [b]);
  const cots = useMemo<CotLoc<DongNguoi>[]>(
    () => [
      { key: "vai", label: "Vai trò", kieu: "multi", get: (d) => VAI_NS_LABEL[d.v] },
      { key: "nguoi", label: "Người xử lý", kieu: "text", get: (d) => `${displayName(d.n)} ${d.n}` },
      ...cotSo<DongNguoi>(),
    ],
    [],
  );
  const L = useLocTaiCho(dong, cots);
  return (
    <>
      <DongLoc L={L} donVi="người" />
      <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
        <table className="tbl w-full whitespace-nowrap">
          <thead>
            <tr className="bg-[var(--surface-2)]">
              <ThLoc L={L} k="vai" className="text-left" />
              <ThLoc L={L} k="nguoi" className="text-left" />
              <ThSo L={L} />
              <th className="w-full" aria-hidden="true" />
            </tr>
          </thead>
          <tbody>
            {L.rows.map((d) => (
              <tr key={`${d.v}|${d.n}`} className="border-t border-[var(--line)]">
                <td className="text-xs font-semibold">
                  {VAI_NS_ICON[d.v]} {VAI_NS_LABEL[d.v]}
                </td>
                <td className="font-semibold" title={d.n}>
                  {displayName(d.n)}
                </td>
                <TdSo s={d.s} />
                <td aria-hidden="true" />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function NangSuatVaiTro({ b }: { b: BaoCaoNs }) {
  const theTheoVai = useMemo(() => {
    const g = nhom(b.rows, (r) => r.v);
    return VAI_NS.filter((v) => g.has(v)).map((v) => {
      const ds = g.get(v)!;
      const tt = [...nhom(ds, (r) => r.t)].map(([t, x]) => ({ t, n: x.length, tc: x[0].k === "tu_choi" })).sort((a, c) => c.n - a.n);
      return { v, s: tongNs(ds), top: tt.slice(0, 6) };
    });
  }, [b]);
  if (b.pham_vi && !b.pham_vi.length) return <Card title="👥 Năng suất xử lý theo vai trò"><p className="text-[13px] text-[var(--ink-soft)]">Tài khoản chưa có vai trò Kế toán / Kho / NV sửa chữa nên không có số liệu để xem.</p></Card>;
  if (!b.rows.length) return <Card title="👥 Năng suất xử lý theo vai trò"><p className="text-[13px] text-[var(--ink-soft)]">Tháng này chưa có thao tác nào được ghi nhận.</p></Card>;
  return (
    <div className="space-y-3">
      <p className="text-[12px] text-[var(--ink-faint)]">
        {kyTxt(b)} · {b.rows.length.toLocaleString("vi-VN")} lượt xử lý
        {b.pham_vi && <> · bạn xem được vai trò: <b>{b.pham_vi.map((v) => VAI_NS_LABEL[v]).join(", ")}</b></>}.
      </p>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
        {theTheoVai.map((x) => (
          <TheVai key={x.v} label={VAI_NS_LABEL[x.v]} icon={VAI_NS_ICON[x.v]} s={x.s} top={x.top} />
        ))}
      </div>
      <Card title="🧩 Theo vai trò × luồng × thao tác">
        <BangThaoTac b={b} />
      </Card>
      <Card title="👤 Theo người xử lý">
        <BangNguoi b={b} />
      </Card>
    </div>
  );
}
