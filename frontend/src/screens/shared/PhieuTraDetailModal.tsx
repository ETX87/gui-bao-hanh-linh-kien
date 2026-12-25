import { useCheDoTuDong } from "./TuDongHoa";
import { normalizeImage } from "../../ui/ImagePicker";
import { isPureKtv } from "../../layout/routes";
import { useEffect, useState } from "react";
import { DoiMienBadge } from "../../ui/MienBadge";
import { StatusBadge } from "../../ui/StatusBadge";
import { api, errorMessage } from "../../lib/api";
import { fmtDate } from "../../lib/format";
import { fileToDataUrl } from "../../lib/format";
import { useToast } from "../../ui/Toast";
import { Modal } from "../../ui/Modal";
import { Btn, Field, Input, Textarea, Badge, Spinner } from "../../ui/primitives";
import { LOAI_DOI_TRU_LABELS, isDoiTacKey, KHACH_LE_KEY } from "../../lib/constants";
import { useLinhKien, useLkName, lkOptions } from "../../hooks/useLinhKien";
import { SearchableSelect } from "../../ui/SearchableSelect";
import { ChonMonThieu } from "./ChonMonThieu";
import { ReturnUnitTable, UnitFilterBar, useFilteredUnits, EMPTY_LOC, type ReturnUnit, type UnitLoc } from "../adminbh/ReturnUnitTable";
import { LogTimeline } from "./LogTimeline";
import { PhieuTraChiTietExcelButton } from "./phieuTraExport";
import { UnitDetailModal } from "./UnitDetailModal";
import { DetailGrid, SummaryBox, Section, KvGrid, Kv, Chip, Banner, Thumbs, SectionTitle, DETAIL_MAX_W, TaiLoi } from "../../ui/DetailParts";
import type { AppUser, LogRow, PhieuTra } from "../../lib/types";
import { UserName, displayName } from "../../hooks/useUserNames";
import { LuongNgang, lanDauVao } from "../../ui/LuongNgang";
import { TRANG_THAI_PHIEU_TRA_LABELS } from "../../lib/constants";

interface DetailResponse {
  phieu_tra: PhieuTra;
  don_vi: ReturnUnit[];
  anh: { id: number; anh_url: string }[];
  logs: LogRow[];
  misa_ktv: string | null;
}

// "Dien giai MISA" (02/11/2026): doan text Admin BH / Ke toan dan vao phieu xuat kho MISA.
// Ma kho theo mien cua phieu: MN = 6803, MB = 6804. Tong don = so don cha, tong linh kien = so don vi;
// MYC = ma case cua tung don cha (theo thu tu don trong phieu).
export function buildDienGiaiMisa(units: ReturnUnit[], mien: string | null, ktvTen: string): { text: string; maKho: string | null } {
  const maKho = mien === "MN" ? "6803" : mien === "MB" ? "6804" : null;
  const parents: { id: string; caseId: string | null }[] = [];
  const seen = new Set<string>();
  for (const u of [...units].sort((a, b) => a.id.localeCompare(b.id))) {
    if (seen.has(u.parent_id)) continue;
    seen.add(u.parent_id);
    parents.push({ id: u.parent_id, caseId: u.case_id ?? null });
  }
  const myc = parents.map((p) => p.caseId || p.id).join(" ");
  const text = `Tổng đơn: ${parents.length} (tổng : ${units.length} linh kiện)
${maKho ?? "????"} xuất kho bảo hành cho KTV ${ktvTen} theo MYC: ${myc}`;
  return { text, maKho };
}

function DienGiaiMisa({ units, mien, ktvTen }: { units: ReturnUnit[]; mien: string | null; ktvTen: string }) {
  const toast = useToast();
  const { items } = useLinhKien();
  const { text, maKho } = buildDienGiaiMisa(units, mien, ktvTen);
  // "Ma yeu cau theo linh kien" (02/11/2026): moi linh kien tra (C -> B -> A) 1 nhom, liet ke ma case
  // cua tung don vi (theo thu tu don trong phieu).
  const groups: { ma: string | null; cases: string[] }[] = [];
  for (const u of [...units].sort((a, b) => a.id.localeCompare(b.id))) {
    const ma = u.ma_lk_thuc_te || u.ma_lk_nhan || u.ma_lk || null;
    let g = groups.find((x) => x.ma === ma);
    if (!g) groups.push((g = { ma, cases: [] }));
    g.cases.push(u.case_id || u.parent_id);
  }
  const tenLk = (ma: string | null) => {
    if (!ma) return "Cả sản phẩm";
    const ten = items.find((x) => x.ma_lk === ma)?.ten_lk?.trim();
    return ten ? `${ten} [${ma}]` : ma;
  };
  const textLk = groups.map((g, i) => `${i + 1}) ${tenLk(g.ma)}:\n${g.cases.join(" ")}`).join("\n\n");
  const copy = (t: string, msg: string) => navigator.clipboard?.writeText(t).then(() => toast(msg, "ok"));
  return (
    <>
    <Section
      title="📝 Diễn giải MISA"
      right={
        <Btn size="sm" onClick={() => copy(text, "Đã sao chép diễn giải MISA")}>
          📋 Sao chép
        </Btn>
      }
    >
      {!maKho && <p className="mb-1.5 text-[12px] text-[var(--red-600)]">Phiếu chưa xác định miền — đổi miền phiếu (MN = kho 6803, MB = kho 6804) để có mã kho.</p>}
      <pre className="whitespace-pre-wrap break-words rounded-lg bg-[var(--surface-2)] p-2.5 font-sans text-[13px] text-[var(--ink)] select-all">{text}</pre>
    </Section>
    <Section
      title="🔩 Mã yêu cầu theo linh kiện"
      right={
        <Btn size="sm" onClick={() => copy(textLk, "Đã sao chép mã yêu cầu theo linh kiện")}>
          📋 Sao chép
        </Btn>
      }
    >
      {/* 03/11/2026: "cho phép người dùng kéo chọn để copy lẻ theo nhu cầu" - bo select-all (bam 1 cai la chon het),
          moi nhom linh kien 1 khoi rieng, kem nut sao chep rieng danh sach ma case cua nhom. */}
      <div className="space-y-1.5 rounded-lg bg-[var(--surface-2)] p-2.5 text-[13px] text-[var(--ink)] select-text cursor-text">
        {groups.map((g, i) => (
          <div key={i} className="group">
            <div className="flex items-start gap-2">
              <span className="font-semibold flex-1 min-w-0 break-words">
                {i + 1}) {tenLk(g.ma)}:
              </span>
              <button
                type="button"
                className="shrink-0 select-none rounded px-1.5 text-[11px] font-semibold text-[var(--link)] hover:bg-white"
                title="Sao chép mã yêu cầu của linh kiện này"
                onClick={() => copy(g.cases.join(" "), `Đã sao chép ${g.cases.length} mã yêu cầu`)}
              >
                📋 {g.cases.length} mã
              </button>
            </div>
            <p className="whitespace-pre-wrap break-words font-mono text-[12.5px]">{g.cases.join(" ")}</p>
          </div>
        ))}
      </div>
    </Section>
    </>
  );
}

