import type { ReactNode } from "react";
import { fmtDate } from "../lib/format";
import { useIsMobile } from "../hooks/useIsMobile";

// 25/11/2026 (v1.161) - Luong quy trinh NGANG dang duong dung chung cho man chi tiet (luat chu he thong 07/11/2026:
// "mặc định chỉ hiện 1 luồng quy trình nằm ngang dạng đường" + nut "▾ Xem chi tiết"). Mau dong bo thanh buoc cua chi tiet don
// (UnitDetailModal): moc da qua = xanh la + ngay gio ngan (+ khoang cach so voi moc truoc), moc dang xu ly = xanh duong noi (do neu `tre`),
// moc chua toi = xam, moc bo qua = gach ngang, moc loi = do. Re chuot vao moc xem nhan day du / gio / nguoi.
export interface MocLuong {
  label: string;
  at?: string | null;
  nguoi?: ReactNode;
  nguoiText?: string | null;
  done: boolean;
  skip?: boolean;
  red?: boolean;
  phu?: string; // dong phu khi la moc dang xu ly / moc loi (vd "KT trả lại")
}

function khoang(a?: string | null, b?: string | null): string | null {
  if (!a || !b) return null;
  const ms = new Date(b.replace(" ", "T")).getTime() - new Date(a.replace(" ", "T")).getTime();
  if (!Number.isFinite(ms) || ms < 0) return null;
  const h = ms / 3600000;
  if (h < 1) return `+${Math.max(1, Math.round(h * 60))}p`;
  if (h < 48) return `+${Math.round(h)}h`;
  return `+${Math.round(h / 24)} ngày`;
}

