import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { TamTruot, useMayTinh } from "../gd/ThanhTren";

/**
 * v1.208 (V9 - danh gia giao dien 06/12/2026): cong cu LOC / XEM cua man khong dung bang chung (bao cao: chon thang, khoang ngay, Gop / Tach, Mo het, Excel)
 * -> dua len o #tb-tren cua thanh tren (may tinh >= 980px). Dien thoai: hien tai cho (hang nut cuon). Skill khung-giao-dien-3t "tim / loc / xem o TREN".
 */
export function CongCuTren({ children }: { children: ReactNode }) {
  // v1.210: dai mong thu 2 (#tb-tren2). v1.219: #tb-tren2 nay NAM TRONG thanh tren (canh o cong cu bang) - khong con dai rieng chiem 1 dong.
  const may = useMayTinh();
  const [, ve] = useState(0);
  useEffect(() => {
    if (may && !document.getElementById("tb-tren2")) {
      const t = setTimeout(() => ve((x) => x + 1), 50);
      return () => clearTimeout(t);
    }
  }, [may]);
  const tb = may ? document.getElementById("tb-tren2") : null;
  if (tb) return createPortal(<div className="tb-noi gd-p">{children}</div>, tb);
  return <div className="flex flex-wrap items-center gap-2 mb-2">{children}</div>;
}

/** Nut "ⓘ Giai thich" (demo "? Giai thich"): doan giai thich so lieu dai -> tam truot, khong chiem dau trang. */
export function GiaiThich({ tieuDe = "Giải thích số liệu", children }: { tieuDe?: string; children: ReactNode }) {
  const [mo, setMo] = useState(false);
  return (
    <>
      <button type="button" className="btn sm" onClick={() => setMo(true)} title={tieuDe}>
        ⓘ<span className="gt-nhan"> Giải thích</span>
      </button>
      {mo && (
        <TamTruot tieuDe={tieuDe} onClose={() => setMo(false)}>
          <div className="space-y-2 text-[13.5px] leading-relaxed text-[var(--ink-body)]">{children}</div>
        </TamTruot>
      )}
    </>
  );
}
