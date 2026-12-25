import { useEffect, useState } from "react";
import { api, errorMessage } from "../../lib/api";
import { fmtDate } from "../../lib/format";
import { HUONG_XU_LY_LABELS } from "../../lib/constants";
import { useToast } from "../../ui/Toast";
import { Modal } from "../../ui/Modal";
import { Btn, Card, Field, Input } from "../../ui/primitives";
import { useLocTaiCho, ThLoc, DongLoc, type CotLoc } from "../../ui/LocTaiCho";

// TDH-048 (25/12/2026): máy làm việc chuẩn - công tắc ở Cài đặt, hộp "Duyệt theo gợi ý", hộp "Báo lệch SL" (backend lib/tuDongHoa.ts).
type CheDo = "tat" | "thu" | "bat";
type QuyTac = "nhan_thung" | "goi_y" | "gom_phieu" | "duyet_misa" | "in_phieu";
const NHAN: Record<CheDo, string> = { tat: "Tắt", thu: "Chạy thử", bat: "Bật" };
const TEN: Record<QuyTac, [string, string]> = {
  nhan_thung: ["Nhận thùng 1 lần", "Kho nhận thùng là đơn vào thẳng Chờ phân loại, số lượng lấy theo KTV khai; sai thì bấm Báo lệch SL"],
  goi_y: ["Gợi ý phân loại", "Máy gợi ý theo lịch sử 60 ngày (từ 10 đơn, từ 90% cùng hướng); Admin BH duyệt hàng loạt"],
  gom_phieu: ["Gom phiếu trả lúc 16:00", "Thứ 2 đến Thứ 7: gom đơn sẵn sàng theo KTV rồi gửi Kế toán"],
  duyet_misa: ["Lưu mã MISA là duyệt", "Kế toán có thêm nút Lưu và duyệt"],
  in_phieu: ["Tự đánh dấu đã in", "Kho gửi hàng khi chưa đánh dấu in thì máy đánh dấu"],
};
const KQ: Record<string, string> = { lam: "Máy làm", de_nguoi: "Để người xử lý", khop: "Gợi ý khớp", lech: "Gợi ý lệch" };

let nho: { luc: number; v: Record<QuyTac, CheDo> } | null = null;
/** Chế độ hiện tại của các quy tắc (nhớ 1 phút, dùng chung mọi màn). Lỗi mạng = coi như tắt. */
export function useCheDoTuDong(): Record<QuyTac, CheDo> | null {
  const [v, setV] = useState(nho?.v ?? null);
  useEffect(() => {
    if (nho && Date.now() - nho.luc < 60_000) return;
    let con = true;
    api.get<Record<QuyTac, CheDo>>("/tu-dong-hoa/che-do").then((x) => { nho = { luc: Date.now(), v: x }; if (con) setV(x); }).catch(() => undefined);
    return () => { con = false; };
  }, []);
  return v;
}

interface DongLog { id: number; quy_tac: QuyTac; doi_tuong: string; che_do: CheDo; ket_qua: string; noi_dung: string; luc: string }
interface TrangThai { sua_duoc: boolean; quy_tac: { quy_tac: QuyTac; che_do: CheDo; ly_do: string | null; nguoi: string | null; luc: string | null; dem: { che_do: CheDo; ket_qua: string; n: number }[] }[]; log: DongLog[] }
const COT: CotLoc<DongLog>[] = [
  { key: "dt", label: "Mã", kieu: "text", get: (r) => r.doi_tuong },
  { key: "qt", label: "Quy tắc", kieu: "multi", get: (r) => TEN[r.quy_tac]?.[0] ?? r.quy_tac },
  { key: "kq", label: "Kết quả", kieu: "multi", get: (r) => KQ[r.ket_qua] ?? r.ket_qua },
  { key: "cd", label: "Chế độ", kieu: "multi", get: (r) => NHAN[r.che_do] },
  { key: "nd", label: "Căn cứ", kieu: "text", get: (r) => r.noi_dung },
  { key: "lu", label: "Lúc", kieu: "date", get: (r) => r.luc },
];

