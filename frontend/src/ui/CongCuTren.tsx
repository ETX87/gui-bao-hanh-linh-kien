import { useId, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { TamTruot, useChiemTb, useMayTinh } from "../gd/ThanhTren";

/**
 * v1.208 (V9 - danh gia giao dien 06/12/2026): cong cu LOC / XEM cua man khong dung bang chung (bao cao: chon thang, khoang ngay, Gop / Tach, Mo het, Excel)
 * -> dua len o #tb-tren cua thanh tren (may tinh >= 980px). Dien thoai: hien tai cho (hang nut cuon). Skill khung-giao-dien-3t "tim / loc / xem o TREN".
 */
export function CongCuTren({ children }: { children: ReactNode }) {
  const id = useId();
  const tb = useChiemTb(id, useMayTinh());
  if (tb) return createPortal(<div className="tb-noi gd-p">{children}</div>, tb);
  return <div className="flex flex-wrap items-center gap-2 mb-2">{children}</div>;
}

/** Nut "ⓘ Giai thich" (demo "? Giai thich"): doan giai thich so lieu dai -> tam truot, khong chiem dau trang. */
export function GiaiThich({ tieuDe = "Giải thích số liệu", children }: { tieuDe?: string; children: ReactNode }) {
  const [mo, setMo] = useState(false);
  return (
    <>
      <button type="button" className="btn sm" onClick={() => setMo(true)} title={tieuDe}>
        ⓘ Giải thích
      </button>
      {mo && (
        <TamTruot tieuDe={tieuDe} onClose={() => setMo(false)}>
          <div className="space-y-2 text-[13.5px] leading-relaxed text-[var(--ink-body)]">{children}</div>
        </TamTruot>
      )}
    </>
  );
}
