**Làn:** đầy đủ — báo cáo mới, đụng công nợ linh kiện với đối tác và kết nối dữ liệu với hệ khác, cần Giám đốc duyệt.

# BRD — Báo cáo tự động đối chiếu công nợ linh kiện đối tác

| | |
|---|---|
| **Hệ thống** | App Bảo hành đổi trả 3T (Worker `suachua`) |
| **Ngày** | 22/12/2026 |
| **Mã việc Mây** | *(chưa có — điền khi khai báo)* |
| **Trạng thái** | Dự thảo, chờ duyệt. Chưa viết mã |
| **Mức tự động** | **100%** việc lập báo cáo: không ai nhập, tải file hay bấm nút hằng kỳ |
| **Tài liệu gốc** | "Đối chiếu công nợ linh kiện đối tác.docx" (quy trình làm tay hiện nay) |

**Yêu cầu nguyên văn (22/12/2026)**

> 1. Luồng quy trình sẽ là đối tác gửi hàng sang 3T nhập kho, 3T nhập kho rồi sẽ xuất cho KTV đi sửa chữa, KTV sửa chữa xong sẽ trả xác về cho admin BH, admin xác nhận và trả xác định kỳ cho đối tác.
> 2. Nhiệm vụ của chức năng này là đối soát xem công nợ thực tế (kéo về từ app tồn kho của giám đốc) có khớp với danh sách đối tác báo không?

> ko cần chứng từ, chỉ cần số, chúng ta sẽ sử dụng số mới nhất theo thời gian định kỳ xuất báo cáo. chứ không cần kéo quá khứ về. khi kéo về sẽ lưu trên máy để tạo báo cáo.

> tôi muốn báo cáo này tự động 100% chỉ kéo dữ liệu từ các bên về

---

## 1. Tóm tắt

- App tự kéo số từ **ba bên**: tồn 3T, xác chưa trả và số đối tác báo. Sau đó tự đối soát, lưu báo cáo và gửi thông báo.
- Hai nguồn đầu **đã sẵn sàng**. Nguồn thứ ba phụ thuộc cách từng đối tác gửi số (mục 4).
- Đối tác nào chưa có số tự về thì báo cáo ghi **"Chưa có số đối tác"**. App không tự điền số thay và không báo "Khớp" giả.

## 2. Phân tích luồng

### 2.1. Vì sao hai bên lệch

| # | Sự kiện | Tồn 3T | Sổ đối tác | Lệch (đối tác − 3T) |
|---|---|---|---|---|
| 1 | Đối tác gửi hàng, 3T chưa nhập kho | chưa đổi | +1 | **+1: hàng đang về** |
| 2 | 3T nhập kho | +1 | đã ghi | 0 |
| 3 | 3T xuất cho KTV giữ | không đổi (sang kho KTV) | không đổi | 0 |
| 4 | KTV thay cho khách, chưa trả xác | không đổi | không đổi | 0 |
| 5 | KTV trả xác, Admin BH xác nhận, Kế toán trừ tồn | −1 | chưa đổi | **+1: xác chưa trả đối tác** |
| 6 | Trả xác cho đối tác, đối tác trừ nợ | không đổi | −1 | 0 |

- Phải cộng tồn **tất cả kho**, gồm kho KTV / CTV / Trạm.
- Xác đang nằm ở 3T là phần lệch hợp lý. App đã có sẵn số này.

### 2.2. Công thức

Theo từng **đối tác × mã hàng**:

```
A = Số đối tác báo 3T đang giữ
B = Tồn 3T mới nhất (tổng mọi kho)
X = Xác chưa trả đối tác, lấy cùng lúc với B

Chênh lệch         = B − A          (số âm = đối tác ghi nhiều hơn)
Lệch chưa rõ       = B + X − A      → bằng 0 là KHỚP
```

| Lệch chưa rõ | App ghi lý do gợi ý |
|---|---|
| = 0 | Khớp; nếu có xác thì ghi "n xác chưa trả đối tác" |
| Âm | Đối tác chưa trừ xác đã trả, thiếu xác, hoặc hàng đang về |
| Dương | 3T đã nhận xác nhưng chưa trừ tồn, hoặc đối tác giao hàng mà chưa ghi |

### 2.3. Đã thử trên số thật

