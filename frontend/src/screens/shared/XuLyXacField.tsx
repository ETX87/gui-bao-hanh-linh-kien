import { Field, Select } from "../../ui/primitives";
import { XU_LY_XAC_LABELS } from "../../lib/constants";

// 05/10/2026: huong "Doi moi" chon cach xu ly xac linh kien loi ngay luc phan loai (don le / hang loat
// / nut nhanh) - Admin chon 1 lan, ap cho tat ca don dang xu ly.
export function XuLyXacField({ value, onChange, count }: { value: string; onChange: (v: string) => void; count?: number }) {
  return (
    <Field label={count && count > 1 ? `Xử lý xác linh kiện lỗi (áp cho cả ${count} đơn)` : "Xử lý xác linh kiện lỗi"} required>
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">— Chọn phương án xử lý xác —</option>
        {Object.entries(XU_LY_XAC_LABELS).map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </Select>
    </Field>
  );
}

// 07/12/2026 (v1.215): "Khi hủy hoặc từ chối 1 đơn BH, cho phép admin BH chọn lại hình thức trả xác (mặc định vẫn như hiện tại - chỉ hiện
// nhắc nhở cảnh báo có chọn lại hay không thôi)". Mac dinh "" = khong xu ly xac (nhu cu); chon "Tra doi tac" -> xac vao "Xac cho gom".
export function XacKhiHuyField({ value, onChange, count }: { value: string; onChange: (v: string) => void; count?: number }) {
  return (
    <div className={`rounded-xl px-3 py-2.5 space-y-2 ${value ? "bg-[var(--accent-soft)]" : "bg-[var(--amber-50,#fff7ed)]"}`}>
      <p className="text-xs text-[var(--amber-800,#9a3412)]">
        ⚠ <b>Xác linh kiện của đơn huỷ / từ chối</b>: mặc định <b>không xử lý xác</b> (không vào danh sách trả xác). Nếu thực tế còn xác cần
        trả đối tác / tiêu huỷ / lưu kho thì chọn lại bên dưới{count && count > 1 ? ` (áp cho cả ${count} đơn)` : ""}. Sửa lại được trong chi tiết đơn.
      </p>
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Không xử lý xác (mặc định)</option>
        {Object.entries(XU_LY_XAC_LABELS).map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </Select>
    </div>
  );
}
