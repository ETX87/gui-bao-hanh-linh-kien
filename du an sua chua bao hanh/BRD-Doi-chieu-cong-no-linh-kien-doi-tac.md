**Làn:** đầy đủ — tính năng mới, đụng công nợ linh kiện với đối tác và kết nối dữ liệu với app khác, cần Giám đốc duyệt.

# BRD — Đối chiếu công nợ linh kiện đối tác

| | |
|---|---|
| **Hệ thống** | App Bảo hành đổi trả 3T (Worker `suachua`) |
| **Lấy dữ liệu từ** | App 3T Tồn Kho & Công nợ của Giám đốc, qua API (đã được cấp và gọi thử 22/12/2026) |
| **Người đề xuất** | Chủ hệ thống app Bảo hành đổi trả 3T |
| **Ngày** | 22/12/2026 |
| **Mã việc Mây** | *(chưa có — điền khi khai báo)* |
| **Trạng thái** | Dự thảo, chờ duyệt. Chưa viết mã |
| **Tài liệu gốc** | "Đối chiếu công nợ linh kiện đối tác.docx" (quy trình làm tay hiện nay, 7 bước, 17 hình) |

**Yêu cầu nguyên văn**

> Xây dựng tính năng đối chiếu công nợ đối tác "Đối chiếu công nợ linh kiện đối tác"
> 1. Luồng quy trình sẽ là đối tác gửi hàng sang 3T nhập kho, 3T nhập kho rồi sẽ xuất cho KTV đi sửa chữa, KTV sửa chữa xong sẽ trả xác về cho admin BH, admin xác nhận và trả xác định kỳ cho đối tác.
> 2. Nhiệm vụ của chức năng này là đối soát xem công nợ thực tế (kéo về từ app tồn kho của giám đốc) có khớp với danh sách đối tác báo không?
> 3. Về logic là như vậy, đây là file mô tả luồng hoạt động cũ (việc tải từ amis hiện tại đã đẩy lên app kho của giám đốc rồi, chúng tả chỉ cần kéo API về là được)

---

## 1. Tóm tắt

- **Bài toán:** mỗi tháng Kế toán phải trả lời, với từng đối tác và từng mã linh kiện, số linh kiện 3T đang giữ có khớp số đối tác ghi nhận không. Nếu lệch thì lệch vì ca nào.
- **Nguyên nhân lệch bình thường:** 3T trừ tồn khi **nhận xác từ KTV**, còn đối tác chỉ trừ nợ khi **nhận xác từ 3T**. Xác đang nằm ở 3T là phần lệch hợp lý.
- **Cách làm:** app kéo số 3T qua API, nhập số đối tác từ file, lấy danh sách xác chưa trả đã có sẵn trong app, rồi tự tách phần lệch hợp lý và phần lệch thật.
- **Kết quả:** Kế toán chỉ xử lý các mã **còn lệch sau khi đã tính xác**, có sẵn danh sách ca để kiểm.

## 2. Phân tích luồng

### 2.1. Một linh kiện đi qua hai sổ

| # | Sự kiện | Sổ 3T (tồn AMIS) | Sổ đối tác (3T còn nợ) | Lệch (đối tác − 3T) |
|---|---|---|---|---|
| 1 | Đối tác gửi hàng, chưa tới 3T hoặc 3T chưa nhập kho | chưa đổi | +1 | **+1: hàng đang về** |
| 2 | 3T nhập kho | +1 | đã ghi | 0 |
| 3 | 3T xuất cho KTV giữ | không đổi (chuyển từ kho công ty sang kho KTV) | không đổi | 0 |
| 4 | KTV thay cho khách, **chưa trả xác** | không đổi (vẫn ở kho KTV) | không đổi | 0 |
| 5 | KTV trả xác, Admin BH xác nhận, Kế toán trừ tồn (TK đối ứng 1542) | −1 | chưa đổi | **+1: xác chưa trả đối tác** |
| 6 | Xác vào thùng trả xác, Kế toán duyệt thùng | không đổi | chưa đổi | +1 |
| 7 | **Đối tác nhận xác** và trừ nợ | không đổi | −1 | 0 |

