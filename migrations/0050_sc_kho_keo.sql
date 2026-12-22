-- MAY-00982 (22/12/2026, v1.246): keo ket qua sua chua tu app Sua chua tai kho theo ma case CRM (phuong an A - app nay goi API ben kia).
-- 1 dong / don vi dang (hoac da tung) nhan tin tu app Sua chua tai kho. ap_* = ket qua cuoi da ap (chong ap trung; ket qua moi hon -> ap lai
-- khi don vi vao lai buoc NV sua chua).
CREATE TABLE IF NOT EXISTS sc_kho_keo (
    unit_id          TEXT PRIMARY KEY REFERENCES phieu_sua_chua_bh_ct(id),
    case_id          TEXT NOT NULL,
    ma_lk            TEXT,
    trang_thai       TEXT,          -- tien do / ket qua moi nhat ben kia bao
    cap_nhat_luc     TEXT,          -- lan doi cuoi ben kia (gio VN)
    nguoi_sua        TEXT,
    ngay_sua_xong    TEXT,
    ban_giao         INTEGER,
    ghi_chu          TEXT,
    ma_ca_sckho      TEXT,
    noi_dung         TEXT,          -- JSON dong goc nhan duoc
    ap_ket_qua       TEXT,
    ap_cap_nhat_luc  TEXT,
    ap_luc           TEXT,
    loi              TEXT,
    nhan_luc         TEXT NOT NULL,
    updated_at       TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sc_kho_keo_case ON sc_kho_keo(case_id);
