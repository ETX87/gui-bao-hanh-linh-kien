import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { useRoute } from "../router/Router";
import type { AppUser } from "../lib/types";
import { moTheoId } from "../screens/shared/MoTheoId";
import { buocOf } from "../lib/buoc";

/**
 * v1.206 TIM NHANH TOAN HE THONG (khung giao dien moi - o tim tren thanh tren): go >= 2 ky tu -> danh sach xo xuong:
 *  - Mo theo ma (DH-…, DH-…-n, TR-…, ma thung…) -> GET /tra-cuu/mo-theo-id (quyen xem do route chi tiet kiem tra, khong mo rong quyen)
 *  - Don bao hanh khop (chi vai tro xem toan bo: Admin BH / Giam sat / View / Admin he thong - dung API /tra-cuu/don-vi da phan quyen san)
 *  - Tim trong Lich su Serial / Case
 * Trang dang mo co bang chinh -> chu go dong thoi loc bang do (dong "Đang lọc bảng trang này").
 */
interface Dong {
  id: string;
  loai: "unit" | "parent";
  case_id: string | null;
  ten_khach_hang: string | null;
  giai_doan: string;
  ma_lk: string | null;
}

const LA_MA = /^[A-Z]{2,4}-\d{3,}(-\d+)?$/i;

export function DsTimNhanh({ q, user, locBang, onXong }: { q: string; user: AppUser; locBang: boolean; onXong: () => void }) {
  const { nav } = useRoute();
  const xemTatCa = user.la_admin_bh || user.la_giam_sat || user.la_view || user.la_qtri;
  const [ds, setDs] = useState<Dong[] | null>(null);
  useEffect(() => {
    if (!xemTatCa || q.length < 2) return;
    let alive = true;
    setDs(null);
    const t = setTimeout(() => {
      api
        .get<{ don_vi: Dong[] }>(`/tra-cuu/don-vi?q=${encodeURIComponent(q)}&limit=6&offset=0`)
        .then((r) => alive && setDs(r.don_vi || []))
        .catch(() => alive && setDs([]));
    }, 350);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q, xemTatCa]);

  const chon = (f: () => void) => (e: React.MouseEvent) => {
    e.preventDefault();
    onXong();
    f();
  };
  const ma = q.toUpperCase().replace(/\s+/g, "");
  return (
    <div className="tn-ds" onMouseDown={(e) => e.preventDefault()}>
      {locBang && <div className="tn-nhom">Đang lọc bảng trang này theo “{q}”</div>}
      {LA_MA.test(ma) && (
        <>
          <div className="tn-nhom">Mở theo mã</div>
          <button className="tn-muc" onClick={chon(() => moTheoId(ma))}>
            <b>Mở {ma}</b>
            <span>Đơn / thùng / phiếu trả — mở chi tiết</span>
          </button>
        </>
      )}
      {xemTatCa && (
        <>
          <div className="tn-nhom">Đơn bảo hành</div>
          {ds === null && <div className="tn-rong">Đang tìm…</div>}
          {ds && !ds.length && <div className="tn-rong">Không có đơn khớp “{q}”.</div>}
          {ds?.map((r) => (
            <button key={r.id} className="tn-muc" onClick={chon(() => moTheoId(r.id))}>
              <b>
                {r.id}
                {r.case_id ? ` · ${r.case_id}` : ""}
              </b>
              <span>
                {[r.ten_khach_hang, r.ma_lk, buocOf(r.giai_doan)?.ten || r.giai_doan].filter(Boolean).join(" · ")}
              </span>
            </button>
          ))}
          {ds && ds.length > 0 && (
            <button className="tn-muc" onClick={chon(() => nav(`/don?tab=tat_ca&q=${encodeURIComponent(q)}`))}>
              <b>Xem tất cả kết quả ›</b>
              <span>Đơn bảo hành · Mọi giai đoạn</span>
            </button>
          )}
        </>
      )}
      <div className="tn-nhom">Tra cứu</div>
      <button className="tn-muc" onClick={chon(() => nav(`/lich-su?q=${encodeURIComponent(q)}`))}>
        <b>Lịch sử bảo hành “{q}”</b>
        <span>Tra theo Serial sản phẩm hoặc ID case</span>
      </button>
      <div className="tn-chan">Enter / bấm để mở · Esc để đóng</div>
    </div>
  );
}