export function TuDongHoaCard() {
  const toast = useToast();
  const [st, setSt] = useState<TrangThai | null>(null);
  const [doi, setDoi] = useState<{ q: QuyTac; c: CheDo } | null>(null);
  const [lyDo, setLyDo] = useState("");
  const [busy, setBusy] = useState(false);
  const L = useLocTaiCho(st?.log ?? [], COT);
  const load = () => api.get<TrangThai>("/tu-dong-hoa").then(setSt).catch((e) => toast(errorMessage(e), "error"));
  useEffect(() => { void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  if (!st) return null;
  const luu = async () => {
    if (!doi) return;
    setBusy(true);
    try {
      await api.put(`/tu-dong-hoa/${doi.q}`, { che_do: doi.c, ly_do: lyDo });
      nho = null;
      toast("Đã đổi chế độ.", "ok");
      setDoi(null);
      setLyDo("");
      await load();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title="🤖 Tự động hoá" className="p-4 min-w-0">
      <p className="text-sm opacity-70">Chạy thử chỉ ghi nhật ký, không đổi dữ liệu. Nên bật khi chạy thử khớp từ 97%.</p>
      {st.quy_tac.map((r) => {
        const dem = (k: string) => r.dem.filter((d) => d.ket_qua === k && d.che_do === r.che_do).reduce((s, d) => s + d.n, 0);
        const so = r.quy_tac === "goi_y" && r.che_do === "thu" ? `khớp ${dem("khop")}/${dem("khop") + dem("lech")}` : `máy làm ${dem("lam")} · để người ${dem("de_nguoi")}`;
        return (
          <div key={r.quy_tac} className="border-t py-2" style={{ borderColor: "var(--line)" }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 text-sm">
                <b>{TEN[r.quy_tac][0]}</b>
                <div className="opacity-70">{TEN[r.quy_tac][1]}</div>
                <div className="opacity-70">7 ngày: {so}{r.luc ? ` · ${r.nguoi ?? ""} đổi ${fmtDate(r.luc)}: ${r.ly_do ?? ""}` : ""}</div>
              </div>
              <div className="flex gap-1">
                {(["tat", "thu", "bat"] as CheDo[]).map((c) => (
                  <Btn key={c} size="sm" variant={r.che_do === c ? "success" : "secondary"} disabled={!st.sua_duoc && r.che_do !== c} onClick={() => { if (r.che_do === c) return; setDoi({ q: r.quy_tac, c }); setLyDo(""); }}>{NHAN[c]}</Btn>
                ))}
              </div>
            </div>
            {doi?.q === r.quy_tac && (
              <div className="mt-2 flex flex-wrap gap-2">
                <Input value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="Lý do đổi chế độ (bắt buộc)" />
                <Btn size="sm" disabled={busy || !lyDo.trim()} onClick={() => void luu()}>Đổi sang {NHAN[doi.c]}</Btn>
                <Btn size="sm" variant="secondary" onClick={() => setDoi(null)}>Huỷ</Btn>
              </div>
            )}
          </div>
        );
      })}
      {st.log.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <DongLoc L={L} />
          <table className="w-full text-sm">
            <thead><tr>{COT.map((c) => <ThLoc key={c.key} L={L} k={c.key} />)}</tr></thead>
            <tbody>
              {L.rows.slice(0, 200).map((r) => (
                <tr key={r.id}>{COT.map((c) => <td key={c.key} className={c.key === "nd" ? "p-2 min-w-[220px]" : "p-2 whitespace-nowrap"}>{c.key === "lu" ? fmtDate(r.luc) : String(c.get(r) ?? "")}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

interface DongGoiY { id: string; ma_lk: string; ktv: string | null; goi_y: { huong_xu_ly: string; xu_ly_xac: string; ty_le: number; tong: number } | null }
const XAC: Record<string, string> = { tra_doi_tac: "xác trả đối tác", tieu_huy: "xác tiêu huỷ", luu_kho: "xác lưu kho" };

export function DuyetGoiYModal({ ids, onClose, onDone }: { ids: string[]; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [rows, setRows] = useState<DongGoiY[] | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api.post<{ rows: DongGoiY[] }>("/admin/don-vi/goi-y", { ids }).then((r) => setRows(r.rows)).catch((e) => { toast(errorMessage(e), "error"); onClose(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const co = (rows ?? []).filter((r) => r.goi_y);
  const duyet = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ applied: number; errors: Record<string, string> }>("/admin/don-vi/duyet-goi-y", { ids: co.map((x) => x.id) });
      const loi = Object.keys(r.errors).length;
      toast(loi ? `Đã duyệt ${r.applied} linh kiện, ${loi} linh kiện chưa được (quá hạn cần lý do chậm hoặc vừa đổi trạng thái) — xử lý riêng.` : `Đã duyệt ${r.applied} linh kiện theo gợi ý.`, loi ? "error" : "ok");
      onDone();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title={`Duyệt theo gợi ý (${co.length}/${ids.length} có gợi ý)`} onClose={onClose}>
      {!rows ? <p>Đang tính gợi ý…</p> : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr><th className="p-2 text-left">Đơn vị</th><th className="p-2 text-left">Mã LK</th><th className="p-2 text-left">Gợi ý</th><th className="p-2 text-left">Căn cứ</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t" style={{ borderColor: "var(--line)" }}>
                    <td className="p-2 whitespace-nowrap">{r.id}</td><td className="p-2 whitespace-nowrap">{r.ma_lk}</td>
                    <td className="p-2 min-w-[150px]">{r.goi_y ? `Trong BH · ${(HUONG_XU_LY_LABELS as Record<string, string>)[r.goi_y.huong_xu_ly] ?? r.goi_y.huong_xu_ly} · ${XAC[r.goi_y.xu_ly_xac] ?? r.goi_y.xu_ly_xac}` : "Không có — phân loại tay"}</td>
                    <td className="p-2 min-w-[130px]">{r.goi_y ? `${Math.round(r.goi_y.ty_le * 100)}% của ${r.goi_y.tong} đơn trong 60 ngày` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <Btn variant="secondary" onClick={onClose}>Đóng</Btn>
            <Btn variant="success" disabled={busy || !co.length} onClick={() => void duyet()}>Duyệt {co.length} linh kiện</Btn>
          </div>
        </>
      )}
    </Modal>
  );
}

export function BaoLechModal({ parentId, onClose, onDone }: { parentId: string; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [sl, setSl] = useState("");
  const [lyDo, setLyDo] = useState("");
  const [busy, setBusy] = useState(false);
  const gui = async () => {
    setBusy(true);
    try {
      const r = await api.post<{ tu: number; den: number }>(`/admin/don-cha/${parentId}/bao-lech`, { so_luong: Number(sl), ly_do: lyDo });
      toast(`Đã sửa số lượng ${r.tu} → ${r.den}.`, "ok");
      onDone();
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title={`Báo lệch số lượng — ${parentId}`} onClose={onClose}>
      <Field label="Số lượng thực nhận (0 = không có hàng)"><Input type="number" min={0} value={sl} onChange={(e) => setSl(e.target.value)} /></Field>
      <Field label="Lý do lệch"><Input value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="Ví dụ: thùng thiếu 1 bơm" /></Field>
      <div className="mt-3 flex justify-end gap-2">
        <Btn variant="secondary" onClick={onClose}>Huỷ</Btn>
        <Btn disabled={busy || sl === "" || !lyDo.trim()} onClick={() => void gui()}>Ghi nhận lệch</Btn>
      </div>
    </Modal>
  );
}
