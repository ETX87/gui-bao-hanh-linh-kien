**Làn:** đầy đủ — tính năng mới, đụng công nợ linh kiện với đối tác và kết nối dữ liệu với app khác, cần Giám đốc duyệt.

# BRD — Đối chiếu công nợ linh kiện đối tác

| | |
|---|---|
| **Hệ thống** | App Bảo hành đổi trả 3T (Worker `suachua`) |
| **Lấy dữ liệu từ** | App 3T Tồn Kho & Công nợ của Giám đốc, qua API (đã được cấp và gọi thử 22/12/2026) |
| **Người đề xuất** | Chủ hệ thống app Bảo hành đổi trả 3T |
| **Ngày** | 22/12/2026 |
| **Mã việc Mây** | *(chưa có — điền khi khai báo)* |
| **Trạng thái** | Dự thảo (bản rút gọn theo quyết định 22/12/2026), chờ duyệt. Chưa viết mã |
| **Tài liệu gốc** | "Đối chiếu công nợ linh kiện đối tác.docx" (quy trình làm tay hiện nay, 7 bước, 17 hình) |

**Yêu cầu nguyên văn**

> Xây dựng tính năng đối chiếu công nợ đối tác "Đối chiếu công nợ linh kiện đối tác"
> 1. Luồng quy trình sẽ là đối tác gửi hàng sang 3T nhập kho, 3T nhập kho rồi sẽ xuất cho KTV đi sửa chữa, KTV sửa chữa xong sẽ trả xác về cho admin BH, admin xác nhận và trả xác định kỳ cho đối tác.
> 2. Nhiệm vụ của chức năng này là đối soát xem công nợ thực tế (kéo về từ app tồn kho của giám đốc) có khớp với danh sách đối tác báo không?
> 3. Về logic là như vậy, đây là file mô tả luồng hoạt động cũ (việc tải từ amis hiện tại đã đẩy lên app kho của giám đốc rồi, chúng tả chỉ cần kéo API về là được)

**Quyết định bổ sung 22/12/2026 (nguyên văn)**

> ko cần chứng từ, chỉ cần số, chúng ta sẽ sử dụng số mới nhất theo thời gian định kỳ xuất báo cáo. chứ không cần kéo quá khứ về. khi kéo về sẽ lưu trên máy để tạo báo cáo.

Áp dụng trong BRD này:

- Chỉ đối chiếu **số lượng**. Không lấy chứng từ, sổ chi tiết hay mã sự vụ từ AMIS.
- Mỗi lần làm báo cáo thì lấy **số tồn mới nhất** đang có. Không kéo số quá khứ.
- Số kéo về được **lưu lại trong app theo từng báo cáo**, báo cáo cũ không đổi khi có số mới.

---

## 1. Tóm tắt

- **Bài toán:** mỗi tháng Kế toán phải trả lời, với từng đối tác và từng mã linh kiện, số linh kiện 3T đang giữ có khớp số đối tác ghi nhận không. Nếu lệch thì bao nhiêu là do xác chưa trả.
- **Nguyên nhân lệch bình thường:** 3T trừ tồn khi **nhận xác từ KTV**, còn đối tác chỉ trừ nợ khi **nhận xác từ 3T**. Xác đang nằm ở 3T là phần lệch hợp lý.
- **Cách làm:** đến kỳ báo cáo, app kéo số tồn 3T mới nhất và lưu lại, nhập số đối tác từ file, lấy danh sách xác chưa trả đã có sẵn trong app, rồi tự tách phần lệch hợp lý và phần lệch thật.
- **Kết quả:** Kế toán chỉ xử lý các mã **còn lệch sau khi đã tính xác**, có sẵn danh sách xác trong app để kiểm.
- **Mức tự động:** khoảng 60% đầu việc (10 / 16 điểm); lấy số, ghép số, tính lệch là 100%. Cách tính: `Yeu-cau-gui-May-Doi-chieu-cong-no-doi-tac.md`.

## 2. Phân tích luồng

### 2.1. Một linh kiện đi qua hai sổ

