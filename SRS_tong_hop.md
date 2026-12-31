# SRS tổng hợp — App Bảo hành đổi trả 3T

> Đặc tả yêu cầu **đã chốt** (theo code + `CLAUDE.md` tới 17/11/2026, v1.144). Khi các tài liệu cũ trong `du an sua chua bao hanh/`
> mâu thuẫn nhau, các mục "Phản hồi vòng 1–4" và các đợt sau trong `CLAUDE.md` thắng. Logic chi tiết: `TONG_HOP_LOGIC.md`.

## 1. Mục tiêu

Thay AppSheet (đã dừng 01/11/2026): mọi linh kiện / máy lỗi gửi về bảo hành có thùng, có mã case, theo dõi được từng đơn vị qua từng bước
tới khi KTV nhận lại; kiểm soát SLA, trách nhiệm từng bộ phận, cấp linh kiện sửa chữa, trả xác và trừ công nợ chính xác, ít thao tác tay.

## 2. Người dùng

KTV / CTV / Trạm, KTV triển khai, Kho, Admin bảo hành, NV sửa chữa, Kế toán, Trả xác, Giám sát, View, Admin hệ thống (quyền ở
`TONG_HOP_LOGIC.md` §2). Phân miền Bắc / Nam theo khu vực (tự phân khi KTV đăng nhập lần đầu). Menu và số việc theo vai trò.

## 3. Màn hình chính

