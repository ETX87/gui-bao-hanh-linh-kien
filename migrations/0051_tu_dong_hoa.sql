-- TDH-048 (25/12/2026): may lam viec chuan, cong tac Tat / Chay thu / Bat (sync_state khoa 'tdh_<quy_tac>', khong co = TAT). lib/tuDongHoa.ts.
INSERT INTO users (email, ten, trang_thai_duyet) VALUES ('may-tu-lam@suachua.internal', 'Hệ thống (tự động)', 'Da duyet') ON CONFLICT(email) DO NOTHING;
CREATE TABLE IF NOT EXISTS tu_dong_hoa_log (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  quy_tac   TEXT NOT NULL,   -- nhan_thung | goi_y | gom_phieu | duyet_misa | in_phieu
  doi_tuong TEXT NOT NULL,   -- ma thung / don vi / phieu tra
  che_do    TEXT NOT NULL,   -- thu | bat
  ket_qua   TEXT NOT NULL,   -- lam | de_nguoi | khop | lech (khop / lech: chay thu goi y so voi Admin vua chon)
  noi_dung  TEXT NOT NULL,
  luc       TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tdh_log_luc ON tu_dong_hoa_log (quy_tac, luc);
