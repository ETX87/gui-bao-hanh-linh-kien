import { useState } from "react";
import type { AppUser } from "../lib/types";
import { useRoute } from "../router/Router";
import { GD_TAB, useBuoc } from "../lib/buoc";
import { useDangDung } from "../hooks/useDangDung";
import { isPureKtv } from "./routes";

// 16/11/2026 (doi tac: "có thêm bộ lọc theo TỪNG BƯỚC ĐANG DỪNG để dễ theo dõi" - anh mau co sidebar liet ke tung buoc kem so):
// muc "Bước đang dừng" tren sidebar - moi buoc 1 dong: so don dang dung + so qua SLA (do). Bam -> danh sach da loc dung buoc.
export function BuocNav({ user }: { user: AppUser }) {
  const enabled = !isPureKtv(user);
  const { buoc } = useBuoc();
  // 16/11/2026 (v1.134): mac dinh AN, chi khi nguoi dung bam mo moi tai so lieu (khong nho trang thai mo giua cac lan vao).
  const [open, setOpen] = useState(false);
  const { of, loaded } = useDangDung(enabled && open);
  const { nav, path, query } = useRoute();
  if (!enabled) return null;
  const xemTatCa = user.la_admin_bh || user.la_giam_sat || user.la_view || user.la_qtri;
  // Gom theo so buoc (buoc 5 / 8 co 2 giai doan).
  const nhom: { so: string; ten: string; gds: string[] }[] = [];
  for (const b of buoc.filter((x) => !x.ket_thuc)) {
    const g = nhom.find((n) => n.so === b.so);
    if (g) g.gds.push(b.gd);
    else nhom.push({ so: b.so, ten: b.ten, gds: [b.gd] });
  }
  const rows = nhom.map((n) => ({ ...n, ...of(n.gds) })).filter((r) => r.tong > 0);
  const dangLoc = path === "/don" && query.get("tab") === "tat_ca" ? query.get("trang_thai") || "" : "";
  const go = (gds: string[]) => nav(xemTatCa ? `/don?tab=tat_ca&trang_thai=${encodeURIComponent(gds.join(","))}` : GD_TAB[gds[0]] || "/home");
  const tongQua = rows.reduce((s, r) => s + r.qua_han, 0);
  // v1.206 (khung 3 cot Apple): 1 nhom trong cot 2 (menu phu).
  return (
    <div className="c2-sec">
      <div className="grp c2-grp">
        <button type="button" className="c2-gbtn" onClick={() => setOpen(!open)} title={open ? "Ẩn bước đang dừng" : "Bấm để xem số đơn đang dừng ở từng bước (đỏ = quá SLA bước)"}>
          {open ? "▾" : "▸"} Bước đang dừng
        </button>
        {open && tongQua > 0 && <span className="n red">{tongQua}</span>}
      </div>
      {open && !rows.length && <p className="c2-trong">{loaded ? "Không có đơn đang dừng" : "Đang tải…"}</p>}
      {open &&
        rows.map((r) => {
          const on = dangLoc === r.gds.join(",");
          const title = `Bước ${r.so} · ${r.ten}
${r.tong} đơn đang dừng · ${r.qua_han} quá SLA${r.chua_gt ? ` (${r.chua_gt} chưa giải trình)` : ""}${r.tam_dung ? ` · ${r.tam_dung} tạm dừng chờ hàng` : ""}`;
          return (
            <button key={r.so} type="button" onClick={() => go(r.gds)} title={title} className={`it${on ? " on" : ""}`}>
              <span className="c2-so">{r.so}</span>
              <span className="l">{r.ten}</span>
              <span className="n">{r.tong}</span>
              {r.qua_han > 0 && <span className="n red" title={`${r.qua_han} quá SLA bước`}>{r.qua_han > 99 ? "99+" : r.qua_han}</span>}
            </button>
          );
        })}
    </div>
  );
}