Hệ quả:

- Phải cộng tồn của **tất cả kho**, gồm cả kho KTV / CTV / Trạm. Chỉ lấy kho công ty là thiếu.
- Linh kiện KTV đã dùng mà chưa trả xác **không tạo ra lệch**, nên phép đối chiếu này không phát hiện được. Muốn kiểm phải dùng báo cáo tồn trên tay KTV.
- Lệch hợp lý chỉ có hai loại: hàng đang về (bước 1) và xác chưa trả (bước 5–6).

### 2.2. Công thức đối soát

Tính theo từng **đối tác × mã hàng**, tại **một ngày chốt**:

```
A = Cuối kỳ đối tác báo
B = Cuối kỳ 3T (tổng mọi kho)
X = Xác 3T đã trừ tồn nhưng đối tác chưa nhận
V = Hàng đối tác đã xuất nhưng 3T chưa nhập kho

Chênh lệch         = B − A              (giữ dấu như file mẫu: số âm = đối tác ghi nhiều hơn)
Lệch chưa rõ lý do = B + X + V − A      → bằng 0 là KHỚP
```

Cân đối theo kỳ, dùng để kiểm tra chéo số X:

```
X cuối kỳ = X đầu kỳ + 3T trừ tồn trong kỳ (TK 1542) − Xác đối tác nhận trong kỳ
```

### 2.3. Thử công thức trên số liệu thật

Nguồn: file đối chiếu đối tác BH002 tháng 7/2026 (Hình 17), 18 mã hàng, số đọc từ ảnh.

| | Đầu kỳ | Giảm trong kỳ | Cuối kỳ |
|---|---|---|---|
| Đối tác | 104 | 26 (xác đã nhận) | **78** |
| 3T | 83 | 8 (đã trừ tồn) | **75** |
| Phần lệch | 21 | | **3** |

- 21 + 8 − 26 = **3**, đúng bằng 78 − 75. Cân đối này đúng ở **cả 18 mã**.
- 3 cái lệch nằm ở BH002-034 (2) và BH002-044 (1). Kế toán đã giải trình tay là "Linh kiện xác đối tác chưa qua kho lấy".
- Vậy nếu có danh sách xác, app tự ra được phần giải trình này.

## 3. Quy trình cũ và điểm phải sửa

### 3.1. Từng bước cũ chuyển thành gì

| Bước cũ | Đang làm tay | Sau khi có tính năng |
|---|---|---|
| 1–2. Tải tồn kho AMIS, lọc mã đối tác, xuất Excel | Mỗi đối tác 1 lần | Tự kéo qua API, tự chia theo mã đối tác |
| 3. Lấy số đối tác (biên bản hoặc mail) | Hỏi người, tìm mail | Tải file lên kỳ, app đọc cột; biên bản scan thì nhập tay và đính kèm |
| 4. Ghép 2 nguồn vào file mẫu | Chép từng mã | Tự ghép theo mã hàng |
| 5. Tải sổ chi tiết TK 1542, điền "Theo dõi xác" | Chép từng mã ca | Tự nối với xác trong app; nguồn là API nếu được bổ sung, chưa có thì tải file (mục 11.3) |
| 6. Kết luận, mail hỏi số xác chưa trả | Mail qua lại | Danh sách có sẵn; người phụ trách xác xác nhận trên app |
| 7. Mail đối tác, điền số chốt | Chụp ảnh file, gửi mail | App xuất Excel và nội dung mail; ghi số chốt kèm bằng chứng |

### 3.2. Điểm mâu thuẫn trong tài liệu cũ — cần chốt

