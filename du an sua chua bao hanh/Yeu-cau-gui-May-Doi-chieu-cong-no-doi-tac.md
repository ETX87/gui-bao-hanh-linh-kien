**Làn:** đầy đủ — tính năng mới, đụng công nợ linh kiện với đối tác, cần Giám đốc duyệt.

# Yêu cầu: Đối chiếu công nợ linh kiện đối tác

- **App:** Bảo hành đổi trả 3T (Worker `suachua`)
- **Mức tự động đề xuất:** khoảng **60%** toàn quy trình. Riêng lấy số, ghép số và tính lệch là **100%**
- **Mong muốn:** giai đoạn 1 kịp kỳ đối chiếu 5–8/01/2027
- **BRD chi tiết:** https://github.com/ETX87/gui-bao-hanh-linh-kien/blob/master/du%20an%20sua%20chua%20bao%20hanh/BRD-Doi-chieu-cong-no-linh-kien-doi-tac.md

## 1. Vấn đề

- Mỗi tháng, với từng đối tác, Kế toán tải tồn kho AMIS, chép vào file mẫu cùng số đối tác, rồi mail hỏi số xác chưa trả.
- Khi đối tác không gửi số, cách cũ lấy số của chính 3T điền vào cột đối tác. Hai bên cùng một nguồn nên gần như luôn "khớp", không phát hiện được lệch.

## 2. Cần làm

Mỗi kỳ, app tự so số linh kiện 3T đang giữ với số đối tác báo, theo từng mã hàng:

> **Lệch chưa rõ = Tồn 3T + Xác chưa trả + Hàng đang về − Số đối tác báo** (bằng 0 là khớp)

- **Tồn 3T:** lấy số mới nhất qua API app 3T Tồn Kho & Công nợ. Giám đốc đã cấp, đã gọi thử ngày 22/12/2026, số khớp báo cáo AMIS.
- **Xác chưa trả:** đã có sẵn trong app Bảo hành đổi trả.
- **Số đối tác:** Kế toán tải file của đối tác lên.
- Số được lưu theo từng báo cáo; báo cáo đã chốt không đổi khi có số mới.
- Chỉ đối chiếu số lượng. Không lấy chứng từ, không kéo số quá khứ, không đụng tiền.

Công thức đã thử trên số thật tháng 7/2026 của đối tác BH002: đúng cả 18 mã hàng.

## 3. Mức tự động theo từng việc

Cách tính: máy làm hết = 1 điểm · máy chuẩn bị, người xác nhận = 0,5 · người làm = 0. Đây là ước tính theo **số đầu việc**, chưa đo theo thời gian.

| # | Việc trong 1 kỳ | Hiện nay | Sau khi làm | Điểm |
|---|---|---|---|---|
| 1 | Mở kỳ | Tay | Tự động | 1 |
| 2 | Lấy tồn 3T | Tay | Tự động | 1 |
| 3 | Lọc hàng theo từng đối tác | Tay | Tự động | 1 |
| 4 | Cộng tồn mọi kho, lưu theo báo cáo | Tay | Tự động | 1 |
| 5 | Xin số của đối tác | Tay | Người làm | 0 |
| 6 | Nạp file đối tác, nối mã hàng | Tay | Máy đọc, người kiểm | 0,5 |
| 7 | Ghép hai bên, tính lệch | Tay | Tự động | 1 |
| 8 | Lập danh sách xác chưa trả | Tay | Tự động | 1 |
| 9 | Xác nhận xác thực tế trong kho | Tay | Máy lập danh sách, người tick | 0,5 |
| 10 | Giải trình lệch do xác chưa trả | Tay | Tự động | 1 |
| 11 | Tìm nguyên nhân lệch chưa rõ | Tay | Người làm, máy chỉ ra mã lệch | 0 |
| 12 | Lập file đối chiếu và nội dung mail | Tay | Tự động | 1 |
| 13 | Gửi mail đối tác | Tay | Người gửi | 0 |
| 14 | Ghi phản hồi và số chốt | Tay | Máy điền sẵn, người xác nhận | 0,5 |
| 15 | Trình EO, Giám đốc duyệt | Tay | Người làm | 0 |
| 16 | Chốt kỳ, khoá, lưu lịch sử | Tay | Người bấm chốt, máy khoá và lưu | 0,5 |
| | **Tổng** | **0 / 16** | | **10 / 16 ≈ 63%** |

| Giai đoạn | Nội dung | Tự động cộng dồn |
|---|---|---|
| 1 | Lấy số, nạp số đối tác, đối soát, xuất Excel, chốt kỳ | ≈ 56% |
| 2 | Xác nhận xác, ngày đối tác nhận xác | ≈ 59% |
| 3 | Soạn sẵn mail, nhắc hạn | ≈ 63% |

**Vì sao không đặt 100%:** bốn việc phải giữ người để kiểm soát công nợ, gồm đếm xác thực tế, tìm nguyên nhân lệch, đối tác xác nhận và Giám đốc duyệt.

**Muốn cao hơn:** tự gửi mail và tự đọc file đối tác từ mail có thể đưa lên khoảng 70%. Phần này ngoài phạm vi yêu cầu, nên xét sau khi chạy ổn 1–2 kỳ.

## 4. Tiêu chí nghiệm thu chính

1. Nạp số thử BH002 tháng 7/2026: đối tác 78, 3T 75, lệch 3; có đủ 3 xác chưa trả thì "lệch chưa rõ" = 0.
2. Hai mã lệch ngược nhau, tổng bằng 0 → vẫn báo lệch.
3. Số đối tác lấy tạm từ số 3T → không được kết luận Khớp.
4. Báo cáo đã chốt không đổi khi có tồn mới.
5. Chạy song song với cách làm tay 1 kỳ, 2 đối tác (BH002, BH004): kết quả giống nhau hoặc giải thích được từng chỗ khác.

## 5. Cần Giám đốc quyết

1. Duyệt làm tính năng với mức tự động khoảng 60%?
2. Kỳ nào cũng phải trình EO, hay chỉ kỳ có lệch? *(Đề xuất: mọi kỳ)*
3. Xác thất lạc hoặc tiêu huỷ: 3T đền hay đối tác chấp nhận trừ nợ? *(Trong lúc chờ, app chỉ liệt kê, không tự xử lý)*

## 6. Tóm tắt 5W1H

| | |
|---|---|
| **Who · Ai** | Kế toán làm chính; Admin BH / Trả xác xác nhận xác; Giám đốc duyệt qua EO |
| **When · Khi nào** | Hằng tháng, ngày 5–8 (BH004: ngày 6–10) |
| **Where · Ở đâu** | App Bảo hành đổi trả › Trả về › Đối chiếu công nợ đối tác |
| **What · Làm gì** | So số linh kiện 3T giữ với số đối tác báo, tách lệch do xác chưa trả và lệch thật |
| **Why · Tại sao** | Bớt chép tay, tránh "khớp giả", biết ngay mã nào lệch |
| **How · Làm thế nào** | Lấy tồn 3T → tải số đối tác → đối soát → xác nhận xác → đối tác xác nhận → trình EO → chốt |
