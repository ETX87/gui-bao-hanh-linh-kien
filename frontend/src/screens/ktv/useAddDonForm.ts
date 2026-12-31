import { useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError, errorMessage } from "../../lib/api";
import { fileToDataUrl } from "../../lib/format";
import { useToast } from "../../ui/Toast";
import { useLinhKien, useLkDaDat, lkOptionsUuTien } from "../../hooks/useLinhKien";
import { postJsonWithProgress, type UploadProgress } from "../../lib/uploadProgress";
import { uploadBtnText } from "../../ui/UploadBar";
import { useAuth } from "../../auth/AuthContext";

interface DonTrung { id: string; phieu_gui_id: string | null }
const hoiTrung = (caseId: string, ma: string) =>
  api.get<{ trung: DonTrung | null }>(`/phieu-gui/kiem-tra-trung?case_id=${encodeURIComponent(caseId)}&ma_lk=${encodeURIComponent(ma)}`).then((r) => r.trung);

// 1 nguon su that dung chung giua AddDonModal (desktop) va AddDonMobileSheet (mobile) - port dung
// nguyen tac "khong co 2 nguon su that" da ap dung cho submitAddDon()/updateCaseInfo() o prototype
// (xem CLAUDE.md muc "Thiet ke giao dien" 22/08/2026). Anh chup linh kien loi (tuy chon, thuong tu
// camera dien thoai) - gap that phat hien o "QA vong 3" (bang phieu_sua_chua_bh_anh da co san trong
// schema + Admin BH da doc duoc, nhung truoc do khong co duong ghi/UI nao ca).
//
// ktvEmail (yeu cau 05/09/2026 muc 2, "Mã sự cố là bắt buộc... phải đúng của ktv đó mới cho tạo"):
// KTV so huu phieu gui nay (g.nguoi_tao - luon la KTV du ai dang bam them don, ke ca nguoi tao ho) -
// truyen xuong CaseLookupPreviewCard de doi chieu khopKtv, ket qua nhan lai qua setCaseValid GATE nut
// submit (backend van la nguon chan quyet dinh - day chi la UX, tranh nguoi dung bam roi moi bi tra
// loi 400).