File đối chiếu BH002 tháng 7/2026 (Hình 17 trong tài liệu gốc, số đọc từ ảnh): đối tác 78, 3T 75, lệch 3. Phần lệch đúng bằng số xác đối tác chưa qua lấy, và cân đối đúng ở cả 18 mã.

### 2.4. Lỗi của cách làm cũ

- **Công thức cuối kỳ trong file Word bị ngược** (Đầu + Xuất − Nhập): áp vào số BH002 ra 130, không phải 78. App chỉ dùng **số cuối kỳ**, không tính lại từ nhập / xuất.
- **Lấy số 3T điền vào cột đối tác** khi đối tác không gửi số: hai bên cùng nguồn nên luôn "khớp". App cấm làm việc này.

## 3. Phạm vi

**Trong phạm vi:** tự kéo số ba bên, tự đối soát, tự lưu, tự gửi thông báo, xem và tải Excel.

**Ngoài phạm vi**

- Nhập tay, sửa số trên báo cáo, quy trình xác nhận / chốt / trình duyệt trên app.
- Công nợ tiền, chứng từ, sổ chi tiết, tồn các tháng đã qua.
- Việc xử lý **sau báo cáo**: tìm nguyên nhân lệch, trao đổi với đối tác, trình EO. Người vẫn làm như hiện nay, có báo cáo làm căn cứ.

## 4. Ba nguồn dữ liệu

| Nguồn | Cách lấy | Tình trạng |
|---|---|---|
| **Tồn 3T** | API app 3T Tồn Kho & Công nợ: `/ton-kho` + `/ton-kho-ktv` | **Sẵn sàng.** Đã gọi thử 22/12/2026: BH002 = 17 dòng, 74 cái, khớp báo cáo AMIS |
| **Xác chưa trả** | Dữ liệu trả xác trong chính app này | **Sẵn sàng** |
| **Số đối tác** | Một trong ba kênh ở mục 4.1 | **Phải thống nhất với từng đối tác** |

### 4.1. Kênh lấy số đối tác

| Kênh | Đối tác phải làm | 3T phải làm | Dùng khi |
|---|---|---|---|
| **1. Mail kèm Excel** (đề xuất mặc định) | Gửi file Excel tới một hộp thư cố định, trước ngày chạy báo cáo | Tự quét hộp thư và đọc file. Công ty đã có sẵn cách này ở app Thư ký mua hàng (quét Gmail 5 phút / lần, đọc `.xlsx`, `.xls`, `.csv`) | Hầu hết đối tác |
| **2. Google Sheet chia sẻ** | Cập nhật số trên một Sheet cố định | Tự đọc Sheet theo lịch | Đối tác nhỏ, không gửi mail đều |
| **3. API của đối tác** | Cấp API chỉ đọc | Tự gọi theo lịch | Đối tác có phần mềm riêng (ví dụ BH004) |

- File phải có tối thiểu: **mã hàng, số lượng cuối kỳ, số liệu đến ngày**.
- **Không tự động được:** biên bản scan, ảnh chụp, PDF ảnh, hoặc chỉ gửi danh sách giao hàng mà không có số tồn. Các đối tác này phải chuyển sang một trong ba kênh trên.
- Không dùng máy đăng nhập vào phần mềm của đối tác bằng tài khoản và mật khẩu. Cần thì xin API.

## 5. Luồng chạy tự động

```
[1 Đến lịch] → [2 Kéo số đối tác] → [3 Kéo tồn 3T + xác] → [4 Đối soát] → [5 Lưu báo cáo] → [6 Gửi thông báo]
```

1. **Lịch:** từ ngày 5 đến ngày 8 hằng tháng; BH004 từ ngày 6 đến ngày 10. Chạy 08:00 mỗi ngày trong khung.
2. **Số đối tác:** lấy bản mới nhất nhận được từ sau kỳ trước. Chưa có thì hôm sau kiểm lại.
3. **Có số đối tác** → kéo ngay tồn 3T mới nhất và danh sách xác, để hai số gần ngày nhau nhất.
4. **Đối soát** từng mã theo mục 2.2.
5. **Lưu** toàn bộ số đã kéo cùng báo cáo. Có số mới về sau, báo cáo cũ không đổi.
6. **Thông báo** cho Kế toán, Admin BH và người xem: số mã khớp, số mã lệch, link mở báo cáo.

- Đối tác gửi lại số trong khung → app lập **bản mới**, giữ bản cũ.
- Hết khung mà vẫn chưa có số → báo cáo khoá ở trạng thái "Chưa có số đối tác", vẫn hiện tồn 3T và xác.

