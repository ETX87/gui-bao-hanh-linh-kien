import { useEffect, useState } from "react";
import { useRoute } from "../../router/Router";
import { usePagedApi } from "../../hooks/usePagedApi";
import { useWorkload } from "../../hooks/useWorkload";
import { Input, Spinner } from "../../ui/primitives";
import { Pagination } from "../../ui/Pagination";
import { KtvDonCard, openKtvDon, openKtvTra, ChonPhieuTraModal, type KtvDon } from "./KtvCards";
import { KtvBoSungModal } from "./KtvBoSungModal";
import { PhieuGuiDetailModal } from "./PhieuGuiDetailModal";
import { PhieuTraDetailModal } from "../shared/PhieuTraDetailModal";
import { UnitDetailModal } from "../shared/UnitDetailModal";
import type { AppUser, DonVi } from "../../lib/types";
import { useTimTren } from "../../ui/TimTren";

// 30/10/2026 (ra soat UX mobile KTV, de xuat 2): "Đơn của tôi" thay man "Tiến độ" cu - 1 the / don cha,
// GOM CA don trong thung nhap va thung dang tren xe (truoc day chi hien don Admin da tach nen don vua
// gui "bien mat"). 2 tab Đang xử lý / Đã xong; don can bo sung luon len dau; o tim thay luon cho man
// Lich su Serial / Case (van mo duoc qua link).

