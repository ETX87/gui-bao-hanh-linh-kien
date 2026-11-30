import type { Env } from "../types";
import { nowVN } from "./vnTime";
import { nextSequentialId } from "./idCounter";
import { addLog } from "./logs";
import { goiLinhKien, ghiMotDon, moTaLoi, type DonSc } from "./donScLinhKien";
import { loaiDeXuatCuaDonVi } from "./doiTac";
import { HANG_VE_CHO_DX_SQL, THB_LABEL, THB_MO_LOCAL } from "./thieuHang";

// CHUYEN TICKET THIEU HANG (THB) -> DON DAT LINH KIEN (30/11/2026, v1.176). Nguyen van: "bỏ tính năng báo thiếu lk => mặc định chuyển hết về
// đặt, thiếu thì sang bên app linh tự tính toàn theo luồng. các đơn sửa chữa đang tồn bước thiếu lk => tự chuyển sang thành đơn đặt luôn. =>
// bên app linh kiện các đơn thiếu linh kiện tiếp nhận từ đơn thiếu bên sửa chữa thì tự sinh ra đơn đặt chờ đúng logic."
//   - Lay ticket THB con mo (THB_MO_LOCAL) + ticket "Hang da ve" chua de xuat (HANG_VE_CHO_DX_SQL) cua don vi DANG SUA (cho_chan_doan, da giao NV
//     - cung dieu kien tao de xuat o routes/deXuat.ts).
//   - Moi ticket = 1 de xuat DX (nguon 'doitra') -> POST /don-sc ben app Dat LK (kem thb_id): ben do chay taoPhieuDat nhu don NV tu dat (kiem ton
//     kho: du -> tu duyet vao phieu; thieu -> "Cho hang" + ticket TLK), CHEP tien do ticket THB (Kho tiep nhan / Cho mua hang / Mua hang da dat
//     + ngay du kien + ma EO) sang ticket TLK moi, roi dong ticket THB ("Da huy" kem ghi chu chuyen don).
//   - Don vi da co de xuat CUNG ma LK (khong huy / tu choi) tao sau luc bao thieu -> khong tao don moi, chi dong ticket THB.
//   - Don vi chua o buoc sua (dang o Kho / chua giao NV) -> de nguyen, lan chay sau (cron 15 phut) chuyen khi du dieu kien.
//   - Chong chay trung: giu cho bang loi_gui = 'CHUYEN_DAT:dang' (CAS); loi -> 'CHUYEN_DAT_LOI: ...', thu lai sau 2 gio.

const GIU = "CHUYEN_DAT:dang";
const LOI = "CHUYEN_DAT_LOI";

interface Row {
  id: number;
  unit_id: string;
  ma_lk: string;
  so_luong: number;
  ticket_id: string | null;
  trang_thai: string;
  ngay_bao: string;
  nguoi_bao: string;
  nguoi_sua_chua: string;
  unit_tt: string;
}

function truoc2Gio(): string {
  return new Date(Date.now() + 7 * 3600_000 - 2 * 3600_000).toISOString().slice(0, 19).replace("T", " ");
}

