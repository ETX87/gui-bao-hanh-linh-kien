// Tien ich dung chung cua khung giao dien moi (thay cho gd/Bang.tsx cua kit - app nay giu bang ui/Table.tsx loc phia server).
import { normalizeVi } from "../lib/normalizeVi";

/** bo dau + chu thuong (tim khong dau) */
export const boDau = (s: unknown) => normalizeVi(String(s ?? ""));
/** so kieu Viet Nam (tach nghin bang dau cham) */
export const soVN = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString("vi-VN") : String(v ?? "");
};