| Màn | Yêu cầu chính |
|---|---|
| Trang chủ / Tổng quan | Thẻ đếm theo 9 nhóm giai đoạn (bấm → danh sách đã lọc), "Việc của tôi" nổi bật |
| Đơn của tôi (KTV) | Tạo thùng / đơn (mobile-first, chụp ảnh, lưu nháp gửi sau, % tải ảnh), theo dõi, xác nhận nhận hàng; tab Đã xong / Huỷ - từ chối; ô tìm có chữ thì tìm trên mọi đơn (cả 3 tab, v1.187); bấm thẻ đơn mở chi tiết đơn, bấm mã thùng mới mở thùng (v1.188); popup cảnh báo mỗi lần mở app khi có linh kiện tồn > 7 ngày chưa gửi (đơn Odoo / thùng nháp), hãng khác Karofi / Livotec / Korihome tô đỏ, có link tới đúng chỗ xử lý |
| Đơn bảo hành (BO) | 3 chế độ xem Danh sách / Theo KTV / Theo linh kiện; tab Mọi giai đoạn bảng kiểu Excel + Tải Excel; "Bước đang dừng" (tải khi mở); v1.224: nhánh dưới mục ở cột 2 (Đơn tôi đang xử lý, Mọi giai đoạn, Đơn xong trong ngày, Đơn xong, Đơn huỷ / từ chối); cột Hãng / Đối tác tự lấy từ DVBH; v1.226: mọi tab đơn dùng chung 1 bảng (cột Thao tác theo bước, tick chọn hàng loạt, chip bước + chip đối tác KRF / B2B) |
| Chi tiết đơn / thùng | Popup 95% màn hình, luồng quy trình ngang + "Xem chi tiết", nút thao tác ở tiêu đề / footer, nhật ký gộp các nguồn |
| Tiếp nhận (Kho, Admin BH) | Thùng chờ tiếp nhận, mở xem và tiếp nhận ngay trong chi tiết, từ chối thùng; Kho từ chối thùng chưa nhận được hàng (lý do bắt buộc, cảnh báo đỏ cho KTV) |
| Phiếu trả | Bảng nhóm theo KTV, sửa tới khi Kế toán duyệt, diễn giải MISA, file import Odoo, in phiếu. Nhắc đơn cùng KTV còn sót ngoài phiếu đang mở (v1.199): nút "Thêm vào TR-…" ở danh sách chờ, cảnh báo trong chi tiết phiếu, hỏi lại khi Gửi duyệt KT — chỉ nhắc, không chặn. Tải Excel (v1.242): danh sách → 2 sheet Phiếu trả + Chi tiết đơn vị theo bộ lọc; chi tiết phiếu → "⬇ Tải chi tiết"; tab Chờ tạo phiếu → "⬇ Excel" danh sách đơn chờ đang lọc (v1.244) |
| Cấp linh kiện / Linh kiện của tôi | Đề xuất, NV đang giữ, chờ Admin xác nhận tiêu hao, sửa / huỷ xác nhận. **Không có báo thiếu hàng riêng** (v1.176): kho hết vẫn đề xuất, app Đặt LK tự để đơn chờ hàng; yêu cầu thiếu hàng cũ tự chuyển thành đơn đặt. **Đơn Đổi mới** (v1.179): khối "Đề xuất linh kiện — đổi trả" ở chi tiết đơn vị (Admin BH, tới khi KT duyệt phiếu trả) — kho đủ thì không đặt, thiếu thì đặt bù về kho, không xuất kho |
| Trả xác linh kiện | Số tồn trên tab Xác chờ gom / Thùng nháp / Chờ KT duyệt (v1.189); nhắc thùng chưa có mã EO: pill "⚠ n chưa EO" trên tab + popup mỗi lần vào app (Admin BH / Trả xác) + Trang chủ + menu (v1.190); **Kiểm soát xác** (tồn theo mốc tuổi, theo hãng, tốc độ KT duyệt; bấm số → danh sách lọc sẵn) + **Tất cả xác** (đối chiếu tồn kho xác, tải Excel), xác chờ gom (theo KTV / linh kiện, lọc Excel), thùng trả xác (bảng lọc Excel chọn nhiều; chi tiết có luồng ngang + "▾ Xem chi tiết", ghi **số kiện** từng xác, nút **⬇ Tải BBBG**), import kết quả xác hàng loạt, **⬆ Import BBBG** (đối chiếu biên bản lập tay theo mã case + mã hàng) |
| Báo cáo | Báo cáo BO theo tháng (gộp phòng ban / tách nhân viên), "Điểm nghẽn & trách nhiệm"; **BC KPIs tháng** (bản chốt; thay menu BC KPIs cũ từ v1.198): mở màn hiện sẵn bản chốt mới nhất; Admin BH chấm theo từng việc như Báo cáo BO, mỗi bảng có cột mốc SLA; tải lần đầu thì tính + lưu, mốc chốt = lúc bấm (tháng đang chạy) / 24:00 cuối tháng (tháng cũ), chỉ tính lại khi bấm "Tính lại", hiện giờ tạo; Excel 5 sheet (Tổng quan, Admin BH, NV & Kho, Data chi tiết, Hướng dẫn) có tô màu, viền; tab **Năng suất vai trò** (v1.222): đếm lượt xử lý từng vai trò (Kế toán, Kho, Admin BH, NV, KTV, gom thùng xác) theo luồng × thao tác (duyệt / từ chối / khác), % trong SLA, số quá hạn không giải trình, theo người; tính trực tiếp, tải Excel 3 sheet (Báo cáo, Chi tiết, Hướng dẫn); từ v1.223 Kế toán, Kho, NV / QL NV sửa chữa cũng vào được màn (cả 2 tab), tab Năng suất chỉ thấy vai trò của mình |
| Đối chiếu công nợ đối tác (TDH-007, đang làm, chưa có trên app) | So tồn 3T với số đối tác theo từng mã, tách xác trả sau ngày số liệu và xác treo; lịch tự chạy, email, chốt số có biên bản, trình EO; không ai tự sửa số, chạy lại phải có EO duyệt. Đặc tả: BRD bản 7 `thiet-ke/doi-chieu-cong-no-doi-tac.html` |
| Logic hệ thống | 2 tài liệu luồng (tổng + cấp linh kiện) cho mọi tài khoản không phải KTV thuần |
| Quản trị | Người dùng (cờ vai trò, miền, đối tác trả xác), danh mục LK, đối tác, danh sách KTV, xem như người dùng |

## 4. Quy tắc nhập liệu

