# Đánh giá giao diện v1.207 theo skill Apple / khung 3T — vấn đề còn chưa hợp lý & phương án

> Ngày: 06/12/2026 · Bản kiểm: v1.207 (local, dữ liệu D1 local, tài khoản dev Admin hệ thống + Chế độ test KTV)
> Yêu cầu (nguyên văn): *"kiểm tra giao diện từng màn hình mới => dựa theo skill đánh giá vấn đề còn chưa hợp lý => đưa ra phương án"*
> Trạng thái: **Đợt A + B ĐÃ SỬA ở v1.208** (V1–V4, V7–V9, V11–V14, V17, V18). Đợt C ĐÃ SỬA ở v1.209 (người dùng chọn "Gom 7 nhóm"; V5, V6, V10, V15, V16, V19). Đợt D ĐÃ LÀM ở v1.210: so khung với demo (`So-sanh-demo/`, khung trùng 100%) + hướng dẫn mới `Huong-dan-v1.210/` (KTV, Admin BH, Trả xác). Toàn bộ V1–V20 đã xử lý. Lỗi ghi nhận thêm (popup thùng 403 quay vòng ở Chế độ test) đã sửa ở v1.211.

## 1. Cách kiểm

- Chụp và soi từng màn ở **1440px** (16 menu + mọi tab cột 2 + popup thùng / phiếu trả / đơn) và **390px** (Đơn BH, KPIs tháng, popup phiếu trả, KTV thuần).
- Đo tự động 54 màn / tab: số nút chính xanh trong vùng nội dung, ô tìm còn nằm giữa trang, `<select>` 1 giá trị, số mục cột 2, công cụ trên thanh trên (`#tb-tren`), chữ < 10.5px,
  nút chữ trắng bị đổi màu.
- Đối chiếu checklist "Kiểm trước khi bàn giao" (skill `giao-dien-apple`) + "Luật bắt buộc" (skill `khung-giao-dien-3t`).

## 2. Tổng quan theo checklist skill

| Tiêu chí skill | Kết quả | Ghi chú |
|---|---|---|
| Không viền 1px quanh thẻ / nút / ô nhập | ✅ Đạt | Rà tự động: 0 khung viền > 40px |
| Nút viên thuốc · **1 nút chính mỗi vùng** | ⚠ Chưa đạt | Nút trên từng dòng vẫn dùng nút chính xanh: Chờ phân loại 11, Cài đặt 8, Trang chủ 5, Kho tiếp nhận 3 |
| Màu đúng nghĩa | ⚠ Chưa đạt | **Lỗi CSS: chữ trắng trên nút bị ép thành đen** (V1) |
| Thanh trên / tiêu đề popup / thanh đáy kính mờ | ✅ Đạt | |
| Khung 3 cột · thanh đáy cố định | ✅ Đạt / ⚠ | Thanh đáy đạt (bottom = innerHeight). Cột 2 bỏ trống ở nhiều màn (V5), cột 1 có 17 mục (V6) |
| Số `tabular-nums`, tiêu đề chữ âm, biểu đồ có số | ✅ Đạt | |
| Thanh icon màu thương hiệu + logo thật | ✅ Đạt | |
| 1440 / 390: popup bottom-sheet, bảng → thẻ, không tràn | ⚠ Gần đạt | Không tràn; bảng tự viết ở báo cáo chưa thành thẻ; luồng ngang popup thùng / phiếu trả phải cuộn ngang trên điện thoại (V12) |
| Tìm / lọc / tên bảng + số dòng ở **thanh trên** | ⚠ Chưa đạt | 8 màn còn ô tìm giữa trang; danh sách dùng `FilterBar` không có "x dòng" / Excel trên thanh trên; lỗi đăng ký ô tìm (V2) |
| Tác động / xác nhận ở **thanh đáy** | ⚠ Gần đạt | Còn: Thiếu hàng (Chuyển thành đơn đặt / Đồng bộ), Cài đặt (8 nút Lưu) |
| Lọc giá trị = chọn nhiều | ⚠ Gần đạt | Còn `UnitFilterBar` (Chờ tạo phiếu: 5 ô chọn 1), bộ lọc Người dùng / Khách hàng |
| Màn chi tiết: luồng ngang + "▾ Xem chi tiết" | ✅ Đạt | Đơn / thùng / phiếu trả / thùng trả xác |

