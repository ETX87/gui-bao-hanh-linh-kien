import { BaoLechModal, DuyetGoiYModal, useCheDoTuDong } from "./TuDongHoa";
import { useState, type ReactNode, useRef } from "react";
import { api } from "../../lib/api";
import { useToast } from "../../ui/Toast";
import { Btn } from "../../ui/primitives";
import { ThanhViec } from "../../components/ThanhViec";
import { XacNhanSoLuongModal } from "../adminbh/XacNhanSoLuongModal";
import { BulkXacNhanSoLuongModal } from "../adminbh/BulkXacNhanSoLuongModal";
import { BulkPhanLoaiModal } from "../adminbh/BulkPhanLoaiModal";
import { BulkDoiLinhKienModal } from "../adminbh/BulkDoiLinhKienModal";
import { BulkXacNhanHoanTatModal } from "../adminbh/BulkXacNhanHoanTatModal";
import { DonDichVuModal } from "../adminbh/DonDichVuModal";
import { PhieuGuiDetailModal } from "../ktv/PhieuGuiDetailModal";
import { PhanLoaiModal } from "./PhanLoaiModal";
import { FastActionsModal } from "./FastActionsModal";
import { YeuCauBoSungModal } from "./YeuCauBoSungModal";
import { BaoCaoSaiModal } from "./BaoCaoSaiModal";
import type { AppUser, DonCha, DonVi } from "../../lib/types";

// v1.226 (12/12/2026 - "giao diện quản lý đơn hàng tận dụng chung 1 giao diện quản lý" -> chot "Gộp 1 bảng chung"): thao tac cua Admin BH
// tren BANG CHUNG "Đơn bảo hành" (screens/quanly/TraCuu.tsx). Nut tren dong + thao tac hang loat (thanh viec day) tu doi theo BUOC cua
// tung dong; popup giu nguyen cua man cu (Xac nhan SL, Phan loai, FAST, Bo sung, Bao cao sai, Doi LK, Xac nhan hoan tat). Bang chung chi
// tra cot gon -> truoc khi mo popup lay du du lieu qua GET /admin/theo-ma.

export interface DongDon {
  id: string;
  parent_id: string;
  loai: "unit" | "parent";
  giai_doan: string;
  phieu_gui_id: string | null;
}

const GD_PHAN_LOAI = ["cho_phan_loai", "admin_can_xem_lai"];
export const laXacNhanSl = (r: DongDon) => r.loai === "parent" && r.giai_doan === "cho_xac_nhan_so_luong";
export const laPhanLoai = (r: DongDon) => r.loai === "unit" && GD_PHAN_LOAI.includes(r.giai_doan);
export const laHoanTat = (r: DongDon) => r.loai === "unit" && r.giai_doan === "cho_admin_xac_nhan";
/** Dong co thao tac hang loat cua Admin (hien o tick chon). */
export const chonDuoc = (r: DongDon) => laXacNhanSl(r) || laPhanLoai(r) || laHoanTat(r);

// v1.232 ("Chọn toàn bộ" co the > 200 don): chia lo 200 ma / lan goi (gioi han cua GET /admin/theo-ma).
async function layDayDu(donVi: string[], donCha: string[]): Promise<{ don_vi: DonVi[]; don_cha: DonCha[] }> {
  const out: { don_vi: DonVi[]; don_cha: DonCha[] } = { don_vi: [], don_cha: [] };
  for (let i = 0; i < Math.max(donVi.length, donCha.length); i += 200) {
    const dv = donVi.slice(i, i + 200);
    const dc = donCha.slice(i, i + 200);
    const q = [dv.length ? `don_vi=${encodeURIComponent(dv.join(","))}` : "", dc.length ? `don_cha=${encodeURIComponent(dc.join(","))}` : ""].filter(Boolean).join("&");
    const r = await api.get<{ don_vi: DonVi[]; don_cha: DonCha[] }>(`/admin/theo-ma?${q}`);
    out.don_vi.push(...r.don_vi);
    out.don_cha.push(...r.don_cha);
  }
  return out;
}

type Mo =
  | { k: "xn_sl"; p: DonCha }
  | { k: "xn_sl_loat"; chon: DonCha[] | null }
  | { k: "phan_loai"; u: DonVi }
  | { k: "fast"; u: DonVi }
  | { k: "fast_loat"; us: DonVi[] }
  | { k: "pl_loat"; us: DonVi[] }
  | { k: "goi_y"; ids: string[] }
  | { k: "bao_lech"; pid: string }
  | { k: "doi_lk"; ids: string[] }
  | { k: "hoan_tat"; us: DonVi[] }
  | { k: "bo_sung"; pid: string }
  | { k: "bao_cao_sai"; pid: string }
  | { k: "don_dv" }
  | { k: "thung"; id: string };

