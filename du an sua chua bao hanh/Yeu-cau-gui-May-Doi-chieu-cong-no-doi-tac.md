**Làn:** đầy đủ — báo cáo mới, đụng công nợ linh kiện với đối tác, cần Giám đốc duyệt.

**Mã liên kết:** TDH-007 (chưa có mã MAY)

**Tiêu đề:** Báo cáo đối chiếu công nợ linh kiện đối tác

**App:** Bảo hành đổi trả 3T (Worker `suachua`)

**Đề nghị:** cấp mã việc MAY cho TDH-007. Nội dung BRD do chủ hệ thống chốt; duyệt việc theo luật Mây.

## Vấn đề

Mỗi tháng Kế toán tải tồn kho AMIS, chép tay vào file mẫu cùng số đối tác để so linh kiện ký gửi, rồi hỏi thêm số xác chưa trả. Khi đối tác không gửi số, cách cũ lấy số của chính 3T điền thay nên gần như luôn "khớp", không phát hiện được lệch.

## Cần làm

Báo cáo so từng mã hàng của từng đối tác:

**Lệch chưa rõ = Tồn 3T + Xác chờ đối tác nhận − Số đối tác báo** (bằng 0 là khớp)

Xác chờ đối tác nhận = xác trong thùng Kế toán đã duyệt (AMIS đã trừ tồn) mà đối tác chưa nhận. Xác còn chờ gom / thùng nháp / chờ duyệt vẫn nằm trong tồn nên không cộng. Xác lưu kho, tiêu huỷ, thất lạc, không có xác để cột riêng làm lý do gợi ý.

| Số liệu | Cách lấy | Tình trạng |
|---|---|---|
| Tồn 3T mới nhất | Tự kéo API app 3T Tồn Kho & Công nợ | Sẵn sàng, đã gọi thử 22/12/2026 |
| Xác chờ đối tác nhận | Tự lấy trong app Bảo hành đổi trả | Cần thêm mốc ngày đối tác nhận thùng |
| Số đối tác | **Giai đoạn 1:** nhân viên import Excel. **Giai đoạn 2:** tự kéo API đối tác | Giai đoạn 1 làm được ngay |

- Import xong, app tự đối soát, lưu báo cáo, gửi thông báo và cho tải Excel.
- Import và API dùng chung một dạng số. Đối tác nào có API thì đổi cài đặt, không phải làm lại.
- Chưa có số đối tác thì ghi rõ, không điền thay và không báo khớp.

## Luồng mỗi kỳ (bổ sung 24/12/2026)

1. Mã đối tác **kéo từ app Phí & Giá (gia88)**, cùng API app Linh kiện đang dùng, không khai tay. Mã trong AMIS phải theo; chưa khớp thì app yêu cầu sửa, đối tác đó chưa được chạy.
2. **Lịch tự chạy** đặt ngay trên app: ngày giờ xuất báo cáo, hạn trả số, hạn chốt, hạn trình EO, lịch riêng từng đối tác.
3. Đến ngày: app xuất báo cáo đối chiếu và **tự gửi email** cho đối tác, theo hệ thống mail của app Mua doanh thu.
4. Kế toán up số đối tác → app đối soát → **theo dõi trao đổi**.
5. **Chốt số** có biên bản ký làm bằng chứng → **trình EO**, dán mã EO, lưu lại.

**Cần có trước khi làm:** khoá API gia88 cho app này, email của đối tác (API gia88 chưa có), kết nối hộp thư gửi.

## Mức tự động

- **Giai đoạn 1:** tự động xuất báo cáo, gửi email, đối soát, nhắc hạn; việc tay là import số đối tác, ghi ngày đối tác nhận thùng xác, ghi trao đổi, chốt số và trình EO.
- **Giai đoạn 2:** 100% việc lập báo cáo; ngày đối tác nhận thùng xác vẫn do người ghi.
- Trao đổi, chốt số và trình EO vẫn do người làm, nhưng ghi và lưu ngay trong app.

## Không làm

Không đụng tiền, không lấy chứng từ, không kéo số quá khứ, không ghi ngược sang app khác.

## Kết quả cần đạt

1. Import một file → có báo cáo và thông báo, người import không cần thao tác nào khác.
2. Chạy đúng số thật BH002 tháng 7/2026: đối tác 78, 3T 75, lệch 3, đúng bằng số xác đã trừ tồn mà đối tác chưa lấy.
3. Hai mã lệch ngược nhau, tổng bằng 0 → vẫn báo lệch.
4. Chạy song song với cách làm tay 1 kỳ, 2 đối tác (BH002, BH004).

**Mong muốn:** giai đoạn 1 chạy thử kỳ 5–8/01/2027; do phạm vi rộng hơn, đề xuất dời sang kỳ 5–8/02/2027.

## Tóm tắt 5W1H

- **Ai:** Kế toán import; Admin BH, Trả xác ghi ngày đối tác nhận thùng xác; Admin BH, View xem kết quả.
- **Khi nào:** theo lịch đặt trên app; mặc định đề xuất gửi ngày 5, trả số ngày 8, chốt ngày 12, trình EO ngày 15 (BH004: 6, 10, 14, 15).
- **Ở đâu:** app Bảo hành đổi trả › Báo cáo › Đối chiếu công nợ đối tác.
- **Làm gì:** so tồn 3T với số đối tác báo, tách lệch do xác chờ đối tác nhận và lệch chưa rõ.
- **Tại sao:** bỏ việc tải và chép tay, tránh "khớp giả".
- **Thế nào:** app xuất báo cáo và gửi email theo lịch → import số đối tác → đối soát → trao đổi → chốt số có biên bản → trình EO.

**BRD chi tiết:** https://github.com/ETX87/gui-bao-hanh-linh-kien/blob/master/thiet-ke/doi-chieu-cong-no-doi-tac.html (bản 5; tải về mở bằng trình duyệt)
