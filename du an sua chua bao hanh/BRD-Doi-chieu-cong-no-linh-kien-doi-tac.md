**Làn:** đầy đủ — báo cáo mới, đụng công nợ linh kiện với đối tác và kết nối dữ liệu với hệ khác, cần Giám đốc duyệt.

# BRD — Báo cáo tự động đối chiếu công nợ linh kiện đối tác

| | |
|---|---|
| **Hệ thống** | App Bảo hành đổi trả 3T (Worker `suachua`) |
| **Ngày** | 22/12/2026 |
| **Mã việc Mây** | *(chưa có — điền khi khai báo)* |
| **Trạng thái** | Dự thảo, chờ duyệt. Chưa viết mã |
| **Mức tự động** | Giai đoạn 1: tự động hết, **trừ một việc** là nhân viên import file số đối tác. Giai đoạn 2: **100%**, kéo số đối tác qua API |
| **Tài liệu gốc** | "Đối chiếu công nợ linh kiện đối tác.docx" (quy trình làm tay hiện nay) |

**Yêu cầu nguyên văn (22/12/2026)**

> 1. Luồng quy trình sẽ là đối tác gửi hàng sang 3T nhập kho, 3T nhập kho rồi sẽ xuất cho KTV đi sửa chữa, KTV sửa chữa xong sẽ trả xác về cho admin BH, admin xác nhận và trả xác định kỳ cho đối tác.
> 2. Nhiệm vụ của chức năng này là đối soát xem công nợ thực tế (kéo về từ app tồn kho của giám đốc) có khớp với danh sách đối tác báo không?

> ko cần chứng từ, chỉ cần số, chúng ta sẽ sử dụng số mới nhất theo thời gian định kỳ xuất báo cáo. chứ không cần kéo quá khứ về. khi kéo về sẽ lưu trên máy để tạo báo cáo.

> tôi muốn báo cáo này tự động 100% chỉ kéo dữ liệu từ các bên về

> phần đối tác này ban đầu sẽ để cho nhân viên import, nhưng sau này sẽ sẵn sàng để kéo api tự động về

---

## 1. Tóm tắt

- Báo cáo so **ba số** theo từng mã hàng: tồn 3T, xác chưa trả và số đối tác báo.
- Tồn 3T và xác chưa trả: app **tự lấy**, đã sẵn sàng.
- Số đối tác: **giai đoạn 1 nhân viên import file Excel**. **Giai đoạn 2 app tự kéo qua API** của đối tác.
- Cả hai cách đưa số vào **cùng một chỗ, cùng một dạng**. Chuyển đối tác từ import sang API chỉ là đổi cài đặt, không phải làm lại phần đối soát.
- Đối tác chưa có số thì ghi **"Chưa có số đối tác"**. App không điền số thay và không báo "Khớp" giả.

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

**Trong phạm vi:** tự lấy tồn 3T và xác, import số đối tác, sẵn cổng để kéo API đối tác, tự đối soát, tự lưu, tự gửi thông báo, xem và tải Excel.

**Ngoài phạm vi**

- Gõ hoặc sửa số trực tiếp trên báo cáo, quy trình xác nhận / chốt / trình duyệt trên app.
- Công nợ tiền, chứng từ, sổ chi tiết, tồn các tháng đã qua.
- Việc xử lý **sau báo cáo**: tìm nguyên nhân lệch, trao đổi với đối tác, trình EO. Người vẫn làm như hiện nay, có báo cáo làm căn cứ.

## 4. Ba nguồn dữ liệu

| Nguồn | Cách lấy | Tình trạng |
|---|---|---|
| **Tồn 3T** | API app 3T Tồn Kho & Công nợ: `/ton-kho` + `/ton-kho-ktv` | **Sẵn sàng.** Đã gọi thử 22/12/2026: BH002 = 17 dòng, 74 cái, khớp báo cáo AMIS |
| **Xác chưa trả** | Dữ liệu trả xác trong chính app này | **Sẵn sàng** |
| **Số đối tác** | Giai đoạn 1: nhân viên import Excel. Giai đoạn 2: kéo API | Import làm được ngay; API chờ đối tác cấp |

### 4.1. Giai đoạn 1 — nhân viên import