export function useDonThaoTac({ user, onChanged, boChon }: { user: AppUser; onChanged: () => void; boChon: () => void }) {
  const cheDo = useCheDoTuDong();
  // Bang nho lai ham ve cot tu lan render dau -> nut tren dong phai doc che do qua ref, doc thang bien se mai la "chua tai".
  const cheDoRef = useRef(cheDo);
  cheDoRef.current = cheDo;
  const toast = useToast();
  const admin = !!(user.la_admin_bh || user.la_qtri);
  const [mo, setMo] = useState<Mo | null>(null);
  const [dang, setDang] = useState(false);
  const dong = () => setMo(null);
  const xong = () => {
    setMo(null);
    boChon();
    onChanged();
  };
  const tai = async (fn: () => Promise<void>) => {
    if (dang) return;
    setDang(true);
    try {
      await fn();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Không tải được dữ liệu đơn.", "error");
    } finally {
      setDang(false);
    }
  };
  const moDonVi = (ids: string[], f: (us: DonVi[]) => Mo) =>
    tai(async () => {
      const r = await layDayDu(ids, []);
      if (!r.don_vi.length) throw new Error("Đơn không còn ở bước này hoặc ngoài miền của bạn — bấm ↻ tải lại.");
      setMo(f(r.don_vi));
    });
  const moDonCha = (ids: string[], f: (ps: DonCha[]) => Mo) =>
    tai(async () => {
      const r = await layDayDu([], ids);
      if (!r.don_cha.length) throw new Error("Đơn không còn ở bước này hoặc ngoài miền của bạn — bấm ↻ tải lại.");
      setMo(f(r.don_cha));
    });

  /** Nut thao tac tren 1 dong (theo buoc). Bam nut khong mo chi tiet dong. */
  const nutDong = (r: DongDon): ReactNode => {
    if (!admin) return null;
    const stop = (fn: () => void) => (e: React.MouseEvent) => {
      e.stopPropagation();
      fn();
    };
    if (laXacNhanSl(r))
      return (
        <Btn size="sm" variant="tint" disabled={dang} onClick={stop(() => moDonCha([r.id], (ps) => ({ k: "xn_sl", p: ps[0] })))}>
          ✔ Xác nhận SL
        </Btn>
      );
    if (laPhanLoai(r))
      return (
        <span className="inline-flex flex-wrap min-[980px]:flex-nowrap gap-1">
          <Btn size="sm" variant="tint" disabled={dang} onClick={stop(() => moDonVi([r.id], (us) => ({ k: "phan_loai", u: us[0] })))}>
            Phân loại
          </Btn>
          <Btn size="sm" variant="tint" disabled={dang} title="Xử lý nhanh: Đổi mới / Trừ công nợ / Sửa chữa…" onClick={stop(() => moDonVi([r.id], (us) => ({ k: "fast", u: us[0] })))}>
            ⚡
          </Btn>
          {cheDoRef.current?.nhan_thung === "bat" && r.giai_doan === "cho_phan_loai" && (
            <Btn size="sm" variant="tint" disabled={dang} title="Số lượng thực nhận khác số KTV khai" onClick={stop(() => setMo({ k: "bao_lech", pid: r.parent_id }))}>
              ⚖ Báo lệch SL
            </Btn>
          )}
          <Btn size="sm" variant="tint" disabled={dang} title="Yêu cầu KTV bổ sung thông tin" onClick={stop(() => setMo({ k: "bo_sung", pid: r.parent_id }))}>
            Bổ sung
          </Btn>
        </span>
      );
    if (laHoanTat(r))
      return (
        <Btn size="sm" variant="tint" disabled={dang} title="Xác nhận kết quả NV sửa chữa (mở chi tiết để yêu cầu làm lại)" onClick={stop(() => moDonVi([r.id], (us) => ({ k: "hoan_tat", us })))}>
          ✔ Hoàn tất
        </Btn>
      );
    return null;
  };

  /** Thanh viec day: thao tac hang loat theo cac dong dang tick (+ thao tac mac dinh cua tab khi chua tick). */
  const thanhViec = (chon: DongDon[], tab: { buoc: string; moTa: string; xacNhanSlTatCa?: number; taoDon?: boolean }): ReactNode => {
    if (!admin) return null;
    const sl = chon.filter(laXacNhanSl);
    const pl = chon.filter(laPhanLoai);
    const ht = chon.filter(laHoanTat);
    const n = chon.length;
    type V = { label: string; ngan?: string; onClick: () => void; title?: string };
    const viec: V[] = [];
    if (pl.length) {
      const ids = pl.map((r) => r.id);
      if (cheDo?.goi_y === "bat") viec.push({ label: `✓ Duyệt theo gợi ý (${pl.length})`, ngan: `✓ Gợi ý (${pl.length})`, onClick: () => setMo({ k: "goi_y", ids }), title: "Xem gợi ý của máy theo lịch sử 60 ngày rồi duyệt một lần" });
      viec.push({ label: `Phân loại hàng loạt (${pl.length})`, ngan: `Phân loại (${pl.length})`, onClick: () => moDonVi(ids, (us) => ({ k: "pl_loat", us })) });
      viec.push({ label: "⚡ Xử lý nhanh hàng loạt", onClick: () => moDonVi(ids, (us) => ({ k: "fast_loat", us })), title: "Đổi mới / Trừ công nợ / Sửa chữa… cho cả nhóm, chọn 1 lần" });
      viec.push({ label: "🔩 Đổi linh kiện", onClick: () => setMo({ k: "doi_lk", ids }), title: "Đổi linh kiện thực tế gửi về (B) / đổi mới (C) cho các đơn đã chọn" });
    }
    if (sl.length) viec.push({ label: `✔ Xác nhận SL (${sl.length} đã chọn)`, ngan: `✔ Xác nhận SL (${sl.length})`, onClick: () => moDonCha(sl.map((r) => r.id), (ps) => ({ k: "xn_sl_loat", chon: ps })), title: "SL thực nhận điền sẵn = SL KTV khai, chỉ sửa đơn sai rồi xác nhận 1 lần" });
    if (ht.length) viec.push({ label: `✔ Xác nhận hoàn tất ${ht.length} đơn`, ngan: `✔ Hoàn tất (${ht.length})`, onClick: () => moDonVi(ht.map((r) => r.id), (us) => ({ k: "hoan_tat", us })) });
    if (!n && tab.xacNhanSlTatCa) viec.push({ label: `✔ Xác nhận SL hàng loạt (${tab.xacNhanSlTatCa})`, ngan: `✔ Xác nhận SL (${tab.xacNhanSlTatCa})`, onClick: () => setMo({ k: "xn_sl_loat", chon: null }), title: "SL thực nhận điền sẵn = SL KTV khai, chỉ sửa đơn sai rồi xác nhận 1 lần" });
    if (tab.taoDon) viec.push({ label: "+ Tạo đơn thủ công", ngan: "+ Tạo đơn", onClick: () => setMo({ k: "don_dv" }) });
    const [chinh, ...phu] = viec;
    const boQua = n - sl.length - pl.length - ht.length;
    return (
      <ThanhViec
        buoc={n ? `${tab.buoc} · ${n} đã chọn` : tab.buoc}
        vaiTro="Admin BH"
        buocXanh={n > 0}
        moTa={n ? `Thao tác cho các đơn đã chọn${boQua > 0 ? ` (${boQua} đơn không ở bước có thao tác hàng loạt — bỏ qua)` : ""}` : tab.moTa}
        chinh={chinh ?? null}
        phu={[...phu, ...(n ? [{ label: "Bỏ chọn", onClick: boChon }] : [])]}
      />
    );
  };

  const modals: ReactNode = mo && (
    <>
      {mo.k === "xn_sl" && <XacNhanSoLuongModal parent={mo.p} onClose={dong} onDone={xong} />}
      {mo.k === "xn_sl_loat" && <BulkXacNhanSoLuongModal query="" chon={mo.chon} onClose={dong} onDone={xong} />}
      {mo.k === "phan_loai" && <PhanLoaiModal unit={mo.u} onClose={dong} onDone={xong} />}
      {mo.k === "fast" && (
        <FastActionsModal
          unit={mo.u}
          isKhachLe={!mo.u.phieu_gui_id}
          onClose={dong}
          onDone={xong}
          onNavigate={(special) => setMo(special === "bo_sung_tt" ? { k: "bo_sung", pid: mo.u.parent_id } : { k: "bao_cao_sai", pid: mo.u.parent_id })}
        />
      )}
      {mo.k === "fast_loat" && <FastActionsModal units={mo.us} isKhachLe={false} onClose={dong} onDone={xong} />}
      {mo.k === "pl_loat" && <BulkPhanLoaiModal unitIds={mo.us.map((u) => u.id)} units={mo.us} onClose={dong} onDone={xong} />}
      {mo.k === "goi_y" && <DuyetGoiYModal ids={mo.ids} onClose={dong} onDone={xong} />}
      {mo.k === "bao_lech" && <BaoLechModal parentId={mo.pid} onClose={dong} onDone={xong} />}
      {mo.k === "doi_lk" && <BulkDoiLinhKienModal ids={mo.ids} onClose={dong} onDone={xong} />}
      {mo.k === "hoan_tat" && <BulkXacNhanHoanTatModal units={mo.us} onClose={dong} onDone={xong} />}
      {mo.k === "bo_sung" && <YeuCauBoSungModal parentId={mo.pid} onClose={dong} onDone={xong} />}
      {mo.k === "bao_cao_sai" && <BaoCaoSaiModal parentId={mo.pid} onClose={dong} onDone={xong} />}
      {mo.k === "don_dv" && <DonDichVuModal onClose={dong} onDone={xong} onKtvThung={(id) => setMo({ k: "thung", id })} />}
      {mo.k === "thung" && <PhieuGuiDetailModal guiId={mo.id} onClose={xong} onChanged={onChanged} />}
    </>
  );

  return { admin, nutDong, thanhViec, modals, dang };
}
