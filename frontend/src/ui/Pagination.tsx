import { Btn } from "./primitives";

// Thanh phan trang dung chung cho moi bang du lieu - port dung mau da lam cho LinhKienScreen (QA
// vong 3, 04/09/2026), nay ap dung rong khap toan he thong. Tu an neu chi co 1 trang.
export function Pagination({ page, pageCount, total, onChange }: { page: number; pageCount: number; total: number; onChange: (p: number) => void }) {
  if (pageCount <= 1) return null;
  return (
    // v1.207 giao dien Apple (demo .tpg): « ‹ Trang x / y › » nut vien thuoc, so tabular.
    <div className="flex flex-wrap items-center justify-between gap-2 mt-3 text-[13px] text-[var(--ink-soft)] tabular-nums">
      <span>
        Trang <b className="text-[var(--ink)]">{page + 1}</b> / {pageCount} · {total} dòng
      </span>
      <div className="flex items-center gap-1.5">
        <Btn size="sm" onClick={() => onChange(0)} disabled={page <= 0} title="Trang đầu">
          «
        </Btn>
        <Btn size="sm" onClick={() => onChange(Math.max(0, page - 1))} disabled={page <= 0}>
          ‹ Trước
        </Btn>
        <Btn size="sm" onClick={() => onChange(Math.min(pageCount - 1, page + 1))} disabled={page >= pageCount - 1}>
          Sau ›
        </Btn>
        <Btn size="sm" onClick={() => onChange(pageCount - 1)} disabled={page >= pageCount - 1} title="Trang cuối">
          »
        </Btn>
      </div>
    </div>
  );
}
