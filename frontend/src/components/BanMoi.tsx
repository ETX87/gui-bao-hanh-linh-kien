import { useEffect, useRef, useState } from "react";

// 17/12/2026 (v1.243) - nguyen van: "Làm luôn" (tra loi de xuat them thong bao "Đã có bản mới — bấm để tải lại" moi khi deploy;
// van de goc: "sao ko thấy nút tải?" - tab mo tu truoc luc deploy van chay ban cu cho toi khi F5).
// Cach lam: so ten file JS chinh dang nap (/assets/index-<hash>.js) voi ban tren may chu (GET /api/phien-ban). Kiem moi 5 phut + khi
// quay lai tab (toi thieu 60s / lan). Khac -> thanh kinh mo tren cung "Đã có bản mới" + nut Tai lai / De sau (an 30 phut).
// Chay vite dev (khong co file /assets/index-*.js) -> khong kiem.

const CHU_KY_MS = 5 * 60 * 1000;
const TOI_THIEU_MS = 60 * 1000;
const DE_SAU_MS = 30 * 60 * 1000;

function banDangNap(): string | null {
  const el = document.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/index-"]');
  const src = el?.getAttribute("src");
  if (!src) return null;
  return src.match(/\/assets\/index-[A-Za-z0-9_-]+\.js/)?.[0] ?? null;
}

export function BanMoi() {
  const [moi, setMoi] = useState(false);
  const lanCuoi = useRef(0);
  const anToi = useRef(0);

  useEffect(() => {
    const cu = banDangNap();
    if (!cu) return;
    let huy = false;
    const kiem = async (ep = false) => {
      const now = Date.now();
      if (!ep && now - lanCuoi.current < TOI_THIEU_MS) return;
      lanCuoi.current = now;
      try {
        const r = await fetch("/api/phien-ban", { cache: "no-store", credentials: "same-origin" });
        if (!r.ok) return;
        const { ban } = (await r.json()) as { ban: string | null };
        if (!huy && ban && ban !== cu && Date.now() >= anToi.current) setMoi(true);
      } catch {
        /* mat mang - thu lai lan sau */
      }
    };
    const t = window.setInterval(() => kiem(true), CHU_KY_MS);
    const khiHien = () => {
      if (document.visibilityState === "visible") kiem();
    };
    document.addEventListener("visibilitychange", khiHien);
    window.addEventListener("focus", khiHien);
    kiem(true);
    return () => {
      huy = true;
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", khiHien);
      window.removeEventListener("focus", khiHien);
    };
  }, []);

  if (!moi) return null;
  return (
    <div
      role="status"
      className="fixed left-1/2 top-3 z-[2000] flex -translate-x-1/2 items-center gap-3 rounded-full px-4 py-2 text-[13.5px] text-[var(--ink)] shadow-[0_8px_30px_rgba(0,0,0,0.12)]"
      style={{ background: "rgba(255,255,255,0.82)", backdropFilter: "saturate(180%) blur(20px)", WebkitBackdropFilter: "saturate(180%) blur(20px)", maxWidth: "calc(100vw - 24px)" }}
    >
      <span className="whitespace-nowrap">✨ Đã có bản mới của app</span>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="whitespace-nowrap rounded-full bg-[var(--accent)] px-3.5 py-1 text-[13px] font-semibold text-white hover:opacity-90"
      >
        Tải lại
      </button>
      <button
        type="button"
        onClick={() => {
          anToi.current = Date.now() + DE_SAU_MS;
          setMoi(false);
        }}
        className="whitespace-nowrap rounded-full px-2 py-1 text-[13px] text-[var(--ink-soft)] hover:bg-black/5"
      >
        Để sau
      </button>
    </div>
  );
}
