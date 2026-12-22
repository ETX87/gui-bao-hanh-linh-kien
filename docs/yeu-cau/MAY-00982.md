**Làn:** đầy đủ — kết nối dữ liệu với hệ thống khác (app Sửa chữa tại kho) và thay đổi cách ghi nhận kết quả sửa chữa trong luồng quy trình, cần Giám đốc duyệt.

# BRD — Kết nối app Bảo hành đổi trả 3T với app Sửa chữa tại kho để lấy kết quả sửa chữa theo ID CRM

| | |
|---|---|
| **Hệ thống yêu cầu** | App Bảo hành đổi trả 3T (Worker `suachua`) |
| **Hệ thống cung cấp** | App Sửa chữa tại kho |
| **Người đề xuất** | Chủ hệ thống app Bảo hành đổi trả 3T |
| **Ngày** | 22/12/2026 |
| **Mã việc Mây** | MAY-00982 |
| **Trạng thái** | **Đã duyệt — phương án A (kéo)** (người dùng báo 22/12/2026: "Duyệt phương án A"). Phía app Bảo hành đổi trả đã làm xong ở v1.246 (mặc định tắt); chờ app Sửa chữa tại kho cấp URL + khoá. Đặc tả gửi bên kia: `du an sua chua bao hanh/API-Keo-ket-qua-Sua-chua-tai-kho.html` |

---

## 1. Mục tiêu

App Bảo hành đổi trả **tự động nhận được kết quả sửa chữa** do NV ghi trên app Sửa chữa tại kho, tra theo **mã case CRM** (SC… / TSC…).
Không ai phải nhập lại kết quả bằng tay.

## 2. Bối cảnh — vấn đề hiện tại

- Linh kiện / máy cần sửa được Admin BH giao cho NV sửa chữa (bước "Chờ NV sửa" trên app Bảo hành đổi trả).
- NV sửa chữa làm việc và ghi kết quả trên **app Sửa chữa tại kho**, không mở app Bảo hành đổi trả.
- Hai app **không kết nối dữ liệu**. App Bảo hành đổi trả không biết máy đã sửa xong chưa, kết quả ra sao, ai sửa, ngày nào.
- Hệ quả:
  - Ca bị treo ở bước NV sửa chữa.
  - Người khác phải nộp kết quả thay NV.
  - App phải tự đóng theo mốc thời gian, không có kết quả thật.
  - Báo cáo kết quả sửa, KPI NV và tỷ lệ sửa được không đúng thực tế.

**Đã có sẵn phía app Bảo hành đổi trả** (làm từ 06/12/2026, v1.211, **chưa đưa vào dùng**):
- Cổng nhận kết quả `POST /api/partner/sc-kho/ket-qua`.
- Cơ chế đẩy "mở ca" sang app Sửa chữa tại kho.
- Cổng này đang nhận theo mã đơn vị nội bộ (`DH-…-n`), chưa nhận theo mã case CRM.

## 3. Phạm vi

**Trong phạm vi**
- Kết nối 2 app để app Bảo hành đổi trả lấy được kết quả sửa chữa theo mã case CRM.
- Ghi kết quả nhận được vào đúng dòng linh kiện đang ở bước NV sửa chữa, rồi đi tiếp luồng như khi NV tự nộp kết quả.

**Ngoài phạm vi**
- Dọn / đóng các ca đang tồn, đối chiếu các ca đã tự đóng trước đây (việc nội bộ, xử lý riêng).
- App Bảo hành đổi trả ghi dữ liệu ngược sang app Sửa chữa tại kho.
- Thay đổi cách NV làm việc trên app Sửa chữa tại kho.
- Tiền, công nợ, lương thưởng.

## 4. Bên liên quan

| Vai trò | Liên quan |
|---|---|
| Giám đốc | Duyệt kết nối, chỉ định người phụ trách app Sửa chữa tại kho |
| Phụ trách app Sửa chữa tại kho | Cung cấp API / gọi cổng, mô tả dữ liệu kết quả hiện có |
| Phụ trách app Bảo hành đổi trả | Nối cổng, ghi kết quả vào ca, chạy thử |
| NV / QL NV sửa chữa | Không đổi thao tác; kết quả tự hiện bên app Bảo hành đổi trả |
| Admin BH, KTV | Thấy kết quả sửa và tiến độ máy khách ngay trên app Bảo hành đổi trả |

## 5. Phương án kết nối

| | **Phương án A — Kéo (đề xuất chọn)** | **Phương án B — Đẩy** |
|---|---|---|
| Cách chạy | App Sửa chữa tại kho **cấp 1 API tra cứu**: nhận danh sách mã case CRM, trả kết quả sửa. App Bảo hành đổi trả tự hỏi 15 phút / lần. | App Sửa chữa tại kho **gọi cổng có sẵn** của app Bảo hành đổi trả mỗi khi NV báo xong. |
| Việc bên Sửa chữa tại kho | Mở 1 API chỉ đọc | Thêm bước gửi bản tin khi NV báo xong, tự gửi lại khi lỗi |
| Việc bên Bảo hành đổi trả | Viết phần kéo + ghi kết quả | Sửa cổng nhận thêm mã case CRM |
| Ưu điểm | Bên kia làm ít; bên Bảo hành đổi trả chủ động kéo lại khi lỗi | Kết quả về gần như ngay lập tức |
| Nhược điểm | Chậm tối đa 15 phút | Bên kia phải lo gửi lại; mất bản tin thì mất kết quả |

