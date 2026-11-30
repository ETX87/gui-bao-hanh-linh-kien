import { useEffect, useState } from "react";
import { api, errorMessage } from "../../lib/api";
import { useToast } from "../../ui/Toast";
import { Modal } from "../../ui/Modal";
import { Badge, Btn, Field, Input, Textarea } from "../../ui/primitives";
import { SearchableSelect } from "../../ui/SearchableSelect";
import { Section } from "../../ui/DetailParts";
import { useLinhKien, lkOptions, useLkName } from "../../hooks/useLinhKien";
import { UserName } from "../../hooks/useUserNames";
import { fmtDate } from "../../lib/format";
import type { AppUser } from "../../lib/types";
import { DeXuatFormModal } from "./DeXuatLinhKien";

// THIEU HANG BAO HANH (04/11/2026, backend routes/thieuHang.ts) - yeu cau thieu linh kien gui sang app Dat mua linh kien de Kho / Mua
// hang xu ly. Tu v1.176 (30/11/2026) BO tao moi - chi con lich su ticket cu; ticket con mo tu chuyen thanh don dat (backend lib/thbSangDat.ts).

export interface ThieuHangRow {
  id: number;
  unit_id: string;
  parent_id: string;
  ma_lk: string;
  ten_lk: string | null;
  so_luong: number;
  ly_do: string | null;
  ghi_chu: string | null;
  nguon: string;
  nguoi_bao: string;
  ngay_bao: string;
  ticket_id: string | null;
  trang_thai: string;
  ngay_du_kien: string | null;
  ma_eo_mua: string | null;
  ghi_chu_xu_ly: string | null;
  nguoi_xu_ly: string | null;
  loi_gui: string | null;
  da_xem: number;
  case_id: string | null;
  ktv: string | null;
  mien: string | null;
  // v1.164: 1 = hang da ve, don vi dang sua, chua de xuat dung ma LK nay (backend HANG_VE_CHO_DX_SQL).
  cho_de_xuat?: number;
}

const TT: Record<string, { label: string; tone: "amber" | "blue" | "green" | "red" | "gray" | "orange" }> = {
  "Cho gui": { label: "Chưa gửi được sang Kho", tone: "orange" },
  "Cho kho xu ly": { label: "Chờ Kho xử lý", tone: "amber" },
  "Kho da tiep nhan": { label: "Kho tiếp nhận — chờ hàng về", tone: "blue" },
  "Cho mua hang": { label: "Chờ Mua hàng đặt", tone: "amber" },
  "Mua hang da dat": { label: "Mua hàng đã đặt", tone: "blue" },
  "Kho xac nhan hang da ve": { label: "Hàng đã về", tone: "green" },
  "Kho tu choi": { label: "Kho từ chối", tone: "red" },
  "Mua hang tu choi": { label: "Không mua được", tone: "red" },
  "Da huy": { label: "Đã rút lại", tone: "gray" },
};
export const THIEU_HANG_MO = ["Cho gui", "Cho kho xu ly", "Kho da tiep nhan", "Cho mua hang", "Mua hang da dat"];

export function ThieuHangBadge({ tt }: { tt: string }) {
  const s = TT[tt];
  return (
    <Badge tone={s?.tone || "gray"} dot={THIEU_HANG_MO.includes(tt)}>
      {s?.label || tt}
    </Badge>
  );
}

export function ChiTietDong({ r }: { r: ThieuHangRow }) {
  return (
    <span className="text-xs text-[var(--ink-soft)]">
      {r.ticket_id ? <span className="font-mono">{r.ticket_id}</span> : null}
      {r.ngay_du_kien ? ` · Dự kiến có hàng ${fmtDate(r.ngay_du_kien)}` : ""}
      {r.ma_eo_mua ? ` · EO ${r.ma_eo_mua}` : ""}
      {r.ghi_chu_xu_ly ? ` · ${r.ghi_chu_xu_ly}` : ""}
      {r.trang_thai === "Cho gui" && r.loi_gui ? ` · Lỗi gửi: ${r.loi_gui} (hệ thống tự gửi lại)` : ""}
    </span>
  );
}

