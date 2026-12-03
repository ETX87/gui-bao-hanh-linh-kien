-- 03/12/2026 (v1.192): BC KPIs thang - ban chot so lieu theo thang (yeu cau: "data sẽ tính khi có người tải về sau đó không
-- tự tính lại, chỉ tính lại khi có người ấn tính lại"). Moi thang 1 ban (tinh lai = ghi de). Du lieu (danh sach chi tiet +
-- tong hop) luu dang JSON nen gzip -> base64, cat thanh nhieu phan (moi phan <= 1.5 MB) o bang _phan de khong vuot gioi han 1 dong D1.
CREATE TABLE IF NOT EXISTS bao_cao_kpi_thang (
  thang     TEXT PRIMARY KEY,   -- YYYY-MM
  moc_chot  TEXT NOT NULL,      -- so lieu tinh den truoc moc nay (gio VN)
  tao_luc   TEXT NOT NULL,      -- luc bam tai / tinh lai
  tao_boi   TEXT NOT NULL,
  so_dong   INTEGER NOT NULL DEFAULT 0,
  so_phan   INTEGER NOT NULL DEFAULT 0,
  phien_ban INTEGER NOT NULL DEFAULT 1 -- phien ban cach tinh (doi logic -> tang, man hinh nhac tinh lai)
);
CREATE TABLE IF NOT EXISTS bao_cao_kpi_thang_phan (
  thang    TEXT NOT NULL,
  phan     INTEGER NOT NULL,
  du_lieu  TEXT NOT NULL,
  PRIMARY KEY (thang, phan)
);
