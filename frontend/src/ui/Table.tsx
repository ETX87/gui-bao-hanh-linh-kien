import { useState, type ReactNode } from "react";
import { EmptyState } from "./primitives";
import { useIsMobile } from "../hooks/useIsMobile";
import { ColHeader, colActive, type ColFilter } from "./ColumnFilter";
import type { ListFilters } from "./FilterBar";
import { SaoMa, laCotMa } from "./SaoMa";

// Bang du lieu dung chung.
// - Desktop (>=768px): 1 dong khong xuong dong (nowrap + cuon ngang), click dong mo chi tiet.
// - Mobile (<768px): moi dong render thanh 1 THE xep doc (cot dau la tieu de, cac cot con lai la
//   cap nhan-gia tri) - Phat hien 6 vong ra soat UX: truoc day chi cuon ngang, tren dien thoai
//   giau 4/6 cot ra ngoai man, KTV/Giam sat tra cuu khong thay SLA/mo ta loi.
// Moi cot co the tu chan click lan len dong bang <StopClick> (dung cho checkbox/nut long trong dong).

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
  // hideOnMobileCard: khong hien cap nhan-gia tri nay trong the mobile (vd cot rong toan "—", hoac
  // cot dieu khien khong co header).
  hideOnMobileCard?: boolean;
  // 13/11/2026 (bang kieu Excel): bo loc + khoa sap xep tren tieu de cot (can truyen `flt` cho Table).
  filter?: ColFilter;
  sortKey?: string;
}