| # | Sự kiện | Sổ 3T (tồn AMIS) | Sổ đối tác (3T còn nợ) | Lệch (đối tác − 3T) |
|---|---|---|---|---|
| 1 | Đối tác gửi hàng, chưa tới 3T hoặc 3T chưa nhập kho | chưa đổi | +1 | **+1: hàng đang về** |
| 2 | 3T nhập kho | +1 | đã ghi | 0 |
| 3 | 3T xuất cho KTV giữ | không đổi (chuyển từ kho công ty sang kho KTV) | không đổi | 0 |
| 4 | KTV thay cho khách, **chưa trả xác** | không đổi (vẫn ở kho KTV) | không đổi | 0 |
| 5 | KTV trả xác, Admin BH xác nhận, Kế toán trừ tồn | −1 | chưa đổi | **+1: xác chưa trả đối tác** |
| 6 | Xác vào thùng trả xác, Kế toán duyệt thùng | không đổi | chưa đổi | +1 |
| 7 | **Đối tác nhận xác** và trừ nợ | không đổi | −1 | 0 |

Hệ quả:

- Phải cộng tồn của **tất cả kho**, gồm cả kho KTV / CTV / Trạm. Chỉ lấy kho công ty là thiếu.
- Linh kiện KTV đã dùng mà chưa trả xác **không tạo ra lệch**, nên phép đối chiếu này không phát hiện được. Muốn kiểm phải dùng báo cáo tồn trên tay KTV.
- Lệch hợp lý chỉ có hai loại: hàng đang về (bước 1) và xác chưa trả (bước 5–6).

### 2.2. Công thức đối soát

Tính theo từng **đối tác × mã hàng**, bằng số mới nhất lúc làm báo cáo:

```
A = Số đối tác báo 3T đang giữ
B = Tồn 3T mới nhất (tổng mọi kho, lấy từ API)
X = Xác chưa trả đối tác (lấy từ app Bảo hành đổi trả, cùng lúc kéo B)
V = Hàng đối tác đã xuất nhưng 3T chưa nhập kho (Kế toán nhập tay, nếu có)

Chênh lệch         = B − A              (giữ dấu như file mẫu: số âm = đối tác ghi nhiều hơn)
Lệch chưa rõ lý do = B + X + V − A      → bằng 0 là KHỚP
```

Đọc dấu của "lệch chưa rõ":

| Kết quả | Khả năng cao nhất | Kiểm ở đâu |
|---|---|---|
| **= 0** | Khớp | — |
| **Âm** (đối tác nhiều hơn) | Xác đã trả nhưng đối tác chưa trừ, thiếu xác, hoặc hàng đang về | Thùng trả xác, biên bản, người phụ trách xác |
| **Dương** (3T nhiều hơn) | Đã nhận xác nhưng Kế toán chưa trừ tồn, hoặc đối tác giao hàng mà chưa ghi | Kế toán, đối tác |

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
| 5. Tải sổ chi tiết TK 1542, điền "Theo dõi xác" | Chép từng mã ca | **Bỏ bước này.** Danh sách xác chưa trả lấy thẳng từ app |
| 6. Kết luận, mail hỏi số xác chưa trả | Mail qua lại | Danh sách có sẵn; người phụ trách xác xác nhận trên app |
| 7. Mail đối tác, điền số chốt | Chụp ảnh file, gửi mail | App xuất Excel và nội dung mail; ghi số chốt kèm bằng chứng |

### 3.2. Điểm mâu thuẫn trong tài liệu cũ — cần chốt

| # | Vấn đề | Vì sao quan trọng | Đề xuất |
|---|---|---|---|
| M1 | File Word ghi cuối kỳ đối tác = Đầu + **Xuất − Nhập**. File thật của BH002 lại tính Đầu + Nhập − **Xuất** (104 − 26 = 78) | Áp công thức file Word vào số thật sẽ ra 130 thay vì 78 | Bỏ chữ Nhập / Xuất ở phía đối tác. Dùng **"Hàng mới giao 3T" (+)** và **"Xác đã nhận" (−)**. Mỗi đối tác khai 1 lần cột nào là tăng, cột nào là giảm |
| M2 | Khi đối tác không gửi tồn, cách cũ lấy **đầu kỳ và phần trừ của chính 3T** điền vào cột đối tác | Hai bên cùng một nguồn nên gần như luôn "khớp". Đây không phải đối chiếu | Vẫn cho dựng tạm, nhưng gắn nhãn **"Số tạm từ 3T"**. Kỳ đó chỉ là "Chờ đối tác xác nhận", không được kết luận Khớp |
| M3 | Tồn chốt cuối tháng, nhưng cột xác lại ghi "đến ngày **20** tháng N"; file BH002 tháng 7 ghi "đến 10.08" | Khác ngày chốt là tự sinh lệch | Báo cáo ghi rõ **số 3T đến ngày nào** và **số đối tác đến ngày nào**. Tồn và xác lấy cùng một lúc. Khác ngày với đối tác thì cảnh báo |
| M4 | App đang coi xác "đã trả" khi **Kế toán duyệt thùng**, chưa ghi ngày đối tác thật sự nhận | Xác duyệt rồi nhưng đối tác chưa lấy sẽ bị tính nhầm là đã trả | Thêm **"Ngày đối tác nhận"** và biên bản ký vào thùng trả xác |

