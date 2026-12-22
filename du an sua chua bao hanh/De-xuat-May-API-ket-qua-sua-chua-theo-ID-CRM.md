**Làn:** đầy đủ — kết nối dữ liệu với app Sửa chữa tại kho và đổi cách đóng ca sửa chữa (luồng quy trình), cần Giám đốc duyệt.

# Đề xuất: App Sửa chữa tại kho trả kết quả sửa chữa theo ID CRM về cổng đã có sẵn, để đóng các ca tồn

- **App:** Bảo hành đổi trả 3T (Worker `suachua`) ↔ **App Sửa chữa tại kho**
- **Người đề xuất:** chủ hệ thống app Bảo hành đổi trả 3T
- **Ngày:** 22/12/2026
- **Loại việc:** đề xuất kết nối. App Bảo hành đổi trả sửa nhỏ cổng có sẵn; app Sửa chữa tại kho gọi cổng.

---

## 1. Tóm tắt 1 câu

NV sửa chữa ghi kết quả ở **app Sửa chữa tại kho**, không vào app Bảo hành đổi trả, nên ca nằm mãi ở bước "Chờ NV sửa".
App Bảo hành đổi trả **đã mở sẵn cổng nhận kết quả từ 06/12/2026 (v1.211)** nhưng chưa dùng được.
Đề xuất: (1) bổ sung cho cổng nhận kết quả theo **mã case CRM** (SC… / TSC…); (2) app Sửa chữa tại kho **gửi kết quả về cổng** mỗi khi NV báo xong,
và gửi 1 lần **toàn bộ kết quả của các ca đang tồn**. Ca sẽ được đóng theo kết quả thật, không phải đoán theo thời gian.

## 2. Hiện trạng (số liệu thật ngày 22/12/2026)

| Chỉ số | Số lượng |
|---|---|
| Ca đã tự đóng theo mốc thời gian (v1.245, 21/12/2026: không đặt LK quá 7 ngày, LK đã nhận hết quá 1 ngày) | **66 ca** |
| Ca còn tồn ở "Chờ NV sửa" | **22 ca** (đều có mã case CRM) |
| — trong đó còn chờ linh kiện | 13 ca |
| — trong đó không đặt linh kiện, chưa đủ 7 ngày | 9 ca |
| Ca tồn quá 7 ngày / quá 14 ngày | 12 / 11 ca |
| Ca tồn lâu nhất | giao NV từ 13/11/2026 |
| Cổng nhận kết quả Sửa chữa tại kho | **Đã có nhưng chưa bật**: 0 ca từng được mở, mới có 1 lời gọi thử |

**Vì sao cổng có sẵn chưa đóng được ca tồn:**
- Cổng `POST /api/partner/sc-kho/ket-qua` chỉ nhận theo **mã đơn vị** (`DH-…-n`) của app Bảo hành đổi trả. App Sửa chữa tại kho quản lý theo **mã case CRM** nên không có mã này.
- Cổng chỉ nhận kết quả cho ca **đã được "mở ca"** (app Bảo hành đổi trả đẩy ca sang khi đơn vào bước NV, việc này chỉ chạy khi bật chế độ Sửa chữa tại kho).
  Chế độ này chưa bật, nên 22 ca tồn đều chưa có lượt mở. Gửi kết quả về sẽ bị trả lỗi `KHONG_CO_CA`.

**Hạn chế của cách đang làm:** tự đóng theo mốc thời gian chỉ là **đoán**. Mọi ca đóng tự động đều bị ghi "Đã sửa xong — Đã bàn giao máy",
kể cả ca không sửa được hoặc không lỗi, nên báo cáo kết quả sửa, KPI NV và tỷ lệ sửa được đều sai.

## 3. Đề xuất

### 3.1. Phía app Bảo hành đổi trả: sửa nhỏ cổng có sẵn

1. Cổng nhận thêm **`case_id` (mã case CRM)** thay cho `ma_don_vi`. App tự tìm đơn vị đang ở "Chờ NV sửa" của case đó.
   - Case có nhiều linh kiện đang chờ NV thì gửi kèm `ma_lk` để chọn đúng dòng; không gửi thì áp cho mọi dòng đang chờ NV của case.
2. Nhận kết quả cả với **ca chưa từng mở ca** (các ca tồn hiện tại), chỉ cần đơn vị đang ở "Chờ NV sửa".
3. Giữ nguyên mọi thứ khác của cổng:
   - Khoá API riêng, chống gửi trùng bằng `ma_su_kien`, lưu nhật ký mọi lời gọi.
   - Áp kết quả như NV tự nộp: tự xác nhận đã nhận linh kiện, huỷ đề xuất còn chờ cấp, ghi người sửa và ngày sửa xong.
   - Sửa xong + `ban_giao` → "kết thúc luôn"; sửa xong, chưa bàn giao → vào phiếu trả gửi Kho; còn lại → "Chờ Admin xác nhận".