## 3. Danh sách vấn đề & phương án

Mức độ: **Cao** = sai chức năng nhìn / vi phạm rõ luật skill · **Vừa** = lệch luật bố cục · **Thấp** = thẩm mỹ.

| # | Vấn đề | Màn / chỗ | Mức | Luật skill | Phương án (khuyến nghị) | Công sức |
|---|---|---|---|---|---|---|
| V1 | Quy tắc demo `.gd button{font:inherit;color:inherit}` và `.gd input,select,textarea{font:inherit}` có độ ưu tiên cao hơn class Tailwind → **chữ trắng trên nút xanh / đen bị ép thành chữ đen** (đo: 11/11 nút `text-white` sai màu; tab chọn nền đen chữ đen ở Cấp LK, chip "Bước đang dừng"), cỡ / đậm chữ của nút và ô nhập bị ép theo cha (5/5 nút `text-xs` sai) | Mọi màn có nút Tailwind (Btn, chip, tab) | **Cao** | Màu đúng nghĩa; nút chính chữ trắng | Script đổi màu sửa 2 dòng đó trong `gd/demo.css` thành `:where(.gd) button{…}` / `:where(.gd) input…` (độ ưu tiên 0) — class Tailwind thắng lại, markup demo không đổi | Nhỏ |
| V2 | Ô tìm / thanh lọc của bảng chính **không lên thanh trên ở lần mở đầu** (bảng tính "mình có phải bảng chính không" trước khi đăng ký xong, không được báo lại) → thanh lọc nằm giữa trang, thanh trên vẫn nhận chữ gõ | Kho tiếp nhận (Đang gửi về Kho), Cấp linh kiện, các danh sách `FilterBar` khi vừa mở | **Cao** | Tìm / lọc ở thanh trên | `useOTimBang` đăng ký nghe thay đổi (giống `useChiemTb`) → tự vẽ lại khi trở thành bảng chính | Nhỏ |
| V3 | Nhiều **nút chính xanh trên từng dòng / thẻ** (Phân loại, Xác nhận số lượng, Xác nhận tiếp nhận, Giải trình, Lưu từng mục) — cả trang toàn khối xanh; điện thoại mỗi thẻ 1 nút xanh to | Chờ phân loại (11), Trang chủ "Cần giải trình" (5), Kho tiếp nhận (3), Cài đặt (8), thẻ điện thoại | **Cao** | "Chỉ 1 nút chính mỗi vùng"; nút thao tác chính ở thanh đáy | Nút trên dòng → **nút thường** (nền xám viên thuốc) hoặc link xanh "Phân loại ›"; nút chính xanh chỉ ở thanh đáy / chân popup. Cài đặt: nút "Lưu" mỗi mục → nút thường, chỉ hiện khi mục có thay đổi (viền cam "chưa lưu") | Vừa |
| V4 | Danh sách dùng `FilterBar` (Thùng, Phiếu trả, Kho, KTV…) **không có "tên bảng + x dòng" và Excel trên thanh trên**; tiêu đề thẻ trong trang lặp lại tiêu đề thanh trên | ~20 tab danh sách | Vừa | "Mọi màn đều có tiêu đề bảng + số dòng ở trên"; Excel ở thanh trên | `FilterBar` nhận thêm `total` / `excel` → đưa lên `#tb-tren` như `ExcelToolbar`; bỏ / thu nhỏ tiêu đề thẻ trùng (giữ khi trang có nhiều bảng) | Vừa |
| V5 | **Cột 2 gần như trống** (chỉ "▸ Bước đang dừng" thu gọn) — mất 228px | Trang chủ, Cấp LK, LK của tôi, Lịch sử, 3 báo cáo, Logic | Vừa | Cột 2 = danh sách nhóm có số đếm | **PA1 (khuyến nghị)**: gom cột 1 thành nhóm (xem V6) — cột 2 hiện các mục con của nhóm (vd nhóm Báo cáo: BC BO · KPIs tháng · Điểm nghẽn); "Bước đang dừng" là 1 nhóm cuối cột 2. **PA2 (nhanh)**: màn không có tab tự thu cột 2 (`c2off`), "Bước đang dừng" chuyển thành thẻ trên Trang chủ | PA1 Vừa · PA2 Nhỏ |
| V6 | Cột 1 có **17 mục** (dài, phải cuộn; demo ~8 mục) | Toàn app | Vừa | Thanh icon gọn, nhóm 3 cấp (`nav.ts` của kit) | Gom 7 nhóm: Trang chủ · KTV (Gửi hàng, Đơn của tôi, Nhận hàng) · Thùng & Đơn (Thùng, Đơn BH) · Linh kiện (Cấp LK, LK của tôi) · Trả về (Phiếu trả, Trả xác) · Báo cáo (Điểm nghẽn, BC BO, KPIs tháng, Lịch sử) · Quản trị (Quản trị, Logic). Đường dẫn cũ giữ nguyên, số việc cộng theo nhóm | Vừa |
| V7 | **Ô tìm còn nằm giữa trang** | Thiếu hàng, LK của tôi, Khách hàng, Đối tác, Người dùng, Giám sát KV, Điểm nghẽn, Kiểm soát xác (bảng hãng) | Vừa | Ô tìm thanh trên | Các ô tìm của bảng chính đăng ký `useOTimBang` (ô tìm bảng phụ trong dashboard giữ tại chỗ) | Vừa |
| V8 | Bộ lọc riêng còn **chọn 1** | Chờ tạo phiếu (`UnitFilterBar` 5 ô), Người dùng (lọc vai trò / duyệt / miền), Khách hàng | Vừa | Lọc mặc định chọn nhiều | Lọc trên máy (dữ liệu đã tải) → dùng `ChonNhieuLoc`, so khớp `IN` ngay ở FE; đưa vào ≡ BỘ LỌC | Vừa |
| V9 | Công cụ lọc / chế độ của **báo cáo nằm trong đầu thẻ**: chọn tháng, khoảng ngày, "Gộp theo phòng ban / Tách theo nhân viên" (nút xanh đặc trông như nút chính), "Mở hết", Excel | BC BO, KPIs tháng, Điểm nghẽn | Vừa | Lọc / xem ở thanh trên; chọn chế độ = segmented | Đưa lên thanh trên qua `useThanhTren({ sau })`; Gộp / Tách → segmented iOS; đoạn giải thích dài → nút "ⓘ Giải thích" (tấm trượt) như demo | Vừa |
| V10 | Thẻ **"Cảnh báo đơn tồn"** (vạch đỏ trái dày + bảng lồng tiêu đề xám) và **"Cần giải trình"** (vạch cam) — kiểu cũ | Trang chủ | Thấp | Thẻ không viền màu; bảng dạng `.tw` | Bỏ vạch, đổi sang thẻ "TỔNG HỢP" của demo (`TheHop`: nhãn trái – số phải, số nguy cấp đỏ) + bảng `.tw`; "Cần giải trình" = danh sách thẻ việc (`TheViec gon`) | Vừa |
| V11 | Hàng "Đơn Odoo mới / Thùng của tôi" là 2 khối trắng nổi kiểu cũ | Thùng › Thùng nháp, Gửi hàng (KTV) | Thấp | Segmented control iOS | Đổi sang `.seg` | Nhỏ |
| V12 | Điện thoại: luồng ngang popup thùng / phiếu trả (`LuongNgang`) **cuộn ngang + hiện nhãn dài** | Popup thùng, phiếu trả, thùng trả xác | Vừa | Điện thoại: chỉ chấm + mã bước, 1 hàng không cuộn, ô tóm tắt cam bên dưới | `LuongNgang` < 980px: ẩn nhãn / giờ, chấm 24px (hiện tại 32px cam), thêm ô tóm tắt "Bước · tên · giờ" | Nhỏ |
| V13 | Điện thoại: **tiêu đề lặp 3 lần** (thanh xanh "Đơn bảo hành" + thanh dính "Đơn bảo hành" + thẻ "Đơn bảo hành cần xử lý") — mất ~120px | Mọi màn có tiêu đề thẻ | Vừa | Thanh ứng dụng = tên mục; tiêu đề + 🔍 + ≡ dính trên | Điện thoại: ẩn tiêu đề thẻ đầu trang khi trùng tên màn (giữ số đếm ở dòng "x / y dòng") | Nhỏ |
| V14 | Điện thoại: thanh đáy chữ bước bị cắt còn "Chờ ph…" vì nhãn nút chính dài ("✔ Xác nhận SL hàng loạt (2)") | Chờ phân loại, các màn hàng loạt | Thấp | Thanh đáy 2 dòng, 1 nút | `ThanhViec` nhận `chinhNgan` cho điện thoại (vd "✔ Xác nhận SL (2)"); dòng 1 chỉ "Bước · tên" | Nhỏ |
| V15 | Bảng tự viết trong báo cáo / dashboard (KPIs tháng, BC BO, Điểm nghẽn, Kiểm soát xác, Cảnh báo tồn) **không thành thẻ trên điện thoại** (cuộn ngang trong thẻ) và không có lọc / sắp xếp tiêu đề | 5 màn | Vừa | Bảng → thẻ < 980px; bảng kiểu Excel | Bảng tổng hợp số (pivot) giữ dạng bảng nhưng cột đầu dính trái khi cuộn; bảng danh sách (Kẹt ở bước nào, Tốc độ theo hãng…) → `Table` dùng chung | Vừa–Lớn |
| V16 | Trang **Logic hệ thống** (khung HTML nhúng) vẫn nền gradient xanh đậm, khối bước viền màu | Logic | Thấp | Không khối màu lớn | Đổi CSS trong 2 file HTML tài liệu (hero trắng, bước = mốc tròn) | Nhỏ |
| V17 | Nhãn cột 2 **"THEO GIAI ĐOẠN"** hiện cả ở Quản trị (danh mục, không phải giai đoạn) | Quản trị | Thấp | Nhãn nhóm đúng nghĩa | `TabScreen` nhận `nhomNhan` (Quản trị: "DANH MỤC") | Nhỏ |
| V18 | Chữ < 10.5px trong bảng (Kho nhận gần đây 8 chỗ, Người dùng 8, Kho tiếp nhận 2) | 3 màn | Thấp | Chữ nhỏ nhất 11px, `--ink-500` | Nâng `text-[10px]` / `text-[9.5px]` → 11px | Nhỏ |
| V19 | Mã ID dùng chữ đơn cách (`font-mono`) | Mọi bảng | Thấp | Demo: mã đậm 650 chữ hệ thống (`.mono`), màu xanh | `.font-mono` trong vùng giao diện mới → chữ hệ thống 650 + `tabular-nums` | Nhỏ |
| V20 | Chưa **so ảnh với demo** (≤ 1% điểm ảnh) và **ảnh hướng dẫn** KTV / Admin / Trả xác vẫn giao diện cũ | — | Vừa | Nghiệm thu bằng so ảnh; hướng dẫn có ảnh app thật | Dựng chế độ dữ liệu mẫu `?mau=1` + `chup_huong_dan.py` (kit) → chụp lại ảnh hướng dẫn; so ảnh khung (thanh trên, cột 1–2, thanh đáy) với demo | Lớn |