export function useAddDonForm(guiId: string, onDone: () => void, ktvEmail: string) {
  const toast = useToast();
  const { items: linhKien } = useLinhKien();
  const [caseId, setCaseId] = useState("");
  const [caseValid, setCaseValid] = useState(false);
  // v1.254 - "cho phép tích chọn nhiều lk khi gửi bảo hành... các thông tin nhập sẽ tính chung dữ liệu, lk sẽ tự tách thành các đơn riêng":
  // o nhap chung ap cho moi linh kien; `rieng` giu so luong / mo ta sua tay cua tung linh kien (trong = dung gia tri chung).
  const [maLks, datMaLks] = useState<string[]>([]);
  const [rieng, setRieng] = useState<Record<string, { soLuong?: string; moTa?: string }>>({});
  const suaRieng = (ma: string, v: { soLuong?: string; moTa?: string }) => setRieng((r) => ({ ...r, [ma]: { ...r[ma], ...v } }));
  const [soLuong, setSoLuong] = useState("1");
  const [moTa, setMoTa] = useState("");
  const [loaiDoiTru, setLoaiDoiTru] = useState("doi_tra");
  const [anhFiles, setAnhFiles] = useState<FileList | null>(null);
  const [busy, setBusy] = useState(false);
  // 30/11/2026 (v1.175): khoa DONG BO chong bam 2 lan - state busy chi doi o lan ve sau nen 2 cham sat nhau van gui 2 request.
  const dangGui = useRef(false);
  // 20/11/2026 (v1.150): linh kien da dat ben app Dat LK cho case nay (bo don huy / tu choi) -> len dau o chon linh kien.
  const lkDaDat = useLkDaDat(caseId, caseValid);
  const lkOpts = useMemo(() => lkOptionsUuTien(linhKien, lkDaDat), [linhKien, lkDaDat]);
  // Moi phan tu = 1 don se tao. Chua chon linh kien nao -> van 1 don khong linh kien (nhu truoc).
  const nhieu = maLks.length > 1;
  const dong = (maLks.length ? maLks : [""]).map((ma) => ({
    ma,
    ten: lkOpts.find((o) => o.value === ma)?.label ?? ma,
    soLuong: (nhieu && rieng[ma]?.soLuong) || soLuong,
    moTa: ((nhieu && rieng[ma]?.moTa) || moTa).trim(),
  }));
  // Don dang gui thu may / da them duoc may don (de dong hop van tai lai danh sach) + link anh da len Drive (khong tai lai).
  const [thuTu, setThuTu] = useState(0);
  const [daThem, setDaThem] = useState(0);
  const anhDaTai = useRef<{ files: FileList | null; urls: string[] } | null>(null);
  // Bo bot con dung 1 linh kien -> form quay ve o chung: chuyen so luong / mo ta rieng cua no len o chung, khong de mat.
  const setMaLks = (moi: string[]) => {
    if (moi.length === 1 && maLks.length > 1) {
      const v = rieng[moi[0]];
      if (v?.soLuong) setSoLuong(v.soLuong);
      if (v?.moTa?.trim()) setMoTa(v.moTa);
      setRieng({});
    } else setRieng((r) => Object.fromEntries(Object.entries(r).filter(([ma]) => moi.includes(ma))));
    datMaLks(moi);
  };
  const [tienDo, setTienDo] = useState<UploadProgress | null>(null);
  // 05/10/2026 muc 9: Admin BH / Giam sat (/qtri) tao don HO cho KTV khac duoc tich xac nhan tao don du
  // case thuoc KTV khac tren he thong - KTV tu tao cho chinh minh KHONG co lua chon nay.
  const auth = useAuth();
  const user = auth.status === "authenticated" ? auth.user : null;
  const allowOverride = !!user && (user.la_admin_bh || user.la_giam_sat || user.la_qtri) && user.email !== ktvEmail;
  const [override, setOverride] = useState(false);

  // 16/11/2026 - chan tao trung cung ma case + cung linh kien (tru don cu bi tu choi / huy): kiem tra ngay khi
  // da co case hop le + linh kien, hien canh bao do va khoa nut (backend van chan lai lan nua).
  const [trungs, setTrungs] = useState<Record<string, DonTrung>>({});
  useEffect(() => {
    setTrungs({});
    const cid = caseId.trim();
    if (!caseValid || !cid || !maLks.length) return;
    let huy = false;
    for (const ma of maLks) {
      hoiTrung(cid, ma)
        .then((t) => { if (!huy && t) setTrungs((m) => ({ ...m, [ma]: t })); })
        .catch(() => undefined);
    }
    return () => { huy = true; };
  }, [caseId, caseValid, maLks]);
  const maTrung = maLks.find((ma) => trungs[ma]);
  const trung = maTrung ? trungs[maTrung] : null;

  const slHopLe = (v: string) => Number.isInteger(Number(v)) && Number(v) >= 1;
  const slSai = dong.find((d) => !slHopLe(d.soLuong));
  const thieuMoTa = dong.find((d) => !d.moTa);
  const valid = !thieuMoTa && !slSai && !!caseId.trim() && caseValid && !trung;
  // 05/11/2026 - "điền đủ thông tin nhưng không cho tạo đơn": noi ro vi sao nut "Thêm vào phiếu" bi khoa.
  const lyDoKhoa = !caseId.trim()
    ? "Nhập mã case rồi bấm “Kiểm tra”."
    : !caseValid
      ? "Mã yêu cầu chưa hợp lệ — bấm “🔍 Kiểm tra” (sửa mã thì phải kiểm tra lại) và xem cảnh báo ngay dưới ô Mã yêu cầu (mã Lada không tìm thấy thì phải tích xác nhận)."
      : trung && nhieu
        ? `${dong.find((d) => d.ma === maTrung)?.ten} đã có đơn ${trung.id} cùng mã case — bỏ linh kiện này ra khỏi danh sách.`
      : trung && trung.phieu_gui_id === guiId
        ? `Đơn ${trung.id} cùng mã case + linh kiện đã nằm trong thùng này rồi — đóng hộp này để xem.`
      : trung
        ? `Mã case này đã có đơn ${trung.id}${trung.phieu_gui_id ? ` (thùng ${trung.phieu_gui_id})` : ""} cùng linh kiện — không thể tạo trùng.`
      : slSai
        ? "Số lượng phải là số nguyên từ 1 trở lên."
        : thieuMoTa
          ? nhieu ? `Nhập mô tả lỗi chung, hoặc mô tả riêng cho ${thieuMoTa.ten}.` : "Nhập mô tả lỗi."
          : "";

  // 08/11/2026 - "bấm Thêm vào phiếu thì nút mờ đi, màn hình đứng yên, không báo gì" (iPhone): truoc day
  // khong buoc nao co gioi han thoi gian (doc anh, gui request, backend tra case DVBH) -> 1 buoc treo la busy
  // ket true mai mai. Gio: doc anh toi da 20s/anh (fileToDataUrl), request toi da 60s, het han -> bao loi ro +
  // mo lai nut. Het han KHONG chac la chua tao (server co the da ghi xong) -> nhac kiem tra phieu truoc khi bam lai.
  // 30/11/2026 (v1.175) - "tạo xong bị báo lỗi không tạo trùng phải tắt đi mở lại thùng mới hiện danh sách đơn vừa tạo": lan gui truoc
  // da ghi xong tren server nhung may khong nhan duoc tra loi (het 45s cho / mat mang / bam 2 lan) -> lan sau bi chan TRUNG. Gap TRUNG / het
  // thoi gian: hoi lai server, don trung nam trong CHINH thung nay = da tao xong -> bao thanh cong + tai lai danh sach.
  const daTaoTrongThung = async (ma: string): Promise<string | null> => {
    if (!ma || !caseId.trim()) return null;
    try {
      const t = await hoiTrung(caseId.trim(), ma);
      return t && t.phieu_gui_id === guiId ? t.id : null;
    } catch {
      return null;
    }
  };
  const submit = async () => {
    if (busy || dangGui.current) return;
    dangGui.current = true;
    setBusy(true);
    let xong = 0;
    let daCo = "";
    try {
      let anh: string[] = [];
      if (anhDaTai.current && anhDaTai.current.files === anhFiles) anh = anhDaTai.current.urls;
      else
        try {
          anh = anhFiles && anhFiles.length > 0 ? await Promise.all(Array.from(anhFiles).map(fileToDataUrl)) : [];
        } catch (e) {
          toast(e instanceof Error ? e.message : "Không đọc được ảnh — bỏ ảnh đó rồi chụp/chọn lại.", "error");
          return;
        }
      // Gui LAN LUOT tung don (khong song song): ma don cap theo so thu tu, va don sau dung lai link anh cua don dau.
      for (const [i, d] of dong.entries()) {
        setThuTu(i + 1);
        try {
          const r = await postJsonWithProgress<{ id: string; anh?: string[] }>(
            `/phieu-gui/${guiId}/don`,
            {
              case_id: caseId.trim(),
              ma_lk: d.ma || null,
              so_luong_khai: Number(d.soLuong),
              mo_ta_loi: d.moTa,
              loai_doi_tru_de_xuat: loaiDoiTru,
              anh,
              xac_nhan_khac_ktv: allowOverride && override,
              // 30/10/2026: cung o tich "override" dung cho truong hop DVBH khong phan hoi (backend chi xet khi DVBH loi).
              xac_nhan_chua_xac_minh: override,
              // 21/11/2026: ma Lada khong tim thay -> o tich "tu chiu trach nhiem" (backend chi xet khi la ma Lada).
              xac_nhan_lada: override,
            },
            setTienDo,
          );
          if (anh.length > 0 && r?.anh?.length === anh.length) {
            anh = r.anh;
            anhDaTai.current = { files: anhFiles, urls: r.anh };
          }
        } catch (e) {
          const ma = e instanceof ApiError ? e.code : "";
          const id = ma === "TRUNG_LINH_KIEN" || ma === "TIMEOUT" || ma === "NETWORK" ? await daTaoTrongThung(d.ma) : null;
          if (!id) {
            // Dung o don loi: don da luu bo khoi danh sach de bam lai chi gui phan con thieu.
            if (xong > 0) {
              setMaLks(dong.slice(i).map((x) => x.ma));
              setDaThem((n) => n + xong);
            }
            const loi = ma === "TIMEOUT"
              ? "Mạng bị ngắt khi đang gửi (không tải lên được thêm trong 45 giây). Đơn có thể đã được thêm — đóng hộp này, kiểm tra danh sách đơn trong phiếu rồi mới thêm lại."
              : errorMessage(e);
            toast(dong.length > 1 ? `Đã thêm ${xong}/${dong.length} đơn. Lỗi ở ${d.ten}: ${loi}` : loi, "error");
            return;
          }
          daCo = id;
        }
        xong++;
      }
      toast(
        dong.length > 1
          ? `Đã thêm ${dong.length} đơn vào phiếu.`
          : daCo
            ? `Đơn ${daCo} đã được thêm vào thùng (lần gửi trước đã lưu xong) — đã cập nhật danh sách.`
            : "Đã thêm đơn vào phiếu.",
        "ok",
      );
      onDone();
    } finally {
      dangGui.current = false;
      setBusy(false);
      setTienDo(null);
      setThuTu(0);
    }
  };
  const nutGui = !busy
    ? nhieu ? `Thêm ${dong.length} đơn vào phiếu` : "Thêm vào phiếu"
    : `${nhieu ? `Đơn ${Math.max(1, thuTu)}/${dong.length} · ` : ""}${uploadBtnText(true, tienDo, "")}`;

  return { trung, trungs, nhieu, dong, rieng, suaRieng, daThem, nutGui, linhKien, lkOpts, lkDaDat, ktvEmail, allowOverride, override, setOverride, caseId, setCaseId, caseValid, setCaseValid, maLks, setMaLks, soLuong, setSoLuong, moTa, setMoTa, loaiDoiTru, setLoaiDoiTru, anhFiles, setAnhFiles, busy, tienDo, valid, lyDoKhoa, submit };
}