export function KtvDonCuaToiScreen({ user }: { user: AppUser }) {
  const { nav } = useRoute();
  const { refresh } = useWorkload();
  const [nhom, setNhom] = useState<"dang" | "xong" | "huy">("dang");
  const [qInput, setQInput] = useState("");
  // v1.210: o tim len thanh tren cua khung (dien thoai: nut 🔍) - skill "tim / loc o TREN"
  const timTren = useTimTren(qInput, setQInput, "Tìm khách, serial, case, linh kiện, mã đơn…");
  const [q, setQ] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQ(qInput.trim()), 400);
    return () => clearTimeout(t);
  }, [qInput]);
  // 15/11/2026 (doi tac: "bộ lọc theo TỪNG BƯỚC ĐANG DỪNG"): loc theo buoc dang dung (goc nhin KTV).
  const [buoc, setBuoc] = useState("");
  // 02/12/2026 (v1.187): co tu khoa -> backend tim tren CA 3 nhom (nhu man "Tra cuu tien do" cu), tab chi hien so don khop.
  const tim = !!q;
  const path = tim
    ? `/phieu-gui/don-cua-toi?q=${encodeURIComponent(q)}`
    : `/phieu-gui/don-cua-toi?nhom=${nhom}${nhom === "dang" && buoc ? `&buoc=${buoc}` : ""}`;
  const { items, total, page, pageCount, setPage, loading, reload, raw } = usePagedApi<KtvDon>(path, "don");
  const r = raw as { so_dang?: number; so_xong?: number; so_huy?: number; dem_buoc?: Record<string, number> | null } | null;
  const [boSung, setBoSung] = useState<DonVi | null>(null);
  const [guiId, setGuiId] = useState<string | null>(null);
  const [traId, setTraId] = useState<string | null>(null);
  const [donId, setDonId] = useState<string | null>(null);
  const [chon, setChon] = useState<{ id: string; n: number }[] | null>(null);
  const after = () => {
    reload();
    refresh();
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-1 rounded-xl bg-[var(--surface-2)] p-1 md:max-w-md" role="tablist">
        {(
          [
            ["dang", "Đang xử lý", r?.so_dang],
            ["xong", "Đã xong", r?.so_xong],
            ["huy", "Huỷ / từ chối", r?.so_huy],
          ] as const
        ).map(([k, label, n]) => (
          <button
            key={k}
            role="tab"
            aria-selected={!tim && nhom === k}
            onClick={() => {
              setNhom(k);
              setQInput("");
              setQ("");
            }}
            title={tim ? "Số đơn khớp từ khoá trong nhóm này — bấm để bỏ tìm và mở nhóm" : undefined}
            className={`focus-ring flex-1 whitespace-nowrap rounded-lg px-1 py-2.5 text-[13px] font-semibold transition-colors sm:text-sm ${!tim && nhom === k ? "bg-[var(--surface)] text-[var(--accent-ink)] shadow-card" : "text-[var(--ink-soft)]"}`}
          >
            {label}
            {n != null && <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] ${!tim && nhom === k ? "bg-[var(--accent-soft)]" : "bg-[var(--line)]"}`}>{n}</span>}
          </button>
        ))}
      </div>
      {!tim && nhom === "dang" && r?.dem_buoc && (
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
          {(
            [
              ["", "Tất cả bước", r.so_dang],
              ["bo_sung", "✍️ Cần bổ sung", r.dem_buoc.bo_sung],
              ["chua_gui", "📝 Chưa gửi", r.dem_buoc.chua_gui],
              ["tren_xe", "🚚 Trên xe về Kho", r.dem_buoc.tren_xe],
              ["kho_nhan", "📥 Kho đã nhận", r.dem_buoc.kho_nhan],
              ["dang_xu_ly", "🔧 Đang xử lý", r.dem_buoc.dang_xu_ly],
              ["cho_tra", "📦 Chờ trả", r.dem_buoc.cho_tra],
              ["dang_tra", "📤 Đang trả về", r.dem_buoc.dang_tra],
            ] as const
          )
            .filter(([k, , n]) => !k || (n ?? 0) > 0 || buoc === k)
            .map(([k, label, n]) => (
              <button
                key={k || "all"}
                onClick={() => setBuoc(k)}
                className={`focus-ring shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold ring-1 ring-inset ${buoc === k ? "bg-[var(--accent)] text-white ring-[var(--accent)]" : "bg-[var(--surface)] text-[var(--ink-body)] ring-[var(--line)]"}`}
              >
                {label} <span className="opacity-80">{n ?? 0}</span>
              </button>
            ))}
        </div>
      )}
      <div className="flex items-center gap-2">
        <div className="flex-1">
          {!timTren && <Input type="search" value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="🔍 Tìm khách, serial, case, linh kiện, mã đơn…" />}
        </div>
        <button className="focus-ring shrink-0 text-xs font-semibold text-[var(--link)]" onClick={() => nav("/lich-su")} title="Tra lịch sử bảo hành theo Serial / ID case">
          🔁 Lịch sử
        </button>
      </div>
      {tim && (
        <p className="text-xs text-[var(--ink-soft)]">
          🔎 Đang tìm trên <b>mọi đơn</b> (đang xử lý, đã xong, huỷ / từ chối): {total} đơn khớp. Xoá ô tìm để quay lại theo nhóm.
        </p>
      )}
      {loading && items.length === 0 ? (
        <Spinner />
      ) : items.length === 0 ? (
        <p className="py-8 text-center text-sm text-[var(--ink-faint)]">{q ? "Không có đơn nào khớp trong mọi đơn của bạn." : nhom === "dang" ? "Chưa có đơn nào đang xử lý." : nhom === "huy" ? "Chưa có đơn nào bị huỷ / từ chối." : "Chưa có đơn nào đã xong."}</p>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
          {items.map((d) => (
            <KtvDonCard key={d.id} don={d} onOpen={() => openKtvDon(d, { don: setDonId, gui: setGuiId })} onOpenThung={() => setGuiId(d.phieu_gui_id)} onOpenTra={() => openKtvTra(d, { tra: setTraId, chon: setChon })} onBoSung={setBoSung} />
          ))}
        </div>
      )}
      <Pagination page={page} pageCount={pageCount} total={total} onChange={setPage} />
      {boSung && (
        <KtvBoSungModal
          unit={boSung}
          onClose={() => setBoSung(null)}
          onDone={() => {
            setBoSung(null);
            after();
          }}
        />
      )}
      {guiId && <PhieuGuiDetailModal guiId={guiId} onClose={() => setGuiId(null)} onChanged={after} />}
      {chon && <ChonPhieuTraModal list={chon} onClose={() => setChon(null)} onPick={(id) => { setChon(null); setTraId(id); }} />}
      {donId && <UnitDetailModal unitId={donId} user={user} onClose={() => setDonId(null)} onChanged={after} />}
      {traId && <PhieuTraDetailModal traId={traId} user={user} onClose={() => setTraId(null)} onChanged={after} />}
    </div>
  );
}