Lý do đề xuất A: đúng yêu cầu "xin cấp API kết quả sửa chữa theo ID CRM", bên Sửa chữa tại kho làm ít nhất, và app Bảo hành đổi trả tự phục hồi khi đường truyền lỗi.
Cổng đẩy có sẵn (B) vẫn giữ, có thể dùng thêm sau này nếu cần kết quả về ngay.

## 6. Yêu cầu nghiệp vụ (BR)

| Mã | Yêu cầu |
|---|---|
| BR-01 | Kết quả sửa chữa phải lấy từ app Sửa chữa tại kho, là nơi NV thực tế ghi; không nhập lại bằng tay. |
| BR-02 | Ghép ca giữa 2 app theo **mã case CRM** (mã case đã lưu sẵn trên mỗi đơn bên app Bảo hành đổi trả). |
| BR-03 | Một case có nhiều linh kiện sửa thì phân biệt được kết quả từng linh kiện (theo mã linh kiện). |
| BR-04 | Chỉ nhận **kết quả cuối** để đi tiếp luồng; tiến độ (đang sửa, chờ linh kiện…) chỉ để hiển thị. |
| BR-05 | Nhận kết quả xong, ca đi tiếp **đúng như NV tự nộp kết quả** trên app Bảo hành đổi trả (không thêm luật mới). |
| BR-06 | Lưu vết: người sửa thực tế, ngày sửa xong, nguồn "app Sửa chữa tại kho", nội dung gốc nhận được. |
| BR-07 | Chỉ đọc: app Bảo hành đổi trả không sửa dữ liệu bên app Sửa chữa tại kho. |

## 7. Yêu cầu chức năng

### 7.1. Phía app Sửa chữa tại kho cung cấp — API tra kết quả theo mã case CRM

- **Đầu vào:** danh sách mã case CRM, tối đa 200 mã / lần (ví dụ `SC2612070287`, `TSC2611300025`). Có thể nhận thêm `cap_nhat_tu` để chỉ lấy ca thay đổi từ mốc đó.
- **Xác thực:** khoá API riêng cấp cho app Bảo hành đổi trả, gửi qua header. Khoá trao qua kênh bảo mật, không ghi trong tài liệu hay chat.
- **Đầu ra, mỗi dòng = 1 linh kiện / 1 lần sửa của case:**

| Trường | Kiểu | Ý nghĩa | Mức cần |
|---|---|---|---|
| `case_id` | chữ | Mã case CRM | Bắt buộc |
| `ma_lk` | chữ | Mã linh kiện được sửa (case nhiều linh kiện) | Bắt buộc nếu case có > 1 linh kiện |
| `trang_thai` | chữ | Tiến độ hoặc kết quả cuối (bảng 7.3) | Bắt buộc |
| `nguoi_sua` | chữ | NV thực tế sửa (email hoặc mã NV) | Bắt buộc với kết quả cuối |
| `ngay_sua_xong` | ngày giờ | Ngày giờ sửa xong, giờ Việt Nam `YYYY-MM-DD HH:mm:ss` | Bắt buộc với kết quả cuối |
| `cap_nhat_luc` | ngày giờ | Lần thay đổi cuối của dòng này | Bắt buộc |
| `ma_ca_sckho` | chữ | Mã ca bên app Sửa chữa tại kho | Nên có |
| `ban_giao` | đúng / sai | Đã bàn giao máy cho khách / KTV chưa | Nên có |
| `ghi_chu` | chữ | Nội dung xử lý, linh kiện đã thay | Nên có |
| `anh` | danh sách link | Ảnh sau sửa | Nên có |

Case chưa có trên app Sửa chữa tại kho → không trả dòng nào, hoặc trả `trang_thai = null`.

### 7.2. Phía app Bảo hành đổi trả

| Mã | Chức năng |
|---|---|
| FR-01 | Cron 15 phút / lần gom mã case của các dòng linh kiện đang ở bước "Chờ NV sửa", gọi API (chia lô ≤ 200 mã). |
| FR-02 | Ghép từng dòng kết quả với dòng linh kiện theo `case_id` (+ `ma_lk`). Ghép không được hoặc mơ hồ → không áp, ghi danh sách lỗi cho Admin hệ thống xem. |
| FR-03 | Tiến độ → hiện nhãn trên màn NV sửa chữa / chi tiết đơn, không đổi trạng thái ca. |
| FR-04 | Kết quả cuối → áp như NV nộp (bảng 7.3), ghi nhật ký đơn "Theo kết quả app Sửa chữa tại kho · người sửa · ngày sửa xong". |
| FR-05 | Chống áp trùng: cùng case + linh kiện + kết quả đã áp thì bỏ qua. Kết quả đổi sau khi đã áp → không tự sửa, báo Admin BH xem lại. |
| FR-06 | Lưu toàn bộ lời gọi và nội dung nhận được để đối chiếu khi có khiếu nại. |
| FR-07 | Cài đặt bật / tắt kết nối, địa chỉ API; Admin hệ thống xem được lần kéo gần nhất, số ca đã nhận, số lỗi. |
| FR-08 | API lỗi / không trả lời → lần sau thử lại; lỗi liên tục quá 1 ngày → cảnh báo Admin hệ thống. |

