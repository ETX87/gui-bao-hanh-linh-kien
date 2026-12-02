import { useCallback, useEffect, useState } from "react";
import { api } from "../../lib/api";
import { useRoute } from "../../router/Router";
import { Modal } from "../../ui/Modal";
import { Btn } from "../../ui/primitives";
import { MienBadge } from "../../ui/MienBadge";
import { fmtDate } from "../../lib/format";
import { useWorkload } from "../../hooks/useWorkload";
import { ThungXacDetailModal } from "./TraXacScreen";
import type { AppUser, Mien } from "../../lib/types";

// 02/12/2026 (v1.190): "thêm vào tab + nhắc nhở popup khi vào app" (sau cau hoi "tại sao tôi thấy admin bh không nhập mã misa? họ không
// thấy cảnh báo nhắc nhở à?" - anh tab Thung nhap, TX-000002 Ma EO "Chua co").
// Popup hien 1 lan moi phien mo app (sessionStorage) cho Admin BH / vai tro Tra xac khi con thung tra xac NHAP da co xac ma chua co ma EO
// (ma EO bat buoc khi gui Ke toan). API: GET /api/tra-xac/thung?trang_thai=nhap&chua_eo=1 (cung pham vi mien / doi tac nhu danh sach).

type ThungChuaEo = { id: string; doi_tac: string | null; mien: Mien | null; so_xac: number | null; created_at: string; ly_do_tra_lai: string | null };
const KEY = "nhac_ma_eo_da_xem";
const MAX = 8;

const soNgay = (moc: string) => {
  const t = Date.parse(moc.replace(" ", "T") + "+07:00");
  return Number.isNaN(t) ? 0 : Math.max(0, Math.floor((Date.now() - t) / 86400_000));
};

export function NhacMaEo({ user }: { user: AppUser }) {
  const { nav } = useRoute();
  const { refresh } = useWorkload();
  const coQuyen = !!(user.la_admin_bh || user.la_tra_xac);
  const [ds, setDs] = useState<ThungChuaEo[] | null>(null);
  const [tong, setTong] = useState(0);
  const [open, setOpen] = useState(false);
  const [moId, setMoId] = useState<string | null>(null);

  const tai = useCallback(
    () =>
      api.get<{ thung: ThungChuaEo[]; total: number }>("/tra-xac/thung?trang_thai=nhap&chua_eo=1&limit=50").then((r) => {
        setDs([...r.thung].sort((a, b) => a.created_at.localeCompare(b.created_at)));
        setTong(r.total);
        return r;
      }),
    [],
  );

  useEffect(() => {
    if (!coQuyen) return;
    const k = `${KEY}:${user.email}`;
    if (sessionStorage.getItem(k)) return;
    tai()
      .then((r) => {
        sessionStorage.setItem(k, "1");
        if (r.total > 0) setOpen(true);
      })
      .catch(() => undefined);
  }, [coQuyen, user.email, tai]);

  if (!ds) return null;
  const tongXac = ds.reduce((s, t) => s + (Number(t.so_xac) || 0), 0);
  return (
    <>
      {open && !moId && (
        <Modal
          title={`🏷️ ${tong} thùng trả xác chưa có mã EO`}
          onClose={() => setOpen(false)}
          maxWidthClass="max-w-2xl"
          footerActions={
            <>
              <Btn variant="secondary" size="touch" onClick={() => setOpen(false)}>
                Để sau
              </Btn>
              <Btn
                variant="primary"
                size="touch"
                onClick={() => {
                  setOpen(false);
                  nav("/tra-xac?tab=nhap");
                }}
              >
                Đến tab Thùng nháp
              </Btn>
            </>
          }
        >
          <div className="space-y-3">
            <p className="rounded-xl bg-[var(--amber-50)] px-3 py-2 text-[13px] text-[var(--amber-700)]">
              Các thùng dưới đây đã gom <b>{tongXac} xác</b> nhưng <b>chưa nhập mã EO</b> — chưa gửi Kế toán duyệt được, xác vẫn tính là tồn chưa trả đối tác.
              Mở thùng → nhập mã EO → bấm "Gửi Kế toán".
            </p>
            <ul className="space-y-1.5">
              {ds.slice(0, MAX).map((t) => {
                const n = soNgay(t.created_at);
                return (
                  <li key={t.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-[13px]">
                    <span className="font-mono font-semibold text-[var(--ink)]">{t.id}</span>
                    <span className="min-w-0 flex-1 truncate text-[var(--ink-body)]">
                      {t.doi_tac || "Chưa có đối tác"} · <b>{t.so_xac ?? 0}</b> xác
                    </span>
                    <MienBadge mien={t.mien} short />
                    <span className={`text-xs tabular-nums ${n >= 2 ? "font-bold text-[var(--red-700)]" : "text-[var(--ink-soft)]"}`} title={`Tạo lúc ${fmtDate(t.created_at)}`}>
                      tạo {n ? `${n} ngày trước` : "hôm nay"}
                    </span>
                    <Btn size="sm" variant="primary" onClick={() => setMoId(t.id)}>
                      Nhập mã EO
                    </Btn>
                  </li>
                );
              })}
            </ul>
            {tong > MAX && <p className="text-xs text-[var(--ink-soft)]">… và {tong - MAX} thùng khác — xem đủ ở tab Thùng nháp.</p>}
          </div>
        </Modal>
      )}
      {moId && (
        <ThungXacDetailModal
          id={moId}
          user={user}
          onClose={() => {
            setMoId(null);
            tai().then((r) => setOpen(r.total > 0)).catch(() => undefined);
          }}
          onChanged={() => refresh()}
        />
      )}
    </>
  );
}