| # | Vấn đề | Vì sao quan trọng | Đề xuất |
|---|---|---|---|
| M1 | File Word ghi cuối kỳ đối tác = Đầu + **Xuất − Nhập**. File thật của BH002 lại tính Đầu + Nhập − **Xuất** (104 − 26 = 78) | Áp công thức file Word vào số thật sẽ ra 130 thay vì 78 | Bỏ chữ Nhập / Xuất ở phía đối tác. Dùng **"Hàng mới giao 3T" (+)** và **"Xác đã nhận" (−)**. Mỗi đối tác khai 1 lần cột nào là tăng, cột nào là giảm |
| M2 | Khi đối tác không gửi tồn, cách cũ lấy **đầu kỳ và phần trừ của chính 3T** điền vào cột đối tác | Hai bên cùng một nguồn nên gần như luôn "khớp". Đây không phải đối chiếu | Vẫn cho dựng tạm, nhưng gắn nhãn **"Số tạm từ 3T"**. Kỳ đó chỉ là "Chờ đối tác xác nhận", không được kết luận Khớp |
| M3 | Tồn chốt cuối tháng, nhưng cột xác lại ghi "đến ngày **20** tháng N"; file BH002 tháng 7 ghi "đến 10.08" | Khác ngày chốt là tự sinh lệch | Mỗi kỳ có **một ngày chốt** áp cho cả ba nguồn, mặc định ngày cuối tháng |
| M4 | App đang coi xác "đã trả" khi **Kế toán duyệt thùng**, chưa ghi ngày đối tác thật sự nhận | Xác duyệt rồi nhưng đối tác chưa lấy sẽ bị tính nhầm là đã trả | Thêm **"Ngày đối tác nhận"** và biên bản ký vào thùng trả xác |

## 4. Mục tiêu và phạm vi

**Mục tiêu**

- Kế toán không phải tải AMIS và chép tay vào file mẫu.
- Mọi số lệch đều có lý do kèm mã ca, hoặc được đánh dấu "chưa rõ".
- Có lịch sử từng kỳ: số hai bên, giải trình, số chốt, bằng chứng đối tác xác nhận.

**Trong phạm vi**

- Đối chiếu **số lượng** linh kiện ký gửi theo tháng, từng đối tác, từng mã hàng.
- Kéo tồn kho và phiếu nhập từ app kho của Giám đốc; chứng từ trừ tồn qua API bổ sung hoặc file Excel.
- Nhập số đối tác, tự giải trình bằng xác, xuất file, theo dõi xác nhận, chốt kỳ.
- Bổ sung ngày đối tác nhận xác ở thùng trả xác.

**Ngoài phạm vi**

- Công nợ **tiền** (phần đối tác mua hàng ở app Đặt linh kiện là việc khác).
- Ghi ngược hoặc sửa số trong AMIS và app kho của Giám đốc.
- Tự gửi mail, tự lấy dữ liệu từ app của đối tác (ví dụ BH004). Giai đoạn đầu dùng file tải lên.
- Đổi luồng gom và duyệt thùng trả xác đang chạy.

## 5. Vai trò

| Vai trò | Được làm |
|---|---|
| **Kế toán** (`la_ke_toan`) | Mở kỳ, kéo số 3T, nhập số đối tác, giải trình, xuất file, ghi số chốt, chốt kỳ |
| **Admin BH / Trả xác** | Xác nhận xác chưa trả của đối tác được gán; ghi ngày đối tác nhận xác |
| **View** | Chỉ xem và tải file |
| **Admin hệ thống** | Mọi quyền trên; khai báo mã đối tác, kết nối API; mở lại kỳ đã chốt |
| KTV, Kho, NV sửa chữa, Giám sát | Không thấy màn này |
| Đối tác | Không đăng nhập; nhận file và phản hồi qua mail như hiện nay |

## 6. Luồng quy trình mới

```
[1 Mở kỳ] → [2 Đủ số liệu] → [3 Đối soát] → [4 Xác nhận xác] → [5 Đối tác xác nhận] → [6 Duyệt EO] → [7 Đã chốt]
```