## 4. Mục tiêu và phạm vi

**Mục tiêu**

- Kế toán không phải tải AMIS và chép tay vào file mẫu.
- Mọi số lệch đều có lý do, hoặc được đánh dấu "chưa rõ".
- Có lịch sử từng kỳ: số hai bên, giải trình, số chốt, bằng chứng đối tác xác nhận.

**Trong phạm vi**

- Đối chiếu **số lượng** linh kiện ký gửi theo tháng, từng đối tác, từng mã hàng.
- Kéo số tồn mới nhất từ app kho của Giám đốc mỗi kỳ báo cáo và lưu lại.
- Nhập số đối tác, tự giải trình bằng xác, xuất file, theo dõi xác nhận, chốt kỳ.
- Bổ sung ngày đối tác nhận xác ở thùng trả xác.

**Ngoài phạm vi**

- Chứng từ, sổ chi tiết, mã sự vụ từ AMIS; tồn kho của các tháng đã qua.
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
| 1. Mở kỳ | Hệ thống tự tạo ngày 1 hằng tháng cho đối tác đang bật; Kế toán tạo tay được | Có kỳ và đối tác |
| 2. Đủ số liệu | Kế toán | Đã lưu số tồn 3T mới nhất **và** có số đối tác |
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
| BR-04 | Số 3T không sửa tay trên app. Sai thì sửa ở AMIS rồi bấm "Lấy số mới nhất" khi kỳ chưa chốt. |
| BR-05 | Tồn 3T và danh sách xác được lưu **cùng một lúc**. Báo cáo hiện "tồn đến ngày" (theo API) và "số đối tác đến ngày". Khác nhau → **cảnh báo**, không chặn, vì phát sinh giữa hai ngày có thể tạo lệch. |
| BR-06 | Đầu kỳ đối tác phải bằng **số chốt kỳ trước**. Khác → cảnh báo, bắt buộc giải trình. |
| BR-07 | Chỉ kết luận **Khớp** khi mọi mã có "lệch chưa rõ lý do" = 0 và số đối tác là số đối tác thật sự gửi (M2). |
| BR-08 | Lệch bù trừ giữa các mã không được coi là khớp. Tổng bằng nhau nhưng từng mã lệch thì vẫn là lệch. |
| BR-09 | Mỗi xác chỉ tính một lần, theo số lượng xác của đúng mã hàng đó. |
| BR-10 | Mã chỉ có ở một bên vẫn phải hiện, bên kia tính 0. |
| BR-11 | Số chốt có thể khác cả hai bên, nhưng khác thì bắt buộc ghi lý do. |
| BR-12 | Kỳ đã chốt bị khoá. Chỉ Admin hệ thống mở lại, bắt buộc lý do, giữ bản chốt cũ. |
| BR-13 | Kỳ đầu tiên phải nhập **danh sách xác chưa trả đầu kỳ**, vì app coi xác của đơn trước 01/11/2026 là đã xử lý ngoài hệ thống. |

## 8. Xác nào được tính vào X

Lấy từ dữ liệu trả xác có sẵn trong app, không cần chứng từ AMIS:

| Tình trạng xác trong app | Tính vào X | Ghi chú |
|---|---|---|
| Chờ gom / trong thùng nháp / chờ Kế toán duyệt | **Có** | Xác còn ở 3T |
| Đã duyệt thùng, chưa có ngày đối tác nhận | **Có** | Đối tác chưa qua lấy |
| Đối tác đã nhận | Không | Đối tác phải trừ nợ |
| Tiêu huỷ / thất lạc / lưu kho | Không | Hiện riêng để thoả thuận với đối tác |
| Được xác nhận "Không thấy" ở bước 4 | Không | Chuyển thành lệch chưa rõ |

