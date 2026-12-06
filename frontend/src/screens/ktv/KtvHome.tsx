import { NGAY_LV } from "../../lib/buoc";
import { CanGiaiTrinh } from "../shared/QuanTriBuoc";
import { useCallback, useEffect, useState } from "react";
import { api } from "../../lib/api";
import { useRoute } from "../../router/Router";
import { useWorkload } from "../../hooks/useWorkload";
import { Btn, Spinner } from "../../ui/primitives";
import { fmtDateOnly, hoursSince } from "../../lib/format";
import { HINH_THUC_GUI_LABELS } from "../../lib/constants";
import { KtvDonCard, KtvPhieuTraCard, openKtvDon, openKtvTra, ChonPhieuTraModal, type KtvDon, type KtvPhieuTra } from "./KtvCards";
import { KtvBoSungModal } from "./KtvBoSungModal";
import { PhieuGuiDetailModal } from "./PhieuGuiDetailModal";
import { PhieuTraDetailModal } from "../shared/PhieuTraDetailModal";
import { UnitDetailModal } from "../shared/UnitDetailModal";
import { ThungTuChoiList } from "../shared/TuChoiThung";
import type { AppUser, DonVi, PhieuGui } from "../../lib/types";
import { ThanhViec } from "../../components/ThanhViec";

// 30/10/2026 (ra soat UX mobile KTV, de xuat 1): Trang chu cua KTV = "Việc của tôi" - 1 danh sach the
// xep theo do gap (can bo sung -> hang ve cho nhan -> thung nhap chua gui -> don Odoo moi), moi the 1
// nut lam ngay; ben duoi "Đang theo dõi" cac don dang di kem dong tien trinh. Thay cho hero + canh bao
// don ton + luoi KPI (3 khoi lap cung 1 thong tin) - chi ap cho tai khoan CHI la KTV/Ve tinh.

const TRACK_LIMIT = 6;