| Trạng thái | Ai xử lý | Điều kiện sang bước sau |
|---|---|---|
| 1. Mở kỳ | Hệ thống tự tạo ngày 1 hằng tháng cho đối tác đang bật; Kế toán tạo tay được | Có ngày chốt |
| 2. Đủ số liệu | Kế toán | Có số 3T đúng ngày chốt **và** có số đối tác |
| 3. Đối soát | Hệ thống tính, Kế toán xem | Mã nào "chưa rõ" thì phải có giải trình |
| 4. Xác nhận xác | Admin BH / Trả xác | Xác nhận từng xác: còn ở kho / đối tác đã lấy / không thấy. **Bỏ qua** bước này nếu không có xác chưa trả |
| 5. Đối tác xác nhận | Kế toán gửi mail, ghi phản hồi | Có số chốt từng mã và bằng chứng (ảnh hoặc file mail) |
| 6. Duyệt EO | Kế toán trình EO như hiện nay | Có mã EO |
| 7. Đã chốt | Kế toán | Khoá số liệu |

- Đối tác phản hồi số khác → quay về bước 3, lưu cả hai lần.
- **Hạn làm:** ngày 5–8 hằng tháng; riêng BH004 ngày 6–10. Hạn khai theo từng đối tác. Quá hạn thì nhắc Kế toán.

## 7. Yêu cầu nghiệp vụ

| Mã | Quy tắc |
|---|---|
| BR-01 | Mỗi đối tác có 1 kỳ / tháng. Không tạo trùng. |
| BR-02 | Hàng thuộc đối tác theo **phần đầu mã hàng** (`BH002-034` → `BH002`). So đúng phần trước dấu "-", không dùng "chứa chữ" như lọc AMIS. |
| BR-03 | Số 3T là tổng tất cả kho, gồm kho KTV / CTV / Trạm; bấm vào xem được từng kho. |
| BR-04 | Số 3T không sửa tay trên app. Sai thì sửa ở AMIS rồi kéo lại. |
| BR-05 | Cả tồn, sổ chi tiết và xác dùng chung một ngày chốt. Kỳ dữ liệu kéo về khác ngày chốt → chặn đối soát, báo rõ hai ngày. |
| BR-06 | Đầu kỳ đối tác phải bằng **số chốt kỳ trước**. Khác → cảnh báo, bắt buộc giải trình. |
| BR-07 | Chỉ kết luận **Khớp** khi mọi mã có "lệch chưa rõ lý do" = 0 và số đối tác là số đối tác thật sự gửi (M2). |
| BR-08 | Lệch bù trừ giữa các mã không được coi là khớp. Tổng bằng nhau nhưng từng mã lệch thì vẫn là lệch. |
| BR-09 | Mỗi xác chỉ giải trình một lần, theo cặp mã ca + mã hàng, tối đa bằng số lượng đã trừ tồn. |
| BR-10 | Mã chỉ có ở một bên vẫn phải hiện, bên kia tính 0. |
| BR-11 | Số chốt có thể khác cả hai bên, nhưng khác thì bắt buộc ghi lý do. |
| BR-12 | Kỳ đã chốt bị khoá. Chỉ Admin hệ thống mở lại, bắt buộc lý do, giữ bản chốt cũ. |
| BR-13 | Kỳ đầu tiên phải nhập **danh sách xác chưa trả đầu kỳ**, vì app coi xác của đơn trước 01/11/2026 là đã xử lý ngoài hệ thống. |

## 8. Đối soát xác theo từng ca

Nối sổ chi tiết (đã trừ tồn, TK đối ứng 1542) với xác trong app theo **mã ca + mã hàng**:

| 3T đã trừ tồn | Xác trong app | Kết luận | Tính vào X | Việc cần làm |
|---|---|---|---|---|
| Có | Chờ gom / trong thùng / chờ duyệt | **Đối tác chưa lấy xác** | Có | Hẹn đối tác qua lấy |
| Có | Đã duyệt thùng, chưa có ngày đối tác nhận | **Chờ đối tác lấy** | Có | Xác nhận ngày nhận |
| Có | Đối tác đã nhận | **Đối tác chưa trừ nợ** nếu bên họ còn tính | Không | Gửi biên bản cho đối tác |
| Có | Không tìm thấy | **Thiếu xác** | Không, cho tới khi được xác nhận | Người phụ trách xác kiểm tra thực tế |
| Có | Tiêu huỷ / thất lạc / lưu kho | **Xác không trả được** | Không | Thoả thuận với đối tác |
| Không | Đối tác đã nhận | **3T chưa trừ tồn** | Không (làm B cao hơn A) | Kế toán trừ tồn AMIS |
| Không | Đang ở 3T | Hai sổ đều chưa trừ, không gây lệch | Không | Chỉ nhắc Kế toán |