- Chỉ tính xác có mã hàng thuộc đối tác đó (`BH002-…`). Xác khai sai mã sẽ làm hai mã lệch ngược nhau; app gợi ý cặp mã này để người kiểm.
- Bấm vào số X của một mã thì xem được danh sách xác: mã xác, mã ca, thùng, tình trạng, số ngày chờ.

## 9. Yêu cầu chức năng

| Mã | Chức năng |
|---|---|
| FR-01 | **Khai báo đối tác:** mã AMIS (BH002…), nối với danh mục đối tác có sẵn, hạn làm hằng tháng, mail nhận, cột tăng / giảm trong file của họ, bật / tắt. |
| FR-02 | **Lấy số tồn mới nhất:** đến kỳ thì tự lấy, có nút "Lấy số mới nhất". Hiện "tồn đến ngày", giờ lấy, lỗi nếu có. Tồn cũ quá 3 ngày → cảnh báo Kế toán nạp file. |
| FR-03 | **Lưu số theo báo cáo:** tồn 3T và danh sách xác lưu cùng lúc. Lấy lại thì thay bản đang làm và ghi nhật ký; kỳ đã chốt giữ nguyên. |
| FR-04 | **Nhập số đối tác:** tải Excel, chọn cột, xem trước, lưu mẫu cột cho kỳ sau. Dòng không nhận ra mã hàng → bắt chọn mã hoặc bỏ kèm lý do. |
| FR-05 | **Bảng nối mã:** nhớ mã riêng của đối tác (ví dụ S0900036) tương ứng mã 3T (BH002-013). |
| FR-06 | **Nhập biên bản giao hàng** (kể cả bản scan): nhập tay từng dòng, đính kèm file; ghi SL giao và SL 3T thực nhận. |
| FR-07 | **Bảng đối soát** theo mục 2.2, tự điền giải trình khi lệch đúng bằng số xác hoặc hàng đang về. |
| FR-08 | **Chi tiết một mã:** tồn từng kho / KTV, danh sách xác theo mục 8, số chốt kỳ trước. |
| FR-09 | **Xác nhận xác:** gửi danh sách cho Admin BH / Trả xác; tick hàng loạt; "Không thấy" bắt buộc ghi chú. |
| FR-10 | **Ngày đối tác nhận xác** và ảnh biên bản ở thùng trả xác đã duyệt; ghi được cho nhiều thùng. |
| FR-11 | **Xuất Excel** đúng mẫu cũ, 2 sheet TỔNG HỢP và Theo dõi xác; kèm nội dung mail soạn sẵn để sao chép. |
| FR-12 | **Ghi phản hồi của đối tác:** số chốt từng mã, nút "Chốt theo số đối tác", file bằng chứng, ngày xác nhận. |
| FR-13 | **Nhật ký kỳ:** ai làm gì, lúc nào, số trước và sau. |
| FR-14 | **Nhắc việc:** kỳ quá hạn, xác chờ xác nhận, đối tác chưa phản hồi; gộp vào thông báo 12h có sẵn. |

## 10. Màn hình

**Menu:** nhóm "Trả về" › **Đối chiếu công nợ đối tác**.

1. **Danh sách kỳ** — bảng: Kỳ, Đối tác, Tồn 3T đến ngày, Số đối tác, Tồn 3T, Chênh lệch, Xác chưa trả, Lệch chưa rõ, Trạng thái, Hạn.
2. **Chi tiết kỳ** — luồng ngang 7 mốc, nút "▾ Xem chi tiết", và 4 tab:

| Tab | Nội dung |
|---|---|
| Tổng hợp | Mã, tên, ĐVT · Đối tác (đầu kỳ, hàng mới giao, xác đã nhận, cuối kỳ) · 3T (đầu, nhập, xuất, cuối) · Chênh lệch · Xác chưa trả · Hàng đang về · **Lệch chưa rõ** · Giải trình · Số chốt |
| Theo dõi xác | Từng xác: mã xác, mã ca, mã hàng, SL, tình trạng, thùng, số ngày chờ, kết quả xác nhận |
| Số liệu gốc | File đối tác, biên bản, lần kéo API |
| Nhật ký | Mọi thao tác |

