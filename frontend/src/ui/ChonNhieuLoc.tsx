import { useEffect, useMemo, useRef, useState } from "react";
import { normalizeVi } from "../lib/normalizeVi";

/**
 * v1.207 O LOC CHON NHIEU (luat chu he thong 18/11/2026 "các công cụ filter mặc định luôn cho phép tích chọn nhiều lựa chọn" + skill giao-dien-apple
 * "Popover lọc: kính trắng, danh sách checkbox trong ô xám"): thay o <select> 1 gia tri o thanh loc.
 * Gia tri = chuoi noi dau phay ("" = khong loc) - backend lib/filters.ts eqFilters tach dau phay -> IN (...) (da thu 41/41 khoa loc that, 06/12/2026).
 * Van doc duoc gia tri cu 1 lua chon (link / bo loc da luu). O tim khong dau, Chon tat ca / Bo chon, vien xanh + nut × khi dang loc, tom tat "A +2".
 */
export function ChonNhieuLoc({ value, onChange, options, placeholder = "Tất cả", title }: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string; hint?: string }[];
  placeholder?: string;
  title?: string;
}) {
  const [mo, setMo] = useState(false);
  const [tim, setTim] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!mo) return;
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setMo(false);
    };
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setMo(false);
      }
    };
    window.addEventListener("mousedown", h);
    window.addEventListener("keydown", k, true);
    return () => {
      window.removeEventListener("mousedown", h);
      window.removeEventListener("keydown", k, true);
    };
  }, [mo]);

  const chon = useMemo(() => (value ? value.split(",").map((x) => x.trim()).filter(Boolean) : []), [value]);
  const set = new Set(chon);
  const ten = (v: string) => options.find((o) => o.value === v)?.label ?? v;
  const loc = useMemo(() => {
    const t = normalizeVi(tim.trim());
    return t ? options.filter((o) => normalizeVi(`${o.label} ${o.value}`).includes(t)) : options;
  }, [options, tim]);
  const dat = (ds: string[]) => onChange([...new Set(ds)].join(","));
  const doi = (v: string) => dat(set.has(v) ? chon.filter((x) => x !== v) : [...chon, v]);
  const dang = chon.length > 0;
  const tomTat = !dang ? placeholder : chon.length === 1 ? ten(chon[0]) : `${ten(chon[0])} +${chon.length - 1}`;

  return (
    <div ref={ref} className="relative min-w-0">
      <button
        type="button"
        onClick={() => setMo((x) => !x)}
        title={dang ? `${title ? title + ": " : ""}${chon.map(ten).join(", ")}` : title}
        className={`focus-ring flex w-full min-w-0 items-center gap-1.5 rounded-lg px-3 py-2.5 text-left text-base lg:px-[11px] lg:py-[7px] lg:text-[13.5px] ${
          dang ? "bg-white font-semibold text-[var(--ink)] shadow-[0_0_0_2px_var(--accent)]" : "bg-[rgba(118,118,128,.12)] text-[var(--ink-faint)]"
        }`}
      >
        <span className="min-w-0 flex-1 truncate">{tomTat}</span>
        {dang && (
          <span
            role="button"
            aria-label="Bỏ lọc"
            title="Bỏ lọc"
            className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-[11px] leading-none text-white"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
          >
            ×
          </span>
        )}
        <span className="shrink-0 text-[10px] text-[var(--ink-faint)]">▾</span>
      </button>
      {mo && (
        <div
          data-popover-keep=""
          className="absolute left-0 top-[calc(100%+6px)] z-[220] w-[290px] max-w-[90vw] rounded-[14px] bg-white/[.97] p-3 shadow-[0_0_0_.5px_rgba(0,0,0,.12),0_18px_44px_rgba(0,0,0,.18)] backdrop-blur-xl"
          style={{ animation: "ap-in .18s cubic-bezier(.2,.8,.2,1)" }}
        >
          {options.length > 6 && (
            <input
              autoFocus
              type="search"
              value={tim}
              onChange={(e) => setTim(e.target.value)}
              placeholder="Tìm…"
              className="w-full rounded-lg border-0 bg-[rgba(118,118,128,.12)] px-3 py-2 text-base lg:py-1.5 lg:text-[13px] focus:bg-white focus:outline-none focus:ring-[3px] focus:ring-[rgba(21,128,63,0.3)]"
            />
          )}
          <div className="my-1.5 flex gap-3 text-xs">
            <button type="button" className="font-semibold text-[var(--accent-ink)]" onClick={() => dat([...chon, ...loc.map((o) => o.value)])}>
              Chọn tất cả{tim ? " (đang tìm)" : ""}
            </button>
            <button type="button" className="font-semibold text-[var(--accent-ink)]" onClick={() => dat(tim ? chon.filter((v) => !loc.some((o) => o.value === v)) : [])}>
              Bỏ chọn
            </button>
          </div>
          <div className="max-h-[260px] overflow-auto rounded-[10px] bg-[var(--surface-2)] p-1">
            {loc.length === 0 && <p className="px-2 py-1.5 text-xs text-[var(--ink-faint)]">Không có giá trị.</p>}
            {loc.map((o) => (
              <label key={o.value} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-[15px] hover:bg-white lg:py-1.5 lg:text-[13px]" title={o.hint}>
                <input type="checkbox" checked={set.has(o.value)} onChange={() => doi(o.value)} className="h-[15px] w-[15px] shrink-0" />
                <span className="min-w-0 flex-1 break-words">{o.label}</span>
              </label>
            ))}
          </div>
          <p className="mt-1 text-[11px] text-[var(--ink-faint)]">Tick nhiều giá trị (khớp 1 trong các giá trị) · không tick = không lọc.</p>
        </div>
      )}
    </div>
  );
}