### 7.3. Bảng quy đổi trạng thái

| `trang_thai` | Nghĩa | App Bảo hành đổi trả xử lý |
|---|---|---|
| `da_tiep_nhan`, `dang_kiem_tra`, `dang_sua`, `cho_linh_kien`, `tam_dung` | Tiến độ | Chỉ hiển thị |
| `da_sua_xong` + `ban_giao = true` | Sửa xong, đã giao máy | "Đã bàn giao máy — kết thúc luôn" |
| `da_sua_xong` (chưa bàn giao) | Sửa xong | Vào phiếu trả gửi Kho |
| `khong_sua_duoc` | Không sửa được | Chờ Admin BH xác nhận |
| `khong_loi` | Không lỗi | Chờ Admin BH xác nhận |
| `kiem_tra_tu_van` | Chỉ kiểm tra, tư vấn | Chờ Admin BH xác nhận |

Các giá trị này trùng với cổng đã có. Nếu app Sửa chữa tại kho dùng giá trị khác, bên đó gửi bảng giá trị gốc để 2 bên chốt cách quy đổi.

## 8. Yêu cầu phi chức năng

- **Bảo mật:** HTTPS; khoá API riêng mỗi chiều, đổi được khi lộ; không đưa thông tin khách hàng ra ngoài phạm vi 2 app.
- **Hiệu năng:** API trả ≤ 5 giây cho 200 mã case.
- **Độ trễ:** kết quả hiện trên app Bảo hành đổi trả tối đa 15 phút sau khi NV báo xong.
- **Giờ:** mọi ngày giờ theo giờ Việt Nam (+7).
- **Sẵn sàng:** API lỗi không làm hỏng app Bảo hành đổi trả; ca chỉ chờ tới lần kéo sau.

## 9. Tiêu chí nghiệm thu

1. NV báo "Đã sửa xong" trên app Sửa chữa tại kho → tối đa 15 phút sau, dòng linh kiện bên app Bảo hành đổi trả đi tiếp đúng bảng 7.3, nhật ký ghi đúng người sửa và ngày sửa xong.
2. Thử đủ 4 kết quả cuối (sửa xong có / không bàn giao, không sửa được, không lỗi, kiểm tra – tư vấn), mỗi loại ít nhất 1 case thật.
3. Case có 2 linh kiện: mỗi linh kiện nhận đúng kết quả của mình.
4. Kéo lại cùng kết quả 2 lần → không áp trùng.
5. Tắt API bên kia 1 giờ → không lỗi trên app Bảo hành đổi trả; bật lại → kết quả tự về.
6. Mã case không có bên app Sửa chữa tại kho → không đổi gì, không báo lỗi giả.

## 10. Câu hỏi mở (cần trả lời trước khi làm)

1. ~~Chọn phương án A hay B~~ → **đã chốt A (kéo)**, 22/12/2026.
2. Ai phụ trách app Sửa chữa tại kho; hạn hoàn thành?
3. App Sửa chữa tại kho đang lưu mã case CRM ở dạng nào; có lưu mã linh kiện cho từng lần sửa không?
4. App Sửa chữa tại kho đang dùng những giá trị kết quả nào (để chốt bảng 7.3)?
5. Có cần lấy cả ảnh sau sửa không?

## 11. Tóm tắt 5W1H

| | |
|---|---|
| **Who · Ai** | App Sửa chữa tại kho cung cấp kết quả; app Bảo hành đổi trả tự nhận và ghi vào ca. Người thấy: NV / QL NV sửa chữa, Admin BH, KTV, Giám đốc. |
| **When · Khi nào** | Mỗi khi NV báo tiến độ / kết quả trên app Sửa chữa tại kho; app Bảo hành đổi trả kéo 15 phút / lần. |
| **Where · Ở đâu** | Kết nối ngầm giữa 2 app. Kết quả hiện ở màn NV sửa chữa và chi tiết đơn; bật / tắt và theo dõi ở Cài đặt (Admin hệ thống). |
| **What · Làm gì** | Lấy kết quả sửa chữa theo mã case CRM và cho ca đi tiếp đúng kết quả, như NV tự nộp. |
| **Why · Tại sao** | NV ghi kết quả ở app khác, 2 app không kết nối → ca treo, nhập tay, báo cáo và KPI sai. |
| **How · Làm thế nào** | Giám đốc duyệt + chọn phương án → bên Sửa chữa tại kho cấp API + khoá → app Bảo hành đổi trả nối, chạy thử theo mục 9 → bật chính thức. |