| Trạng thái báo cáo | Nghĩa |
|---|---|
| **Khớp** | Mọi mã có lệch chưa rõ = 0 |
| **Có lệch** | Ít nhất một mã lệch chưa rõ khác 0 |
| **Chưa có số đối tác** | Chưa nhận được số |
| **Lỗi dữ liệu** | File không đọc được, thiếu cột, mã lạ, hoặc API lỗi. Ghi rõ lỗi gì |

## 6. Quy tắc

| Mã | Quy tắc |
|---|---|
| BR-01 | Mỗi kỳ không cần thao tác của người. Người chỉ xem. |
| BR-02 | Hàng thuộc đối tác theo phần đầu mã hàng (`BH002-034` → `BH002`). Mã đuôi `-C` để thành dòng riêng. |
| BR-03 | Không ai sửa được số trên báo cáo. Sai thì sửa ở nguồn, lần chạy sau tự đúng. |
| BR-04 | Không bao giờ lấy số 3T điền thay số đối tác. |
| BR-05 | Lệch bù trừ giữa các mã vẫn là lệch. Mã chỉ có ở một bên vẫn hiện, bên kia tính 0. |
| BR-06 | Tồn 3T và số đối tác khác ngày → hiện hai ngày và cảnh báo, vẫn lập báo cáo. |
| BR-07 | Xác chưa trả = chờ gom, trong thùng nháp, chờ Kế toán duyệt. Kế toán duyệt thùng = đã trả. Tiêu huỷ, thất lạc, lưu kho hiện riêng, không tính vào X. |
| BR-08 | File đối tác có mã không nhận ra → báo cáo ở trạng thái "Lỗi dữ liệu", liệt kê mã. Không tự đoán, không bỏ qua. |
| BR-09 | Chỉ nhận mail từ địa chỉ đã khai báo cho đúng đối tác. |
| BR-10 | Kéo dở dang hoặc dữ liệu đổi giữa chừng → bỏ lần kéo, làm lại từ đầu. |

## 7. Chức năng

| Mã | Chức năng |
|---|---|
| FR-01 | Kéo tồn 3T: gọi `/tinh-trang`, rồi hai đường dẫn tồn, cộng `cuoiKy` theo mã. Khoảng 10 lượt gọi, nhiều đối tác cùng ngày dùng chung một lần. |
| FR-02 | Lấy danh sách xác chưa trả theo đối tác và mã hàng. |
| FR-03 | Nhận số đối tác qua ba kênh ở mục 4.1. |
| FR-04 | Đối soát, tự ghi lý do gợi ý, xếp trạng thái. |
| FR-05 | Lưu báo cáo kèm số gốc của ba bên, từng kho và từng xác. |
| FR-06 | Gửi thông báo khi có báo cáo, khi lỗi dữ liệu và khi đến ngày cuối khung mà chưa có số đối tác. |
| FR-07 | Lỗi mạng hoặc API thì tự chạy lại; vẫn lỗi thì báo Admin hệ thống. |
| FR-08 | Tải Excel theo mẫu đối chiếu hiện dùng, 2 sheet TỔNG HỢP và Theo dõi xác. |

## 8. Màn hình

**Menu:** Báo cáo › **Đối chiếu công nợ đối tác**. Chỉ xem.

1. **Danh sách báo cáo:** Kỳ, Đối tác, Trạng thái, Số đối tác (đến ngày), Tồn 3T (đến ngày), Chênh lệch, Xác chưa trả, Lệch chưa rõ.
2. **Chi tiết:** luồng ngang 6 bước với giờ chạy; bảng từng mã, mặc định lọc mã còn lệch; bấm vào số để xem từng kho hoặc từng xác; nút Tải Excel.

Bảng lọc và sắp xếp kiểu Excel, theo chuẩn giao diện hiện tại; xem được trên điện thoại.

**Ai xem:** Kế toán, Admin BH, Trả xác (đối tác được gán), View, Admin hệ thống. KTV, Kho và đối tác không thấy.

## 9. Cài đặt một lần

Làm một lần khi thêm đối tác, không lặp lại hằng kỳ. Admin hệ thống khai:

- Mã AMIS của đối tác, lịch chạy, người nhận thông báo.
- Kênh lấy số, địa chỉ gửi, cột nào là mã hàng / số lượng / ngày.
- Bảng nối mã riêng của đối tác với mã 3T, nếu họ không dùng mã `BH…`.
- Danh sách xác cũ chưa trả, vì app coi xác của đơn trước 01/11/2026 là đã xử lý ngoài hệ thống.

Phải làm lại phần liên quan khi đối tác **đổi mẫu file** hoặc **có mã hàng mới** chưa nối.

## 10. Phi chức năng

- Khoá API chỉ nằm trong kho bí mật của Worker.
- Giờ Việt Nam. Số lượng lẻ làm tròn 2 chữ số khi so.
- Lưu nhật ký từng lần chạy: giờ, nguồn, phiên bản, kết quả, lỗi.

## 11. Nghiệm thu

1. Để hệ thống tự chạy trọn một kỳ: có báo cáo và thông báo mà **không ai thao tác**.
2. Nạp số thử BH002 tháng 7/2026: đối tác 78, 3T 75, chênh lệch −3; có đủ 3 xác thì trạng thái Khớp.
3. Bỏ 1 xác → đúng mã đó lệch −1, trạng thái Có lệch.
4. Hai mã lệch ngược nhau, tổng bằng 0 → vẫn là Có lệch.
5. Không có số đối tác → "Chưa có số đối tác", không báo Khớp.
6. File thiếu cột hoặc có mã lạ → "Lỗi dữ liệu", nêu đúng cột hoặc mã.
7. Có tồn mới sau khi lập → báo cáo cũ không đổi.
8. Đối tác gửi lại file → có bản mới, bản cũ còn nguyên.
9. Mail từ địa chỉ lạ → bị bỏ qua, có ghi nhật ký.
10. Chạy song song với cách làm tay 1 kỳ, 2 đối tác: số giống nhau hoặc giải thích được chỗ khác.

## 12. Giai đoạn

| Giai đoạn | Nội dung | Cần có |
|---|---|---|
| **1** | Tự kéo tồn 3T và xác, lập báo cáo, lưu, thông báo, Excel. Số đối tác qua **mail kèm Excel** | Hộp thư nhận, 1–2 đối tác đồng ý gửi file |
| **2** | Thêm kênh Google Sheet và API đối tác; chuyển các đối tác còn lại sang | Đối tác phối hợp |

## 13. Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| Đối tác không gửi, gửi muộn hoặc gửi bản scan | Báo "Chưa có số đối tác", nhắc trước khi hết khung. Cần Kinh doanh thống nhất cách gửi với đối tác |
| Đối tác đổi mẫu file | Báo lỗi rõ cột nào, sửa cài đặt một lần |
| Kế toán chưa nạp tồn mới | Báo cáo ghi "tồn đến ngày…"; cũ quá 3 ngày thì cảnh báo |
| Thùng xác đã duyệt nhưng đối tác chưa lấy | Hiện thành lệch **âm** |

## 14. Câu hỏi mở

| # | Câu hỏi | Ai trả lời | Đề xuất |
|---|---|---|---|
| 1 | Đối tác nào làm trước, đang gửi số bằng cách nào? | Kế toán, Kinh doanh | BH002 và BH004 |
| 2 | Hộp thư nào nhận file đối tác? | Giám đốc / IT | Một hộp thư riêng của công ty |
| 3 | BH004 có cấp API, hoặc tự gửi file hằng tháng không? | Kinh doanh hỏi đối tác | Xin API; không có thì mail Excel |
| 4 | Kế toán duyệt thùng là coi như đã trả xác, đúng không? | Admin BH, Kế toán | Đúng, để không phải ghi thêm ngày nhận |

## 15. Tóm tắt 5W1H

| | |
|---|---|
| **Who · Ai** | Hệ thống tự làm. Kế toán, Admin BH, View nhận kết quả |
| **When · Khi nào** | 08:00 các ngày 5–8 hằng tháng (BH004: ngày 6–10) |
| **Where · Ở đâu** | App Bảo hành đổi trả › Báo cáo › Đối chiếu công nợ đối tác |
| **What · Làm gì** | So tồn 3T với số đối tác báo theo từng mã, tách lệch do xác chưa trả và lệch chưa rõ |
| **Why · Tại sao** | Bỏ hoàn toàn việc tải, chép tay; không còn "khớp giả" |
| **How · Làm thế nào** | Tự kéo số ba bên → đối soát → lưu → gửi thông báo |
