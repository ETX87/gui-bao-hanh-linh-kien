-- 06/12/2026 (v1.211): "Sửa chữa tại kho" chuyen sang app doi tac (app sua chua tai kho). Nguyen van: "khi 1 linh kiện chọn nv và chuyển sang
-- sửa chữa => sẽ khóa trạng thái trên app và chỉ bắn API sang cho đối tác mở đơn mới + đồng thời nhận kết quả trạng thái thực tế về từ đối tác.
-- cho đến khi đơn được xác định là sửa xong. sẽ đi tiếp luồng."
-- Moi LUOT giao NV (don vi vao cho_chan_doan khi co che dang bat) = 1 dong. Dong "dang mo" (trang_thai_ca IN ('cho_day','da_day')) = don vi BI KHOA.
CREATE TABLE sc_kho_ca (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    unit_id             TEXT NOT NULL REFERENCES phieu_sua_chua_bh_ct(id),
    lan                 INTEGER NOT NULL DEFAULT 1,          -- luot thu may cua don vi (yeu cau lam lai / lui ve NV = luot moi)
    trang_thai_ca       TEXT NOT NULL DEFAULT 'cho_day',     -- cho_day | da_day | xong | huy
    so_lan_day          INTEGER NOT NULL DEFAULT 0,
    day_luc             TEXT,                                -- lan day thanh cong
    loi_day             TEXT,                                -- loi lan day gan nhat (NULL = khong loi)
    ma_ca_doi_tac       TEXT,                                -- ma ca ben doi tac (doi tac tra ve khi mo ca / khi bao ket qua)
    tt_doi_tac          TEXT,                                -- trang thai thuc te doi tac bao ve gan nhat (ma)
    tt_doi_tac_luc      TEXT,
    nguoi_sua_thuc_te   TEXT,
    ngay_sua_xong       TEXT,
    ghi_chu_doi_tac     TEXT,
    ket_qua             TEXT,                                -- ket qua cuoi (da_sua_xong | khong_sua_duoc | khong_loi | kiem_tra_tu_van)
    nguoi_mo            TEXT NOT NULL,                       -- nguoi giao NV (tao luot)
    ly_do_huy           TEXT,
    created_at          TEXT NOT NULL,
    updated_at          TEXT NOT NULL
);
CREATE INDEX idx_sc_kho_ca_unit ON sc_kho_ca(unit_id);
CREATE INDEX idx_sc_kho_ca_mo ON sc_kho_ca(trang_thai_ca) WHERE trang_thai_ca IN ('cho_day', 'da_day');

-- Nhat ky tung lan doi tac goi cong ket qua (chong trung theo ma_su_kien + tra soat).
CREATE TABLE sc_kho_su_kien (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    ca_id         INTEGER,
    unit_id       TEXT,
    ma_su_kien    TEXT,
    trang_thai    TEXT,
    noi_dung      TEXT NOT NULL,                           -- JSON doi tac gui (cat 4000 ky tu)
    ket_qua       TEXT NOT NULL,                           -- ok | trung | loi:<ma>
    nhan_luc      TEXT NOT NULL
);
CREATE UNIQUE INDEX idx_sc_kho_su_kien_ma ON sc_kho_su_kien(ma_su_kien) WHERE ma_su_kien IS NOT NULL;
CREATE INDEX idx_sc_kho_su_kien_unit ON sc_kho_su_kien(unit_id);
