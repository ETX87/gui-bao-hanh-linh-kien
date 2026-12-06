import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { TamTruot, gocGd, useDangKyDock } from "../gd/ThanhTren";
import { useTrongPopup } from "../ui/Modal";

/**
 * THANH VIEC GHIM DAY - v0.177 DUNG markup .dock cua demo (updDock): trai = buoc (.stepp den) + vai tro (.role cam) + mo ta 1 dong (.msg);
 * 1 nut chinh vang (.btn.pri.sm); phai = toi da 3 thao tac phu (.dact) + "⋯" (tam truot phai: moi thao tac phu);
 * dien thoai: chi nut chinh + nut ⋯ tron (.more) -> tam day danh sach thao tac (.sheet .alist) + "Huỷ".
 * position fixed (CSS demo), left = var(--dl) cua .app. Trang co thanh viec: .main bo class nodock (khung tu chua day 110px).
 */
export interface ViecPhu { label: ReactNode; onClick: () => void; nguyHiem?: boolean; title?: string }
export function ThanhViec({ buoc, vaiTro, moTa, chinh, phu = [], hienPhu = 3, buocXanh }: {
  buoc: ReactNode; vaiTro?: ReactNode; moTa?: ReactNode;
  chinh?: { label: ReactNode; onClick: () => void; title?: string; tat?: boolean; ngan?: ReactNode } | null;
  phu?: ViecPhu[];
  /** so thao tac phu hien thang tren may tinh (con lai vao ⋯) - demo 3 */
  hienPhu?: number;
  /** buoc dang chon nhieu dong (demo stepCls 'blue': nen muc chu vang) */
  buocXanh?: boolean;
}) {
  const trongPopup = useTrongPopup();
  if (trongPopup) return <ThanhViecTrongPopup buoc={buoc} moTa={moTa} chinh={chinh} phu={phu} />;
  return <ThanhViecDay buoc={buoc} vaiTro={vaiTro} moTa={moTa} chinh={chinh} phu={phu} hienPhu={hienPhu} buocXanh={buocXanh} />;
}

/** v1.206 (app Bao hanh 3T): man dung chung mo ben trong popup -> thao tac hien thanh hang nut trong noi dung (thanh day bi popup che). */
function ThanhViecTrongPopup({ buoc, moTa, chinh, phu = [] }: { buoc: ReactNode; moTa?: ReactNode; chinh?: { label: ReactNode; onClick: () => void; title?: string; tat?: boolean; ngan?: ReactNode } | null; phu?: ViecPhu[] }) {
  if (!chinh && !phu.length) return null;
  return (
    <div className="dock-in" role="region" aria-label="Việc cần làm">
      <span className="msg"><b>{buoc}</b>{moTa ? <> · {moTa}</> : null}</span>
      {phu.map((x, i) => <button key={i} className={`btn sm${x.nguyHiem ? " warn-o" : ""}`} title={x.title} onClick={x.onClick}>{x.label}</button>)}
      {chinh && <button className="btn pri sm" disabled={chinh.tat} onClick={chinh.onClick} title={chinh.title}>{chinh.label}</button>}
    </div>
  );
}

function ThanhViecDay({ buoc, vaiTro, moTa, chinh, phu = [], hienPhu = 3, buocXanh }: {
  buoc: ReactNode; vaiTro?: ReactNode; moTa?: ReactNode;
  chinh?: { label: ReactNode; onClick: () => void; title?: string; tat?: boolean; ngan?: ReactNode } | null;
  phu?: ViecPhu[]; hienPhu?: number; buocXanh?: boolean;
}) {
  useDangKyDock();
  const [mo, setMo] = useState<null | "may" | "dt">(null);
  const chay = (x: ViecPhu) => { setMo(null); x.onClick(); };
  return (
    <div className="dock gd-p" role="region" aria-label="Việc cần làm">
      <div className="dinfo">
        <div className="drow"><span className={`stepp${buocXanh ? " blue" : ""}`}>{buoc}</span>{vaiTro && <span className="role">{vaiTro}</span>}</div>
        {moTa && <span className="msg">{moTa}</span>}
      </div>
      {/* v1.208 (V14): dien thoai dung nhan ngan (chinh.ngan) de dong "Buoc · ten" khong bi cat */}
      {chinh && (
        <button className="btn pri sm" disabled={chinh.tat} onClick={chinh.onClick} title={chinh.title}>
          {chinh.ngan ? (
            <>
              <span className="tv-dai">{chinh.label}</span>
              <span className="tv-ngan">{chinh.ngan}</span>
            </>
          ) : (
            chinh.label
          )}
        </button>
      )}
      <div className="sp" />
      <div className="dact">
        {phu.slice(0, hienPhu).map((x, i) => <button key={i} className={`btn sm${x.nguyHiem ? " warn-o" : ""}`} title={x.title} onClick={x.onClick}>{x.label}</button>)}
        {phu.length > hienPhu && <button className="btn sm" onClick={() => setMo("may")}>⋯</button>}
      </div>
      {phu.length > 0 && <button className="more" aria-label="Thao tác khác" onClick={() => setMo("dt")}>⋯</button>}
      {mo === "may" && (
        <TamTruot tieuDe={<>{buoc} — thao tác khác</>} onClose={() => setMo(null)}>
          <div className="alist">{phu.map((x, i) => <button key={i} className={`btn${x.nguyHiem ? " warn-o" : ""}`} onClick={() => chay(x)}>{x.label}</button>)}</div>
        </TamTruot>
      )}
      {mo === "dt" && createPortal(<>
        <div className="scrim open" onClick={() => setMo(null)} />
        <div className="sheet gd-p open" role="dialog" aria-label="Thao tác khác"><div className="grab" /><h5>{buoc} — thao tác khác</h5>
          <div className="alist">
            {phu.map((x, i) => <button key={i} className={`btn${x.nguyHiem ? " warn-o" : ""}`} onClick={() => chay(x)}>{x.label}</button>)}
            <button className="btn" style={{ fontWeight: 600, marginTop: 4 }} onClick={() => setMo(null)}>Huỷ</button>
          </div>
        </div>
      </>, gocGd())}
    </div>
  );
}