// "UI chi tiet" phieu tra bao hanh. Nut thao tac theo dung vai tro + trang thai (Admin BH sua ma/gui
// duyet/huy gui duyet/tach don vi, Ke toan duyet/tu choi, Kho dong goi/gui/xac nhan ket thuc du phong,
// KTV xac nhan nhan/khieu nai).
//
// Thiet ke lai 10/10/2026 ("xu ly lai toan bo cac giao dien UI chi tiet"): bo modal kin man hinh, cung
// khuon 2 cot voi UI chi tiet don bao hanh (ui/DetailParts.tsx) - trai: tom tat (KTV nhan, loai doi tru,
// so don vi), canh bao (ke toan tu choi / khieu nai / danh gia), ma chung tu, danh sach don vi gon (bam
// de mo chi tiet don); phai: nhat ky + anh dong goi. Kho o buoc "cho dong goi" nhap duoc Ma van don
// (truoc day o nay chi hien luc "nhap" nen Kho bam "Gui hang" khong nhap duoc van don).

export function PhieuTraDetailModal({ traId, user, onClose, onChanged, nested, onOpenUnit }: { traId: string; user: AppUser; onClose: () => void; onChanged: () => void; nested?: boolean; onOpenUnit?: (unitId: string) => void }) {
  const toast = useToast();
  const { nameOf } = useLkName();
  const cheDo = useCheDoTuDong(); // PHAI dung truoc moi "return" som ben duoi (hook sau return -> trang trang khi phieu tai xong)
  const [data, setData] = useState<DetailResponse | null>(null);
  const [maDonHang, setMaDonHang] = useState("");
  const [maMisa, setMaMisa] = useState("");
  const [maVanDon, setMaVanDon] = useState("");
  const [lyDoTuChoi, setLyDoTuChoi] = useState("");
  const [danhGia, setDanhGia] = useState("");
  const [khieuNai, setKhieuNai] = useState("");
  const [thieu, setThieu] = useState<string[]>([]);
  const [showTuChoi, setShowTuChoi] = useState(false);
  const [showTruNo, setShowTruNo] = useState(false);
  const [ghiChuTruNo, setGhiChuTruNo] = useState("");
  const [showKhieuNai, setShowKhieuNai] = useState(false);
  // Kho danh gia khieu nai "khong nhan duoc hang" (12/10/2026): thanh_cong | that_bai.
  const [danhGiaKN, setDanhGiaKN] = useState<"thanh_cong" | "that_bai" | null>(null);
  const [ghiChuKN, setGhiChuKN] = useState("");
  const [busy, setBusy] = useState(false);
  const [openUnit, setOpenUnit] = useState<string | null>(null);
  // 19/10/2026: sua phieu (them/bot don vi, doi linh kien thuc te) + Kho/Ke toan day nguoc phieu len nham.
  const [showThem, setShowThem] = useState(false);
  const [doiLk, setDoiLk] = useState<ReturnUnit | null>(null);
  const [dayNguoc, setDayNguoc] = useState<"kho" | "ke_toan" | null>(null);
  const [lyDoDayNguoc, setLyDoDayNguoc] = useState("");
  // 10/12/2026 (v1.221): Kho huy gui khi phieu "Đang gửi KTV" -> ve cho Kho gui (bat buoc ly do).
  const [huyGui, setHuyGui] = useState(false);
  const [lyDoHuyGui, setLyDoHuyGui] = useState("");
  // 03/12/2026 (v1.199): don cung KTV + cung loai doi tru con sot o "cho tao phieu tra" (vu SC2611120669 quen add vao TR-001153).
  const [conSot, setConSot] = useState<ConSot[]>([]);
  const [hoiSot, setHoiSot] = useState(false);

  const load = () =>
    api.get<DetailResponse>(`/phieu-tra/${traId}`).then((r) => {
      setData(r);
      setMaDonHang(r.phieu_tra.ma_don_hang || "");
      setMaMisa(r.phieu_tra.ma_misa || "");
      setMaVanDon(r.phieu_tra.ma_van_don || "");
      if (!isPureKtv(user) && ["nhap", "cho_ke_toan_duyet", "da_duyet_ke_toan"].includes(r.phieu_tra.trang_thai))
        api.get<{ don_vi: ConSot[] }>(`/phieu-tra/${traId}/con-sot`).then((x) => setConSot(x.don_vi)).catch(() => setConSot([]));
      else setConSot([]);
    });
  // v1.211: lan tai dau that bai -> bao loi trong popup thay vi quay vong mai
  const [loiTai, setLoiTai] = useState<string | null>(null);
  const taiDau = () => {
    setLoiTai(null);
    load().catch((e) => setLoiTai(errorMessage(e)));
  };
  useEffect(() => {
    taiDau();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [traId]);

  const doiIn = () => run(async () => { await api.post("/phieu-tra/kho-in", { ids: [traId], da_in: !t?.kho_da_in }); toast(t?.kho_da_in ? "Đã chuyển về chờ in phiếu." : "Đã đánh dấu Kho in phiếu.", "ok"); });
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
      onChanged();
      await load();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };

  if (!data) {
    return (
      <Modal title="Chi tiết phiếu trả" onClose={onClose} maxWidthClass={DETAIL_MAX_W}>
        {loiTai ? <TaiLoi loi={loiTai} onThuLai={taiDau} /> : <Spinner />}
      </Modal>
    );
  }
  const t = data.phieu_tra;
  const isNhap = t.trang_thai === "nhap";
  const isAdmin = user.la_admin_bh || user.la_qtri;
  // 31/10/2026: KTV xem phieu tra cua minh - bo thong tin noi bo (doi tru, mien, nguoi tao, cot xu ly).
  const ktvView = isPureKtv(user);
  const isKeToan = user.la_ke_toan || user.la_qtri;
  const isKho = user.la_kho || user.la_qtri;
  // Sua duoc (ma, them/bot don vi, doi linh kien) cho toi khi Ke toan duyet cho Kho xuat.
  const canEdit = isAdmin && (isNhap || t.trang_thai === "cho_ke_toan_duyet");
  const khoChoGui = isKho && t.trang_thai === "da_duyet_ke_toan";
  // 02/11/2026: Ke toan nhap them / sua ma MISA truoc khi Kho xu ly (chua dong goi / chua gui).
  const ktSuaMisa = isKeToan && !canEdit && (t.trang_thai === "cho_ke_toan_duyet" || (t.trang_thai === "da_duyet_ke_toan" && data.anh.length === 0));
  // 20/10/2026: "mã misa ko bắt buộc ở bước admin bh (mã misa là bước của kế toán - admin bh có thể nhập hoặc không)".
  const batBuocMa = false;
  // Xem chi tiet tung don vi: vai tro duoc GET /admin/don-vi/:id (KTV khong co quyen).
  // 08/11/2026: moi vai tro (ca KTV nhan hang, Kho, Ke toan) bam don trong phieu de mo UI chi tiet; backend kiem quyen.
  const canOpenUnit = !nested || !!onOpenUnit;

  const luuMisaKT = () => run(async () => { await api.post(`/phieu-tra/${traId}/ma-misa`, { ma_misa: maMisa }); toast("Đã lưu mã MISA.", "ok"); });
  // TDH-048: "Lưu và duyệt" 1 lần bấm (chỉ khi quy tắc đang Bật).
  const luuVaDuyet = () => run(async () => { await api.post(`/phieu-tra/${traId}/ma-misa`, { ma_misa: maMisa, duyet: true }); toast("Đã lưu mã MISA và duyệt phiếu.", "ok"); });
  const saveCodes = () => run(async () => { await api.patch(`/phieu-tra/${traId}`, { ma_don_hang: maDonHang, ma_misa: maMisa, ma_van_don: maVanDon }); toast("Đã lưu mã.", "ok"); });
  const guiDuyetThat = (themIds: string[]) =>
    run(async () => {
      await api.patch(`/phieu-tra/${traId}`, { ma_don_hang: maDonHang, ma_misa: maMisa, ma_van_don: maVanDon });
      if (themIds.length) await api.post(`/phieu-tra/${traId}/don-vi`, { unit_ids: themIds });
      await api.post(`/phieu-tra/${traId}/gui-duyet`);
      setHoiSot(false);
      toast(themIds.length ? `Đã thêm ${themIds.length} đơn và gửi duyệt kế toán.` : "Đã gửi duyệt kế toán.", "ok");
    });
  // Con don cung KTV chua len phieu -> hoi truoc khi gui duyet (nhac, khong chan).
  const guiDuyet = () => (conSot.length ? setHoiSot(true) : guiDuyetThat([]));
  const themConSot = () =>
    run(async () => {
      const r = await api.post<{ ok: number; loi: { id: string; error: string }[] }>(`/phieu-tra/${traId}/don-vi`, { unit_ids: conSot.map((u) => u.id) });
      toast(`Đã thêm ${r.ok} đơn vào phiếu${r.loi.length ? ` · ${r.loi.length} đơn không thêm được` : ""}.`, r.loi.length ? "error" : "ok");
    });
  const huyGuiDuyet = () => run(async () => { await api.post(`/phieu-tra/${traId}/huy-gui-duyet`); toast("Đã huỷ gửi duyệt.", "ok"); });
  const tachDonVi = (unitId: string) => {
    if (!confirm(`Bỏ đơn ${unitId} khỏi phiếu? Đơn sẽ quay lại danh sách chờ tạo phiếu trả.`)) return;
    run(async () => { await api.delete(`/phieu-tra/${traId}/don-vi/${unitId}`); toast("Đã bỏ đơn khỏi phiếu.", "ok"); });
  };
  const xoaPhieu = () => {
    if (!confirm(`Xoá phiếu trả rỗng ${traId}?`)) return;
    setBusy(true);
    api
      .delete(`/phieu-tra/${traId}`)
      .then(() => { toast("Đã xoá phiếu trả.", "ok"); onChanged(); onClose(); })
      .catch((e) => toast(errorMessage(e), "error"))
      .finally(() => setBusy(false));
  };
  const guiDayNguoc = () =>
    run(async () => {
      await api.post(`/phieu-tra/${traId}/day-nguoc`, { vai_tro: dayNguoc, ly_do: lyDoDayNguoc });
      toast("Đã đẩy ngược phiếu về Admin bảo hành.", "ok");
      setDayNguoc(null);
      setLyDoDayNguoc("");
    });
  const truCongNo = () => run(async () => { await api.post(`/phieu-tra/${traId}/kt-tru-cong-no`, { ghi_chu: ghiChuTruNo }); toast("Đã xác nhận trừ công nợ — phiếu kết thúc, không gửi KTV.", "ok"); setShowTruNo(false); });
  const duyet = () => run(async () => { await api.post(`/phieu-tra/${traId}/duyet`); toast("Đã duyệt.", "ok"); });
  const tuChoi = () => run(async () => { await api.post(`/phieu-tra/${traId}/tu-choi`, { ly_do: lyDoTuChoi }); toast("Đã từ chối.", "ok"); setShowTuChoi(false); });
  const dongGoi = async (files: FileList | null) =>
    run(async () => {
      const nen = files && files.length ? (await Promise.all(Array.from(files).map(normalizeImage))).filter((f): f is File => !!f) : [];
      const urls = await Promise.all(nen.map(fileToDataUrl));
      await api.post(`/phieu-tra/${traId}/dong-goi`, { anh: urls });
      toast("Đã đóng gói.", "ok");
    });
  const gui = () => run(async () => { await api.post(`/phieu-tra/${traId}/gui`, { ma_van_don: maVanDon }); toast("Đã gửi hàng.", "ok"); });
  const guiHuyGui = () =>
    run(async () => {
      await api.post(`/phieu-tra/${traId}/huy-gui`, { ly_do: lyDoHuyGui });
      toast("Đã huỷ gửi — phiếu về chờ Kho gửi.", "ok");
      setHuyGui(false);
      setLyDoHuyGui("");
    });
  const khoXacNhanKetThuc = () => run(async () => { await api.post(`/phieu-tra/${traId}/kho-xac-nhan-ket-thuc`); toast("Đã xác nhận kết thúc (dự phòng).", "ok"); });
  const ktvXacNhanNhan = () => run(async () => { await api.post(`/phieu-tra/${traId}/ktv-xac-nhan-nhan`, { danh_gia: danhGia }); toast("Đã xác nhận nhận hàng.", "ok"); });
  const guiKhieuNai = () => run(async () => { await api.post(`/phieu-tra/${traId}/khieu-nai`, { ghi_chu: khieuNai, thieu_ids: thieu }); toast("Đã báo Kho.", "ok"); setShowKhieuNai(false); setThieu([]); });

  const guiDanhGiaKN = () =>
    run(async () => {
      await api.post(`/phieu-tra/${traId}/danh-gia-khieu-nai`, { ket_qua: danhGiaKN, ghi_chu: ghiChuKN });
      toast(danhGiaKN === "thanh_cong" ? "Đã ghi nhận: gửi thành công." : "Đã ghi nhận: gửi thất bại (thất lạc).", "ok");
      setDanhGiaKN(null);
    });
  const khoDanhGiaKN = (user.la_kho || user.la_qtri) && t.trang_thai === "khieu_nai_van_chuyen";
  const monThieu = data.don_vi.filter((u) => u.ktv_thieu);

  const ktvNhanDuocXacNhan = (user.la_ktv_dvbh || user.la_ve_tinh) && t.ktv_nhan === user.email && t.trang_thai === "da_gui";
  const coMa = !!(t.ma_don_hang || t.ma_misa || t.ma_van_don);

  return (
    <>
      <Modal
        title={t.id}
        onClose={onClose}
        maxWidthClass={DETAIL_MAX_W}
        headerActions={
          <span className="flex items-center gap-1.5">
            <StatusBadge kind="tra" value={t.trang_thai} />
            {t.trang_thai === "da_duyet_ke_toan" && (t.kho_da_in ? <Badge tone="green">🖨 Kho đã in phiếu</Badge> : <Badge tone="amber">Chờ Kho in phiếu</Badge>)}
          </span>
        }
        footerActions={
          <>
            {canEdit && data.don_vi.length === 0 && (
              <Btn variant="danger" disabled={busy} onClick={xoaPhieu}>
                🗑 Xoá phiếu rỗng
              </Btn>
            )}
            {isAdmin && isNhap && data.don_vi.length > 0 && (
              <Btn variant="primary" disabled={busy} onClick={guiDuyet}>
                Gửi duyệt kế toán
              </Btn>
            )}
            {isAdmin && t.trang_thai === "cho_ke_toan_duyet" && (
              <Btn variant="danger" disabled={busy} onClick={huyGuiDuyet}>
                Huỷ gửi duyệt
              </Btn>
            )}
            {isKeToan && t.trang_thai === "cho_ke_toan_duyet" && !showTuChoi && (
              <>
                <Btn variant="danger" onClick={() => setShowTuChoi(true)}>
                  Từ chối
                </Btn>
                <Btn variant="success" disabled={busy} onClick={duyet}>
                  Duyệt
                </Btn>
              </>
            )}
            {isKeToan && (t.trang_thai === "cho_ke_toan_duyet" || t.trang_thai === "da_duyet_ke_toan") && !showTruNo && !showTuChoi && !dayNguoc && (
              <Btn variant="secondary" onClick={() => setShowTruNo(true)} title="Kết thúc phiếu theo hình thức trừ công nợ — không gửi hàng về KTV">
                💳 Trừ công nợ
              </Btn>
            )}
            {t.trang_thai === "da_duyet_ke_toan" && !dayNguoc && isKeToan && (
              <Btn variant="danger" onClick={() => setDayNguoc("ke_toan")} title="Huỷ duyệt, trả phiếu về Admin BH sửa (phiếu lên nhầm)">
                ↩ Huỷ duyệt, trả Admin BH
              </Btn>
            )}
            {t.trang_thai === "da_duyet_ke_toan" && !dayNguoc && isKho && !(isKeToan && user.la_qtri) && (
              <Btn variant="danger" onClick={() => setDayNguoc("kho")} title="Trả phiếu về Admin BH sửa (hàng / phiếu lên nhầm)">
                ↩ Kho trả lại Admin BH
              </Btn>
            )}
            {khoChoGui && (
              <>
                <Btn variant={t.kho_da_in ? "ghost" : "success"} disabled={busy} onClick={doiIn} title="Trạng thái in phiếu của Kho, đổi qua lại được">
                  {t.kho_da_in ? "↩ Chuyển về chờ in" : "🖨 Kho đã in phiếu"}
                </Btn>
                <label className="focus-ring inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold bg-white text-[var(--ink-body)] border border-[var(--line)] hover:bg-[var(--surface-2)] cursor-pointer">
                  📦 Đóng gói (ảnh tuỳ chọn)
                  <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => dongGoi(e.target.files)} />
                </label>
                <Btn variant="primary" disabled={busy} onClick={gui}>
                  Gửi hàng
                </Btn>
              </>
            )}
            {isKho && t.trang_thai === "da_gui" && !huyGui && (
              <Btn variant="danger" disabled={busy} onClick={() => setHuyGui(true)} title="Kho bấm gửi nhầm / hàng chưa đi: phiếu về bước chờ Kho gửi, xoá mã vận đơn">
                ✖ Huỷ gửi
              </Btn>
            )}
            {isKho && t.trang_thai === "da_gui" && (
              <Btn variant="secondary" disabled={busy} onClick={khoXacNhanKetThuc}>
                Kho xác nhận kết thúc (dự phòng)
              </Btn>
            )}
            {khoDanhGiaKN && !danhGiaKN && (
              <>
                <Btn variant="danger" onClick={() => setDanhGiaKN("that_bai")}>
                  ✖ Gửi thất bại (thất lạc)
                </Btn>
                <Btn variant="success" onClick={() => setDanhGiaKN("thanh_cong")}>
                  ✔ Gửi thành công
                </Btn>
              </>
            )}
            {ktvNhanDuocXacNhan && !showKhieuNai && (
              <>
                <Btn variant="secondary" onClick={() => setShowKhieuNai(true)}>
                  {ktvView ? "Không nhận được" : "Khiếu nại vận chuyển"}
                </Btn>
                <Btn variant="success" disabled={busy} onClick={ktvXacNhanNhan}>
                  Xác nhận đã nhận
                </Btn>
              </>
            )}
          </>
        }
      >
        <DetailGrid
          luong={(() => {
            // v1.207 luong quy trinh ngang cua phieu tra: Tao phieu -> Gui KT -> KT duyet -> Kho in -> Kho gui -> KTV nhan (khieu nai / that bai = moc do).
            const TT = ["nhap", "cho_ke_toan_duyet", "da_duyet_ke_toan", "da_gui", "ktv_da_nhan"];
            const tt = t.trang_thai;
            const i = tt === "khieu_nai_van_chuyen" || tt === "gui_that_bai" ? 3 : tt === "ket_thuc_khong_gui" ? 2 : Math.max(0, TT.indexOf(tt));
            const kt = lanDauVao(data.logs, "da_duyet_ke_toan");
            const gui = lanDauVao(data.logs, "da_gui");
            const nhan = lanDauVao(data.logs, "ktv_da_nhan");
            const loiCuoi = tt === "khieu_nai_van_chuyen" || tt === "gui_that_bai";
            return (
              <LuongNgang
                ketThuc={["ktv_da_nhan", "gui_that_bai", "ket_thuc_khong_gui"].includes(tt)}
                moc={[
                  { label: "Tạo phiếu", at: t.created_at, nguoiText: t.nguoi_tao, done: true },
                  { label: "Gửi Kế toán", at: lanDauVao(data.logs, "cho_ke_toan_duyet").at, done: i >= 1 },
                  { label: "KT duyệt", at: kt.at, nguoiText: kt.nguoi, done: i >= 2 },
                  { label: "Kho in", at: t.kho_in_luc, done: !!t.kho_in_luc || i >= 3, skip: tt === "ket_thuc_khong_gui" },
                  { label: "Kho gửi", at: gui.at, nguoiText: gui.nguoi, done: i >= 3, skip: tt === "ket_thuc_khong_gui" },
                  { label: "KTV nhận", at: nhan.at, nguoiText: nhan.nguoi, done: tt === "ktv_da_nhan", red: loiCuoi, skip: tt === "ket_thuc_khong_gui", phu: tt === "khieu_nai_van_chuyen" ? "KTV báo không nhận" : tt === "gui_that_bai" ? "gửi thất bại" : undefined },
                ]}
              />
            );
          })()}
          dangCho={
            <span>
              <span className="text-[var(--ink-faint)]">Trạng thái: </span>
              <b>{TRANG_THAI_PHIEU_TRA_LABELS[t.trang_thai] || t.trang_thai}</b>
            </span>
          }
          side={
            <>
              <div>
                <SectionTitle className="mb-1.5">🕘 Nhật ký</SectionTitle>
                <LogTimeline className="lg:max-h-[52vh]" sources={[{ key: "pt", label: "Phiếu trả", icon: "↩️", logs: data.logs }]} />
              </div>
              {data.anh.length > 0 && (
                <div>
                  <SectionTitle className="mb-1.5">🖼 Ảnh đóng gói ({data.anh.length})</SectionTitle>
                  <Thumbs urls={data.anh.map((a) => ({ key: String(a.id), url: a.anh_url, title: "Ảnh biên bản đóng gói" }))} />
                </div>
              )}
            </>
          }
        >
          {hoiSot && (
            <div className="rounded-lg border border-[var(--amber-500)] bg-[var(--amber-100)] p-3 space-y-2">
              <p className="text-sm font-semibold text-[var(--ink)]">
                KTV này còn {conSot.length} đơn cùng loại đang chờ lên phiếu trả: {conSotText(conSot)}. Nếu đã lên chung đơn MISA thì thêm vào phiếu này trước khi gửi duyệt.
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <Btn onClick={() => setHoiSot(false)}>Huỷ</Btn>
                <Btn variant="secondary" disabled={busy} onClick={() => guiDuyetThat([])}>
                  Bỏ qua, gửi duyệt
                </Btn>
                <Btn variant="primary" disabled={busy} onClick={() => guiDuyetThat(conSot.map((u) => u.id))}>
                  ＋ Thêm {conSot.length} đơn rồi gửi duyệt
                </Btn>
              </div>
            </div>
          )}
          {huyGui && (
            <div className="rounded-lg border border-[var(--red-500)] bg-[var(--red-100)] p-3 space-y-2">
              <p className="text-sm font-semibold text-[var(--ink)]">
                Huỷ gửi phiếu {traId} → phiếu quay về bước "Kế toán đã duyệt — chờ Kho gửi"{t.ma_van_don ? `, xoá mã vận đơn ${t.ma_van_don}` : ""}. KTV không còn thấy phiếu đang gửi; Kho gửi lại khi hàng thực sự đi.
              </p>
              <Field label="Lý do huỷ gửi" required>
                <Textarea rows={2} value={lyDoHuyGui} onChange={(e) => setLyDoHuyGui(e.target.value)} placeholder="VD: Bấm gửi nhầm, hàng chưa giao cho nhà xe…" autoFocus />
              </Field>
              <div className="flex justify-end gap-2">
                <Btn onClick={() => setHuyGui(false)}>Đóng</Btn>
                <Btn variant="danger" disabled={!lyDoHuyGui.trim() || busy} onClick={guiHuyGui}>
                  Xác nhận huỷ gửi
                </Btn>
              </div>
            </div>
          )}
          {dayNguoc && (
            <div className="rounded-lg border border-[var(--red-500)] bg-[var(--red-100)] p-3 space-y-2">
              <p className="text-sm font-semibold text-[var(--ink)]">
                {dayNguoc === "kho" ? "Kho" : "Kế toán"} đẩy ngược phiếu về Admin bảo hành → phiếu quay lại trạng thái Nhập để Admin sửa (thêm / bớt đơn, đổi linh kiện, sửa mã) rồi gửi duyệt lại.
              </p>
              <Field label="Lý do (phiếu lên nhầm gì?)" required>
                <Textarea rows={2} value={lyDoDayNguoc} onChange={(e) => setLyDoDayNguoc(e.target.value)} placeholder="VD: Thiếu 1 bơm DH-000123-1, linh kiện thực tế không khớp hàng trong kho…" autoFocus />
              </Field>
              <div className="flex justify-end gap-2">
                <Btn onClick={() => setDayNguoc(null)}>Huỷ</Btn>
                <Btn variant="danger" disabled={!lyDoDayNguoc.trim() || busy} onClick={guiDayNguoc}>
                  Xác nhận đẩy ngược
                </Btn>
              </div>
            </div>
          )}
          {showTruNo && (
            <div className="rounded-lg border border-[var(--amber-500)] bg-[var(--amber-100)] p-3 space-y-2">
              <p className="text-sm font-semibold text-[var(--ink)]">Xác nhận trừ công nợ: phiếu kết thúc ở trạng thái "Kết thúc, không gửi" — hàng KHÔNG gửi về KTV{t.trang_thai === "da_duyet_ke_toan" ? ", Kho không cần xử lý nữa" : ""}.</p>
              <Field label="Ghi chú (tuỳ chọn)">
                <Textarea rows={2} value={ghiChuTruNo} onChange={(e) => setGhiChuTruNo(e.target.value)} placeholder="VD: Trừ công nợ tháng 11 của KTV" autoFocus />
              </Field>
              <div className="flex justify-end gap-2">
                <Btn onClick={() => setShowTruNo(false)}>Huỷ</Btn>
                <Btn variant="primary" disabled={busy} onClick={truCongNo}>
                  Xác nhận trừ công nợ
                </Btn>
              </div>
            </div>
          )}
          {showTuChoi && (
            <div className="rounded-lg border border-[var(--red-500)] bg-[var(--red-100)] p-3 space-y-2">
              <Field label="Lý do từ chối" required>
                <Textarea rows={2} value={lyDoTuChoi} onChange={(e) => setLyDoTuChoi(e.target.value)} autoFocus />
              </Field>
              <div className="flex justify-end gap-2">
                <Btn onClick={() => setShowTuChoi(false)}>Huỷ</Btn>
                <Btn variant="danger" disabled={!lyDoTuChoi.trim() || busy} onClick={tuChoi}>
                  Xác nhận từ chối
                </Btn>
              </div>
            </div>
          )}
          {danhGiaKN && (
            <div className={`rounded-lg border p-3 space-y-2 ${danhGiaKN === "that_bai" ? "border-[var(--red-500)] bg-[var(--red-100)]" : "border-[var(--green-500)] bg-[var(--green-100)]"}`}>
              <p className="text-sm font-semibold text-[var(--ink)]">
                {danhGiaKN === "thanh_cong"
                  ? "Xác nhận hàng ĐÃ tới nơi (KTV báo nhầm / đã tìm thấy) → phiếu chuyển Đã hoàn tất."
                  : "Xác nhận gửi THẤT BẠI — hàng thất lạc trên đường trả → phiếu kết thúc ở trạng thái Gửi thất bại. Kho ghi phương án xử lý, việc xử lý tiếp làm ngoài hệ thống."}
              </p>
              <Field label={danhGiaKN === "that_bai" ? "Phương án xử lý (xử lý ngoài hệ thống)" : "Ghi chú (tuỳ chọn)"} required={danhGiaKN === "that_bai"}>
                <Textarea rows={2} value={ghiChuKN} onChange={(e) => setGhiChuKN(e.target.value)} placeholder={danhGiaKN === "that_bai" ? "VD: Nhà xe bồi thường, Kho gửi bù linh kiện mới qua phiếu xuất …" : "VD: Nhà xe xác nhận đã giao ngày …, có chữ ký người nhận"} autoFocus />
              </Field>
              <div className="flex justify-end gap-2">
                <Btn onClick={() => setDanhGiaKN(null)}>Huỷ</Btn>
                <Btn variant={danhGiaKN === "that_bai" ? "danger" : "success"} disabled={busy || (danhGiaKN === "that_bai" && !ghiChuKN.trim())} onClick={guiDanhGiaKN}>
                  Xác nhận đánh giá
                </Btn>
              </div>
            </div>
          )}
          {showKhieuNai && (
            <div className="rounded-lg border border-[var(--red-500)] bg-[var(--red-100)] p-3 space-y-2">
              <ChonMonThieu units={data.don_vi.map((u) => ({ id: u.id, ma_lk: u.ma_lk_thuc_te || u.ma_lk_nhan || u.ma_lk, khach: u.case_khach_hang || u.ten_khach_hang }))} value={thieu} onChange={setThieu} />
              <Field label="Nội dung khiếu nại" required>
                <Textarea rows={2} value={khieuNai} onChange={(e) => setKhieuNai(e.target.value)} placeholder="Mô tả sự cố không nhận được hàng..." autoFocus />
              </Field>
              <div className="flex justify-end gap-2">
                <Btn onClick={() => setShowKhieuNai(false)}>Huỷ</Btn>
                <Btn variant="danger" disabled={!khieuNai.trim() || thieu.length === 0 || busy} onClick={guiKhieuNai}>
                  Gửi khiếu nại
                </Btn>
              </div>
            </div>
          )}

          <SummaryBox>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className="text-[15px] font-bold text-[var(--ink)]">
                👷 Trả cho <UserName email={t.ktv_nhan} />
              </p>
              {!ktvView && <Badge tone={t.loai_doi_tru === "tru_cong_no" ? "violet" : "blue"}>{LOAI_DOI_TRU_LABELS[t.loai_doi_tru]}</Badge>}
              {!ktvView && <DoiMienBadge kind="phieu-tra" id={t.id} mien={t.mien} ktvEmail={t.ktv_nhan} onDone={load} />}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Chip icon="📦" title="Số đơn vị trong phiếu">
                {data.don_vi.length} đơn vị
              </Chip>
              {!ktvView && (
                <Chip icon="✍️" title="Người tạo">
                  <UserName email={t.nguoi_tao} />
                </Chip>
              )}
              <Chip icon="🕒" title="Tạo lúc">
                {fmtDate(t.created_at)}
              </Chip>
            </div>
          </SummaryBox>

          {t.ly_do_day_nguoc && isNhap && (
            <Banner tone="red">
              ↩ {t.day_nguoc_vai_tro === "kho" ? "Kho" : "Kế toán"} đẩy ngược phiếu (lên nhầm): {t.ly_do_day_nguoc} · <UserName email={t.day_nguoc_boi} /> · {fmtDate(t.day_nguoc_luc)}
            </Banner>
          )}
          {conSot.length > 0 && !hoiSot && (
            <Banner tone="amber">
              <span className="flex flex-wrap items-center gap-2">
                <span className="flex-1 min-w-[200px]">
                  ⚠ KTV này còn {conSot.length} đơn cùng loại đang chờ lên phiếu trả: {conSotText(conSot)}.{" "}
                  {canEdit
                    ? "Đã lên chung đơn MISA thì thêm vào phiếu này."
                    : t.trang_thai === "da_duyet_ke_toan"
                      ? "Nếu đã lên chung đơn MISA: Kế toán / Kho bấm \"Huỷ duyệt / trả lại Admin BH\" để Admin BH thêm vào trước khi gửi hàng."
                      : "Báo Admin BH thêm vào phiếu nếu đã lên chung đơn MISA."}
                </span>
                {canEdit && (
                  <Btn size="sm" variant="tint" disabled={busy} onClick={themConSot}>
                    ＋ Thêm {conSot.length} đơn vào phiếu
                  </Btn>
                )}
              </span>
            </Banner>
          )}
          {t.ly_do_tu_choi_kt && <Banner tone={isNhap ? "red" : "amber"}>{isNhap ? "↩ Kế toán từ chối, trả lại Admin BH xử lý" : "Kế toán từ chối lần trước"}: {t.ly_do_tu_choi_kt}</Banner>}
          {canEdit && t.trang_thai === "cho_ke_toan_duyet" && (
            <Banner tone="blue">Phiếu đang chờ Kế toán duyệt — vẫn sửa được (thêm / bớt đơn, đổi linh kiện, sửa mã); mọi thay đổi được ghi vào nhật ký để Kế toán thấy.</Banner>
          )}
          {t.khong_nhan_duoc_ghi_chu && (
            <Banner tone="red">
              ⚠ {monThieu.length > 0 && monThieu.length < data.don_vi.length ? `KTV báo thiếu ${monThieu.length}/${data.don_vi.length} món` : "KTV báo không nhận được hàng"}: {t.khong_nhan_duoc_ghi_chu}
              {monThieu.length > 0 && monThieu.length < data.don_vi.length && (
                <ul className="mt-1 list-disc pl-5">
                  {monThieu.map((u) => (
                    <li key={u.id}>
                      {nameOf(u.ma_lk_thuc_te || u.ma_lk_nhan || u.ma_lk)} · {u.id}
                      {u.that_lac ? " — THẤT LẠC" : ""}
                    </li>
                  ))}
                </ul>
              )}
            </Banner>
          )}
          {t.kq_khieu_nai && (
            <Banner tone={t.kq_khieu_nai === "that_bai" ? "red" : "green"}>
              Kho đánh giá: {t.kq_khieu_nai === "that_bai" ? "gửi THẤT BẠI (thất lạc)" : "gửi thành công"}
              {t.kq_khieu_nai_ghi_chu ? (t.kq_khieu_nai === "that_bai" ? ` — Phương án xử lý: ${t.kq_khieu_nai_ghi_chu}` : ` — ${t.kq_khieu_nai_ghi_chu}`) : ""} · <UserName email={t.kq_khieu_nai_boi} /> · {fmtDate(t.kq_khieu_nai_luc)}
            </Banner>
          )}
          {t.danh_gia_ktv && <Banner tone="blue">Đánh giá của KTV: {t.danh_gia_ktv}</Banner>}
          {ktvNhanDuocXacNhan && (
            <Field label="Đánh giá khi nhận hàng (tuỳ chọn)">
              <Input value={danhGia} onChange={(e) => setDanhGia(e.target.value)} placeholder="VD: Hàng nhận đủ, đóng gói tốt" />
            </Field>
          )}

          <Section
            title="🧾 Mã chứng từ"
            right={
              canEdit ? (
                <Btn size="sm" onClick={saveCodes} disabled={busy}>
                  Lưu mã
                </Btn>
              ) : ktSuaMisa ? (
                <>
                <Btn size="sm" onClick={luuMisaKT} disabled={busy || maMisa.trim() === (t.ma_misa || "")}>
                  Lưu mã MISA
                </Btn>
                {cheDo?.duyet_misa === "bat" && t.trang_thai === "cho_ke_toan_duyet" && (
                  <Btn size="sm" variant="success" onClick={luuVaDuyet} disabled={busy || !maMisa.trim()}>
                    Lưu và duyệt
                  </Btn>
                )}
                </>
              ) : undefined
            }
          >
            {canEdit ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Field label={`Mã đơn hàng${batBuocMa ? " *" : ""}`}>
                  <Input value={maDonHang} onChange={(e) => setMaDonHang(e.target.value)} />
                </Field>
                <Field label={`Mã MISA${batBuocMa ? " *" : ""}`}>
                  <Input value={maMisa} onChange={(e) => setMaMisa(e.target.value)} />
                </Field>
                <Field label="Mã vận đơn">
                  <Input value={maVanDon} onChange={(e) => setMaVanDon(e.target.value)} />
                </Field>
              </div>
            ) : (
              <>
                {ktSuaMisa && (
                  <div className="mb-2 max-w-xs">
                    <Field label="Mã MISA (Kế toán nhập / sửa trước khi Kho xử lý)">
                      <Input value={maMisa} onChange={(e) => setMaMisa(e.target.value)} placeholder="VD: XK-00123" />
                    </Field>
                  </div>
                )}
                {coMa || !khoChoGui ? (
                  <KvGrid>
                    <Kv k="Mã đơn hàng" v={t.ma_don_hang || "—"} />
                    {ktSuaMisa ? null : !(user && isPureKtv(user)) && <Kv k="Mã MISA" v={t.ma_misa || "—"} />}
                    {!khoChoGui && <Kv k="Mã vận đơn" v={t.ma_van_don || "—"} />}
                  </KvGrid>
                ) : null}
                {khoChoGui && (
                  <div className="mt-2 max-w-xs">
                    <Field label="Mã vận đơn (Kho nhập khi gửi)">
                      <Input value={maVanDon} onChange={(e) => setMaVanDon(e.target.value)} />
                    </Field>
                  </div>
                )}
              </>
            )}
          </Section>

          {!ktvView && data.don_vi.length > 0 && (
            <DienGiaiMisa
              units={data.don_vi}
              mien={t.mien ?? null}
              ktvTen={data.misa_ktv || (t.ktv_nhan === KHACH_LE_KEY ? "khách lẻ" : displayName(t.ktv_nhan))}
            />
          )}

          <Section
            title={`📦 Đơn vị trong phiếu (${data.don_vi.length})`}
            right={
              !ktvView || canEdit ? (
                <span className="flex flex-wrap gap-1.5">
                  {/* v1.242: tai danh sach chi tiet don vi trong phieu ra Excel */}
                  {!ktvView && data.don_vi.length > 0 && <PhieuTraChiTietExcelButton traId={traId} />}
                  {canEdit && (
                    <Btn size="sm" variant="tint" disabled={busy} onClick={() => setShowThem(true)}>
                      ＋ Thêm đơn vào phiếu
                    </Btn>
                  )}
                </span>
              ) : undefined
            }
          >
            <ReturnUnitTable
              simple={ktvView}
              units={data.don_vi}
              xacMode={isDoiTacKey(t.ktv_nhan)}
              onOpen={canOpenUnit ? (u) => (onOpenUnit ? onOpenUnit(u.id) : setOpenUnit(u.id)) : undefined}
              emptyText="Phiếu chưa có đơn nào."
              rowExtra={
                canEdit
                  ? {
                      header: "Sửa",
                      render: (u) => (
                        <span className="flex gap-1 whitespace-nowrap">
                          <Btn size="sm" variant="secondary" disabled={busy} onClick={() => setDoiLk(u)} title="Đổi linh kiện thực tế trả về">
                            Đổi LK
                          </Btn>
                          <Btn size="sm" variant="ghost" disabled={busy} onClick={() => tachDonVi(u.id)} className="!text-[var(--red-600)]" title="Bỏ đơn khỏi phiếu">
                            Bỏ
                          </Btn>
                        </span>
                      ),
                    }
                  : undefined
              }
            />
          </Section>
        </DetailGrid>
      </Modal>
      {showThem && <ThemDonModal traId={traId} onClose={() => setShowThem(false)} onDone={() => { setShowThem(false); onChanged(); load(); }} />}
      {doiLk && <DoiLinhKienModal traId={traId} unit={doiLk} onClose={() => setDoiLk(null)} onDone={() => { setDoiLk(null); onChanged(); load(); }} />}
      {openUnit && <UnitDetailModal unitId={openUnit} user={user} nested onClose={() => setOpenUnit(null)} onChanged={() => { onChanged(); load(); }} />}
    </>
  );
}