Lưu ý khi nối:

- Một dòng AMIS có thể chứa **nhiều mã ca** ("T20470 T20844", số lượng 2). Số mã bằng số lượng thì chia mỗi ca 1 cái; không bằng thì đưa vào danh sách "cần tách tay", không tự đoán.
- Mã ca viết nhiều kiểu (`T…`, `SC…`, `TSC…`). So sau khi viết hoa và bỏ khoảng trắng.
- Mã hàng của xác trong app có thể khác mã AMIS (KTV khai sai mã). Cùng ca nhưng lệch mã → hiện "Lệch mã linh kiện" để người kiểm, không tự nhận.

## 9. Yêu cầu chức năng

| Mã | Chức năng |
|---|---|
| FR-01 | **Khai báo đối tác:** mã AMIS (BH002…), nối với danh mục đối tác có sẵn, hạn làm hằng tháng, mail nhận, cột tăng / giảm trong file của họ, bật / tắt. |
| FR-02 | **Kéo số 3T:** tự kéo khi có phiên bản mới; có nút "Kéo ngay". Hiện nguồn, kỳ dữ liệu, giờ kéo, lỗi nếu có. |
| FR-03 | **Lưu ảnh chụp số liệu** theo kỳ. AMIS đổi sau đó → báo "Số 3T đã đổi, n mã khác", Kế toán chọn cập nhật hay giữ. |
| FR-04 | **Nhập số đối tác:** tải Excel, chọn cột, xem trước, lưu mẫu cột cho kỳ sau. Dòng không nhận ra mã hàng → bắt chọn mã hoặc bỏ kèm lý do. |
| FR-05 | **Bảng nối mã:** nhớ mã riêng của đối tác (ví dụ S0900036) tương ứng mã 3T (BH002-013). |
| FR-06 | **Nhập biên bản giao hàng** (kể cả bản scan): nhập tay từng dòng, đính kèm file; ghi SL giao và SL 3T thực nhận. |
| FR-07 | **Bảng đối soát** theo mục 2.2, tự điền giải trình khi lệch đúng bằng số xác hoặc hàng đang về. |
| FR-08 | **Chi tiết một mã:** tồn từng kho, chứng từ trong kỳ, danh sách ca và xác theo mục 8. |
| FR-09 | **Xác nhận xác:** gửi danh sách cho Admin BH / Trả xác; tick hàng loạt; "Không thấy" bắt buộc ghi chú. |
| FR-10 | **Ngày đối tác nhận xác** và ảnh biên bản ở thùng trả xác đã duyệt; ghi được cho nhiều thùng. |
| FR-11 | **Xuất Excel** đúng mẫu cũ, 2 sheet TỔNG HỢP và Theo dõi xác; kèm nội dung mail soạn sẵn để sao chép. |
| FR-12 | **Ghi phản hồi của đối tác:** số chốt từng mã, nút "Chốt theo số đối tác", file bằng chứng, ngày xác nhận. |
| FR-13 | **Nhật ký kỳ:** ai làm gì, lúc nào, số trước và sau. |
| FR-14 | **Nhắc việc:** kỳ quá hạn, xác chờ xác nhận, đối tác chưa phản hồi; gộp vào thông báo 12h có sẵn. |

## 10. Màn hình

**Menu:** nhóm "Trả về" › **Đối chiếu công nợ đối tác**.

1. **Danh sách kỳ** — bảng: Kỳ, Đối tác, Ngày chốt, Cuối kỳ đối tác, Cuối kỳ 3T, Chênh lệch, Xác chưa trả, Lệch chưa rõ, Trạng thái, Hạn.
2. **Chi tiết kỳ** — luồng ngang 7 mốc, nút "▾ Xem chi tiết", và 4 tab:

| Tab | Nội dung |
|---|---|
| Tổng hợp | Mã, tên, ĐVT · Đối tác (đầu kỳ, hàng mới giao, xác đã nhận, cuối kỳ) · 3T (đầu, nhập, xuất, cuối) · Chênh lệch · Xác chưa trả · Hàng đang về · **Lệch chưa rõ** · Giải trình · Số chốt |
| Theo dõi xác | Từng ca: mã ca, mã hàng, SL, chứng từ trừ tồn, tình trạng xác, thùng, kết luận mục 8 |
| Số liệu gốc | File đối tác, biên bản, lần kéo API |
| Nhật ký | Mọi thao tác |

- Mặc định lọc sẵn các mã **còn lệch chưa rõ**, có nút xem tất cả.
- Bảng lọc và sắp xếp kiểu Excel, bộ lọc chọn nhiều, nút xử lý ở thanh đáy, theo chuẩn giao diện hiện tại.
- Điện thoại: đủ cho Admin BH / Trả xác xác nhận xác; phần nhập file dùng máy tính.

## 11. Kết nối API app kho của Giám đốc

Giám đốc đã cấp API ngày 22/12/2026 (App 3T Tồn Kho & Công nợ, chỉ đọc). Tài liệu: `https://tro-ly-may.web.app/huong-dan/api-ton-kho-nhap-hang.md`.
Khoá chỉ lưu trong kho bí mật của Worker (`wrangler secret`), không ghi vào tài liệu hay mã.

### 11.1. Kết quả gọi thử với dữ liệu thật (22/12/2026)

| Cần cho đối soát | API có | Kết luận |
|---|---|---|
| Tồn 3T tại mọi kho | `/ton-kho` (kho công ty) + `/ton-kho-ktv` (kho KTV), đủ đầu / nhập / xuất / cuối | **Dùng được.** Tổng BH002 = 17 dòng, 74 cái, đúng bằng báo cáo AMIS trong Hình 3. Mọi dòng đều cân đối |
| Hàng đối tác giao, đã nhập kho | `/nhap-hang`: số phiếu, ngày, diễn giải có tên đối tác và mã 3TDO | **Dùng được** từ 07/11/2026, là ngày cũ nhất đang có |
| Tồn của tháng đã qua | Không có. Gửi thêm tham số kỳ thì API bỏ qua, vẫn trả tồn mới nhất | **Thiếu** — xử lý ở 11.2 |
| Chứng từ trừ tồn khi nhận xác (TK 1542), kèm mã sự vụ | Không có đường dẫn xuất kho / sổ chi tiết | **Thiếu** — xử lý ở 11.3 |

Lưu ý khi nối:

- Phải cộng **cả hai** đường dẫn tồn. Có đối tác không có hàng ở kho công ty, chỉ có ở kho KTV.
- `nhapKy` / `xuatKy` **gồm cả chuyển kho nội bộ** (công ty → KTV), nên không được hiểu là hàng đối tác giao hay xác đã trừ.
- Không suy ngược số trừ tồn bằng "đầu kỳ + phiếu nhập − cuối kỳ": thử với tháng 12/2026 ra **số âm** ở một số mã, vì có hàng vào kho KTV mà không có phiếu trong `/nhap-hang`.
- API chỉ báo kỳ tồn **đến ngày nào**, không báo **từ ngày nào**.
- Lọc `ma_hang` phải đúng cả mã, không lọc theo `BH002`. App kéo hết rồi tự chia; mỗi lần khoảng 10 lượt gọi, trong giới hạn 60 lượt / phút và 2.000 lượt / ngày.
- Gọi `/tinh-trang` trước, chỉ kéo khi `phienBan` đổi. Gặp `409` thì bỏ lần kéo, làm lại từ đầu.
- Có mã đuôi `-C` (ví dụ BH024-007-C): vẫn thuộc đối tác BH024, để thành dòng riêng.

### 11.2. Bù phần thiếu tồn tháng cũ

