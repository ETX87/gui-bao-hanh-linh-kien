import type { AppUser } from "../types";
import { mienAllowed, mienScope } from "./mien";

// VAI TRO "QL NV SỬA CHỮA" (04/12/2026, v1.204, migration 0049 users.la_ql_nv). Nguyen van: "có quyền như NV sửa chữa nhưng được xem toàn bộ đơn
// của tất cả các nv sửa chữa theo từng khu vực được setup" · "NV A là QL sửa chữa => phân MB sẽ thấy tất cả đơn của NV sửa chữa MB có thể vào tạo
// linh kiện, đóng ca... như nv sửa chữa".
//   - loadUser: la_ql_nv => la_nv_sua_chua = true (moi quyen NV).
//   - Pham vi: don vi DA GIAO NV (nguoi_sua_chua khac rong) thuoc mien cua tai khoan (users.mien MB / MN; trong / ALL = ca 2 mien; don chua khai bao
//     mien van thay - cung luat mienScope). NV thuong: chi don vi giao cho chinh minh.
//   - Thao tac (nop ket qua / dong ca, de xuat linh kien, sua / huy de xuat, xac nhan da nhan LK) nhu NV duoc giao; ghi nhat ky "QL NV ... hộ NV x".
//     Don cap linh kien ben app Dat LK van mang ten NV DUOC GIAO (nguoi nhan hang / cong no la NV do).

/** Dieu kien SQL don vi NV / QL NV duoc xem (u = phieu_sua_chua_bh_ct, p = phieu_sua_chua_bh). */
export function nvPhamVi(user: AppUser, u = "u", p = "p"): { sql: string; binds: string[] } {
  if (user.la_ql_nv) {
    const ms = mienScope(user, p);
    return { sql: ` AND COALESCE(${u}.nguoi_sua_chua, '') <> ''${ms.sql}`, binds: ms.binds };
  }
  return { sql: ` AND ${u}.nguoi_sua_chua = ?`, binds: [user.email] };
}

/** QL NV duoc lam thay NV tren don vi nay (don da giao NV + cung mien). */
export function qlNvDuoc(user: AppUser, d: { nguoi_sua_chua: string | null; mien: string | null }): boolean {
  return !!user.la_ql_nv && !!d.nguoi_sua_chua && mienAllowed(user, d.mien);
}

/** Lay nguoi_sua_chua + mien cua 1 don vi. */
export async function nvMienCua(db: D1Database, unitId: string): Promise<{ nguoi_sua_chua: string | null; mien: string | null } | null> {
  return db
    .prepare("SELECT u.nguoi_sua_chua, p.mien FROM phieu_sua_chua_bh_ct u JOIN phieu_sua_chua_bh p ON p.id = u.parent_id WHERE u.id = ?")
    .bind(unitId)
    .first<{ nguoi_sua_chua: string | null; mien: string | null }>();
}