interface ConSot {
  id: string;
  case_id: string | null;
}
const conSotText = (us: ConSot[]) =>
  us.slice(0, 5).map((u) => (u.case_id ? `${u.case_id} (${u.id})` : u.id)).join(", ") + (us.length > 5 ? ` +${us.length - 5}` : "");

// Them don vi san sang gom vao phieu (cung KTV nhan + cung loai doi tru) - 19/10/2026.
function ThemDonModal({ traId, onClose, onDone }: { traId: string; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [units, setUnits] = useState<ReturnUnit[] | null>(null);
  const [loc, setLoc] = useState<UnitLoc>(EMPTY_LOC);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api
      .get<{ don_vi: ReturnUnit[] }>(`/phieu-tra/${traId}/co-the-them`)
      .then((r) => setUnits(r.don_vi))
      .catch((e) => { toast(errorMessage(e), "error"); setUnits([]); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [traId]);
  const filtered = useFilteredUnits(units ?? [], loc);
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleMany = (ids: string[], on: boolean) => setSelected((s) => { const n = new Set(s); ids.forEach((id) => (on ? n.add(id) : n.delete(id))); return n; });
  const submit = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ ok: number; loi: { id: string; error: string }[] }>(`/phieu-tra/${traId}/don-vi`, { unit_ids: [...selected] });
      toast(`Đã thêm ${r.ok} đơn vào phiếu${r.loi.length ? ` · ${r.loi.length} đơn không thêm được` : ""}.`, r.loi.length ? "error" : "ok");
      onDone();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      title={`Thêm đơn vào phiếu ${traId}`}
      onClose={onClose}
      maxWidthClass="max-w-6xl"
      footerActions={
        <>
          <Btn onClick={onClose}>Huỷ</Btn>
          <Btn variant="primary" disabled={!selected.size || busy} onClick={submit}>
            Thêm {selected.size} đơn
          </Btn>
        </>
      }
    >
      <p className="text-xs text-[var(--ink-soft)] mb-2">Chỉ hiện các đơn đang chờ tạo phiếu trả, cùng người nhận và cùng loại đối trừ với phiếu này.</p>
      {units === null ? (
        <Spinner />
      ) : (
        <>
          <UnitFilterBar value={loc} onChange={setLoc} units={units} />
          <ReturnUnitTable units={filtered} selected={selected} onToggle={toggle} onToggleMany={toggleMany} emptyText={units.length ? "Không có đơn nào khớp bộ lọc." : "Không còn đơn nào phù hợp để thêm vào phiếu này."} />
        </>
      )}
    </Modal>
  );
}