## 4. Thứ tự sửa đề xuất

| Đợt | Gồm | Lý do | Ước lượng |
|---|---|---|---|
| **A — sửa lỗi (làn nhanh)** | V1, V2, V17, V18, V11 | Lỗi nhìn sai / sai luật rõ ràng, sửa nhỏ, không đổi bố cục | 1 bản |
| **B — đúng luật vị trí công cụ** | V3, V4, V7, V8, V9, V12, V13, V14 | Hoàn thiện "tìm / lọc ở trên — tác động ở dưới", 1 nút chính / vùng, điện thoại gọn | 1–2 bản |
| **C — bố cục khung** | V5, V6 (chọn PA1 hoặc PA2), V10, V15, V16, V19 | Đổi cấu trúc menu / Trang chủ — nên duyệt trước (người dùng quen 17 mục) | 1–2 bản |
| **D — nghiệm thu** | V20 | So ảnh + chụp lại hướng dẫn | 1 bản |

## 5. Câu hỏi cần chốt (mở)

1. V5 / V6: gom cột 1 thành 7 nhóm (PA1, đúng skill hơn, người dùng phải làm quen) hay giữ 17 mục và tự thu cột 2 ở màn không có tab (PA2, nhanh)? — *mở*
2. V3: nút trên từng dòng đổi thành nút thường xám hay link chữ xanh "Phân loại ›"? — *mở* (khuyến nghị: nút thường xám, dễ bấm trên điện thoại)
3. V15: bảng số tổng hợp của báo cáo giữ dạng bảng (cột đầu dính) hay chuyển hẳn thành thẻ trên điện thoại? — *mở* (khuyến nghị: giữ bảng, cột đầu dính)
