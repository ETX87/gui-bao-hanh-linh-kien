import { useState, type ReactNode } from "react";
import { SaoMa, laCotMa } from "./SaoMa";

// Khoi dung chung cho moi "UI chi tiet" (don bao hanh / phieu gui / phieu tra) - thiet ke lai 10/10/2026
// (phan hoi "UI chi tiet ... dang trong va thua qua nhieu vung", roi "xu ly lai toan bo cac giao dien UI
// chi tiet"): modal cao theo noi dung (max-w-6xl), 2 cot `DetailGrid` (trai thong tin, phai nhat ky /
// trao doi), khoi tom tat nen xam nhat, cac khoi phu vien mong, nhan/gia tri gon chi hien khi co du lieu.

export const DETAIL_MAX_W = "detail-95"; // 95% x 95% man hinh desktop (xem ui/Modal.tsx)

// v1.207: `luong` (luong quy trinh ngang) -> the dau popup + nut "▾ Xem chi tiết"; thu gon = an cot phu (nhat ky, trao doi, anh) - phan
// thong tin chinh (co o nhap / nut thao tac) luon hien. Khong truyen `luong` = giu nhu cu (man tu lo phan xo, vd thung tra xac).
export function DetailGrid({ children, side, luong, dangCho }: { children: ReactNode; side: ReactNode; luong?: ReactNode; dangCho?: ReactNode }) {
  const [mo, doi] = useMoChiTiet();
  if (luong)
    return (
      <div className="space-y-3">
        <section className="rounded-2xl bg-white shadow-card px-4 py-3">
          {luong}
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px] text-[var(--ink-body)]">
            {dangCho}
            <NutXemChiTiet mo={mo} onClick={doi} className="ml-auto" />
          </div>
        </section>
        <div className={`grid gap-4 ${mo ? "lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_440px]" : ""}`}>
          <div className="space-y-3 min-w-0">{children}</div>
          {mo && <aside className="min-w-0 space-y-4 lg:rounded-2xl lg:bg-white lg:p-4 lg:shadow-card lg:self-start lg:sticky lg:top-0">{side}</aside>}
        </div>
      </div>
    );
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_440px]">
      <div className="space-y-3 min-w-0">{children}</div>
      {/* v1.207 giao dien Apple: cot nhat ky la the trang rieng (demo .jr), khong ke vach */}
      <aside className="min-w-0 space-y-4 lg:rounded-2xl lg:bg-white lg:p-4 lg:shadow-card lg:self-start lg:sticky lg:top-0">{side}</aside>
    </div>
  );
}

export function SummaryBox({ children }: { children: ReactNode }) {
  return <section className="rounded-2xl bg-white shadow-card px-4 py-3.5 space-y-2">{children}</section>;
}