1. Vào báo cáo, chọn đối tác, bấm **Import số đối tác**.
2. Chọn file Excel đối tác gửi, hoặc file mẫu tải từ app. Đối tác gửi bản scan thì nhân viên điền vào file mẫu.
3. App đọc cột **mã hàng, số lượng cuối kỳ**; nhân viên chọn **ngày số liệu**. Cách chọn cột được nhớ cho lần sau.
4. App hiện bản xem trước: số dòng, tổng số lượng, các dòng lỗi.
5. Bấm **Xác nhận**. App tự làm hết phần còn lại.

Dòng lỗi gồm mã không nhận ra, trùng mã, số lượng trống hoặc âm. Còn dòng lỗi thì **chưa cho xác nhận**; nhân viên sửa file hoặc nối mã rồi import lại.

### 4.2. Giai đoạn 2 — kéo API đối tác

- Mỗi đối tác có cài đặt **cách lấy số**: Import hoặc API. Chuyển từng đối tác một, không cần chờ tất cả.
- Đến lịch, app tự gọi API, kiểm tra cùng quy tắc như import, rồi lập báo cáo.
- API lỗi thì nhân viên vẫn import được để không trễ kỳ.

API đối tác cần trả tối thiểu:

| Trường | Ý nghĩa | Mức cần |
|---|---|---|
| `ma_hang` | Mã 3T (`BH002-034`) hoặc mã riêng của đối tác | Bắt buộc |
| `so_luong` | Số linh kiện đối tác ghi nhận 3T đang giữ | Bắt buộc |
| `den_ngay` | Số liệu tính đến ngày nào | Bắt buộc |
| `ten_hang`, `dvt` | Tên hàng, đơn vị tính | Nên có |

Chỉ đọc, qua HTTPS, có khoá riêng. Đối tác có API dạng khác thì viết phần chuyển đổi riêng cho họ. Không dùng máy đăng nhập vào phần mềm của đối tác bằng mật khẩu.

### 4.3. Dạng số chung

Import và API đều lưu cùng một dạng: đối tác, mã hàng, số lượng, đến ngày, **nguồn** (import / API), người hoặc hệ thống đưa vào, giờ nhận, file gốc hoặc nội dung gốc. Phần đối soát chỉ đọc dạng này nên không cần biết số đến từ đâu.

## 5. Luồng chạy

```
[1 Đến lịch] → [2 Có số đối tác] → [3 Lấy tồn 3T + xác] → [4 Đối soát] → [5 Lưu báo cáo] → [6 Gửi thông báo]
```

| Bước | Giai đoạn 1 | Giai đoạn 2 |
|---|---|---|
| 1. Đến lịch: ngày 5–8 hằng tháng (BH004: ngày 6–10) | Tự nhắc nhân viên import | Tự chạy |
| 2. Có số đối tác | **Nhân viên import** | Tự kéo API |
| 3. Lấy tồn 3T mới nhất và xác, cùng một lúc | Tự động | Tự động |
| 4. Đối soát từng mã theo mục 2.2 | Tự động | Tự động |
| 5. Lưu báo cáo kèm toàn bộ số gốc | Tự động | Tự động |
| 6. Báo Kế toán, Admin BH, người xem | Tự động | Tự động |

- Import xong là có báo cáo ngay, không phải chờ lịch. Import được cả ngoài khung ngày.
- Import hoặc kéo lại trong cùng kỳ → app lập **bản mới**, giữ bản cũ.
- Hết khung mà chưa có số → ghi "Chưa có số đối tác", vẫn hiện tồn 3T và xác. Import muộn thì báo cáo tự cập nhật.

| Trạng thái báo cáo | Nghĩa |
|---|---|
| **Khớp** | Mọi mã có lệch chưa rõ = 0 |
| **Có lệch** | Ít nhất một mã lệch chưa rõ khác 0 |
| **Chưa có số đối tác** | Chưa nhận được số |
| **Lỗi dữ liệu** | API tồn hoặc API đối tác lỗi, hoặc trả mã lạ. Ghi rõ lỗi gì |

## 6. Quy tắc