export async function chuyenThieuHangSangDat(env: Env, actor = "Hệ thống (bỏ báo thiếu hàng)", toiDa = 20): Promise<{ da_chuyen: number; da_co_dx: number; loi: number; chi_tiet: string[] }> {
  const db = env.DB;
  const out = { da_chuyen: 0, da_co_dx: 0, loi: 0, chi_tiet: [] as string[] };
  if (!env.LINHKIEN_SERVICE || !env.LINHKIEN_SYNC_API_KEY) return { ...out, chi_tiet: ["CHUA_CAU_HINH_LINH_KIEN"] };
  const { results } = await db
    .prepare(
      `SELECT t.id, t.unit_id, t.ma_lk, t.so_luong, t.ticket_id, t.trang_thai, t.ngay_bao, t.nguoi_bao, u.nguoi_sua_chua, u.trang_thai AS unit_tt
       FROM thieu_hang_bh t JOIN phieu_sua_chua_bh_ct u ON u.id = t.unit_id
       WHERE u.trang_thai = 'cho_chan_doan' AND u.nguoi_sua_chua IS NOT NULL
         AND (t.trang_thai IN (${THB_MO_LOCAL.map(() => "?").join(",")}) OR ${HANG_VE_CHO_DX_SQL()})
         AND (t.loi_gui IS NULL OR (t.loi_gui NOT LIKE 'CHUYEN_DAT%') OR t.updated_at < ?)
       ORDER BY t.id LIMIT ?`,
    )
    .bind(...THB_MO_LOCAL, truoc2Gio(), toiDa)
    .all<Row>();
  for (const r of results) {
    const now = nowVN();
    // Giu cho (CAS) - cron + nut "Chuyển ngay" chay cung luc chi 1 ben lam.
    const giu = await db
      .prepare("UPDATE thieu_hang_bh SET loi_gui = ?, updated_at = ? WHERE id = ? AND trang_thai = ? AND (loi_gui IS NULL OR loi_gui NOT LIKE 'CHUYEN_DAT%' OR updated_at < ?)")
      .bind(GIU, now, r.id, r.trang_thai, truoc2Gio())
      .run();
    if (!giu.meta.changes) continue;
    // Ticket con mo -> "Da huy" + ghi chu chuyen don. Ticket "Hang da ve" (da dong ben app Dat LK) giu nguyen trang thai - canh bao "chờ đề xuất"
    // tu het vi da co de xuat cung ma.
    const dong = async (ghiChu: string) => {
      if (THB_MO_LOCAL.includes(r.trang_thai)) {
        await db
          .prepare("UPDATE thieu_hang_bh SET trang_thai = 'Da huy', ghi_chu_xu_ly = ?, nguoi_xu_ly = ?, loi_gui = NULL, da_xem = 1, updated_at = ? WHERE id = ?")
          .bind(ghiChu.slice(0, 500), actor, nowVN(), r.id)
          .run();
      } else {
        await db.prepare("UPDATE thieu_hang_bh SET loi_gui = NULL, da_xem = 1, updated_at = ? WHERE id = ?").bind(nowVN(), r.id).run();
      }
    };
    try {
      const co = await db
        .prepare("SELECT id FROM de_xuat_linh_kien_bh WHERE unit_id = ? AND ma_lk = ? AND trang_thai NOT IN ('huy', 'tu_choi') AND created_at >= ? ORDER BY created_at LIMIT 1")
        .bind(r.unit_id, r.ma_lk, r.ngay_bao)
        .first<{ id: string }>();
      if (co) {
        // Da de xuat dung ma -> chi dong ticket (ben app Dat LK dong ticket THB qua /thb-dong de Kho / Mua hang thoi xu ly).
        if (r.ticket_id && THB_MO_LOCAL.includes(r.trang_thai)) {
          const kq = await goiLinhKien(env, `/thb-dong/${encodeURIComponent(r.ticket_id)}`, { method: "POST", body: { nguoi: actor, ghi_chu: `Đơn vị đã có đề xuất ${co.id} cùng mã — bỏ báo thiếu hàng` } });
          if (!kq.ok && kq.error !== "WRONG_STATE") throw new Error(moTaLoi(kq));
        }
        await dong(`Bỏ báo thiếu hàng — đã có đề xuất ${co.id} cùng mã`);
        await addLog(db, "phieu_sc_ct", r.unit_id, r.unit_tt, r.unit_tt, actor, `📦 Bỏ báo thiếu hàng${r.ticket_id ? ` ${r.ticket_id}` : ""} (${r.ma_lk}) — đơn vị đã có đề xuất ${co.id} cùng mã`);
        out.da_co_dx++;
        continue;
      }
      const dxId = await nextSequentialId(db, "de_xuat_linh_kien_bh", "DX");
      const ldx = await loaiDeXuatCuaDonVi(db, r.unit_id);
      const ghiChu = `Chuyển từ báo thiếu hàng${r.ticket_id ? ` ${r.ticket_id}` : ""} (${THB_LABEL[r.trang_thai] ?? r.trang_thai})`;
      const kq = await goiLinhKien<{ don?: DonSc; thb?: { tlk_id?: string | null; chep?: string | null } }>(env, "/don-sc", {
        method: "POST",
        body: {
          dx_id: dxId, unit_id: r.unit_id, nv_email: r.nguoi_sua_chua, nguoi_thao_tac: r.nguoi_bao, ma_lk: r.ma_lk, so_luong: r.so_luong,
          ghi_chu: ghiChu, loai_de_xuat: ldx ?? undefined, thb_id: r.ticket_id ?? undefined,
        },
      });
      if (!kq.ok || !kq.data.don) throw new Error(kq.ok ? "Không đọc được đơn vừa tạo" : moTaLoi(kq));
      const don = kq.data.don;
      await db
        .prepare(
          `INSERT INTO de_xuat_linh_kien_bh (id, unit_id, ma_lk, so_luong, ghi_chu, trang_thai, nguoi_de_xuat, created_at, updated_at, nguon, lk_ddh_id)
           VALUES (?, ?, ?, ?, ?, 'lien_ket', ?, ?, ?, 'doitra', ?)`,
        )
        .bind(dxId, r.unit_id, r.ma_lk, r.so_luong, ghiChu, r.nguoi_bao, nowVN(), nowVN(), don.id)
        .run();
      await ghiMotDon(env, don);
      const tlk = kq.data.thb?.tlk_id;
      await dong(`Đã chuyển thành đơn đặt ${don.id} (${dxId})${tlk ? ` — ticket chờ hàng ${tlk}` : ""}`);
      await addLog(
        db, "phieu_sc_ct", r.unit_id, r.unit_tt, r.unit_tt, actor,
        `📦 Bỏ báo thiếu hàng: chuyển${r.ticket_id ? ` ${r.ticket_id}` : ""} (${r.ma_lk} ×${r.so_luong}) thành cấp linh kiện ${dxId} → đơn ${don.id} trên app Đặt linh kiện — ${don.nhan}${tlk ? ` (ticket ${tlk}${kq.data.thb?.chep ? `, giữ tiến độ: ${kq.data.thb.chep}` : ""})` : ""}`,
      );
      out.da_chuyen++;
      out.chi_tiet.push(`${r.unit_id} ${r.ma_lk} → ${don.id} (${don.nhan})`);
    } catch (e) {
      const loi = e instanceof Error ? e.message : String(e);
      await db.prepare("UPDATE thieu_hang_bh SET loi_gui = ?, updated_at = ? WHERE id = ?").bind(`${LOI}: ${loi}`.slice(0, 200), nowVN(), r.id).run();
      out.loi++;
      out.chi_tiet.push(`${r.unit_id} ${r.ma_lk}: lỗi ${loi}`);
    }
  }
  return out;
}
