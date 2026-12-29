import { useEffect } from "react";
import { useRoute } from "../router/Router";
import { useWorkload, type WorkloadCounts } from "../hooks/useWorkload";
import type { AppUser } from "../lib/types";
import { useDangDung } from "../hooks/useDangDung";
import { buocOf } from "../lib/buoc";
import { datCot2, datNhanh, useThanhTren } from "../gd/ThanhTren";

// 31/10/2026 ("gộp các màn có chức năng tương tự ... chỉ tập trung vào 1 số giao diện chính và tái sử dụng
// cho các vai trò"): khung dung chung cho 4 man chinh (Thung hang / Don bao hanh / Phieu tra / Quan tri).
// Moi man = 1 tap tab theo giai doan; moi tab tu khai bao vai tro nao thay + hang doi nao dem so viec.
// Tab dang mo nam tren URL (#/phieu-tra?tab=cho_kt) -> link / F5 / nut Back giu dung tab. Khong co ?tab thi
// mo tab dau tien CO VIEC cua vai tro, khong co viec thi tab dau tien vai tro duoc thay.

export interface TabDef {
  key: string;
  label: string;
  show: (u: AppUser) => boolean;
  countKeys?: (keyof WorkloadCounts)[];
  // 02/12/2026 (v1.190): so canh bao phu (pill do "⚠ n <warnLabel>") ben canh so ton, vd thung nhap chua co ma EO.
  warnKeys?: (keyof WorkloadCounts)[];
  warnLabel?: string;
  hint?: string; // mo ta ngan (tooltip)
  // 16/11/2026: buoc (giai_doan) tab nay tuong ung -> hien so buoc + so don qua SLA buoc tren tab (loc theo buoc dang dung).
  buoc?: string[];
  // v1.224: tab nay la NHANH cua muc dang mo (ve ngay duoi muc o cot 2) - co dem so van la nhanh, khong vao nhom "Theo giai đoạn".
  nhanh?: boolean;
  // v1.253: TAB CON cua muc nay -> tab chu tren thanh tren, luu o ?muc= tren URL (chi dung khi thanh tren chua co tab khac). Man tu doc ?muc=.
  con?: { k: string; l: string }[];
  render: () => React.ReactNode;
}
export const mucDangMo = (con: { k: string }[], query: URLSearchParams) => con.find((x) => x.k === query.get("muc"))?.k ?? con[0]?.k;

export function visibleTabs(tabs: TabDef[], u: AppUser): TabDef[] {
  return tabs.filter((t) => t.show(u));
}