export function Section({ title, right, tone = "accent", children }: { title: ReactNode; right?: ReactNode; tone?: "accent" | "red"; children: ReactNode }) {
  return (
    // v1.207 giao dien Apple: moi muc = the trang bo 16 bong mem (khong vien); muc canh bao do = nen do nhat.
    <section className={`rounded-xl px-4 py-3 ${tone === "red" ? "bg-[var(--red-50)]" : "bg-white shadow-card"}`}>
      {/* v1.210: hang nut ben phai tu xuong dong khi hep (truoc: dien thoai ep tieu de thanh moi dong 1 chu) */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 mb-1.5">
        <SectionTitle tone={tone} className="min-w-0">{title}</SectionTitle>
        {right && <div className="ml-auto flex flex-wrap items-center justify-end gap-2">{right}</div>}
      </div>
      {children}
    </section>
  );
}

export function SectionTitle({ children, tone = "accent", className = "" }: { children: ReactNode; tone?: "accent" | "red"; className?: string }) {
  return <p className={`text-[12px] font-bold uppercase tracking-[.07em] ${className} ${tone === "red" ? "text-[var(--red-700)]" : "text-[var(--accent-ink)]"}`}>{children}</p>;
}

export function KvGrid({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5">{children}</dl>;
}

export function Kv({ k, v, wide }: { k: string; v: ReactNode; wide?: boolean }) {
  return (
    <div className={`min-w-0 ${wide ? "col-span-full" : ""}`}>
      <dt className="text-[11px] font-semibold uppercase tracking-[.06em] text-[var(--ink-faint)]">{k}</dt>
      <dd className="text-[13.5px] font-medium text-[var(--ink)] break-words">
        {v ?? "—"}
        {/* v1.220: nhan la ma / ID (Mã case, Serial, Số phiếu, MISA…) -> nut ⧉ sao chep */}
        {v != null && laCotMa(undefined, k) && <SaoMa />}
      </dd>
    </div>
  );
}

export function Chip({ icon, children, title }: { icon: string; children: ReactNode; title?: string }) {
  return (
    <span title={title} className="inline-flex max-w-full items-center gap-1 rounded-full bg-black/[.05] px-2.5 py-0.5 text-xs font-medium text-[var(--ink-body)]">
      <span>{icon}</span>
      <span className="truncate">{children}</span>
    </span>
  );
}

export function Banner({ tone, children }: { tone: "red" | "amber" | "blue" | "green"; children: ReactNode }) {
  const cls = tone === "red" ? "bg-[var(--red-100)] text-[var(--red-700)]" : tone === "green" ? "bg-[var(--green-100)] text-[var(--green-700)]" : tone === "amber" ? "bg-[var(--amber-100)] text-[var(--amber-800)]" : "bg-[var(--blue-100)] text-[var(--blue-700)]";
  return <div className={`rounded-xl px-3.5 py-2.5 text-[13px] font-medium ${cls}`}>{children}</div>;
}

export function Thumbs({ urls }: { urls: { key: string; url: string; title?: string }[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {urls.map((a) => (
        <a key={a.key} href={a.url} target="_blank" rel="noreferrer">
          <img src={a.url} title={a.title} className="w-[92px] h-[92px] object-cover rounded-[14px] shadow-card hover:opacity-85" />
        </a>
      ))}
    </div>
  );
}

// Nut sao chep nho (11/10/2026): ma don / serial / ma case hay phai chep sang Zalo, Odoo.
export function CopyBtn({ text, title = "Sao chép" }: { text: string | null | undefined; title?: string }) {
  const [ok, setOk] = useState(false);
  if (!text) return null;
  return (
    <button
      type="button"
      title={title}
      onClick={(e) => {
        e.stopPropagation();
        navigator.clipboard?.writeText(text).then(() => {
          setOk(true);
          setTimeout(() => setOk(false), 1200);
        });
      }}
      className="focus-ring inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] text-[var(--ink-faint)] hover:bg-black/[.06] hover:text-[var(--accent-ink)]"
    >
      {ok ? "✓" : "⧉"}
    </button>
  );
}

// v1.207 (luat chu he thong 07/11/2026 "UI chi tiet: luong quy trinh ngang + nut xo chi tiet" + skill giao-dien-apple): popup chi tiet mac dinh
// chi hien luong ngang + thong tin chinh + canh bao; "▾ Xem chi tiết" xo toan bo phan con lai (cac muc, nhat ky). Nut thao tac chinh van o chan popup.
// May nho lua chon (nguoi da mo 1 lan thi lan sau mo san) - dung chung cho moi popup chi tiet.
const CT_KEY = "ct-mo";
export function useMoChiTiet(): [boolean, () => void] {
  const [mo, setMo] = useState<boolean>(() => {
    try {
      return localStorage.getItem(CT_KEY) === "1";
    } catch {
      return false;
    }
  });
  const doi = () =>
    setMo((v) => {
      try {
        localStorage.setItem(CT_KEY, v ? "0" : "1");
      } catch {
        /* bo qua */
      }
      return !v;
    });
  return [mo, doi];
}
export function NutXemChiTiet({ mo, onClick, className = "" }: { mo: boolean; onClick: () => void; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-expanded={mo} className={`focus-ring inline-flex items-center gap-1 rounded-full px-3 py-1 text-[13px] font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-soft)] ${className}`}>
      {mo ? "▴ Thu gọn" : "▾ Xem chi tiết"}
    </button>
  );
}

// v1.211: popup chi tiet tai THAT BAI (khong co quyen xem, khong ton tai, mat mang...) -> bao loi + nut Thu lai thay vi vong quay mai mai.
export function TaiLoi({ loi, onThuLai }: { loi: string; onThuLai: () => void }) {
  return (
    <div className="py-8 text-center">
      <p className="text-[15px] font-semibold text-[var(--ink)]">Không tải được chi tiết</p>
      <p className="mt-1 text-[13.5px] text-[var(--red-700)]">{loi}</p>
      <button type="button" onClick={onThuLai} className="focus-ring mt-4 rounded-full bg-black/[.05] px-4 py-1.5 text-[13.5px] font-medium hover:bg-black/[.08]">
        ↻ Thử lại
      </button>
    </div>
  );
}