- App tự kéo mỗi ngày và **giữ bản tồn có ngày kỳ đúng bằng ngày chốt**.
- Kế toán cần nạp file tồn đến **đúng ngày cuối tháng**. Nếu bỏ qua ngày đó thì không lấy lại được qua API, phải tải Excel AMIS lên.
- Kỳ đầu tiên làm bằng API được là **tháng 12/2026**, với điều kiện có bản tồn đến hết 31/12. Các tháng trước dùng Excel.

### 11.3. Bù phần thiếu chứng từ trừ tồn

| Cách | Ưu / nhược |
|---|---|
| **A. Xin bổ sung `/xuat-hang`** (đề xuất) | Tự nối từng ca, không phải tải file |
| B. Kế toán tải Excel Sổ chi tiết lọc TK 1542, 1 lần / tháng | Làm được ngay, vẫn còn một việc tay |

Trường cần xin cho `/xuat-hang`: `ngayCt`, `soCt`, `maKho`, `maHang`, `slXuat`, `tkDoiUng`, **`maSuVu`**, `dienGiai`, `capNhatLuc`; lọc theo ngày và tài khoản đối ứng.
Xin thêm: `kyTuNgay` trong `duLieuDen`, và `/ton-kho` theo ngày kỳ đã qua.

Trong lúc chờ, giai đoạn 1 vẫn dùng được **xác chưa trả trong app** làm số X tạm, có ghi rõ "chưa đối chiếu với chứng từ trừ tồn".

## 12. Dữ liệu cần lưu (dự kiến)

| Bảng | Nội dung |
|---|---|
| `dc_doi_tac` | Mã AMIS, đối tác trong app, hạn, mail, mẫu cột |
| `dc_ky` | Đối tác, tháng, ngày chốt, trạng thái, mã EO, người và giờ chốt |
| `dc_ky_dong` | Từng mã hàng: số đối tác, số 3T, xác, hàng đang về, giải trình, số chốt, nguồn số đối tác |
| `dc_so_chi_tiet` | Dòng trừ tồn đã kéo, mã ca đã tách |
| `dc_ky_xac` | Từng ca: kết luận, kết quả xác nhận thực tế |
| `dc_ma_hang` | Nối mã đối tác với mã 3T |
| `dc_tep`, `dc_nhat_ky` | File đính kèm, nhật ký |
| `thung_xac_bh` (thêm cột) | Ngày đối tác nhận, biên bản ký |

## 13. Yêu cầu phi chức năng

- API lỗi không làm hỏng app; giữ số lần kéo trước và ghi rõ giờ.
- Kéo dở dang hoặc phiên bản đổi giữa chừng → bỏ cả lần kéo, không trộn hai phiên bản.
- Số lượng có thể lẻ (mét); so sánh sau khi làm tròn 2 chữ số.
- Giờ Việt Nam (+7). Khoá API chỉ nằm trong kho bí mật.
- Phân quyền kiểm ở máy chủ, không chỉ ẩn nút.

## 14. Tiêu chí nghiệm thu

1. Nhập số BH002 tháng 7/2026: ra đúng đối tác 78, 3T 75, chênh lệch −3; mã 034 lệch −2, mã 044 lệch −1.
2. Có 3 xác tương ứng chưa trả → "lệch chưa rõ" = 0 ở cả 18 mã, giải trình tự điền.
3. Bỏ 1 xác khỏi danh sách → đúng mã đó hiện lệch chưa rõ 1, kỳ không kết luận Khớp.
4. Hai mã lệch +1 và −1 (tổng bằng 0) → vẫn báo lệch.
5. Số đối tác dựng tạm từ số 3T → không cho kết luận Khớp.
6. Kỳ dữ liệu khác ngày chốt → bị chặn, báo đúng hai ngày.
7. Dòng "T20470 T20844" SL 2 → tách thành 2 ca, mỗi ca 1 cái.
8. Kéo API hai lần cùng phiên bản → số không cộng trùng.
9. File Excel xuất ra đúng bố cục file mẫu hiện dùng.
10. Kỳ đã chốt: Kế toán không sửa được; Admin hệ thống mở lại thì phải có lý do.
11. Chạy song song với cách làm tay **1 kỳ, 2 đối tác** (BH002 và BH004): kết quả giống nhau hoặc giải thích được từng chỗ khác.