- Mặc định lọc sẵn các mã **còn lệch chưa rõ**, có nút xem tất cả.
- Bảng lọc và sắp xếp kiểu Excel, bộ lọc chọn nhiều, nút xử lý ở thanh đáy, theo chuẩn giao diện hiện tại.
- Điện thoại: đủ cho Admin BH / Trả xác xác nhận xác; phần nhập file dùng máy tính.

## 11. Kết nối API app kho của Giám đốc

Giám đốc đã cấp API ngày 22/12/2026 (App 3T Tồn Kho & Công nợ, chỉ đọc). Tài liệu: `https://tro-ly-may.web.app/huong-dan/api-ton-kho-nhap-hang.md`.
Khoá chỉ lưu trong kho bí mật của Worker (`wrangler secret`), không ghi vào tài liệu hay mã.

### 11.1. Kết quả gọi thử với dữ liệu thật (22/12/2026)

- **Đủ dùng cho yêu cầu này.** `/ton-kho` (kho công ty) và `/ton-kho-ktv` (kho KTV) trả tồn mới nhất theo từng mã hàng.
- Tổng BH002 = 17 dòng, 74 cái, đúng bằng báo cáo AMIS trong Hình 3.
- Lúc gọi thử, tồn mới nhất tính đến 21/12/2026.

### 11.2. Cách lấy và lưu

1. Gọi `/tinh-trang` để biết tồn đến ngày nào.
2. Kéo **cả hai** đường dẫn tồn. Có đối tác chỉ có hàng ở kho KTV.
3. Lấy mã hàng của đối tác theo phần đầu mã, cộng `cuoiKy` theo mã hàng.
4. Lưu số của từng kho, tổng theo mã và danh sách xác vào báo cáo.

Lưu ý:

- Mỗi lần khoảng 10 lượt gọi, trong giới hạn 60 lượt / phút và 2.000 lượt / ngày. Nhiều đối tác làm cùng ngày thì dùng chung một lần kéo.
- Gặp `409` (Kế toán vừa nạp file mới) → bỏ lần kéo, làm lại từ đầu.
- Phép đối soát **chỉ dùng `cuoiKy`**. `dauKy`, `nhapKy`, `xuatKy` chỉ để điền file Excel, vì có gồm chuyển kho nội bộ.
- Mã đuôi `-C` (ví dụ BH024-007-C) vẫn thuộc đối tác BH024, để thành dòng riêng.

## 12. Dữ liệu cần lưu (dự kiến)

| Bảng | Nội dung |
|---|---|
| `dc_doi_tac` | Mã AMIS, đối tác trong app, hạn, mail, mẫu cột |
| `dc_ky` | Đối tác, tháng, tồn 3T đến ngày, giờ lấy, phiên bản, số đối tác đến ngày, trạng thái, mã EO, người và giờ chốt |
| `dc_ky_dong` | Từng mã hàng: số đối tác, số 3T, xác, hàng đang về, giải trình, số chốt, nguồn số đối tác |
| `dc_ky_ton` | Tồn từng kho × mã hàng đã lưu cho báo cáo |
| `dc_ky_xac` | Danh sách xác chưa trả đã lưu, kết quả xác nhận thực tế |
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

1. Nạp số BH002 tháng 7/2026 làm dữ liệu thử: ra đúng đối tác 78, 3T 75, chênh lệch −3; mã 034 lệch −2, mã 044 lệch −1.
2. Có 3 xác tương ứng chưa trả → "lệch chưa rõ" = 0 ở cả 18 mã, giải trình tự điền.
3. Bỏ 1 xác khỏi danh sách → đúng mã đó hiện lệch chưa rõ 1, kỳ không kết luận Khớp.
4. Hai mã lệch +1 và −1 (tổng bằng 0) → vẫn báo lệch.
5. Số đối tác dựng tạm từ số 3T → không cho kết luận Khớp.
6. Số đối tác khác ngày với tồn 3T → có cảnh báo, ghi đúng hai ngày.
7. App kho có tồn mới sau khi báo cáo đã chốt → số trong báo cáo không đổi.
8. Kéo API hai lần cùng phiên bản → số không cộng trùng.
9. File Excel xuất ra đúng bố cục file mẫu hiện dùng.
10. Kỳ đã chốt: Kế toán không sửa được; Admin hệ thống mở lại thì phải có lý do.
11. Chạy song song với cách làm tay **1 kỳ, 2 đối tác** (BH002 và BH004): kết quả giống nhau hoặc giải thích được từng chỗ khác.