- Mã case bắt buộc mỗi đơn, phải khớp KTV (lệch KTV thì tạo thay có ghi nhận); không trùng case + linh kiện đang mở.
- Thêm đơn được tích nhiều linh kiện (v1.254): thông tin nhập dùng chung, mỗi linh kiện tự tách thành 1 đơn; số lượng + mô tả sửa riêng được.
- Giao NV sửa: bắt buộc Hãng, Đối tác, còn / hết bảo hành. Huỷ / từ chối / trả lại: bắt buộc lý do.
- Sửa chữa tại kho qua app đối tác (v1.212, bật ở Cài đặt): giao NV → đơn khoá, chỉ đối tác báo kết quả qua API; kết quả cuối bắt buộc người thực tế sửa + ngày sửa xong (ghi chú tuỳ chọn); Gỡ khoá bắt buộc lý do.
- Cài đặt hệ thống (Admin hệ thống) chia 5 tab trên thanh trên (v1.253): SLA từng bước · Chia miền · Lý do chậm / huỷ · Kết nối app · Đồng bộ dữ liệu.
- Kéo kết quả sửa chữa từ app Sửa chữa tại kho theo mã case CRM (MAY-00982, v1.248, bật ở Cài đặt): 15 phút / lần qua API lô hàng 1.2; sửa xong + khách nhận / khách đến lấy → kết thúc luôn, sửa xong còn lại → phiếu trả sang Kho, lô trả hàng → Chờ Admin xác nhận kèm lý do; sửa xong bắt buộc có người sửa (tên KTV trên Lada) + giờ xong; chỉ tự áp khi case có đúng 1 lô và 1 dòng đang chờ; không áp trùng; mơ hồ / thiếu trường → không áp, báo lỗi ở Cài đặt; API lỗi liên tục quá 1 ngày → cảnh báo. Tiến độ hiện đúng bước thật của lô (v1.252, vd "Chờ linh kiện về" thay cho "B5 Lên đơn CRM"). Nút "Xem thử" (v1.249, Admin hệ thống): gọi API, hiện kết quả sẽ áp cho từng đơn, không ghi dữ liệu.
- Phân loại hướng **Đổi mới** hoặc **Xác nhận trừ công nợ** bắt buộc chọn xử lý xác (Trả đối tác / Tiêu huỷ / Lưu kho); xác "Trả đối tác" của cả hai hướng vào Xác chờ gom (v1.166 — trừ nợ là trừ công nợ KTV, xác vẫn có).
- Trả xác độc lập với sửa chữa (09/12/2026): xác linh kiện thay ra trả được khi sản phẩm chưa sửa xong (Admin BH xác nhận tiêu hao ở tab "NV đang giữ"); xác chạy luồng trả xác bình thường, đơn sửa chữa vẫn chạy tiếp, hai bên không chặn nhau.
- Thùng trả xác gửi Kế toán / Kế toán duyệt: bắt buộc mã EO + ≥ 1 xác; 1 thùng 1 miền 1 đối tác (cả khi import Excel).
- Kiểm soát xác (v1.174, mốc + bảng theo miền v1.191): xem xác chưa xử lý theo mốc < 1 tháng / 1 – 2 tháng / 2 – 3 tháng / > 3 tháng, chia Miền Bắc / Miền Nam / chưa khai báo + tổng (bấm ô mở danh sách lọc sẵn), đã trả, chờ KT duyệt, tốc độ trả theo hãng, tốc độ KT duyệt TB (giờ làm việc); mọi số bấm mở danh sách xác lọc sẵn, tải Excel theo bộ lọc để đối soát.
- Cảnh báo tồn trả xác: xác chờ gom quá 30 ngày → cảnh báo Admin BH; thùng trả xác chờ Kế toán quá 16h → cảnh báo Kế toán; thùng trả xác nháp đã có xác mà chưa gửi Kế toán quá 16h giờ làm việc → cảnh báo Admin BH (thẻ "Cảnh báo đơn tồn").
- Biên bản bàn giao (BBBG) trả xác lập TỪ thùng TX (nút Tải BBBG): 1 mã hàng (mã B) 1 dòng, cột Kiện, mã case; thùng chưa KT duyệt → ghi "BẢN NHÁP".
  BBBG lập tay → Import BBBG: mỗi mã case = 1 xác, ghép 1–1 theo mã B → A/C; chỉ dòng "Khớp" (và "Khớp theo A/C" khi người import tick) vào thùng; số kiện ≤ 40 ký tự.

