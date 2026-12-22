**Làn:** đầy đủ — kết nối dữ liệu với hệ thống khác và đổi cách đóng ca sửa chữa (luồng quy trình), cần Giám đốc duyệt.

# Đề xuất: Xin cấp API "kết quả sửa chữa theo ID CRM" để đóng các ca tồn ở bước NV sửa chữa

- **App:** Bảo hành đổi trả 3T (Worker `suachua`)
- **Người đề xuất:** chủ hệ thống app Bảo hành đổi trả 3T
- **Ngày:** 22/12/2026
- **Loại việc:** đề xuất kết nối hệ thống (chỉ ĐỌC dữ liệu), chưa sửa mã

---

## 1. Tóm tắt 1 câu

Nhân viên sửa chữa ghi kết quả sửa ở hệ thống khác, không vào app Bảo hành đổi trả, nên các ca nằm mãi ở bước "Chờ NV sửa".
Đề xuất xin **1 API chỉ đọc**: app gửi **mã case CRM** (SC… / TSC…), nhận về **kết quả sửa chữa**. App tự đóng ca theo kết quả thật, không ai phải nhập tay.

## 2. Hiện trạng (số liệu thật ngày 22/12/2026)

| Chỉ số | Số lượng |
|---|---|
| Ca tự đóng theo mốc thời gian (v1.245, 21/12/2026: không đặt LK quá 7 ngày, LK đã nhận hết quá 1 ngày) | **66 ca** |
| Ca còn tồn ở "Chờ NV sửa" | **22 ca** (đều có mã case CRM) |
| — trong đó còn chờ linh kiện | 13 ca |
| — trong đó không đặt linh kiện, chưa đủ 7 ngày | 9 ca |
| Ca tồn quá 7 ngày / quá 14 ngày | 12 / 11 ca |
| Ca tồn lâu nhất | giao NV từ 13/11/2026 |

**Hạn chế của cách đang làm:** tự đóng theo mốc thời gian chỉ là **đoán**. Ca đóng tự động đều bị ghi "Đã sửa xong — Đã bàn giao máy",
kể cả ca thực tế không sửa được hoặc không lỗi. Ca sửa xong sớm vẫn phải chờ hết mốc. Báo cáo kết quả sửa, KPI NV và tỷ lệ sửa được vì thế không đúng thực tế.

## 3. Đề xuất

### 3.1. API cần xin (bên đang lưu kết quả sửa chữa cấp)

- **Kiểu:** chỉ đọc (GET hoặc POST tra cứu), có khoá API riêng cho app `suachua`.
- **Đầu vào:** danh sách mã case CRM (tối đa 200 mã / lần), ví dụ `SC2612070287`, `TSC2611300025`.
- **Đầu ra cho mỗi mã case:**

| Trường | Ý nghĩa | Mức cần |
|---|---|---|
| `case_id` | Mã case CRM, để ghép đúng ca | Bắt buộc |
| `ket_qua` | Đã sửa xong / Không sửa được / Không lỗi / Chỉ kiểm tra – tư vấn (hoặc giá trị gốc, app tự quy đổi) | Bắt buộc |
| `hoan_thanh_luc` | Ngày giờ sửa xong | Bắt buộc |
| `nguoi_sua` | NV thực hiện (email / mã NV) | Nên có |
| `ban_giao` | Đã bàn giao máy cho khách / KTV chưa | Nên có |
| `ghi_chu` | Nội dung xử lý, linh kiện đã thay | Nên có |
| `cap_nhat_luc` | Lần sửa đổi cuối, để chỉ kéo phần thay đổi | Nên có |

Ca chưa có kết quả thì không trả về, hoặc trả `ket_qua = null`.

### 3.2. App Bảo hành đổi trả dùng API thế nào

1. Cron 15 phút / lần gom các ca đang "Chờ NV sửa", gửi mã case sang API.
2. Ca có kết quả cuối → app đóng như NV tự nộp kết quả (dùng lại đúng luồng đang có, không thêm luật mới):
   - Sửa xong + đã bàn giao → "Đã bàn giao máy — kết thúc luôn".
   - Sửa xong, chưa bàn giao → vào phiếu trả gửi Kho.
   - Không sửa được / Không lỗi / Kiểm tra – tư vấn → chuyển "Chờ Admin xác nhận".
   - Tự xác nhận đã nhận linh kiện, huỷ đề xuất linh kiện còn chờ cấp, nhật ký ghi rõ "theo kết quả CRM" + người sửa + ngày.
3. Ca chưa có kết quả → giữ nguyên. Luật tự đóng theo mốc thời gian (7 ngày / 1 ngày / 30 ngày) vẫn giữ làm lưới an toàn.
4. Chạy thử trên các ca tồn hiện tại, báo số ca đóng được, rồi mới bật thật.

### 3.3. Ngoài phạm vi

- Không ghi ngược sang hệ thống cấp API.
- Không đổi cách NV sửa chữa đang làm việc.
- Không đụng tiền, công nợ hay lương thưởng.

## 4. Cần Giám đốc quyết (đang mở)

1. Đồng ý cho app Bảo hành đổi trả **đọc** kết quả sửa chữa theo mã case CRM.
2. Chỉ định **hệ thống và người phụ trách** cấp API: CRM hay app Sửa chữa tại kho, tuỳ nơi NV đang ghi kết quả. Người phụ trách cấp khoá API và mô tả các giá trị kết quả hiện có.
3. Có đối chiếu lại **66 ca đã tự đóng theo mốc thời gian** (21–22/12/2026) và các ca đóng theo mốc 30 ngày trước đó không? Ca có kết quả thật khác "Đã sửa xong" thì sửa lại kết quả trên app hay chỉ liệt kê?
4. Khi có API, có giữ luật tự đóng theo mốc thời gian không, hay chỉ còn đóng theo kết quả thật?

## 5. Tóm tắt 5W1H

| | |
|---|---|
| **Who · Ai** | Hệ thống tự đóng. Người thấy kết quả: NV / QL NV sửa chữa, Admin BH, KTV, Giám đốc. Người cấp API: phụ trách hệ thống đang lưu kết quả sửa chữa. |
| **When · Khi nào** | Ca đang "Chờ NV sửa" và NV đã báo kết quả ở hệ thống kia; kiểm tra 15 phút / lần. |
| **Where · Ở đâu** | Chạy ngầm giữa 2 hệ thống; kết quả hiện ở màn NV sửa chữa và chi tiết đơn của app Bảo hành đổi trả. |
| **What · Làm gì** | Đọc kết quả sửa theo mã case CRM và đóng ca đúng kết quả. Chỉ đọc, không ghi sang hệ thống kia. |
| **Why · Tại sao** | Ca tồn do 2 hệ thống không đồng bộ. Tự đóng theo thời gian chỉ là đoán, làm sai báo cáo kết quả sửa và KPI. |
| **How · Làm thế nào** | Giám đốc duyệt → bên phụ trách cấp khoá + mô tả API → app nối, chạy thử trên 22 ca tồn → báo kết quả → bật thật. |