export function TabScreen({ user, tabs, title, actions, nhomNhan = "Theo giai đoạn", tabNhanh = false }: { user: AppUser; tabs: TabDef[]; title: string; actions?: React.ReactNode; nhomNhan?: string; tabNhanh?: boolean }) {
  const { path, query, nav } = useRoute();
  const { counts } = useWorkload();
  const vis = visibleTabs(tabs, user);
  const countOf = (t: TabDef) => (t.countKeys ?? []).reduce((s, k) => s + (counts[k] ?? 0), 0);
  const coBuoc = vis.some((t) => t.buoc?.length);
  const dd = useDangDung(coBuoc, false);
  const want = query.get("tab") || "";
  const active = vis.find((t) => t.key === want) ?? vis.find((t) => countOf(t) > 0) ?? vis[0];

  // Giu cac tham so khac tren URL (vd ?trang_thai= cua Tra cuu) khi doi tab thi bo di.
  // 04/11/2026: giu ?ktv= (menu 2 danh sach KTV) khi doi tab.
  const go = (key: string) => {
    const k = query.get("ktv");
    nav(`${path}?tab=${key}${k ? `&ktv=${encodeURIComponent(k)}` : ""}`);
  };
  // Chua co ?tab (vd bam menu) -> ghi tab mac dinh len URL de F5 / chia se link giu dung tab.
  useEffect(() => {
    if (active && want !== active.key && !vis.some((t) => t.key === want)) {
      const qs = new URLSearchParams(query);
      qs.set("tab", active.key);
      window.location.replace(`#${path}?${qs.toString()}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?.key, want, path]);

  // v1.206 giao dien Apple / khung 3 cot: tieu de len thanh tren, danh sach tab = 1 nhom trong COT 2 (menu phu: ten trai - so phai,
  // muc chon vach xanh); dien thoai cot 2 thanh hang vien thuoc cuon ngang. Giu nguyen: so viec, "B<so buoc>", ⏰ so don qua SLA buoc,
  // ⚠ canh bao phu, tooltip giai thich tab, ?tab= tren URL. Nut "actions" (vd File import Odoo) dat tren thanh tren.
  // v1.213 (chu he thong 07/12/2026 "Thu gon thanh menu 2. 1 so tab day len tab topbaner"): tab HANG DOI VIEC (co dem so viec / gan buoc)
  // o lai cot 2; tab TRA CUU / KET THUC (khong dem, khong buoc - vd Moi giai doan, Don xong, Don huy) len TAB CHU tren thanh tren.
  // Man khong co tab hang doi nao (vd Quan tri - danh muc) giu nguyen ca bo o cot 2.
  // v1.224 (12/12/2026 - "trong danh sách "Đơn bảo hành" => thêm danh sách nhánh (đơn tôi đang xử lý + chuyển các tab ở top xuống menu nhánh)"):
  // tabNhanh = cac tab tra cuu / ket thuc (truoc len thanh tren) + tab danh dau `nhanh` ve thanh NHANH ngay duoi muc dang mo o cot 2.
  const laHangDoi = (t: TabDef) => !t.nhanh && !!(t.countKeys?.length || t.buoc?.length || t.warnKeys?.length);
  const coHangDoi = vis.some(laHangDoi);
  const tabCot2 = coHangDoi ? vis.filter(laHangDoi) : vis.filter((t) => !t.nhanh);
  const tabPhu = coHangDoi ? vis.filter((t) => !laHangDoi(t)) : vis.filter((t) => t.nhanh);
  const tabTren = tabNhanh ? [] : tabPhu;
  const tabNh = tabNhanh ? tabPhu : vis.filter((t) => t.nhanh && !tabPhu.includes(t));
  const khoaTren = tabTren.map((t) => t.key + ":" + t.label).join("|");
  const con = !tabTren.length ? active?.con : undefined;
  const muc = con ? mucDangMo(con, query) : undefined;
  useThanhTren(
    {
      tieuDe: title.replace(/^\p{Extended_Pictographic}️?\s*/u, ""),
      sau: actions || undefined,
      tabs: tabTren.length ? tabTren.map((t) => ({ k: t.key, l: t.label })) : con,
      tab: con ? muc : active?.key,
      onTab: con ? (k) => nav(`${path}?tab=${active.key}&muc=${k}`) : go,
    },
    [title, actions, khoaTren, active?.key, muc, path, query.get("ktv")],
  );
  const c2 = active ? (
    <div className="c2-tabs">
      <div className="grp tab-hint">{nhomNhan}</div>
      {tabCot2.map((t) => {
        const n = countOf(t);
        const on = t.key === active.key;
        const soBuoc = t.buoc?.length ? [...new Set(t.buoc.map((g) => buocOf(g)?.so).filter(Boolean))].join("/") : "";
        const st = t.buoc?.length ? dd.of(t.buoc) : null;
        const w = (t.warnKeys ?? []).reduce((s, k) => s + (counts[k] ?? 0), 0);
        return (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={on}
            className={`it${on ? " on" : ""}`}
            onClick={() => go(t.key)}
            title={`${soBuoc ? `Bước ${soBuoc} · ` : ""}${t.hint || t.label}${st && st.tong ? `
${st.tong} đơn đang dừng · ${st.qua_han} quá SLA bước${st.tam_dung ? ` · ${st.tam_dung} tạm dừng chờ hàng` : ""}` : ""}${w > 0 ? `
⚠ ${w} ${t.warnLabel || "cần xử lý"}` : ""}`}
          >
            {soBuoc && <span className="tb-b">B{soBuoc}</span>}
            <span className="l">{t.label}</span>
            {st && st.qua_han > 0 && <span className="n cb" title={`${st.qua_han} đơn quá SLA bước`}>⏰{st.qua_han}</span>}
            {w > 0 && <span className="n cam" title={`${w} ${t.warnLabel || "cần xử lý"}`}>⚠{w}</span>}
            {n > 0 ? <span className="n red">{n}</span> : null}
          </button>
        );
      })}
    </div>
  ) : null;
  const nh = active && tabNh.length ? (
    <div className="c2-nhanh" role="tablist" aria-label="Nhánh">
      {tabNh.map((t) => {
        const n = countOf(t);
        const on = t.key === active.key;
        return (
          <button key={t.key} type="button" role="tab" aria-selected={on} className={`it nh${on ? " on" : ""}`} onClick={() => go(t.key)} title={t.hint || t.label}>
            <span className="l">{t.label}</span>
            {n > 0 ? <span className="n red">{n}</span> : null}
          </button>
        );
      })}
    </div>
  ) : null;
  useEffect(() => {
    datCot2(tabCot2.length ? c2 : null);
    datNhanh(nh);
  });
  useEffect(() => () => { datCot2(null); datNhanh(null); }, []);

  if (!active) return null;
  return <div key={active.key}>{active.render()}</div>;
}