// Doi linh kien thuc te tra ve cua 1 don vi trong phieu dang sua - 19/10/2026.
function DoiLinhKienModal({ traId, unit, onClose, onDone }: { traId: string; unit: ReturnUnit; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const { items } = useLinhKien();
  const { nameOf } = useLkName();
  const cur = unit.ma_lk_thuc_te || unit.ma_lk_nhan || unit.ma_lk || "";
  const [ma, setMa] = useState(cur);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      await api.patch(`/phieu-tra/${traId}/don-vi/${unit.id}`, { ma_lk_thuc_te: ma });
      toast("Đã đổi linh kiện đổi mới.", "ok");
      onDone();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      title={`Đổi linh kiện đổi mới · ${unit.id}`}
      onClose={onClose}
      maxWidthClass="max-w-lg"
      footerActions={
        <>
          <Btn onClick={onClose}>Huỷ</Btn>
          <Btn variant="primary" disabled={!ma || ma === cur || busy} onClick={submit}>
            Lưu
          </Btn>
        </>
      }
    >
      <div className="space-y-2 text-sm">
        <p className="text-[var(--ink-soft)]">
          KTV chọn: <b className="text-[var(--ink)]">{nameOf(unit.ma_lk)}</b> · thực tế gửi về (xác):{" "}
          <b className="text-[var(--ink)]">{nameOf(unit.ma_lk_nhan || unit.ma_lk)}</b>
          {unit.ma_lk_thuc_te && (
            <>
              {" "}· đổi mới hiện tại: <b className="text-[var(--ink)]">{nameOf(unit.ma_lk_thuc_te)}</b>
            </>
          )}
        </p>
        <Field label="Linh kiện đổi mới trả KTV" required>
          <SearchableSelect options={lkOptions(items)} value={ma} onChange={setMa} allowEmpty={false} />
        </Field>
      </div>
    </Modal>
  );
}