export function KtvHomeScreen({ user }: { user: AppUser }) {
  const { nav } = useRoute();
  const { counts, refresh } = useWorkload();
  const [don, setDon] = useState<KtvDon[] | null>(null);
  const [soDang, setSoDang] = useState(0);
  const [tra, setTra] = useState<KtvPhieuTra[]>([]);
  const [nhap, setNhap] = useState<PhieuGui[]>([]);
  const [boSung, setBoSung] = useState<DonVi | null>(null);
  const [guiId, setGuiId] = useState<string | null>(null);
  const [traId, setTraId] = useState<string | null>(null);
  const [donId, setDonId] = useState<string | null>(null);
  const [chon, setChon] = useState<{ id: string; n: number }[] | null>(null);

  const load = useCallback(() => {
    Promise.all([
      api.get<{ don: KtvDon[]; so_dang: number }>("/phieu-gui/don-cua-toi?nhom=dang&limit=30"),
      api.get<{ phieu_tra: KtvPhieuTra[] }>("/phieu-tra?trang_thai=da_gui&kem_don=1&limit=10"),
      api.get<{ phieu_gui: PhieuGui[] }>("/phieu-gui?trang_thai=nhap&limit=10"),
    ])
      .then(([d, t, g]) => {
        setDon(d.don);
        setSoDang(d.so_dang);
        setTra(t.phieu_tra);
        setNhap(g.phieu_gui);
      })
      .catch(() => setDon([]));
  }, []);
  useEffect(load, [load]);
  const after = () => {
    load();
    refresh();
  };

  if (!don) return <Spinner />;

  const canBoSung = don.filter((d) => d.can_bo_sung);
  const theoDoi = don.filter((d) => !d.can_bo_sung && d.gui_trang_thai !== "nhap").slice(0, TRACK_LIMIT);
  const odoo = counts.ktv_odoo_cho_gui || 0;
  const tuChoi = counts.ktv_thung_tu_choi || 0;
  // 18/11/2026: thung Kho tu choi (chua nhan duoc hang) len DAU, the do dam.
  const khoTc = nhap.filter((g) => !!g.kho_tc_luc);
  const tongViec = canBoSung.length + tra.length + nhap.length + (odoo > 0 ? 1 : 0) + tuChoi;

  return (
    <div className="space-y-4">
      {/* 15/11/2026: buoc KTV giu qua SLA -> KTV giai trinh. */}
      {/* 18/11/2026: canh bao nghiem trong - Kho tu choi thung (chua nhan duoc hang) - tren cung. */}
      {khoTc.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
          {khoTc.map((g) => (
            <div key={"tc" + g.id} className="rounded-xl border-2 border-[var(--red-500)] bg-[var(--red-50)] p-3 shadow-card">
              <p className="text-[15px] font-extrabold text-[var(--red-700)]">⛔ KHO TỪ CHỐI THÙNG {g.id} — CHƯA NHẬN ĐƯỢC HÀNG</p>
              <p className="mt-1 text-[13px] text-[var(--ink-body)]">
                Lý do: <b>{g.kho_tc_ly_do}</b>
              </p>
              <p className="text-xs text-[var(--ink-soft)]">
                {fmtDateOnly(g.kho_tc_luc)} · lần {g.kho_tc_lan} · thùng đã trả về nháp. Kiểm tra lại với nhà xe; chỉ gửi lại khi hàng đã thật sự được gửi.
              </p>
              <Btn variant="danger" size="touch" className="mt-2 w-full" onClick={() => setGuiId(g.id)}>
                Mở thùng & xử lý
              </Btn>
            </div>
          ))}
        </div>
      )}
      <CanGiaiTrinh user={user} compact />
      {/* v1.206 giao dien Apple: thanh viec day co dinh - loi tat 3 viec chinh cua KTV (thay thanh tab day cu tren dien thoai) */}
      <ThanhViec
        buoc="Việc của tôi"
        vaiTro="KTV"
        moTa={tongViec > 0 ? `${tongViec} việc cần làm` : "Không có việc nào đang chờ bạn"}
        chinh={{ label: "📦 Gửi hàng", onClick: () => nav("/ktv/tao-phieu") }}
        phu={[
          { label: "📋 Đơn của tôi", onClick: () => nav("/ktv/tra-cuu") },
          { label: "📬 Nhận hàng", onClick: () => nav("/ktv/nhan-hang") },
        ]}
      />
      <section>
        <h2 className="mb-2 flex items-baseline gap-2 text-lg font-bold text-[var(--ink)]">
          {tongViec > 0 ? "🔥 Việc cần làm" : "✨ Không có việc nào đang chờ bạn"}
        </h2>
        <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
          {tuChoi > 0 && <ThungTuChoiList user={user} tt="cho_ktv" compact />}
          {canBoSung.map((d) => (
            <KtvDonCard key={d.id} don={d} onOpen={() => openKtvDon(d, { don: setDonId, gui: setGuiId })} onOpenThung={() => setGuiId(d.phieu_gui_id)} onOpenTra={() => openKtvTra(d, { tra: setTraId, chon: setChon })} onBoSung={setBoSung} />
          ))}
          {tra.map((t) => (
            <KtvPhieuTraCard key={t.id} pt={t} onDone={after} onOpen={() => setTraId(t.id)} />
          ))}
          {nhap.filter((g) => !g.kho_tc_luc).map((g) => {
            const soDon = (g as PhieuGui & { so_don?: number }).so_don ?? 0;
            const cu = hoursSince(g.created_at) > NGAY_LV;
            return (
              <div key={g.id} className="rounded-xl border border-[var(--amber-200)] bg-[var(--surface)] p-3 shadow-card">
                <p className="text-[15px] font-bold text-[var(--ink)]">📦 Thùng chưa gửi · {soDon} đơn</p>
                <p className="text-xs text-[var(--ink-soft)]">
                  {g.id} · tạo {fmtDateOnly(g.created_at)}
                  {g.hinh_thuc_gui && ` · ${HINH_THUC_GUI_LABELS[g.hinh_thuc_gui] || g.hinh_thuc_gui}`}
                  {cu && <b className="text-[var(--red-700)]"> · để quá 24h</b>}
                </p>
                <p className="mt-1 text-[13px] text-[var(--ink-body)]">{soDon === 0 ? "Còn bước: thêm đơn vào thùng." : "Còn 1 bước: xác nhận đã gửi xe."}</p>
                <Btn variant="primary" size="touch" className="mt-2 w-full" onClick={() => setGuiId(g.id)}>
                  {soDon === 0 ? "Mở thùng, thêm đơn" : "Mở thùng & gửi"}
                </Btn>
              </div>
            );
          })}
          {odoo > 0 && (
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 shadow-card">
              <p className="text-[15px] font-bold text-[var(--ink)]">🧾 {odoo} đơn Odoo mới chờ gửi sửa</p>
              <p className="text-xs text-[var(--ink-soft)]">Chọn đơn để đóng thùng — mã ca, linh kiện, số lượng đã điền sẵn.</p>
              <Btn variant="primary" size="touch" className="mt-2 w-full" onClick={() => nav("/ktv/tao-phieu")}>
                Chọn đơn & tạo thùng
              </Btn>
            </div>
          )}
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-base font-bold text-[var(--ink)]">📍 Đang theo dõi</h2>
          {soDang > 0 && (
            <button className="text-xs font-semibold text-[var(--link)] hover:underline" onClick={() => nav("/ktv/tra-cuu")}>
              Xem tất cả {soDang} đơn ›
            </button>
          )}
        </div>
        {theoDoi.length === 0 ? (
          <p className="rounded-xl bg-[var(--surface-2)] py-6 text-center text-sm text-[var(--ink-faint)]">Không có đơn nào đang trên đường hoặc đang xử lý.</p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            {theoDoi.map((d) => (
              <KtvDonCard key={d.id} don={d} onOpen={() => openKtvDon(d, { don: setDonId, gui: setGuiId })} onOpenThung={() => setGuiId(d.phieu_gui_id)} onOpenTra={() => openKtvTra(d, { tra: setTraId, chon: setChon })} />
            ))}
          </div>
        )}
      </section>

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
