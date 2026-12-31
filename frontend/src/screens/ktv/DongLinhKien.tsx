import { Input, Textarea } from "../../ui/primitives";
import type { useAddDonForm } from "./useAddDonForm";

// v1.254 - tich tu 2 linh kien tro len: moi dong = 1 don rieng. So luong / mo ta lay theo o chung, sua tai dong thi chi ap cho linh kien do
// (xoa trong = quay lai dung gia tri chung). Dung chung cho ban may tinh va dien thoai.
export function DongLinhKien({ f }: { f: ReturnType<typeof useAddDonForm> }) {
  if (!f.nhieu) return null;
  return (
    <div className="space-y-2 rounded-[14px] bg-[var(--surface-2)] p-3">
      <p className="text-xs font-semibold text-[var(--ink-soft)]">
        Sẽ tạo {f.dong.length} đơn riêng. Số lượng và mô tả lấy theo ô chung, sửa ở dòng nào chỉ áp cho linh kiện đó.
      </p>
      {f.dong.map((d) => {
        const r = f.rieng[d.ma] ?? {};
        const t = f.trungs[d.ma];
        return (
          <div key={d.ma} className="rounded-xl bg-white p-3 shadow-card">
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 break-words text-sm font-semibold text-[var(--ink)]">{d.ten}</span>
              <div className="w-20 shrink-0">
                <Input
                  type="number"
                  min={1}
                  aria-label={`Số lượng ${d.ten}`}
                  className="text-center"
                  disabled={f.busy}
                  value={r.soLuong ?? f.soLuong}
                  onChange={(e) => f.suaRieng(d.ma, { soLuong: e.target.value })}
                  onBlur={() => r.soLuong === "" && f.suaRieng(d.ma, { soLuong: undefined })}
                />
              </div>
              <button
                type="button"
                disabled={f.busy}
                aria-label={`Bỏ ${d.ten}`}
                title="Bỏ linh kiện này"
                onClick={() => f.setMaLks(f.maLks.filter((x) => x !== d.ma))}
                className="focus-ring flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--ink-soft)] hover:bg-[var(--surface-2)] lg:h-9 lg:w-9"
              >
                ✕
              </button>
            </div>
            <Textarea
              rows={2}
              aria-label={`Mô tả lỗi ${d.ten}`}
              className="mt-2"
              disabled={f.busy}
              placeholder="Mô tả lỗi riêng (để trống = dùng mô tả chung)"
              value={r.moTa ?? f.moTa}
              onChange={(e) => f.suaRieng(d.ma, { moTa: e.target.value })}
              onBlur={() => r.moTa !== undefined && !r.moTa.trim() && f.suaRieng(d.ma, { moTa: undefined })}
            />
            {t && (
              <p className="mt-1.5 rounded-lg border border-[var(--red-200)] bg-[var(--red-50)] px-2 py-1.5 text-xs font-semibold text-[var(--red-600)]">
                ⛔ Đã có đơn {t.id}{t.phieu_gui_id ? ` (thùng ${t.phieu_gui_id})` : ""} cùng mã case + linh kiện — bấm ✕ để bỏ.
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
