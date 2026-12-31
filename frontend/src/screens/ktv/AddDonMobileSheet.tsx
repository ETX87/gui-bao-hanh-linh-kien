import { createPortal } from "react-dom";
import { UploadBar } from "../../ui/UploadBar";
import { ImagePicker } from "../../ui/ImagePicker";
import { Btn, Field, Input, Select, Textarea } from "../../ui/primitives";
import { LkDaDatNote } from "../shared/LkDaDatNote";
import { SearchableSelect } from "../../ui/SearchableSelect";
import { LOAI_DOI_TRU_LABELS } from "../../lib/constants";
import { CaseIdField } from "../shared/CaseLookupPreviewCard";
import { useAddDonForm } from "./useAddDonForm";
import { DongLinhKien } from "./DongLinhKien";

// Man "Them don bao hanh" RIENG cho mobile - port dung 7 nguyen tac da chot o vong redesign UI
// (22/08/2026, TaoDonMobileScreen cua prototype), gap that phat hien o "QA vong 3" (Giai doan 4 chi
// dung Modal chung, khong co ban rieng nay): phu toan man hinh that (position:fixed;inset:0), chieu
// cao 100dvh (tru dung phan ban phim che, khac 100vh), nut +/- so luong 44x44px, nhan luon nam TREN o
// nhap (Field da lam san), thanh CTA dinh day co padding-bottom:env(safe-area-inset-bottom), input
// anh co capture="environment" goi y mo thang camera. Dung CHUNG 1 bo state + submit voi AddDonModal
// (desktop) qua useAddDonForm() - khong co 2 nguon su that.

export function AddDonMobileSheet({ guiId, ktvEmail, onClose, onDone }: { guiId: string; ktvEmail: string; onClose: () => void; onDone: () => void }) {
  const f = useAddDonForm(guiId, onDone, ktvEmail);
  // Gui nhieu don bi loi giua chung roi dong hop: da co don luu -> tai lai nhu khi xong.
  const dong = f.daThem > 0 ? onDone : onClose;

  // Dung functional updater (khong doc f.soLuong tu closure) - 2 lan bam lien tiep (double-tap
  // that tren dien thoai) co the roi vao CUNG 1 dot batch cua React 18, khien ca 2 handler doc chung
  // 1 gia tri "cu" trong closure neu tinh truc tiep tu f.soLuong => chi tang dung 1 lan thay vi 2.
  const stepSoLuong = (delta: number) => {
    f.setSoLuong((prev) => String(Math.max(1, (Number(prev) || 1) + delta)));
  };

  return createPortal(
    <div className="fixed inset-0 z-[160] bg-[var(--surface)] flex flex-col" style={{ height: "100dvh" }}>
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--line)] shrink-0">
        <h3 className="font-bold text-base text-[var(--ink)] flex-1">Thêm đơn bảo hành</h3>
        <button onClick={dong} className="focus-ring w-9 h-9 rounded-lg flex items-center justify-center text-[var(--ink-soft)] hover:bg-[var(--surface-2)]">
          ✕
        </button>
      </div>

      <div className="px-4 py-4 overflow-y-auto flex-1 space-y-4">
        <CaseIdField
          label="Mã yêu cầu (case SC… hoặc mã Lada)"
          required
          placeholder="VD: SC2611200123 hoặc D1154680"
          caseId={f.caseId}
          setCaseId={f.setCaseId}
          maLk={f.maLks}
          linhKien={f.linhKien}
          ktvEmail={f.ktvEmail}
          onValidityChange={f.setCaseValid}
          allowOverride={f.allowOverride}
          override={f.override}
          onOverrideChange={f.setOverride}
        />
        <Field label="Linh kiện lỗi">
          <SearchableSelect options={f.lkOpts} value="" onChange={() => undefined} placeholder="— Chọn 1 hoặc nhiều —" nhieu={{ values: f.maLks, onChange: f.setMaLks, donVi: "linh kiện" }} />
          <LkDaDatNote n={f.lkDaDat.length} />
              {f.trung && !f.nhieu && (
                <p className="mt-1 rounded-lg border border-[var(--red-200)] bg-[var(--red-50)] px-2 py-1.5 text-xs font-semibold text-[var(--red-600)]">
                  ⛔ Mã case này đã có đơn {f.trung.id}{f.trung.phieu_gui_id ? ` (thùng ${f.trung.phieu_gui_id})` : ""} cùng linh kiện — không thể tạo trùng. Chỉ tạo lại được khi đơn cũ bị từ chối / huỷ.
                </p>
              )}
        </Field>
        <Field label={f.nhieu ? "Số lượng (chung)" : "Số lượng"} required>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => stepSoLuong(-1)}
              className="focus-ring w-11 h-11 shrink-0 rounded-lg border border-[var(--line)] bg-white text-lg font-bold text-[var(--ink-body)] flex items-center justify-center"
            >
              −
            </button>
            <Input type="number" min={1} value={f.soLuong} onChange={(e) => f.setSoLuong(e.target.value)} className="text-center flex-1" />
            <button
              type="button"
              onClick={() => stepSoLuong(1)}
              className="focus-ring w-11 h-11 shrink-0 rounded-lg border border-[var(--line)] bg-white text-lg font-bold text-[var(--ink-body)] flex items-center justify-center"
            >
              +
            </button>
          </div>
        </Field>
        <Field label={f.nhieu ? "Mô tả lỗi (chung)" : "Mô tả lỗi"} required>
          <Textarea rows={3} value={f.moTa} onChange={(e) => f.setMoTa(e.target.value)} />
        </Field>
        <DongLinhKien f={f} />
        <Field label="Loại đối trừ đề xuất">
          <Select value={f.loaiDoiTru} onChange={(e) => f.setLoaiDoiTru(e.target.value)}>
            {Object.entries(LOAI_DOI_TRU_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={f.nhieu ? "Ảnh linh kiện lỗi (tuỳ chọn, gắn vào tất cả các đơn)" : "Ảnh linh kiện lỗi (tuỳ chọn)"}>
          <ImagePicker onChange={f.setAnhFiles} />
        </Field>
      </div>

      <div className="px-4 py-3 border-t border-[var(--line)] shrink-0" style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}>
        {f.lyDoKhoa && !f.busy && <p className="mb-2 text-xs font-semibold text-[var(--amber-800)]">⚠ {f.lyDoKhoa}</p>}
        <UploadBar p={f.tienDo} className="mb-2" />
        <div className="flex gap-2">
        <Btn onClick={dong} className="flex-1">
          Huỷ
        </Btn>
        <Btn variant="primary" disabled={!f.valid || f.busy} onClick={f.submit} className="flex-[2]">
          {f.nutGui}
        </Btn>
        </div>
      </div>
    </div>,
    document.body,
  );
}
