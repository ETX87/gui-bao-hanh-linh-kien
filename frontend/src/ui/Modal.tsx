import { createContext, useContext, useEffect, useRef } from "react";

// v1.206: bang / thanh cong cu nam TRONG popup khong chiem o tim + o cong cu cua thanh tren khung (chi bang chinh cua trang).
export const TrongPopup = createContext(false);
export const useTrongPopup = () => useContext(TrongPopup);
import { createPortal } from "react-dom";
import { SaoMa } from "./SaoMa";

// Tailwind chi sinh CSS cho ten lop VIET NGUYEN VAN trong ma nguon - truoc day ghep chuoi "md:"+x luc
// chay nen md:max-w-* khong ton tai, moi modal "nho" bi keo gian het chieu ngang (phat hien 05/10/2026).
// v1.206: be ngang toi da theo ten lop cu (max-w-*) -> px (popup kieu Apple dat bang style, khong qua Tailwind).
const MAX_W_PX: Record<string, string> = {
  "max-w-sm": "384px",
  "max-w-md": "448px",
  "max-w-lg": "512px",
  "max-w-xl": "576px",
  "max-w-2xl": "672px",
  "max-w-3xl": "768px",
  "max-w-4xl": "896px",
  "max-w-5xl": "1024px",
  "max-w-6xl": "1152px",
  "max-w-7xl": "1280px",
};

// "detail-95" (11/10/2026, yeu cau "giao dien UI keo dien tich full man hinh chiem 95% dien tich man hinh"):
// moi UI chi tiet (don / phieu gui / phieu tra) chiem 95% rong + 95% cao man hinh desktop.

// So modal dang mo (khoa cuon trang chi go khi modal CUOI CUNG dong).
let openCount = 0;

// Modal - 2 kich co (mac dinh vs full man hinh, port dung quyet dinh "modal tram man hinh" da chot
// 02/09/2026: chi "UI chi tiet" (openDetailUnitModal/openDetailTraModal) moi dung full=true, con lai
// dung mac dinh). headerActions/footerActions: 2 vung nut co dinh (khong cuon theo noi dung) - port
// dung yeu cau "nut thao tac chuyen len top tieu de" (02/09) + "UI chi tiet co du nut thao tac o
// footer" (03/09). Dong bang phim Escape hoac bam nen (chi khi mousedown+click deu bat dau tren nen -
// tranh loi "keo chon chu roi tha ra ngoai lam dong nham modal" da phat hien o prototype vong 1).

export function Modal({
  title,
  onClose,
  children,
  full,
  headerActions,
  footerActions,
  maxWidthClass,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  full?: boolean;
  headerActions?: React.ReactNode;
  footerActions?: React.ReactNode;
  maxWidthClass?: string;
}) {
  const overlayRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Modal chong nhau (VD chi tiet phieu tra -> mo chi tiet don ben trong): Esc chi dong modal TREN CUNG.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const all = document.querySelectorAll("[data-modal-overlay]");
      if (all.length && all[all.length - 1] !== overlayRef.current) return;
      onClose();
    };
    document.addEventListener("keydown", onKey);
    openCount += 1;
    document.body.classList.add("modal-open-lock");
    return () => {
      document.removeEventListener("keydown", onKey);
      openCount -= 1;
      if (openCount <= 0) document.body.classList.remove("modal-open-lock");
    };
  }, [onClose]);

  let mouseDownOnOverlay = false;

  // v1.206 giao dien Apple: lop phu mo + kinh mo, hop bo 22 phong tu .97, tieu de kinh mo, nut dong tron;
  // dien thoai (< 980px) = tam truot tu DUOI len (co thanh keo), popup chi tiet cao 94% man. CSS: gd/bo-sung.css (.ap-*).
  const rong = full ? " full" : maxWidthClass === "detail-95" ? " d95" : "";
  const maxW = !full && maxWidthClass !== "detail-95" ? MAX_W_PX[(maxWidthClass || "max-w-2xl").split(" ").find((c) => c in MAX_W_PX) || "max-w-2xl"] : undefined;
  return createPortal(
    <div
      ref={overlayRef}
      data-modal-overlay=""
      className="ap-ovl"
      onMouseDown={(e) => {
        mouseDownOnOverlay = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (mouseDownOnOverlay && e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`ap-dlg gd-p${rong}`} role="dialog" aria-label={title} style={maxW ? { maxWidth: maxW } : undefined}>
        <div className="ap-hd">
          <h3 title={title}>
            {title}
            {/* v1.220: tieu de co ma (DH-…, TX-…, BH-…, TR-…) -> nut ⧉ sao chep ma */}
            {/[A-Z]{2,}-\d{2,}/.test(title) && <SaoMa />}
          </h3>
          {headerActions && <div className="flex items-center gap-2 shrink-0">{headerActions}</div>}
          <button onClick={onClose} className="ap-x focus-ring" aria-label="Đóng">
            ✕
          </button>
        </div>
        <div className="ap-bd">
          <TrongPopup.Provider value={true}>{children}</TrongPopup.Provider>
        </div>
        {footerActions && <div className="ap-ft">{footerActions}</div>}
      </div>
    </div>,
    document.body,
  );
}