export function LuongNgang({ moc, tre, ketThuc }: { moc: MocLuong[]; tre?: boolean; ketThuc?: boolean }) {
  const cur = ketThuc ? -1 : moc.findIndex((m) => !m.done && !m.skip);
  const dt = useIsMobile();
  // v1.208 (V12 - skill giao-dien-apple "Điện thoại: luồng bước"): chi cham 24px (moc hien tai 30px cam) + so buoc, 1 hang KHONG cuon ngang,
  // ben duoi 1 o tom tat nen cam nhat "Buoc · ten · gio / trang thai".
  if (dt) {
    const m0 = cur >= 0 ? moc[cur] : [...moc].reverse().find((m) => m.done || m.red);
    const i0 = m0 ? moc.indexOf(m0) : -1;
    return (
      <div>
        <ol className="relative flex items-start justify-between">
          {moc.map((m, i) => {
            const dangXl = i === cur;
            const cham = m.red ? "bg-[#ff3b30] text-white" : dangXl ? (tre ? "h-[30px] w-[30px] bg-[#ff3b30] text-white ap-pulse-do" : "h-[30px] w-[30px] bg-[#ff9500] text-white ap-pulse") : m.done ? "bg-[#2fb350] text-white" : m.skip ? "bg-[#f5f5f7] text-[var(--ink-faint)] border-2 border-dashed border-[#c7c7cc]" : "bg-white text-[var(--ink-faint)] border-2 border-[#d1d1d6]";
            const day = m.done || m.red ? "bg-[#2fb350]" : "bg-[#e3e3e8]";
            return (
              <li key={i} className="relative flex-1 text-center" title={[m.label, m.at ? fmtDate(m.at) : null, m.nguoiText, m.phu].filter(Boolean).join(" · ")}>
                {i > 0 && <span className={`absolute right-1/2 top-[11px] h-[3px] w-full ${day}`} aria-hidden />}
                <span className={`relative z-[1] mx-auto flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${cham}`}>{m.red ? "!" : m.done ? "✓" : m.skip ? "–" : i + 1}</span>
                <p className={`mt-1 text-[10.5px] font-semibold ${dangXl ? "text-[#c26400]" : "text-[var(--ink-faint)]"}`}>B{i + 1}</p>
              </li>
            );
          })}
        </ol>
        {m0 && (
          <div className={`mt-2 rounded-xl px-3 py-2 text-[13.5px] ${m0.red || tre ? "bg-[var(--red-50)] text-[var(--red-700)]" : cur >= 0 ? "bg-[#fff6e8] text-[var(--ink)]" : "bg-[var(--green-50)] text-[var(--ink)]"}`}>
            <b className={m0.red || tre ? "" : cur >= 0 ? "text-[#9c4f00]" : "text-[var(--green-700)]"}>
              B{i0 + 1} · {m0.label}
            </b>
            {" · "}
            {m0.phu || (m0.at ? fmtDate(m0.at) : cur >= 0 ? "đang chờ" : "xong")}
          </div>
        )}
      </div>
    );
  }
  let truoc: string | null | undefined = null;
  return (
    <ol className="relative flex items-start overflow-x-auto pb-1">
      {moc.map((m, i) => {
        const dangXl = i === cur;
        const kc = m.done && m.at ? khoang(truoc, m.at) : null;
        if (m.done && m.at) truoc = m.at;
        // v1.206 giao dien Apple: xong = xanh la, dang xu ly = CAM noi + vong pulse (tre = do), chua toi = trang vien xam, bo qua = vien dut.
        const cham = m.red
          ? "bg-[#ff3b30] text-white"
          : dangXl
            ? tre
              ? "h-[30px] w-[30px] bg-[#ff3b30] text-white ap-pulse-do"
              : "h-[30px] w-[30px] bg-[#ff9500] text-white ap-pulse"
            : m.done
              ? "bg-[#2fb350] text-white"
              : m.skip
                ? "bg-[#f5f5f7] text-[var(--ink-faint)] border-2 border-dashed border-[#c7c7cc]"
                : "bg-white text-[var(--ink-faint)] border-2 border-[#d1d1d6]";
        const day = m.done || m.red ? "bg-[#2fb350]" : "bg-[#e3e3e8]";
        const tip = [m.label, m.at ? fmtDate(m.at) : null, m.nguoiText, m.phu].filter(Boolean).join(" · ");
        return (
          <li key={i} className="relative min-w-[62px] flex-1 text-center sm:min-w-[92px]" title={tip}>
            {i > 0 && <span className={`absolute right-1/2 top-[11px] h-[3px] w-full ${day}`} aria-hidden />}
            <span className={`relative z-[1] mx-auto flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold tabular-nums ${cham}`}>
              {m.red ? "!" : m.done ? "✓" : m.skip ? "–" : i + 1}
            </span>
            <p className={`mt-1 line-clamp-2 break-words px-0.5 text-[11.5px] leading-tight sm:truncate ${dangXl ? (tre ? "font-bold text-[var(--red-700)]" : "font-semibold text-[#c26400]") : m.red ? "font-bold text-[var(--red-700)]" : m.skip ? "text-[var(--ink-faint)] line-through" : m.done ? "text-[var(--ink-body)]" : "text-[var(--ink-faint)]"}`}>{m.label}</p>
            <p className={`truncate px-0.5 text-[10.5px] ${dangXl && tre ? "font-bold text-[var(--red-700)]" : m.red ? "text-[var(--red-700)]" : "text-[var(--ink-faint)]"}`}>
              {(dangXl || m.red) && m.phu ? m.phu : m.done ? (m.at ? `${fmtDate(m.at).slice(0, 11)}${kc ? ` · ${kc}` : ""}` : "xong") : m.skip ? "bỏ qua" : dangXl ? "đang chờ" : "chưa tới"}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

// v1.207: moc tu nhat ky trang thai (lan dau vao trang thai `den`) - dung cho luong ngang popup thung / phieu tra.
export function lanDauVao(logs: { den_trang_thai: string | null; thoi_gian: string; nguoi_thuc_hien: string }[] | undefined, den: string) {
  const ds = (logs || []).filter((l) => l.den_trang_thai === den).sort((a, b) => a.thoi_gian.localeCompare(b.thoi_gian));
  return ds[0] ? { at: ds[0].thoi_gian, nguoi: ds[0].nguoi_thuc_hien } : { at: null, nguoi: null };
}