| Mã | Quy tắc |
|---|---|
| BR-01 | Việc tay duy nhất ở giai đoạn 1 là import số đối tác. Đối tác đã chuyển sang API thì không còn việc tay. |
| BR-02 | Hàng thuộc đối tác theo phần đầu mã hàng (`BH002-034` → `BH002`). Mã đuôi `-C` để thành dòng riêng. |
| BR-03 | Không ai sửa được số trên báo cáo. Sai số đối tác thì import lại; sai tồn thì sửa ở AMIS rồi chạy lại. |
| BR-04 | Không bao giờ lấy số 3T điền thay số đối tác. |
| BR-05 | Lệch bù trừ giữa các mã vẫn là lệch. Mã chỉ có ở một bên vẫn hiện, bên kia tính 0. |
| BR-06 | Tồn 3T và số đối tác khác ngày → hiện hai ngày và cảnh báo, vẫn lập báo cáo. |
| BR-07 | Xác chưa trả = chờ gom, trong thùng nháp, chờ Kế toán duyệt. Kế toán duyệt thùng = đã trả. Tiêu huỷ, thất lạc, lưu kho hiện riêng, không tính vào X. |
| BR-08 | Mã không nhận ra: import thì chặn xác nhận, API thì báo "Lỗi dữ liệu". Luôn liệt kê mã, không tự đoán, không bỏ qua. |
| BR-09 | Import nhầm đối tác bị chặn: file có mã của đối tác khác (`BH004-…` khi đang chọn BH002) thì báo lỗi. |
| BR-10 | Kéo dở dang hoặc dữ liệu đổi giữa chừng → bỏ lần kéo, làm lại từ đầu. |

## 7. Chức năng

| Mã | Chức năng |
|---|---|
| FR-01 | Kéo tồn 3T: gọi `/tinh-trang`, rồi hai đường dẫn tồn, cộng `cuoiKy` theo mã. Khoảng 10 lượt gọi, nhiều đối tác cùng ngày dùng chung một lần. |
| FR-02 | Lấy danh sách xác chưa trả theo đối tác và mã hàng. |
| FR-03 | Import số đối tác: file mẫu, chọn và nhớ cột, xem trước, chặn lỗi, lưu file gốc. |
| FR-03b | Cổng kéo API đối tác: cài đặt theo từng đối tác, dùng chung kiểm tra và dạng số với import. |
| FR-04 | Đối soát, tự ghi lý do gợi ý, xếp trạng thái. |
| FR-05 | Lưu báo cáo kèm số gốc của ba bên, từng kho và từng xác. |
| FR-06 | Gửi thông báo khi có báo cáo, khi lỗi dữ liệu; nhắc import từ ngày đầu khung cho tới khi có số. |
| FR-07 | Lỗi mạng hoặc API thì tự chạy lại; vẫn lỗi thì báo Admin hệ thống. |
| FR-08 | Tải Excel theo mẫu đối chiếu hiện dùng, 2 sheet TỔNG HỢP và Theo dõi xác. |

## 8. Màn hình

**Menu:** Báo cáo › **Đối chiếu công nợ đối tác**.

1. **Danh sách báo cáo:** nút **Import số đối tác**; các cột Kỳ, Đối tác, Trạng thái, Nguồn số đối tác (import / API), Số đối tác (đến ngày), Tồn 3T (đến ngày), Chênh lệch, Xác chưa trả, Lệch chưa rõ.
2. **Chi tiết:** luồng ngang 6 bước với giờ chạy; bảng từng mã, mặc định lọc mã còn lệch; bấm vào số để xem từng kho hoặc từng xác; nút Tải Excel.

Bảng lọc và sắp xếp kiểu Excel, theo chuẩn giao diện hiện tại; xem được trên điện thoại.

**Ai import:** Kế toán, Admin hệ thống.

**Ai xem:** Kế toán, Admin BH, Trả xác (đối tác được gán), View, Admin hệ thống. KTV, Kho và đối tác không thấy.

## 9. Cài đặt một lần

Làm một lần khi thêm đối tác, không lặp lại hằng kỳ. Admin hệ thống khai:

- Mã AMIS của đối tác, lịch chạy, người nhận thông báo.
- Cách lấy số: Import hoặc API. Với API thì khai địa chỉ; khoá cất trong kho bí mật.
- Bảng nối mã riêng của đối tác với mã 3T, nếu họ không dùng mã `BH…`.
- Danh sách xác cũ chưa trả, vì app coi xác của đơn trước 01/11/2026 là đã xử lý ngoài hệ thống.

Phải làm lại phần liên quan khi đối tác **đổi mẫu file**, **đổi API** hoặc **có mã hàng mới** chưa nối.

