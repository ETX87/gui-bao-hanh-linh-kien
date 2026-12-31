-- TDH-007 · 3TNV-2601268 (31/12/2026) - Doi chieu cong no linh kien doi tac, phan 1: nen du lieu. BRD ban 7: thiet-ke/doi-chieu-cong-no-doi-tac.html.
-- So 0051 da dung o nhanh tdh-048 (0051_tu_dong_hoa.sql) nen file nay la 0052.
-- "Khong ai tu y sua so, moi thay doi phai luu vet": ban bao cao + dong doi chieu + nhat ky chi GHI THEM (trigger chan UPDATE / DELETE);
-- chay lai theo EO = them ban moi. Xac treo khong xoa duoc, chi dong.

-- Doi tac keo tu app Phi & Gia (gia88), khong khai tay. bat = 1 moi duoc chay lich (lam truoc BH002, BH004).
CREATE TABLE IF NOT EXISTS dccn_doi_tac (
  ma             TEXT PRIMARY KEY,           -- dau ma hang: BH002
  ten            TEXT,
  bat            INTEGER NOT NULL DEFAULT 0,
  email_nhan     TEXT,
  email_cc       TEXT,                       -- nhieu dia chi, cach nhau dau phay
  email_tra_loi  TEXT,                       -- hop thu 3T nhan tra loi
  so_ma_gia88    INTEGER NOT NULL DEFAULT 0,
  so_ma_amis     INTEGER NOT NULL DEFAULT 0,
  da_khop        INTEGER NOT NULL DEFAULT 0,
  can_sua        TEXT,                       -- sai gi, sua o app nao
  cach_lay_so    TEXT NOT NULL DEFAULT 'import' CHECK (cach_lay_so IN ('import', 'api')),
  keo_luc        TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

-- Lich: 1 dong 'chung' + dong rieng tung doi tac de len lich chung. Mac dinh TAT, Admin he thong bat.
CREATE TABLE IF NOT EXISTS dccn_lich (
  pham_vi      TEXT PRIMARY KEY,             -- 'chung' | ma doi tac
  bat          INTEGER NOT NULL DEFAULT 0,
  ngay_gui     INTEGER NOT NULL CHECK (ngay_gui BETWEEN 1 AND 31),
  gio_gui      TEXT NOT NULL DEFAULT '08:00',
  ngay_han_so  INTEGER NOT NULL CHECK (ngay_han_so BETWEEN 1 AND 31),
  ngay_chot    INTEGER NOT NULL CHECK (ngay_chot BETWEEN 1 AND 31),
  ngay_eo      INTEGER NOT NULL CHECK (ngay_eo BETWEEN 1 AND 31),
  gio_nhac     TEXT NOT NULL DEFAULT '08:30',
  doi_chu_nhat INTEGER NOT NULL DEFAULT 1,   -- 1 = trung Chu nhat thi sang thu Hai
  updated_at   TEXT,
  updated_boi  TEXT
);
-- Chot 26/12/2026: 5 / 8 / 12 / 15; BH004: 6 / 10 / 14 / 15.
INSERT OR IGNORE INTO dccn_lich (pham_vi, ngay_gui, ngay_han_so, ngay_chot, ngay_eo) VALUES ('chung', 5, 8, 12, 15), ('BH004', 6, 10, 14, 15);

-- 1 doi tac 1 ky = 1 dong (UNIQUE = moi ky chi tu chay 1 lan). Han chup lai luc mo ky, doi lich sau khong lam doi ky dang chay.
CREATE TABLE IF NOT EXISTS dccn_ky (
  id           TEXT PRIMARY KEY,             -- 2027-01_BH002
  ky           TEXT NOT NULL CHECK (ky GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]'),
  doi_tac      TEXT NOT NULL REFERENCES dccn_doi_tac(ma),
  giai_doan    TEXT NOT NULL DEFAULT 'moi' CHECK (giai_doan IN ('moi', 'cho_so', 'trao_doi', 'cho_chot', 'cho_eo', 'da_khoa')),
  ban_hien_tai INTEGER NOT NULL DEFAULT 0,   -- 0 = chua co ban bao cao
  ngay_gui     TEXT NOT NULL,
  han_so       TEXT NOT NULL,
  han_chot     TEXT NOT NULL,
  han_eo       TEXT NOT NULL,
  khoa_luc     TEXT,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL,
  UNIQUE (ky, doi_tac)
);

-- Ban bao cao: so tai dung thoi diem chay, khong doi ve sau.
CREATE TABLE IF NOT EXISTS dccn_ban (
  ky_id         TEXT NOT NULL REFERENCES dccn_ky(id),
  ban           INTEGER NOT NULL CHECK (ban >= 1),
  ket_qua       TEXT NOT NULL CHECK (ket_qua IN ('khop', 'co_lech', 'chua_co_so', 'loi_du_lieu')),
  ngay_ton      TEXT,
  ngay_doi_tac  TEXT,
  nguon_doi_tac TEXT CHECK (nguon_doi_tac IN ('import', 'api', 'sua_tay')),
  tong          TEXT NOT NULL,               -- JSON TongDoiSoat (lib/doiChieu.ts)
  canh_bao      TEXT,                        -- JSON chuoi
  ma_eo         TEXT,                        -- EO cho phep chay lai (bat buoc tu ban 2)
  tao_boi       TEXT NOT NULL,
  tao_luc       TEXT NOT NULL,
  PRIMARY KEY (ky_id, ban),
  CHECK (ban = 1 OR TRIM(COALESCE(ma_eo, '')) <> '')
);
CREATE TRIGGER IF NOT EXISTS trg_dccn_ban_u BEFORE UPDATE ON dccn_ban BEGIN SELECT RAISE(ABORT, 'dccn: ban bao cao da lap khong sua duoc'); END;
CREATE TRIGGER IF NOT EXISTS trg_dccn_ban_d BEFORE DELETE ON dccn_ban BEGIN SELECT RAISE(ABORT, 'dccn: ban bao cao da lap khong xoa duoc'); END;

CREATE TABLE IF NOT EXISTS dccn_dong (
  ky_id        TEXT NOT NULL,
  ban          INTEGER NOT NULL,
  ma_hang      TEXT NOT NULL,
  so_doi_tac   REAL,                         -- NULL = chua co so doi tac (khong bao gio dien so 3T thay)
  ton_3t       REAL NOT NULL,
  xac_tra_sau  REAL NOT NULL,
  xac_treo     REAL NOT NULL,
  lech_chua_ro REAL,
  xac_khac     REAL NOT NULL DEFAULT 0,      -- luu kho / tieu huy / that lac / khong co xac: khong cong vao cong thuc
  can_kiem     INTEGER NOT NULL DEFAULT 0,
  ly_do        TEXT,
  chi_tiet     TEXT,                         -- JSON: tung kho, tung xac
  PRIMARY KEY (ky_id, ban, ma_hang),
  FOREIGN KEY (ky_id, ban) REFERENCES dccn_ban(ky_id, ban),
  CHECK ((so_doi_tac IS NULL) = (lech_chua_ro IS NULL)),
  CHECK (so_doi_tac IS NULL OR ABS(ton_3t + xac_tra_sau + xac_treo - so_doi_tac - lech_chua_ro) < 0.005)
);
CREATE TRIGGER IF NOT EXISTS trg_dccn_dong_u BEFORE UPDATE ON dccn_dong BEGIN SELECT RAISE(ABORT, 'dccn: dong doi chieu da lap khong sua duoc'); END;
CREATE TRIGGER IF NOT EXISTS trg_dccn_dong_d BEFORE DELETE ON dccn_dong BEGIN SELECT RAISE(ABORT, 'dccn: dong doi chieu da lap khong xoa duoc'); END;

-- Danh sach xac treo (xac "lenh denh"). khoa_xac = ma don vi / de xuat trong app; xac ngoai app: ma ca hoac so phieu + ma hang.
CREATE TABLE IF NOT EXISTS dccn_treo (
  id            TEXT PRIMARY KEY,            -- TR-0007
  doi_tac       TEXT NOT NULL REFERENCES dccn_doi_tac(ma),
  ma_hang       TEXT NOT NULL,
  khoa_xac      TEXT NOT NULL CHECK (TRIM(khoa_xac) <> ''),
  ma_ca         TEXT,
  chung_tu      TEXT,                        -- so phieu giao (hang_dang_ve) / dong bien ban (cho_dieu_chinh)
  loai          TEXT NOT NULL CHECK (loai IN ('chua_toi_doi_tac', 'doi_tac_chua_tru', 'dang_tim', 'ba_t_chua_tru', 'hang_dang_ve', 'cho_dieu_chinh')),
  dau           INTEGER NOT NULL CHECK (dau IN (1, -1)), -- +1 doi tac dang ghi nhieu hon, -1 3T dang ghi nhieu hon
  so_luong      REAL NOT NULL CHECK (so_luong > 0),
  ky_tu         TEXT NOT NULL,
  vi_tri        TEXT NOT NULL CHECK (TRIM(vi_tri) <> ''),
  nguoi_giu     TEXT NOT NULL CHECK (TRIM(nguoi_giu) <> ''),
  ngay_hen      TEXT NOT NULL CHECK (TRIM(ngay_hen) <> ''),
  trang_thai    TEXT NOT NULL DEFAULT 'dang_treo' CHECK (trang_thai IN ('dang_treo', 'da_dong')),
  dong_ky       TEXT,
  dong_ly_do    TEXT,
  dong_boi      TEXT,
  dong_luc      TEXT,
  tao_boi       TEXT NOT NULL,
  created_at    TEXT NOT NULL,
  updated_at    TEXT NOT NULL,
  CHECK (loai = 'cho_dieu_chinh' OR dau = CASE loai WHEN 'ba_t_chua_tru' THEN -1 ELSE 1 END),
  CHECK (TRIM(COALESCE(ma_ca, '')) <> '' OR (loai IN ('hang_dang_ve', 'cho_dieu_chinh') AND TRIM(COALESCE(chung_tu, '')) <> '')),
  CHECK (trang_thai = 'dang_treo' OR (TRIM(COALESCE(dong_ly_do, '')) <> '' AND dong_ky IS NOT NULL AND dong_boi IS NOT NULL))
);
-- Moi xac chi treo 1 lan tai 1 thoi diem.
CREATE UNIQUE INDEX IF NOT EXISTS idx_dccn_treo_khoa ON dccn_treo(khoa_xac) WHERE trang_thai = 'dang_treo';
CREATE INDEX IF NOT EXISTS idx_dccn_treo_dt ON dccn_treo(doi_tac, trang_thai);
CREATE TRIGGER IF NOT EXISTS trg_dccn_treo_d BEFORE DELETE ON dccn_treo BEGIN SELECT RAISE(ABORT, 'dccn: xac treo khong xoa duoc, chi dong'); END;
INSERT OR IGNORE INTO id_counters (ten_bang, gia_tri_hien_tai) VALUES ('dccn_treo', 0);

-- Nhat ky thay doi: chi ghi them, ke ca Admin he thong.
CREATE TABLE IF NOT EXISTS dccn_nhat_ky (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  luc        TEXT NOT NULL,
  ai         TEXT NOT NULL,                  -- email | 'he-thong'
  doi_tuong  TEXT NOT NULL,                  -- 'doi_tac' | 'lich' | 'ky' | 'treo' ...
  doi_id     TEXT NOT NULL,
  doi_tac    TEXT,
  ky         TEXT,
  hanh_dong  TEXT NOT NULL,
  ma_hang    TEXT,
  truoc      TEXT,
  sau        TEXT,
  ly_do      TEXT,
  ma_eo      TEXT
);
CREATE INDEX IF NOT EXISTS idx_dccn_nk_doi ON dccn_nhat_ky(doi_tuong, doi_id);
CREATE INDEX IF NOT EXISTS idx_dccn_nk_ky ON dccn_nhat_ky(doi_tac, ky);
CREATE TRIGGER IF NOT EXISTS trg_dccn_nk_u BEFORE UPDATE ON dccn_nhat_ky BEGIN SELECT RAISE(ABORT, 'dccn: nhat ky chi ghi them'); END;
CREATE TRIGGER IF NOT EXISTS trg_dccn_nk_d BEFORE DELETE ON dccn_nhat_ky BEGIN SELECT RAISE(ABORT, 'dccn: nhat ky chi ghi them'); END;