## 15. Chia giai đoạn

| Giai đoạn | Nội dung | Phụ thuộc |
|---|---|---|
| **1. Đối soát được** | Khai báo đối tác, kỳ, lấy và lưu tồn 3T, nhập số đối tác, tính xác chưa trả (nhập xác cũ đầu kỳ), bảng đối soát, xuất Excel, chốt kỳ | Câu hỏi 1–3 |
| **2. Xác nhận xác** | Xác nhận xác thực tế, ngày đối tác nhận và biên bản | Câu hỏi 4 |
| **3. Giảm việc tay** | Nhắc hạn, soạn mail, so nhiều kỳ, danh sách nợ xác của BH004 | Sau khi chạy ổn 1–2 kỳ |

## 16. Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| Số 3T và số đối tác khác ngày | Hiện hai ngày, cảnh báo; nên xin đối tác số đến cùng ngày |
| Đã nhận xác nhưng Kế toán chưa trừ tồn | Hiện thành lệch **dương**; Kế toán trừ tồn rồi lấy số mới nhất |
| Xác trước 01/11/2026 không có trong app | Nhập danh sách xác đầu kỳ (BR-13) |
| KTV khai sai mã linh kiện | Gợi ý cặp mã lệch ngược nhau, người kiểm quyết định |
| Đối tác đổi mẫu file | Xem trước và chọn lại cột mỗi lần nhập |
| Đối tác không gửi số | Giữ "Chờ đối tác xác nhận", không tự chốt |

## 17. Câu hỏi mở

| # | Câu hỏi | Ai trả lời | Đề xuất |
|---|---|---|---|
| 1 | Đồng ý dùng "Hàng mới giao" và "Xác đã nhận" thay cho Nhập / Xuất phía đối tác? | Kế toán | Đồng ý; file xuất cho đối tác giữ tên cột họ quen |
| 2 | Đối tác nào làm trước? Ngoài BH002, BH004 còn những mã nào phải đối chiếu hằng tháng? | Kế toán | Chạy thử BH002 và BH004. Dữ liệu API còn cho thấy BH024 và BH047 có kho riêng ở công ty |
| 3 | Có lấy được số đối tác tính đến cùng ngày với tồn 3T không? | Kế toán | Nêu rõ ngày khi xin số; không được thì chấp nhận cảnh báo |
| 4 | Đối tác nhận xác lúc nào được coi là đã trả: lúc duyệt thùng hay lúc ký biên bản? | Admin BH, Kế toán | Lúc đối tác ký nhận |
| 5 | Trình EO có bắt buộc cả khi lệch nhưng đối tác đã xác nhận số chốt không? | Giám đốc | Bắt buộc với mọi kỳ |
| 6 | Xác thất lạc hoặc tiêu huỷ thì 3T đền, hay đối tác chấp nhận trừ nợ? | Giám đốc | Chưa có đề xuất; app chỉ liệt kê, không tự xử lý |

## 18. Tóm tắt 5W1H

| | |
|---|---|
| **Who · Ai** | Kế toán làm chính; Admin BH / Trả xác xác nhận xác; Giám đốc duyệt qua EO |
| **When · Khi nào** | Hằng tháng, ngày 5–8 (BH004: ngày 6–10) |
| **Where · Ở đâu** | App Bảo hành đổi trả › Trả về › Đối chiếu công nợ đối tác |
| **What · Làm gì** | So số linh kiện 3T đang giữ với số đối tác báo, tự tách phần lệch do xác chưa trả và phần lệch thật |
| **Why · Tại sao** | Làm tay mất công, dễ sai; có trường hợp số đối tác lấy từ chính số 3T nên không phát hiện được lệch |
| **How · Làm thế nào** | Lấy và lưu tồn 3T mới nhất → tải số đối tác → app đối soát → xác nhận xác → đối tác xác nhận → trình EO → chốt kỳ |