## 10. Phi chức năng

- Khoá API chỉ nằm trong kho bí mật của Worker.
- Giờ Việt Nam. Số lượng lẻ làm tròn 2 chữ số khi so.
- Lưu nhật ký từng lần chạy: giờ, nguồn, phiên bản, kết quả, lỗi.

## 11. Nghiệm thu

1. Nhân viên import một file → app tự ra báo cáo và thông báo, **không cần thao tác nào khác**.
2. Nạp số thử BH002 tháng 7/2026: đối tác 78, 3T 75, chênh lệch −3; có đủ 3 xác thì trạng thái Khớp.
3. Bỏ 1 xác → đúng mã đó lệch −1, trạng thái Có lệch.
4. Hai mã lệch ngược nhau, tổng bằng 0 → vẫn là Có lệch.
5. Không có số đối tác → "Chưa có số đối tác", không báo Khớp.
6. File thiếu cột, có mã lạ hoặc mã của đối tác khác → không cho xác nhận, nêu đúng cột hoặc mã.
7. Có tồn mới sau khi lập → báo cáo cũ không đổi.
8. Import lại trong kỳ → có bản mới, bản cũ còn nguyên.
9. Chuyển một đối tác sang API giả lập với cùng số liệu → báo cáo **giống hệt** bản import, không ai thao tác.
10. Chạy song song với cách làm tay 1 kỳ, 2 đối tác: số giống nhau hoặc giải thích được chỗ khác.

## 12. Giai đoạn

| Giai đoạn | Nội dung | Cần có |
|---|---|---|
| **1. Import** | Tự lấy tồn 3T và xác, import số đối tác, đối soát, lưu, thông báo, Excel. Làm sẵn dạng số chung và cài đặt cách lấy số | File số của 1–2 đối tác để chạy thử. Không phụ thuộc bên ngoài |
| **2. API đối tác** | Nối API từng đối tác, chạy theo lịch, tự động 100% | Đối tác cấp API |

## 13. Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| Đối tác gửi muộn hoặc nhân viên quên import | Nhắc hằng ngày trong khung; báo cáo ghi "Chưa có số đối tác" |
| Đối tác chỉ gửi bản scan | Nhân viên điền vào file mẫu rồi import; lưu kèm file gốc |
| Nhân viên nhập sai số | Xem trước tổng số, lưu file gốc và người import để tra lại |
| Đối tác đổi mẫu file | Chọn lại cột lúc import, app nhớ cho lần sau |
| Kế toán chưa nạp tồn mới | Báo cáo ghi "tồn đến ngày…"; cũ quá 3 ngày thì cảnh báo |
| Thùng xác đã duyệt nhưng đối tác chưa lấy | Hiện thành lệch **âm** |

## 14. Câu hỏi mở

| # | Câu hỏi | Ai trả lời | Đề xuất |
|---|---|---|---|
| 1 | Đối tác nào làm trước? | Kế toán | BH002 và BH004 |
| 2 | Ai import: chỉ Kế toán, hay cả Admin BH? | Chủ hệ thống | Chỉ Kế toán |
| 3 | Đối tác nào cấp được API, khi nào? | Kinh doanh hỏi đối tác | Hỏi BH004 trước vì họ có phần mềm riêng |
| 4 | Kế toán duyệt thùng là coi như đã trả xác, đúng không? | Admin BH, Kế toán | Đúng, để không phải ghi thêm ngày nhận |

## 15. Tóm tắt 5W1H

| | |
|---|---|
| **Who · Ai** | Kế toán import số đối tác (giai đoạn 1). Còn lại hệ thống tự làm. Admin BH, View xem kết quả |
| **When · Khi nào** | Ngày 5–8 hằng tháng (BH004: ngày 6–10) |
| **Where · Ở đâu** | App Bảo hành đổi trả › Báo cáo › Đối chiếu công nợ đối tác |
| **What · Làm gì** | So tồn 3T với số đối tác báo theo từng mã, tách lệch do xác chưa trả và lệch chưa rõ |
| **Why · Tại sao** | Bỏ việc tải AMIS và chép tay; không còn "khớp giả" |
| **How · Làm thế nào** | Import file đối tác (sau này là API) → app tự lấy tồn 3T và xác → đối soát → lưu → thông báo |