## 15. Chia giai đoạn

| Giai đoạn | Nội dung | Phụ thuộc |
|---|---|---|
| **1. Đối soát được** | Khai báo đối tác, kỳ, nhập số đối tác, số 3T (API hoặc file), bảng đối soát, xuất Excel, chốt kỳ | Câu hỏi 2, 3, 4. **API tồn đã sẵn sàng** |
| **2. Tự giải trình theo ca** | Sổ chi tiết, nối xác theo ca, xác nhận xác, ngày đối tác nhận | API `/xuat-hang` hoặc file Sổ chi tiết (câu hỏi 1); câu hỏi 5 |
| **3. Giảm việc tay** | Nhắc hạn, soạn mail, so nhiều kỳ, danh sách nợ xác của BH004 | Sau khi chạy ổn 1–2 kỳ |

## 16. Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| API không trả tồn tháng cũ | App tự lưu bản tồn đúng ngày chốt; lỡ ngày thì dùng file Excel (11.2) |
| Xác trước 01/11/2026 không có trong app | Nhập danh sách xác đầu kỳ (BR-13) |
| KTV khai sai mã linh kiện | Hiện "Lệch mã linh kiện", người kiểm quyết định |
| Đối tác đổi mẫu file | Xem trước và chọn lại cột mỗi lần nhập |
| Đối tác không gửi số | Giữ "Chờ đối tác xác nhận", không tự chốt |

## 17. Câu hỏi mở

| # | Câu hỏi | Ai trả lời | Đề xuất |
|---|---|---|---|
| 1 | ~~App kho là app nào?~~ Đã có API. Còn lại: bổ sung `/xuat-hang` có **mã sự vụ** được không? | Giám đốc | Bổ sung theo 11.3; chưa có thì tải Excel |
| 2 | Ngày chốt là cuối tháng hay ngày 20? | Kế toán | Cuối tháng, áp cho cả ba nguồn |
| 3 | Đồng ý dùng "Hàng mới giao" và "Xác đã nhận" thay cho Nhập / Xuất phía đối tác? | Kế toán | Đồng ý; file xuất cho đối tác giữ tên cột họ quen |
| 4 | Đối tác nào làm trước? Ngoài BH002, BH004 còn những mã nào phải đối chiếu hằng tháng? | Kế toán | Chạy thử BH002 và BH004. Dữ liệu API còn cho thấy BH024 và BH047 có kho riêng ở công ty |
| 5 | Đối tác nhận xác lúc nào được coi là đã trả: lúc duyệt thùng hay lúc ký biên bản? | Admin BH, Kế toán | Lúc đối tác ký nhận |
| 6 | Trình EO có bắt buộc cả khi lệch nhưng đối tác đã xác nhận số chốt không? | Giám đốc | Bắt buộc với mọi kỳ |
| 7 | Xác thất lạc hoặc tiêu huỷ thì 3T đền, hay đối tác chấp nhận trừ nợ? | Giám đốc | Chưa có đề xuất; app chỉ liệt kê, không tự xử lý |

## 18. Tóm tắt 5W1H

| | |
|---|---|
| **Who · Ai** | Kế toán làm chính; Admin BH / Trả xác xác nhận xác; Giám đốc duyệt qua EO |
| **When · Khi nào** | Hằng tháng, ngày 5–8 (BH004: ngày 6–10) |
| **Where · Ở đâu** | App Bảo hành đổi trả › Trả về › Đối chiếu công nợ đối tác |
| **What · Làm gì** | So số linh kiện 3T đang giữ với số đối tác báo, tự tách phần lệch do xác chưa trả và phần lệch thật |
| **Why · Tại sao** | Làm tay mất công, dễ sai; có trường hợp số đối tác lấy từ chính số 3T nên không phát hiện được lệch |
| **How · Làm thế nào** | Kéo số 3T → tải số đối tác → app đối soát → xác nhận xác → đối tác xác nhận → trình EO → chốt kỳ |
