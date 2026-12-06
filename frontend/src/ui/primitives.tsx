import type { ButtonHTMLAttributes, InputHTMLAttributes, LabelHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

// Bo primitive dung chung - theo DESIGN_SYSTEM.md §6 (port tu App Khieu nai, gam xanh la icon app).
// Quy tac "to tren mobile, gon tren desktop" (§3.2): class to la mac dinh, `lg:` tra ve kich thuoc gon.
// Giu nguyen API props cu (Card/Btn/Badge/StatCard...) de khong phai sua hang loat noi goi.

export function Card({ children, className = "", title, actions }: { children: ReactNode; className?: string; title?: ReactNode; actions?: ReactNode }) {
  return (
    // v1.206 giao dien Apple: the trang KHONG vien, bo 20, bong mem.
    <div className={`bg-[var(--surface)] rounded-2xl shadow-card ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          {title && <h3 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--ink)]">{title}</h3>}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

type BtnVariant = "primary" | "secondary" | "danger" | "ghost" | "success" | "tint";
// v1.206 giao dien Apple: nut VIEN THUOC; nut chinh = mau thuong hieu (xanh la dam) chu trang; nut thuong nen xam mo khong vien;
// nut nguy hiem nen do nhat chu do (khong nut do dac); bam co scale .97.
const BTN_VARIANTS: Record<BtnVariant, string> = {
  primary: "btn-app bg-[var(--accent)] text-white shadow-brand hover:bg-[var(--accent-dark)] disabled:shadow-none",
  secondary: "btn-app bg-black/[.05] text-[var(--ink)] hover:bg-black/[.08]",
  danger: "btn-app bg-[var(--red-100)] text-[var(--red-700)] hover:bg-[var(--red-200)]",
  // success giu lai cho tuong thich nguoc - cung tong xanh la thuong hieu (nut "xac nhan/hoan tat").
  success: "btn-app bg-[var(--accent)] text-white shadow-brand hover:bg-[var(--accent-dark)] disabled:shadow-none",
  ghost: "btn-app bg-transparent text-[var(--accent-ink)] hover:bg-[var(--accent-soft)]",
  // v1.208 (V3): nut "tint" kieu Apple - nen xanh nhat chu xanh dam: nut thao tac tren dong / tren muc (khong tranh vai nut chinh xanh dac).
  tint: "btn-app bg-[var(--accent-soft)] text-[var(--accent-ink)] font-semibold hover:bg-[var(--brand-100)] disabled:bg-black/[.04]",
};
type BtnSize = "sm" | "md" | "touch";
const BTN_SIZES: Record<BtnSize, string> = {
  sm: "min-h-[28px] px-3 py-1 text-[12.5px]",
  md: "min-h-[34px] px-4 py-1.5 text-[13.5px]",
  touch: "min-h-[44px] px-5 py-3 text-base lg:min-h-[34px] lg:px-4 lg:py-1.5 lg:text-[13.5px]",
};
export function Btn({ variant = "secondary", size = "md", className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: BtnSize }) {
  return (
    <button
      {...rest}
      className={`focus-ring inline-flex items-center justify-center gap-1.5 rounded-full font-medium transition active:scale-[.97] disabled:opacity-45 disabled:cursor-not-allowed disabled:active:scale-100 whitespace-nowrap ${BTN_SIZES[size]} ${BTN_VARIANTS[variant]} ${className}`}
    />
  );
}

type BadgeTone = "gray" | "green" | "blue" | "red" | "red-solid" | "violet" | "orange" | "amber" | "brand";
// v1.206 giao dien Apple: huy hieu vien thuoc nen nhat + chu dam cung tong, khong vien.
const BADGE_TONES: Record<BadgeTone, string> = {
  gray: "bg-black/[.05] text-[var(--ink-body)]",
  green: "bg-[var(--green-100)] text-[var(--green-700)]",
  blue: "bg-[var(--blue-100)] text-[var(--blue-700)]",
  red: "bg-[var(--red-100)] text-[var(--red-700)]",
  "red-solid": "bg-[var(--red-500)] text-white",
  violet: "bg-[var(--violet-100)] text-[var(--violet-700)]",
  orange: "bg-[var(--orange-100)] text-[var(--orange-700)]",
  amber: "bg-[var(--amber-100)] text-[var(--amber-700)]",
  brand: "bg-[var(--brand-50)] text-[var(--brand-700)]",
};
export function Badge({ tone = "gray", dot, children, className = "" }: { tone?: BadgeTone; dot?: boolean; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-[9px] py-[2px] text-[11.5px] font-semibold whitespace-nowrap ${BADGE_TONES[tone]} ${className}`}>
      {dot && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function Label({ required, children, ...rest }: LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }) {
  return (
    <label {...rest} className="block text-[11px] font-semibold uppercase tracking-[.06em] text-[var(--ink-faint)] mb-1">
      {children}
      {required && <span className="text-[var(--red-600)] font-extrabold ml-0.5">*</span>}
    </label>
  );
}

// O nhap (§6.2): nen lom field-bg + vien field-border RO; focus vien accent + nen trang + glow.
// Mobile cao ~44px, chu 16px (tranh iOS tu zoom khi focus); desktop (lg:) tra ve kich thuoc gon.
// v1.206 giao dien Apple: o nhap KHONG vien, nen xam rgba(118,118,128,.12), bo 10; focus nen trang + vong xanh 3px.
export const FIELD_CLASS =
  "w-full rounded-lg border-0 bg-[rgba(118,118,128,.12)] px-3 py-2.5 text-base text-[var(--ink)] lg:px-[11px] lg:py-[7px] lg:text-[13.5px] " +
  "placeholder:text-[var(--ink-faint)] focus:bg-white focus:outline-none focus:ring-[3px] focus:ring-[rgba(21,128,63,0.3)] " +
  "disabled:cursor-default disabled:bg-black/[.04] disabled:text-[var(--ink-body)]";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${FIELD_CLASS} ${props.className || ""}`} />;
}
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${FIELD_CLASS} ${props.className || ""}`} />;
}
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${FIELD_CLASS} ${props.className || ""}`} />;
}

export function Field({ label, required, hint, children }: { label: string; required?: boolean; hint?: string; children: ReactNode }) {
  return (
    <div>
      <Label required={required}>{label}</Label>
      {children}
      {hint && <p className="mt-1 text-xs leading-tight text-[var(--ink-faint)] lg:text-[11px]">{hint}</p>}
    </div>
  );
}

export function ReadField({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[.06em] text-[var(--ink-faint)] mb-0.5">{label}</p>
      <p className="text-sm text-[var(--ink)]">{value ?? "—"}</p>
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <p className="text-[12.5px] font-bold text-[var(--accent-ink)] uppercase tracking-[.07em] pb-1 mb-1">{children}</p>;
}

export function EmptyState({ text }: { text: string }) {
  return <div className="text-center py-9 text-[13px] text-[var(--ink-faint)]">{text}</div>;
}

export function Spinner() {
  return (
    <div className="flex items-center justify-center py-10">
      <div className="w-6 h-6 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

// The KPI - v1.206 giao dien Apple (the so GON, chu he thong 03/12 "uu tien bang danh sach"): the trang bo 14, bong mem, nhan nho xam,
// so 21px dam; co so > 0 thi so to mau theo tone. Giu nguyen tac "mo khi = 0" (so 0 -> xam, khong bao dong gia).
const KPI_VALUE: Record<string, string> = {
  brand: "text-[var(--brand-700)]",
  blue: "text-[var(--blue-700)]",
  amber: "text-[var(--amber-700)]",
  green: "text-[var(--green-700)]",
  red: "text-[var(--red-700)]",
  violet: "text-[var(--violet-700)]",
  orange: "text-[var(--orange-700)]",
  gray: "text-[var(--ink)]",
};
export function StatCard({ label, value, tone = "gray", icon, onClick }: { label: string; value: number; tone?: BadgeTone; icon?: ReactNode; onClick?: () => void }) {
  const active = value > 0;
  const key = !active ? "gray" : tone === "red-solid" ? "red" : tone;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`focus-ring flex items-center gap-2.5 md:block h-full w-full rounded-[14px] bg-white px-[14px] py-[9px] text-left shadow-card ${
        onClick ? "transition hover:-translate-y-0.5 hover:shadow-pop" : "cursor-default"
      } ${active ? "" : "opacity-80"}`}
    >
      <p className="min-w-0 flex-1 text-[11px] font-semibold uppercase tracking-[.06em] leading-tight text-[var(--ink-faint)]">
        {icon && <span className="mr-1 normal-case">{icon}</span>}
        {label}
      </p>
      <p className={`md:mt-0.5 shrink-0 text-[21px] font-bold leading-[1.15] tracking-[-0.025em] tabular-nums ${active ? KPI_VALUE[key] || KPI_VALUE.gray : "text-[var(--ink-faint)]"}`}>{value}</p>
    </button>
  );
}