4. Luật tự đóng theo thời gian (7 ngày / 1 ngày / 30 ngày) giữ làm lưới an toàn cho ca chưa có kết quả.

### 3.2. Phía app Sửa chữa tại kho: gọi cổng

**Mỗi khi NV báo xong**, gửi 1 bản tin `POST /api/partner/sc-kho/ket-qua` (header `X-API-Key`):

| Trường | Ý nghĩa | Mức cần |
|---|---|---|
| `case_id` | Mã case CRM (SC… / TSC…) | Bắt buộc |
| `trang_thai` | Kết quả cuối: `da_sua_xong` / `khong_sua_duoc` / `khong_loi` / `kiem_tra_tu_van` | Bắt buộc |
| `nguoi_sua` | NV thực tế sửa (email / mã NV) | Bắt buộc |
| `ngay_sua_xong` | Ngày giờ sửa xong (giờ Việt Nam) | Bắt buộc |
| `ma_su_kien` | Mã duy nhất của bản tin, để chống gửi trùng | Bắt buộc |
| `ma_lk` | Mã linh kiện, khi case có nhiều linh kiện | Nên có |
| `ban_giao` | Đã bàn giao máy cho khách / KTV chưa | Nên có |
| `ghi_chu`, `anh` | Nội dung xử lý, ảnh sau sửa | Nên có |
| `ma_ca_doi_tac` | Mã ca bên app Sửa chữa tại kho, để đối chiếu | Nên có |

Tuỳ chọn: gửi thêm các bản tin tiến độ (`da_tiep_nhan` / `dang_sua` / `cho_linh_kien`…), cổng đã hỗ trợ sẵn. Các bản tin này chỉ để hiển thị.

**Đóng ca tồn:** gửi 1 lần kết quả của tất cả case đã sửa xong mà app Bảo hành đổi trả còn treo. App Bảo hành đổi trả gửi danh sách 22 mã case hiện tại để bên kia đối chiếu.

### 3.3. Triển khai

1. Giám đốc duyệt → chỉ định người phụ trách app Sửa chữa tại kho.
2. App Bảo hành đổi trả sửa cổng (mục 3.1), cấp khoá API cho app Sửa chữa tại kho qua kênh bảo mật (không gửi qua chat), gửi lại tài liệu cổng đã cập nhật (`API-Sua-chua-tai-kho-doi-tac.html`).
3. Chạy thử 2–3 case → kiểm tra trên app → gửi kết quả các ca tồn → báo số ca đã đóng và theo kết quả nào.
4. Bật chính thức cho mọi ca mới.

### 3.4. Ngoài phạm vi

- App Bảo hành đổi trả không ghi ngược sang app Sửa chữa tại kho.
- Không đổi cách NV đang làm việc trên app Sửa chữa tại kho.
- Không đụng tiền, công nợ hay lương thưởng.

## 4. Cần Giám đốc quyết (đang mở)

1. Đồng ý cho app Sửa chữa tại kho trả kết quả sửa chữa về app Bảo hành đổi trả theo mã case CRM, kèm sửa cổng như mục 3.1.
2. Chỉ định **người phụ trách app Sửa chữa tại kho** làm phần gọi cổng và hạn hoàn thành.
3. Có đối chiếu lại **66 ca đã tự đóng theo mốc thời gian** (21–22/12/2026) và các ca đóng theo mốc 30 ngày trước đó không?
   Ca có kết quả thật khác "Đã sửa xong" thì sửa lại kết quả trên app hay chỉ liệt kê?
4. Khi đã nối xong, có giữ luật tự đóng theo thời gian không, hay chỉ còn đóng theo kết quả thật?

## 5. Tóm tắt 5W1H

| | |
|---|---|
| **Who · Ai** | App Sửa chữa tại kho gửi kết quả; app Bảo hành đổi trả tự đóng ca. Người thấy kết quả: NV / QL NV sửa chữa, Admin BH, KTV, Giám đốc. |
| **When · Khi nào** | Mỗi khi NV báo xong trên app Sửa chữa tại kho; thêm 1 lần gửi toàn bộ để đóng các ca đang tồn. |
| **Where · Ở đâu** | Cổng `POST /api/partner/sc-kho/ket-qua` của app Bảo hành đổi trả; kết quả hiện ở màn NV sửa chữa và chi tiết đơn. |
| **What · Làm gì** | Nhận kết quả sửa theo mã case CRM và đóng ca đúng kết quả thật (sửa xong / không sửa được / không lỗi / kiểm tra – tư vấn). |
| **Why · Tại sao** | Ca tồn do 2 app không đồng bộ. Cổng có sẵn không dùng được vì khác mã và ca chưa mở. Tự đóng theo thời gian chỉ là đoán, làm sai báo cáo và KPI. |
| **How · Làm thế nào** | Giám đốc duyệt → sửa cổng nhận mã case CRM → cấp khoá → app Sửa chữa tại kho gọi cổng → chạy thử → đóng 22 ca tồn → bật chính thức. |
