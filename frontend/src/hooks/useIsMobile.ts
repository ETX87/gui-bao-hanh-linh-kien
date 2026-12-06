import { useEffect, useState } from "react";

// Nguong 767px - dung DUNG nguong "mobile" chuan da chot xuyen suot du an (isMobileViewport() cua
// prototype, breakpoint md: cua Tailwind, .table-responsive/Sidebar collapse...).
// v1.206 giao dien Apple / khung 3 cot: nguong dien thoai = 979px (dung nguong skill khung-giao-dien-3t).
const QUERY = "(max-width: 979px)";

export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(() => (typeof window !== "undefined" ? window.matchMedia(QUERY).matches : false));
  useEffect(() => {
    const mql = window.matchMedia(QUERY);
    const onChange = () => setIsMobile(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return isMobile;
}