// Khoi trong UI chi tiet don vi bao hanh.
// v1.177: doiTra = don vi Doi moi - khoi doi thanh "Đề xuất linh kiện — đổi trả" (nut "+ Đề xuất linh kiện" khi duocDeXuat; app Dat LK kiem ton,
// thieu thi ticket cho hang dat bu ve kho - backend POST /thieu-hang/doi-tra).
export function ThieuHangSection({ unitId, defaultLk, user, nguoiSuaChua, onChanged, doiTra }: { unitId: string; defaultLk: string | null; user: AppUser; nguoiSuaChua: string | null; onChanged?: () => void; doiTra?: { duocDeXuat: boolean } }) {
  const toast = useToast();
  const { nameOf } = useLkName();
  const [rows, setRows] = useState<ThieuHangRow[] | null>(null);
  const [huy, setHuy] = useState<ThieuHangRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const quanLy = user.la_admin_bh || user.la_qtri;
  const load = () =>
    api
      .get<{ rows: ThieuHangRow[] }>(`/thieu-hang/don-vi/${encodeURIComponent(unitId)}`)
      .then((r) => setRows(r.rows))
      .catch(() => setRows([]));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unitId]);
  if (!rows) return null;
  // v1.176: bo bao thieu hang - khoi chi con hien lich su ticket cu (khong co ticket thi an).
  // v1.181: khoi de xuat chung (khong o buoc NV sua) - Admin BH luon thay khi con de xuat duoc; nguoi khac chi thay khi co dong.
  if (!rows.length && !doiTra?.duocDeXuat) return null;
  void nguoiSuaChua;
  void defaultLk;
  const daNam = async (ids: number[]) => {
    try {
      await api.post("/thieu-hang/da-xem", { ids });
      load();
      onChanged?.();
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };
  const choDx = rows.filter((r) => r.cho_de_xuat);
  const chuaXem = rows.filter((r) => !r.da_xem && !THIEU_HANG_MO.includes(r.trang_thai) && r.trang_thai !== "Da huy");
  return (
    <Section
      title={doiTra ? `📦 Thiếu linh kiện — đặt hàng (${rows.length})` : `📦 Thiếu hàng (${rows.length})`}
      right={
        <>
          {doiTra?.duocDeXuat && (
            <Btn size="sm" variant="primary" onClick={() => setFormOpen(true)} title="Kiểm tồn kho công ty — thiếu thì đặt bù về kho (không xuất kho)">
              + Báo thiếu linh kiện
            </Btn>
          )}
          {quanLy && chuaXem.length > 0 && (
            <Btn size="sm" onClick={() => daNam(chuaXem.map((r) => r.id))}>
              ✔ Đã nắm
            </Btn>
          )}
        </>
      }
    >
      {doiTra ? (
        <div className="mb-2 rounded-lg border border-[var(--line)] bg-[var(--surface-2,#f5f5f7)] px-3 py-2 text-[12.5px] text-[var(--ink-soft)]">
          Đơn không ở bước NV sửa (chờ phân loại, đổi mới, trả lại, chờ gộp phiếu trả…): kho thiếu / cần linh kiện thì bấm <b>"+ Báo thiếu linh kiện"</b> —
          app Đặt linh kiện kiểm tồn kho công ty của miền: còn đủ thì không đặt; thiếu thì Kho / Mua hàng đặt bù về kho, tiến độ tự cập nhật về đây. Linh kiện
          vẫn xuất qua phiếu trả. Báo được tới khi Kế toán duyệt phiếu trả. Đơn chuyển sang NV sửa thì yêu cầu đang chờ hàng tự thành đơn cấp linh kiện cho NV.
        </div>
      ) : (
      <div className="mb-2 rounded-lg border border-[var(--line)] bg-[var(--surface-2,#f5f5f7)] px-3 py-2 text-[12.5px] text-[var(--ink-soft)]">
        Lịch sử báo thiếu cũ. Từ 30/11/2026 kho thiếu / cần linh kiện thì bấm nút ở khối <b>Đề xuất linh kiện</b> phía trên ({quanLy ? <b>"+ Báo thiếu LK hộ NV"</b> : <b>"+ Đề xuất linh kiện"</b>})
        — app Đặt linh kiện tự kiểm tồn, thiếu thì đơn ở trạng thái <b>Chờ hàng</b>, hàng về tự duyệt. Yêu cầu cũ còn mở hệ thống tự chuyển thành đơn đặt (giữ tiến độ Kho / Mua hàng).
      </div>
      )}
      {rows.length === 0 && <p className="text-xs text-[var(--ink-faint)]">Chưa báo thiếu linh kiện nào.</p>}
      {choDx.length > 0 && (
        <div className="mb-2 rounded-lg border border-[var(--green-200)] bg-[var(--green-50)] text-[var(--green-700)] px-3 py-2 text-[13px]">
          <b>✅ Hàng đã về — có thể đặt linh kiện để sửa chữa:</b> {choDx.map((r) => `${r.ten_lk || nameOf(r.ma_lk)} × ${r.so_luong}`).join(", ")}.
          <span className="text-[var(--ink-soft)]"> Bấm "+ Đề xuất linh kiện" (khối Đề xuất linh kiện ở trên) — form tự điền sẵn mã đã về. Cảnh báo tự hết khi đã đề xuất đúng mã này; không dùng thì lúc nộp kết quả phải ghi lý do.</span>
        </div>
      )}
      <ul className="divide-y divide-[var(--line)]">
          {rows.map((r) => (
            <li key={r.id} className="py-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-[13px] font-semibold truncate max-w-[60%]">
                {r.ten_lk || nameOf(r.ma_lk)} <span className="text-[var(--ink-soft)] font-normal">× {r.so_luong}</span>
              </span>
              <ThieuHangBadge tt={r.trang_thai} />
              {!!r.cho_de_xuat && <Badge tone="green">Chờ đề xuất LK</Badge>}
              {!r.da_xem && !THIEU_HANG_MO.includes(r.trang_thai) && r.trang_thai !== "Da huy" && <Badge tone="red">Mới</Badge>}
              {quanLy && THIEU_HANG_MO.includes(r.trang_thai) && (
                <Btn size="sm" variant="ghost" className="ml-auto" onClick={() => setHuy(r)}>
                  Rút lại
                </Btn>
              )}
              <div className="w-full">
                <ChiTietDong r={r} />
                <span className="text-xs text-[var(--ink-faint)]">
                  {" "}
                  · Báo {fmtDate(r.ngay_bao)} bởi <UserName email={r.nguoi_bao} />
                  {r.nguon === "tu_dong" ? " (tự động theo lý do chậm)" : ""}
                </span>
              </div>
            </li>
          ))}
      </ul>
      {formOpen && (
        <DeXuatFormModal
          unitId={unitId}
          doiTra
          onClose={() => setFormOpen(false)}
          onDone={() => {
            setFormOpen(false);
            load();
            onChanged?.();
          }}
        />
      )}
      {huy && (
        <RutLaiModal
          row={huy}
          onClose={() => setHuy(null)}
          onDone={() => {
            setHuy(null);
            load();
            onChanged?.();
          }}
        />
      )}
    </Section>
  );
}

function RutLaiModal({ row, onClose, onDone }: { row: ThieuHangRow; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [lyDo, setLyDo] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      await api.post(`/thieu-hang/${row.id}/huy`, { ly_do: lyDo });
      toast("Đã rút lại báo thiếu hàng.", "ok");
      onDone();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      title={`Rút lại báo thiếu ${row.ticket_id ?? ""}`}
      onClose={onClose}
      maxWidthClass="max-w-md"
      footerActions={
        <>
          <Btn onClick={onClose}>Đóng</Btn>
          <Btn variant="danger" disabled={busy} onClick={submit}>
            Rút lại
          </Btn>
        </>
      }
    >
      <Field label="Lý do (tuỳ chọn)">
        <Textarea rows={2} value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="VD: Đã tìm được hàng, dùng linh kiện thay thế …" autoFocus />
      </Field>
    </Modal>
  );
}