## 5. Yêu cầu chung

- **Giao diện (v1.206, chuẩn skill giao-dien-apple + khung-giao-dien-3t, người dùng chốt "chuyển đổi 100% … không cần giữ giao diện cũ … điện thoại cũng chuyển theo chuẩn mới")**:
  khung 3 cột (icon xanh lá · menu phụ · trang); tìm / lọc / tên bảng + số dòng / Excel ở thanh trên; duyệt / xác nhận / tạo / hàng loạt ở thanh việc đáy cố định; popup kính mờ, điện thoại
  thành tấm trượt từ dưới; bảng → thẻ ở < 980px; luồng bước ngang dạng đường. Giữ 100% chức năng cũ (thao tác, duyệt hàng loạt, lọc server, Excel, deep link).
  v1.213: cột 2 chỉ giữ tab hàng đợi việc; tab tra cứu / kết thúc lên tab chữ thanh trên.
  v1.210: báo cáo — công cụ lọc / xem ở dải ngay dưới thanh trên; bảng danh sách đặt thẳng trên nền như demo; hướng dẫn sử dụng v1.210 (5W1H, ảnh app thật).
  v1.209: menu trái gom 7 nhóm (Trang chủ, KTV, Thùng & Đơn, Linh kiện, Trả về, Báo cáo, Quản trị), mục con ở cột 2; Trang chủ cột 2 = Việc cần làm.
  v1.208: chỉ 1 nút chính xanh mỗi vùng (nút trên dòng kiểu "tint"); số dòng / Excel / bộ lọc báo cáo ở thanh trên; điện thoại: luồng bước gọn 1 hàng, nhãn nút đáy ngắn.
  v1.207 (rà soát ~100 màn): ô lọc theo dữ liệu chọn nhiều (khoảng thời gian / mốc giữ chọn 1); popup chi tiết đơn / thùng / phiếu trả có luồng ngang + "▾ Xem chi tiết".
- Mọi giá trị mã / ID (bảng, thẻ, chi tiết, tiêu đề popup) có nút sao chép ⧉ bên cạnh (v1.220).
- Bảng 1 dòng / ô cắt "…", lọc + sắp xếp kiểu Excel trên mọi bảng (v1.217: cả bảng trong popup / báo cáo / quản trị — lọc tại chỗ trên dữ liệu đã tải, bảng phân trang server thì gửi server), phân trang 20 dòng; tìm không dấu theo case / khách / linh kiện.
- Link mở thẳng theo ID (`/DH-…`, `/BH-…`, `/TR-…`).
- Thông báo tổng hợp 1 lần / ngày lúc 12h theo vai trò (push + chuông).
- Đơn chờ NV sửa chữa tự đóng "Đã bàn giao máy — kết thúc luôn" (cài được, v1.245): không đặt linh kiện quá 7 ngày từ lúc giao NV; linh kiện đặt đều đã nhận hàng quá 1 ngày; còn lại đủ linh kiện quá 30 ngày.
- Vai trò **QL NV sửa chữa**: như NV sửa chữa + mọi đơn của các NV sửa chữa trong miền được gán (ô Miền của tài khoản), thao tác được như NV (đề xuất LK, đóng ca…).
- Thùng gửi quá 10 ngày (cài được) Kho chưa nhận tự huỷ "Không có hàng về kho"; KTV tìm thùng đã huỷ trong danh sách thùng và bấm "↻ Gửi lại" (về nháp) nếu cần.
- Mọi thời gian giờ Việt Nam; SLA tính **giờ làm việc** từ 12/2026 (khung giờ + SLA + mốc cảnh báo 2h cuối từng bước do Admin hệ thống cài; tháng trước: bỏ Chủ nhật). Ảnh lưu Drive. Tối ưu lượt đọc D1 (index, tải lười).