// v1.206 giao dien Apple (skill khung-giao-dien-3t): markup bang demo - khung .tw (bo 16, bong + vien vong 1px), tieu de dinh kinh mo
// VIET HOA 11.5px, dong ke mo, hover xanh nhat, cot dang loc to cam (th.act); dien thoai (< 980px) -> the .mcard BO CUC CO DINH:
// dong 1 = cot dau (ma) dam; dong 2 = khach / KTV / linh kien (xam); dong 3 = trang thai / SLA / canh bao (huy hieu);
// cuoi = luoi o nho nhan VIET HOA (cac cot con lai); nut thao tac tren dong o day the. Loc / sap xep van gui server (ExcelToolbar).
const RE_BADGE = /trạng thái|giai đoạn|sla|cảnh báo|tình trạng|kết quả|bước/i;
const RE_SUB = /khách|ktv|người gửi|linh kiện|^lk|sản phẩm|tên/i;
// v1.228: coDinh = bang tu cuon ben trong khung (cao toi da theo man hinh) -> dong tieu de + loc cot luon dinh tren cung.
// v1.233: nutCot = nut ⚙ cai dat cot (ui/CotBang) dat o o tieu de dau bang; keoCot = keo tha tieu de cot de doi vi tri (cot trong `ghim` khong keo).
export function Table<T>({ columns, rows, rowKey, onRowClick, emptyText, flt, coDinh, nutCot, keoCot }: { columns: Column<T>[]; rows: T[]; rowKey: (row: T) => string; onRowClick?: (row: T) => void; emptyText?: string; flt?: ListFilters; coDinh?: boolean; nutCot?: ReactNode; keoCot?: { ghim: string[]; onKeo: (tu: string, den: string) => void } }) {
  const [keoTu, setKeoTu] = useState<string | null>(null);
  const [keoTren, setKeoTren] = useState<string | null>(null);
  const isMobile = useIsMobile();
  // Bang co bo loc tieu de cot: van ve tieu de khi rong (de bo loc / sap xep dang chon con nhin thay).
  if (rows.length === 0 && (isMobile || !flt)) return <EmptyState text={emptyText || "Không có dữ liệu."} />;
  if (isMobile) {
    const [head, ...rest] = columns;
    const shown = rest.filter((c) => !c.hideOnMobileCard);
    // Cot khong co header = cot dieu khien (nut hanh dong tren dong) - render o cuoi the, khong nhan.
    const actionCols = shown.filter((c) => !c.header);
    const labelled = shown.filter((c) => c.header);
    const badgeCols = labelled.filter((c) => RE_BADGE.test(c.header));
    const subCols = labelled.filter((c) => !RE_BADGE.test(c.header) && RE_SUB.test(c.header)).slice(0, 2);
    const metaCols = labelled.filter((c) => !badgeCols.includes(c) && !subCols.includes(c));
    const rong = (v: ReactNode) => v === null || v === undefined || v === "" || v === "—" || v === false;
    return (
      <div className="mcards mc-the">
        {rows.map((row) => {
          const subs = subCols.map((c) => c.render(row)).filter((v) => !rong(v));
          const badges = badgeCols.map((c) => ({ c, v: c.render(row) })).filter((x) => !rong(x.v));
          const metas = metaCols.map((c) => ({ c, v: c.render(row) })).filter((x) => !rong(x.v));
          const acts = actionCols.map((c) => ({ c, v: c.render(row) })).filter((x) => !rong(x.v));
          return (
            <div key={rowKey(row)} onClick={onRowClick ? () => onRowClick(row) : undefined} className={`mcard${onRowClick ? " ck" : ""}`}>
              {head && (
                <div className="r1">
                  <div className="t">
                    {head.render(row)}
                    {laCotMa(head.key, head.header || "id") && <SaoMa />}
                  </div>
                </div>
              )}
              {subs.length > 0 && (
                <div className="r2">
                  {subs.map((v, i) => (
                    <span key={i}>
                      {i > 0 && " · "}
                      {v}
                    </span>
                  ))}
                </div>
              )}
              {badges.length > 0 && (
                <div className="r3">
                  {badges.map(({ c, v }) => (
                    <span key={c.key} title={c.header}>
                      {v}
                    </span>
                  ))}
                </div>
              )}
              {metas.length > 0 && (
                <div className="r4">
                  {metas.map(({ c, v }) => (
                    <div key={c.key}>
                      <i>{c.header}</i>
                      {v}
                    </div>
                  ))}
                </div>
              )}
              {acts.length > 0 && (
                <div className="r5">
                  {acts.map(({ c, v }) => (
                    <span key={c.key}>{v}</span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }
  // 09/10/2026 ("Chuyen cac button xu ly cong viec uu tien o ben trai, sau cac ma ID don"): cot nut
  // hanh dong (cot khong header) dua len ngay sau cot dau tien (ma ID) tren bang desktop.
  const [first, ...others] = columns;
  const ordered = first ? [first, ...others.filter((c) => !c.header), ...others.filter((c) => c.header)] : columns;
  // O dau tieu de: neu cot dau khong co tieu de (o tick) -> nut ⚙ nam trong o do; con lai them 1 cot hep o dau chua nut.
  const nutRieng = !!nutCot && !!first && !!first.header;
  const keoDuoc = (c: Column<T>) => !!keoCot && !!c.header && !keoCot.ghim.includes(c.key);
  return (
    // Cot dem cuoi (c-pad, rong 100%) hut khoang du - cac cot that xit nhau canh trai (Phat hien 11 vong ra soat UX).
    <div className={`tw tw-app${coDinh ? " tw-co-dinh" : ""}`}>
      <table className="tbl">
        <thead>
          <tr>
            {nutRieng && <th className="th-cot">{nutCot}</th>}
            {ordered.map((c) => (
              <th
                key={c.key}
                className={`${c.filter && flt && colActive(flt, c.filter) ? "act " : ""}${keoDuoc(c) ? "keo-duoc " : ""}${keoTren === c.key && keoTu !== c.key ? "keo-tren " : ""}${c.className || ""}`}
                draggable={keoDuoc(c) || undefined}
                title={keoDuoc(c) ? "Kéo thả để đổi vị trí cột" : undefined}
                onDragStart={keoDuoc(c) ? (e) => { setKeoTu(c.key); e.dataTransfer.effectAllowed = "move"; } : undefined}
                onDragOver={keoTu && keoDuoc(c) ? (e) => { e.preventDefault(); setKeoTren(c.key); } : undefined}
                onDrop={keoTu && keoDuoc(c) ? (e) => { e.preventDefault(); keoCot!.onKeo(keoTu, c.key); setKeoTu(null); setKeoTren(null); } : undefined}
                onDragEnd={keoDuoc(c) ? () => { setKeoTu(null); setKeoTren(null); } : undefined}
              >
                {c.header ? <ColHeader col={{ key: c.key, label: c.header, filter: c.filter, sortKey: c.sortKey }} flt={flt} /> : c === first ? nutCot ?? "" : "Thao tác"}
              </th>
            ))}
            <th className="c-pad" aria-hidden="true" />
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={ordered.length + 1 + (nutRieng ? 1 : 0)} className="empty">
                {emptyText || "Không có dữ liệu."}
              </td>
            </tr>
          )}
          {rows.map((row) => (
            <tr key={rowKey(row)} onClick={onRowClick ? () => onRowClick(row) : undefined} className={onRowClick ? "ck" : undefined}>
              {nutRieng && <td className="td-cot" />}
              {ordered.map((c) => (
                <td key={c.key} className={c.className || undefined}>
                  {/* v1.220: cot ma / ID -> nut ⧉ sao chep canh gia tri (ui/SaoMa) */}
                  {(c === first || c.header) && laCotMa(c.key, c.header) ? (
                    <span className="inline-flex max-w-full items-center">
                      <span className="min-w-0">{c.render(row)}</span>
                      <SaoMa />
                    </span>
                  ) : (
                    c.render(row)
                  )}
                </td>
              ))}
              <td className="c-pad" aria-hidden="true" />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Boc control (checkbox/nut) trong 1 o de KHONG kich hoat onRowClick cua dong cha.
export function StopClick({ children }: { children: ReactNode }) {
  return <span onClick={(e) => e.stopPropagation()}>{children}</span>;
}
