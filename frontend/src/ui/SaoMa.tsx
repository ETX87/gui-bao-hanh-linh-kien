import { useLayoutEffect, useRef, useState } from "react";

// 08/12/2026 (v1.220) - chu he thong: "các vị trí có chứa giá trị ID thêm nút copy bên cạnh" (luat da luu vao skill giao-dien-apple).
// Nut ⧉ nho canh MOI gia tri ma / ID. Dung 2 cach:
//   <SaoMa text="DH-000001-1" />  - biet san ma.
//   <SaoMa />                     - tu doc ma trong o chua no (td / dd / the / tieu de popup): chuoi DAU TIEN co chu so (VD "DH-000009-5",
//                                   "SC261008106", "TX-000005"), bo phan "· ten khach". Khong co ma (o trong "—") -> tu an.
// Bam: chep dung ma, doi thanh ✓ 1,2 giay, KHONG lan click (khong mo dong / popup). Trong bang may tinh nut mo, ro khi re chuot vao dong
// (CSS .ma-sao trong gd/bo-sung.css); dien thoai luon ro.

const RE_MA = /[A-Za-z0-9][A-Za-z0-9._/-]*\d[A-Za-z0-9._/-]*/;
export function layMa(s: string | null | undefined): string | null {
  const t = (s || "").replace(/[⧉✓]/g, " ").trim();
  if (!t) return null;
  const m = t.match(RE_MA);
  return m && m[0].length >= 3 ? m[0].replace(/[.,;:]+$/, "") : null;
}

// Cot / nhan nao la "ma": khoa cot hoac tieu de / nhan.
const RE_KHOA = /^(id|ma|ma_.+|.+_id|case|case_id|serial|so_phieu|misa|ma_misa|pxk|eo|ma_eo|thung|phieu|odoo)$/i;
const RE_NHAN = /^(id\b|mã|case\b|serial|số phiếu|số pxk|pxk|misa|eo\b|odoo|thùng\b|phiếu\b|đơn vị$|lần cấp|đối tượng)/i;
export const laCotMa = (key?: string, nhan?: string) => (!!key && RE_KHOA.test(key)) || (!!nhan && RE_NHAN.test(nhan.trim()));

export function SaoMa({ text, title = "Sao chép mã" }: { text?: string | null; title?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [ma, setMa] = useState<string | null>(text ?? null);
  const [ok, setOk] = useState(false);
  // Tu doc: lay chu cua o cha gan nhat (bo chinh nut) sau moi lan ve.
  useLayoutEffect(() => {
    if (text !== undefined) {
      setMa(layMa(text) ?? (text || null));
      return;
    }
    const o = ref.current?.closest("td,dd,h3,.ma-o,.t") as HTMLElement | null;
    const moi = layMa(o?.innerText ?? "");
    if (moi !== ma) setMa(moi);
  });
  return (
    <button
      ref={ref}
      type="button"
      title={ma ? `${title}: ${ma}` : title}
      aria-label={ma ? `${title} ${ma}` : title}
      hidden={!ma}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        if (!ma) return;
        navigator.clipboard?.writeText(ma).then(() => {
          setOk(true);
          setTimeout(() => setOk(false), 1200);
        });
      }}
      onMouseDown={(e) => e.stopPropagation()}
      className="ma-sao focus-ring ml-1 inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full align-middle text-[11px] text-[var(--ink-faint)] hover:bg-black/[.06] hover:text-[var(--accent-ink)]"
    >
      {ok ? "✓" : "⧉"}
    </button>
  );
}
