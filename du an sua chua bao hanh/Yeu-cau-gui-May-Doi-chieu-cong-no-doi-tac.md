**Làn:** đầy đủ — báo cáo mới, đụng công nợ linh kiện với đối tác, cần Giám đốc duyệt.

# Yêu cầu: Báo cáo tự động đối chiếu công nợ linh kiện đối tác

- **App:** Bảo hành đổi trả 3T (Worker `suachua`)
- **Mức tự động:** **100%** việc lập báo cáo. Hằng kỳ không ai nhập số, tải file hay bấm nút
- **Mong muốn:** chạy thử kỳ 5–8/01/2027
- **BRD chi tiết:** https://github.com/ETX87/gui-bao-hanh-linh-kien/blob/master/du%20an%20sua%20chua%20bao%20hanh/BRD-Doi-chieu-cong-no-linh-kien-doi-tac.md

## 1. Vấn đề

- Mỗi tháng Kế toán tải tồn kho AMIS, chép vào file mẫu cùng số đối tác, rồi mail hỏi số xác chưa trả.
- Khi đối tác không gửi số, cách cũ lấy số của chính 3T điền thay nên gần như luôn "khớp", không phát hiện được lệch.

## 2. Cần làm

Đến lịch, app tự kéo số từ ba bên, đối soát từng mã hàng, lưu báo cáo và gửi thông báo:

> **Lệch chưa rõ = Tồn 3T + Xác chưa trả − Số đối tác báo** (bằng 0 là khớp)

| Nguồn | Cách lấy tự động | Tình trạng |
|---|---|---|
| Tồn 3T | API app 3T Tồn Kho & Công nợ, số mới nhất | **Sẵn sàng**, đã gọi thử 22/12/2026, khớp AMIS |
| Xác chưa trả | Có sẵn trong app Bảo hành đổi trả | **Sẵn sàng** |
| Số đối tác | Mail kèm Excel, Google Sheet, hoặc API đối tác | **Cần thống nhất với đối tác** |

- Tự đọc mail là cách app Thư ký mua hàng đang chạy, dùng lại được.
- Số được lưu theo từng báo cáo; có số mới thì báo cáo cũ không đổi.
- Báo cáo chỉ xem, không ai sửa được số.
- Chưa có số đối tác thì ghi rõ "Chưa có số đối tác", không điền thay, không báo khớp.

Công thức đã thử trên số thật tháng 7/2026 của BH002: đúng cả 18 mã hàng.

## 3. "Tự động 100%" gồm những gì

| Tự động hoàn toàn | Chỉ cài đặt một lần | Không thuộc báo cáo, người vẫn làm |
|---|---|---|
| Kéo số ba bên, cộng tồn mọi kho | Khai đối tác, lịch, người nhận | Tìm nguyên nhân các mã lệch |
| Đối soát, ghi lý do gợi ý | Kênh lấy số, cột trong file, nối mã hàng | Trao đổi, thống nhất với đối tác |
| Lưu, gửi thông báo, sinh Excel | Danh sách xác cũ trước 01/11/2026 | Trình EO |

**Điều kiện:** đối tác phải gửi số tồn dạng Excel, Google Sheet hoặc API. Biên bản scan và ảnh chụp thì máy không tự đọc chắc chắn được.

## 4. Nghiệm thu chính

1. Tự chạy trọn một kỳ, ra báo cáo và thông báo mà không ai thao tác.
2. Nạp số thử BH002 tháng 7/2026: đối tác 78, 3T 75, lệch 3; có đủ 3 xác chưa trả thì ra Khớp.
3. Hai mã lệch ngược nhau, tổng bằng 0 → vẫn báo lệch.
4. Thiếu số đối tác hoặc file lỗi → nêu rõ, không báo Khớp.
5. Chạy song song với cách làm tay 1 kỳ, 2 đối tác (BH002, BH004).

## 5. Cần Giám đốc quyết

1. Duyệt làm báo cáo tự động này?
2. Dùng hộp thư nào của công ty để nhận file đối tác?
3. Giao Kinh doanh thống nhất với từng đối tác cách gửi số, và xin API của BH004?

## 6. Tóm tắt 5W1H

| | |
|---|---|
| **Who · Ai** | Hệ thống tự làm. Kế toán, Admin BH, View nhận kết quả |
| **When · Khi nào** | 08:00 các ngày 5–8 hằng tháng (BH004: ngày 6–10) |
| **Where · Ở đâu** | App Bảo hành đổi trả › Báo cáo › Đối chiếu công nợ đối tác |
| **What · Làm gì** | So tồn 3T với số đối tác báo, tách lệch do xác chưa trả và lệch chưa rõ |
| **Why · Tại sao** | Bỏ việc tải, chép tay; không còn "khớp giả" |
| **How · Làm thế nào** | Tự kéo số ba bên → đối soát → lưu → gửi thông báo |
