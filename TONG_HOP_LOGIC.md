# Tổng hợp logic — App Bảo hành đổi trả 3T (Worker `suachua`, trước gọi "Gửi bảo hành linh kiện")

> Mô tả logic **đang chạy thật** (theo code + `CLAUDE.md` tới 17/11/2026, v1.144). `CLAUDE.md` là lịch sử chi tiết từng đợt (rất dài);
> file này là bản tóm tắt nghiệp vụ. Bản trình bày đầy đủ có hình: `du an sua chua bao hanh/Luong-Quy-Trinh-Tong-Bao-Hanh.html`
> (cũng hiện ở màn "📘 Logic hệ thống" trong app) và `Luong-Cap-Linh-Kien-Bao-Hanh.html`. Logic đổi thì sửa đè đúng mục; lịch sử ở
> `nhat_ky_lam_viec.md`. Không ghi tài khoản, mật khẩu, khoá.

## 1. Hệ thống là gì

- Quy trình **gửi linh kiện / máy lỗi** từ KTV / CTV / Trạm về kho trung tâm để sửa chữa hoặc đổi mới trong bảo hành, rồi gửi trả lại;
  kèm cấp linh kiện cho NV sửa chữa, trả xác linh kiện cho đối tác, trừ công nợ sửa chữa.
- App độc lập: Worker `suachua` (Hono) + D1 + giao diện React (PWA). Google OAuth riêng. Ảnh lưu Google Drive (không lưu trong D1).
- Đơn cha = phiếu gửi (thùng hàng) `DH-…`; mỗi dòng linh kiện = **đơn vị** `DH-…-n` chạy trạng thái riêng. Mỗi dòng bắt buộc gắn mã case (CRM).

## 2. Vai trò

| Vai trò | Việc chính |
|---|---|
| KTV / CTV / Trạm (+ KTV triển khai — khớp 1 trong 2 là được tạo đơn; thẻ case hiện cả hai khi khác nhau) | Tạo thùng gửi (có thể tạo hộ KTV khác), thêm đơn, xác nhận gửi xe, xác nhận nhận hàng trả |
| Kho (theo miền Bắc / Nam) | Tiếp nhận ở mức thùng (không mở kiểm từng LK), có thể tiếp nhận trái miền; đóng gói, in, gửi phiếu trả |
| Admin bảo hành (theo miền) | Nhận thùng từ Kho (hoặc từ chối thùng), phân loại Trong / Ngoài BH, chọn hướng xử lý, Hãng / Đối tác, xác nhận hoàn tất, lên phiếu trả, xác nhận tiêu hao linh kiện sửa chữa |
| NV sửa chữa | Chẩn đoán và nộp kết quả (4 kết quả), không tự đóng đơn |
| Kế toán | Nhập / sửa mã MISA phiếu trả, duyệt phiếu trả, duyệt thùng trả xác |
| Trả xác | Gom thùng trả xác + ghi kết quả xác cho các đối tác được gán |
| Giám sát (chính / phụ theo khu vực), View | Theo dõi khu vực; GS bổ sung thông tin thay KTV |
| Admin hệ thống (qtri) | Quản trị, xem như người dùng khác |

**Miền / GS của KTV** lấy theo khu vực trong danh bạ; 1 email có nhiều mã KTV (mã cũ đã đổi) → theo mã đồng bộ mới nhất, đồng bộ về thì mã cũ cùng email đổi khu vực theo (`lib/mien.ts`, `lib/gs.ts`, `routes/sync.ts`).

**Phạm vi miền** (`lib/mien.ts`): Kho / Admin BH / NV / Kế toán có miền MB hoặc MN → chỉ thấy đơn / phiếu miền mình + đơn chưa khai báo miền; miền trống / "Cả 2" → mọi miền;
Admin hệ thống thấy tất cả. Áp dụng cả màn Đơn bảo hành (mọi tab / giai đoạn, kể cả đơn ở giai đoạn trả hàng — `/tra-cuu/don-vi`, `/tra-cuu/tong-quan`; Admin BH từ v1.238),
danh sách phiếu trả, menu nhóm KTV. Giám sát / View theo khu vực.

## 3. Luồng chính

```
KTV tạo thùng (nháp) → thêm đơn (mã case bắt buộc, chặn trùng case + linh kiện) → xác nhận gửi xe / giao trực tiếp
  → Kho tiếp nhận thùng (có thể đổi miền; thực tế chưa nhận được hàng → Kho từ chối, thùng về nháp KTV + cảnh báo đỏ)  → Admin BH xác nhận nhận từ Kho (hoặc từ chối thùng → Kho / KTV phản hồi, quá 7 ngày tự huỷ)
  → xác nhận SL (đơn cha; lẻ từng đơn, hoặc hàng loạt: tick các đơn cha → "✔ Xác nhận SL (n đã chọn)", không tick → "Xác nhận SL hàng loạt" cho mọi đơn đang lọc;
     SL điền sẵn = SL KTV khai, lệch phải ghi lý do) → từng đơn vị: Admin phân loại Trong / Ngoài BH → hướng xử lý:
       Sửa chữa (giao NV — bắt buộc đủ Hãng, Đối tác, còn / hết BH) | Đổi mới | Từ chối / huỷ BH | Chuyển kho
       NV: Không lỗi | Sửa được | Đề xuất đổi mới (Admin duyệt) | Trả xác  → Admin xác nhận hoàn tất (có thể lùi về NV)
  → Admin lên phiếu trả theo KTV (sửa được tới khi Kế toán duyệt) → Kế toán duyệt → Kho đóng gói / in / gửi
  → (Kho gửi nhầm / hàng chưa đi: Kho "✖ Huỷ gửi", bắt buộc lý do → phiếu về chờ Kho gửi, xoá mã vận đơn — v1.221)
  → KTV xác nhận đã nhận (hoặc báo không nhận được); phiếu trả tự đóng sau 14 ngày.
```

- **Tải Excel phiếu trả** (v1.242): danh sách phiếu trả (mọi tab + tab "KT đã xử lý") có nút "⬇ Excel" trên thanh trên → 1 file 2 sheet theo ĐÚNG bộ lọc
  đang chọn: "Phieu tra" (1 dòng / phiếu) + "Chi tiet don vi" (1 dòng / đơn vị linh kiện: mã phiếu, trạng thái, người nhận (mã KTV + tên), MISA, đơn hàng,
  vận đơn, mã đơn vị, thùng, case, khách, LK trả + LK xác, hướng xử lý, kết quả, xử lý xác, NV sửa, mô tả lỗi). Chi tiết 1 phiếu: nút "⬇ Tải chi tiết" ở khung
  "Đơn vị trong phiếu" (ẩn với KTV). API: `GET /phieu-tra?…&chi_tiet=1` (phân trang theo đơn vị), `&ma=TR-xxx` lọc 1 phiếu.
  Tab "Chờ tạo phiếu" (v1.244): nút "⬇ Excel" trên thanh trên → danh sách đơn chờ ĐANG LỌC (lọc tại máy), 1 dòng / đơn vị, kèm cột "Phiếu trả đang mở cùng KTV".
- **Nhắc đơn sót khỏi phiếu trả** (v1.199): khi KTV có phiếu trả đang mở (Nháp / Chờ KT duyệt / KT đã duyệt chưa gửi) cùng loại đối trừ mà vẫn còn đơn
  "chờ tạo phiếu trả" → (1) danh sách đơn chờ có nút "＋ Thêm vào TR-…" ở dòng nhóm KTV (phiếu KT đã duyệt chỉ hiện nhãn "⚠ đã duyệt KT");
  (2) chi tiết phiếu hiện cảnh báo vàng liệt kê mã case còn sót (Admin BH có nút thêm; KT / Kho thấy hướng dẫn đẩy ngược);
  (3) Admin BH bấm "Gửi duyệt kế toán" thì hỏi: Thêm N đơn rồi gửi / Bỏ qua, gửi duyệt / Huỷ. Chỉ nhắc, không chặn. Khách lẻ / đối tác không nhắc.
  Phiếu đã gửi thì không thêm được trên app.

- **9 nhóm giai đoạn** (gom 21 giai đoạn chi tiết): Đơn nháp · Chờ tiếp nhận · Đã tiếp nhận · Đang sửa chữa · Chờ gửi trả · Đang gửi trả ·
  Đã kết thúc · Đã huỷ · Bị từ chối. Định nghĩa ở `NHOM_GD` (frontend `lib/constants.ts` = backend `routes/traCuu.ts`, sửa cùng lúc).
- **Ưu tiên linh kiện đã đặt** (v1.150): chọn mã case khi thêm / sửa đơn → các linh kiện đã đặt cho case đó bên app Đặt linh kiện (trừ đơn
  trả hàng / bị từ chối / huỷ) lên đầu ô chọn linh kiện, nhãn "📦 Đã đặt ×SL". Tra qua `GET /api/case-lookup/lk-da-dat` → linh-kien-app
  `/api/suachua-partner/lk-theo-case`; lỗi kết nối thì danh sách giữ thứ tự thường.
- **Mã yêu cầu = case DVBH hoặc mã Lada** (v1.151): cùng 1 ô. Tra DVBH trước; không thấy (hoặc DVBH lỗi) mà mã có dạng Lada (1 chữ cái +
  ≥5 số, không "SC") → tra hệ Lada qua linh-kien-app `/api/suachua-partner/lada`. Lada thấy → tạo đơn, lưu bằng chứng (`case_lookup_snapshot`,
  `nguon: "lada"`); Lada không thấy / lỗi → chỉ tạo khi người tạo tích "tự chịu trách nhiệm" (`xac_nhan_lada`). Đơn ghi `loai_ma = 'lada'`,
  `lada_tim_thay` 1/0; KTV trên đơn Lada khác KTV thùng chỉ cảnh báo, không chặn. Linh kiện đã đặt theo mã Lada (`dat_don_hang.ma_lada`) cũng
  được ưu tiên.
- 3 linh kiện của 1 đơn: **A** KTV chọn, **B** thực tế gửi về, **C** đổi mới — có đánh giá lệch A/B/C.
- **Chi tiết thùng — nhóm / sắp xếp đơn** (v1.167): khối "Đơn trong thùng" ghi "N đơn / tổng M LK" (M = tổng số lượng khai các đơn); chọn
  "Nhóm theo" mã sự cố (mã case / Lada) hoặc mã linh kiện (mỗi nhóm có đầu nhóm "x đơn · y LK") và "Sắp xếp" theo mã linh kiện / mã sự cố
  tăng hoặc giảm (mặc định thứ tự thêm vào thùng). Nhóm "Trạng thái LK" (v1.168): mỗi LK (đơn vị) xếp theo giai đoạn thực tế giống màn Tra cứu
  (đã vào phiếu trả → trạng thái phiếu trả; chưa → trạng thái đơn vị; đơn chưa tách → theo thùng: nháp / đang gửi / chờ Admin nhận / bị từ chối /
  huỷ / chờ xác nhận SL), nhóm xếp theo thứ tự quy trình; đơn có LK ở nhiều trạng thái hiện ở mỗi nhóm, đếm LK theo số đơn vị; KTV thấy nhãn rút gọn kiểu KTV. Chỉ đổi cách hiển thị trên máy (nhớ lựa chọn trong trình duyệt), không đổi dữ liệu / phiếu in.
- Huỷ / từ chối đơn: bắt buộc lý do. "Lùi lại" đơn, đổi linh kiện hàng loạt, tách SL đơn vị có sẵn cho Admin BH.
- **Kho từ chối thùng chưa về** (v1.145): thùng "Đang gửi về Kho" mà thực tế chưa nhận được → Kho (hoặc Admin BH làm hộ) bấm
  "⛔ Chưa nhận được", lý do bắt buộc → thùng về **nháp** của KTV (rời danh sách chờ Kho), cột `phieu_gui_bh.kho_tc_*` lưu lý do / người /
  lúc / số lần. KTV nhận ngay Web Push + thẻ đỏ trên cùng Trang chủ + banner trong chi tiết thùng + số việc `ktv_kho_tu_choi` (cả thông
  báo 12h); cảnh báo còn tới khi KTV gửi lại. Gửi lại vẫn qua quy tắc bước 1 (quá SLA từ lúc tạo thùng → phải giải trình). Kho thấy
  nhãn "Từng bị từ chối N lần" khi thùng về lại. Từ v1.233 thùng về nháp được báo sang khovan thành "Đã huỷ" (gửi lại → khovan mở lại "chờ").
- **Huỷ thùng đang gửi về Kho + mở lại** (v1.156): Kho / Admin BH bấm "🗑 Huỷ" trên thùng "Đang gửi về Kho" (thực tế không về, VD thùng
  AppSheet cũ), lý do bắt buộc → dùng chung logic huỷ thùng (`lib/tuChoiThung.ts`): thùng `da_huy` (`tu_choi_tt='da_huy'`, lý do / người / lúc
  ở cột `tu_choi_*`), đơn cha chưa tách → `huy_thung`, đơn Odoo gỡ về "Chưa gửi" (ghi "Đơn Odoo cũ: …" vào ghi chú, cron báo DVBH xoá).
  "↺ Mở lại" ở Thùng hàng › Từ chối › "Thùng đã huỷ" (Kho / Admin BH, lý do bắt buộc) áp cho mọi thùng đã huỷ: thùng về trạng thái trước
  khi huỷ (đọc nhật ký: đang gửi về Kho / Kho đã nhận chờ Admin), đơn về "Chờ xác nhận SL", gắn lại đơn Odoo cũ nếu chưa gắn đơn khác và chưa
  bị "Hủy đơn lỗi".
- **"Đơn của tôi" của KTV** (`GET /api/phieu-gui/don-cua-toi`): 1 thẻ / đơn cha, gồm cả đơn trong thùng nháp / đang về Kho; 3 tab Đang xử lý /
  Đã xong / Huỷ – từ chối + chip bước đang dừng. **Ô tìm có chữ thì tìm trên mọi đơn của KTV (cả 3 tab)** (v1.187), bỏ lọc tab / bước; số trên tab = số đơn khớp
  từng nhóm; bấm tab = xoá ô tìm, mở nhóm đó. **Bấm thẻ đơn → mở UI chi tiết đơn** (đơn vị cần bổ sung ưu tiên, rồi đơn vị đầu; v1.188); đơn chưa được
  Admin tách đơn vị (thùng nháp / đang về / Kho mới nhận) thì mở thùng. **Bấm mã 📦 thùng trên thẻ → mở thùng**; dải xanh "📬 … đang trả về" → mở phiếu trả
  để xác nhận đã nhận (nhiều lần trả thì chọn). Áp cả thẻ đơn ở Trang chủ "Việc của tôi".
- **Popup cảnh báo tồn quá 7 ngày cho KTV** (v1.172): mỗi lần KTV / CTV / Trạm mở app (1 lần / phiên) mà còn linh kiện nằm trên hệ thống quá 7 ngày
  chưa gửi — đơn Odoo chờ gửi chưa vào thùng (tính từ ngày tạo trên Odoo) hoặc đơn trong thùng nháp chưa gửi (tính từ ngày tạo đơn Odoo gốc / lúc
  thêm vào thùng) — hiện popup "cần xử lý gấp" (`GET /api/odoo-don/canh-bao-7-ngay`). Đơn **hãng khác** (hãng không phải Karofi / Livotec / Korihome;
  hãng Admin chốt, chưa chốt theo case CRM; chưa rõ hãng thì không gắn cờ) tô đỏ, lên đầu. Link: danh sách đơn Odoo tick sẵn đơn quá hạn; mở thẳng thùng nháp.
- **Thời gian tồn của thùng** (v1.146): thanh "⏱ Tồn N thùng" trên danh sách thùng đang về Kho (Kho, Admin BH) và thùng Kho đã nhận
  chờ Admin nhận nội bộ: 4 mức Dưới 1 ngày / 1–2 / 2–3 / Trên 3 ngày (ngày làm việc 8h, `GET /api/kho/thung-ton`), bấm mức để lọc
  (`?ton=`, `tonFilter`), kèm thùng tồn lâu nhất. Danh sách xếp thùng cũ nhất lên đầu; huy hiệu ghi "Tồn x ngày y giờ" màu theo SLA
  bước (bước 2 = 56h LV; từ 17/12/2026 bước 2 chỉ theo dõi — không ai giải trình, Kho nhận thùng trễ không phải nhập lý do chậm). KTV thấy "Chờ Kho nhận · đã gửi x ngày" (đỏ khi quá SLA). Mốc: thùng đang về = lúc KTV gửi; chờ Admin = lúc Kho nhận.
- **Tự đóng đơn chờ NV sửa** (v1.205, tách mốc từ v1.245): đơn vị "Chờ NV sửa" đã giao NV, không khoá do lượt mở, không còn đề xuất luồng cũ chưa xuất →
  cron 15 phút đóng "Đã sửa xong — Đã bàn giao máy (kết thúc luôn)", không qua Kho / Kế toán, khi NV chưa nộp kết quả quá 1 trong 3 mốc (ngày lịch, Cài đặt › SLA từng bước, 0 = tắt):
  (A) **không đặt linh kiện nào** — quá **7 ngày** từ lúc giao NV; (B) có đặt và **mọi linh kiện đã nhận hàng** (luồng cũ: Kho đã xuất; app Đặt LK: NV đã xác nhận nhận) —
  quá **1 ngày** từ lần nhận cuối; (C) lưới an toàn cũ — đủ linh kiện quá **30 ngày** từ lần cấp cuối, lần cấp qua app Đặt LK Kho đã gửi mà NV chưa bấm "Đã nhận" thì hệ thống
  tự xác nhận (Kho chưa gửi → chưa đóng). Nhật ký đơn ghi rõ lý do theo nhóm. Mỗi lượt tối đa 15 đơn.
- **QL NV sửa chữa** (`la_ql_nv`, v1.204): mọi quyền NV sửa chữa + xem / thao tác (nộp kết quả, đóng ca, đề xuất / sửa / huỷ LK, đã nhận LK) trên mọi đơn vị đã giao
  NV thuộc **miền** của tài khoản (ô Miền ở Người dùng; chưa gán / cả 2 = mọi miền); nhận việc giải trình bước NV trong miền. Phạm vi: `lib/qlNv.ts` (`nvPhamVi`, `qlNvDuoc`).
- **Tự huỷ thùng không về Kho** (v1.202): thùng đang gửi (Kho chưa nhận, không đang từ chối) quá 10 ngày lịch kể từ lần gửi cuối → cron huỷ, lý do "Không có hàng
  về kho" (đơn cha `huy_thung`, đơn Odoo về Chưa gửi, báo KTV). Số ngày ở Cài đặt › SLA từng bước (0 = tắt). Thùng huỷ khi chưa về Kho: KTV chủ thùng / người tạo hộ /
  Admin BH / Kho bấm "↻ Gửi lại" → thùng về nháp (đơn đã gửi bằng thùng khác giữ huỷ), KTV xác nhận gửi lại như thường.
- **SLA = giờ làm việc** (từ 12/2026, v1.200): chỉ đếm trong khung giờ cài đặt (mặc định T2–T6 8:00–12:00 + 13:00–17:00, T7 8:00–12:00, CN nghỉ;
  1 ngày = 8h). Mốc mặc định (giờ LV): KTV đóng thùng 8 · Kho tiếp nhận 56 (cảnh báo 40) · Admin tiếp nhận nội bộ 4 · từ chối thùng 8 · xác nhận SL 4 ·
  phân loại 4 · KTV bổ sung 8 · NV sửa 16 · Admin xác nhận hoàn tất 8 · lập phiếu trả (chờ gộp / nháp) 4 · Kế toán duyệt 8 · Kho gửi trả 8 · KTV nhận 24 ·
  Kho đánh giá khiếu nại 8 · chuyển Giám sát 8. Cảnh báo "sắp hết hạn" (vàng) = 2h cuối, quá SLA (đỏ) = cổng lý do chậm + giải trình. Sửa ở Cài đặt ›
  SLA từng bước (SLA, mốc cảnh báo, khung giờ). Lọc "quá hạn / nguy hiểm / tồn 1–3 ngày" = 8 / 24 / 8–16–24h LV. Bấm số giờ SLA để ghi lý do chậm.
- Giải trình bước quá SLA (hộp "📝 Giải trình"): chọn lý do chậm + **phân loại lỗi** bắt buộc (Lỗi nội bộ / Lỗi đối tác / Lỗi của tôi / Khác).
  Khác "Lỗi của tôi" thì bắt buộc **bằng chứng**: mô tả chữ hoặc ảnh (ảnh lưu Google Drive, D1 chỉ lưu link). Lý do chậm chọn ở cổng SLA
  (tự ghi giải trình vai BO) không có phân loại lỗi.

- **Thêm nhiều linh kiện 1 lần** (v1.254): tích nhiều linh kiện cho 1 mã case → mỗi linh kiện 1 đơn riêng (gửi lần lượt). Số lượng, mô tả lấy theo ô chung, sửa riêng từng dòng được;
  loại đối trừ + ảnh dùng chung. Có linh kiện trùng → phải bỏ dòng đó. Lỗi giữa chừng: đơn đã lưu giữ nguyên, form còn lại phần chưa gửi.
- **Thêm đơn vào thùng nháp không tạo trùng** (v1.175): server chèn đơn có điều kiện (không có đơn còn hiệu lực cùng case + linh kiện); app gặp báo trùng
  mà đơn trùng nằm trong chính thùng đang mở → coi như lần gửi trước đã lưu, tải lại danh sách.

## 3B. Sửa chữa tại kho qua app đối tác (v1.212 — mặc định TẮT)

- Cài đặt hệ thống › tab "Kết nối app" › "🏭 Sửa chữa tại kho (app đối tác)" (`sync_state` `sc_kho_cau_hinh` = bật + URL; Admin hệ thống sửa). Tắt = luồng NV nội bộ như cũ.
- Bật: mỗi lượt đơn vị vào `cho_chan_doan` (phân loại / xử lý nhanh / hàng loạt / yêu cầu làm lại / lùi về NV) → 1 dòng `sc_kho_ca` + `POST` `mo_ca` (toàn bộ dữ liệu đơn) sang URL đối tác,
  header khoá `SC_KHO_PUSH_KEY`; lỗi → cron 15 phút gửi lại (tối đa 96 lần). Đơn đã ở bước NV trước khi bật không bị ảnh hưởng.
- Lượt mở (`cho_day` / `da_day`) = **đơn bị khoá**: `POST /api/nv/don-vi/:id/chan-doan` trả `KHOA_SC_KHO`, tự đóng ca 30 ngày bỏ qua, FE ẩn nút nộp kết quả. Vẫn đề xuất LK được.
- Đối tác gọi `POST /api/partner/sc-kho/ket-qua` (khoá `SC_KHO_NHAN_KEY`): tiến độ `da_tiep_nhan` / `dang_kiem_tra` / `dang_sua` / `cho_linh_kien` / `tam_dung` chỉ cập nhật hiển thị;
  kết quả cuối `da_sua_xong` / `khong_sua_duoc` / `khong_loi` / `kiem_tra_tu_van` (bắt buộc người sửa + ngày sửa xong) → lượt `xong`, áp như NV nộp: tự xác nhận đã nhận LK
  (lỗi chỉ ghi nhật ký), huỷ đề xuất chờ cấp, `ghi_chu_nv` ghi người sửa / ngày / mã ca đối tác; sửa xong → tự vào phiếu trả sang Kho (người tạo phiếu = NV được giao),
  `ban_giao` → kết thúc luôn; khác → Chờ Admin xác nhận. Chống trùng `ma_su_kien`; mọi lời gọi lưu `sc_kho_su_kien`.
- Admin BH: "📤 Đẩy lại", "🔓 Gỡ khoá" (lý do; lượt `huy`, báo đối tác `huy_ca`, đơn ở lại NV nội bộ). Lùi đơn khỏi bước NV → tự huỷ lượt; lùi về NV → lượt mới.
- Mã: `lib/scKho.ts`, `routes/partnerScKho.ts`; tài liệu đối tác `du an sua chua bao hanh/API-Sua-chua-tai-kho-doi-tac.html`.

## 3C. Kéo kết quả từ app Sửa chữa tại kho theo mã case CRM (MAY-00982, v1.252 — mặc định TẮT)

- App này **gọi API lô hàng** của app Sửa chữa tại kho (bản 1.2, tài liệu https://sua-chua-tai-kho.web.app/thiet-ke/api-doi-tac.html), chỉ đọc. Cài đặt hệ thống › tab "Kết nối app" › "🔄 Kéo kết quả từ app Sửa chữa tại kho"
  (`sync_state` `sc_kho_keo_cau_hinh` = bật + URL `…/api/doi-tac/v1/lo-hang`; Admin hệ thống sửa, "↻ Kéo ngay" chạy 1 lần kể cả khi tắt và **ghi kết quả thật**);
  khoá `X-API-Key` = secret `SC_KHO_KEO_KEY`, chưa nạp thì không gọi.
- Cron 15 phút (chạy TRƯỚC tự đóng ca theo mốc thời gian): gom mã case CRM của đơn vị đang "Chờ NV sửa" (đã giao NV, không có lượt đẩy 3B đang mở) → `GET ?id_crm=…` ≤ 50 mã / lượt
  → đọc `duLieu[]`, mỗi lô 1 khối `ketQuaSua`.
- Ghép qua `ketQuaSua.maCase`: chỉ tự áp khi case có **đúng 1 lô và 1 dòng đang chờ NV** (API không có mã linh kiện). Nhiều lô / nhiều dòng, lô đã áp cho đơn vị khác, hoặc lô xong
  trước khi đơn vị được tạo → báo lỗi ở Cài đặt, Admin xử lý tay. Case không có lô (kể cả lô khách lẻ, API không trả) → không đổi gì.
- Quy đổi (chủ hệ thống chốt 26/12 + 29/12/2026):
  - `sua_xong` + bàn giao `khach_nhan` / `khach_den_lay` → kết thúc luôn; `sua_xong` còn lại (chưa bàn giao, gửi hàng, chuyển bộ phận, giao người ngoài) → phiếu trả sang Kho (lô "gửi hàng" bên kia = máy về Kho).
  - `khong_sua_duoc` (mọi lô trả hàng, kể cả khách huỷ / từ chối báo giá) → Chờ Admin xác nhận, ghi chú có lý do thật.
  - Đang xử lý → chỉ lưu tên bước, ghi nhật ký khi đổi, hiện ở chi tiết đơn. Lô API ghi "B5 Lên đơn CRM" thì lấy bước con đang mở: b10 → "Chờ linh kiện về", b11 → "KTV đang sửa chữa" / "Tạm dừng sửa chữa", b9 → "Chưa đặt linh kiện"; bước khác giữ tên API. Lô huỷ → báo lỗi, không áp.
- Người sửa = `ketQuaSua.ktvLada` (tên KTV trên Lada; API không ghi người làm bước KTV sửa chữa `b11`). Sửa xong mà thiếu tên hoặc thiếu giờ xong (lô cũ) → báo lỗi, không áp, không lấy người kiểm tra thay.
  Lô trả hàng chưa qua bước sửa → ghi "Không qua bước sửa · Lô đóng: …".
- Chống áp trùng: chỉ áp khi `capNhatLuc` mới hơn lần đã áp. Lỗi gọi API → lần sau thử lại; lỗi liên tục > 1 ngày → thẻ Cài đặt báo đỏ. Lần kéo gần nhất lưu `sc_kho_keo_lan_cuoi`.
- "👁 Xem thử" (v1.249, Admin hệ thống, chạy cả khi tắt): gọi API thật, cùng luật ghép + quy đổi, hiện từng đơn "Sẽ làm" gì + lý do không áp; **không ghi gì**
  (đơn, nhật ký, `sc_kho_keo`, lần kéo gần nhất đều giữ nguyên). Cần lưu URL + nạp khoá trước.
- Mã: `lib/scKhoKeo.ts`, `routes/adminBH.ts` (`/admin/sc-kho/keo`, `/chay`, `/xem-thu`), FE `screens/qtri/ScKhoKeoCard.tsx`; bảng `sc_kho_keo` (migration 0050); BRD `docs/yeu-cau/MAY-00982.md`.
  File `API-Keo-ket-qua-Sua-chua-tai-kho.html` là đặc tả đề nghị cũ (POST), không còn dùng.

## 4. Cấp linh kiện sửa chữa (từ 16/11/2026 xử lý hoàn toàn ở app Đặt linh kiện)

- NV / Admin BH tạo đề xuất ở đây hoặc NV đặt trực tiếp trên app Đặt linh kiện; đơn bên app LK là nơi duy nhất Kế toán / Kho xử lý.
  Đơn tạo ở hệ nào thì chỉ sửa được ở hệ đó, và chỉ khi Kế toán chưa xử lý.
- **Loại cấp linh kiện** theo đơn BH (`loaiDeXuatSuaChua()`, có bản sao FE và bên app LK — đổi 1 nơi đổi cả 3): hết BH → **MUA HÀNG SỬA CHỮA**
  (NV chuyển tiền như đơn mua); còn BH + đối tác Karofi → **HỖ TRỢ SỬA CHỮA 0 ĐỒNG**; còn lại → **CÔNG NỢ SỬA CHỮA**. Ưu tiên trước bảo hành (v1.154): Admin BH duyệt hướng xử lý **Dịch vụ tính phí** → **MUA HÀNG SỬA CHỮA**
  dù đơn còn bảo hành. Đây là loại GỢI Ý — từ v1.152 (app Đặt LK v1.547) NV được chọn loại khác trên app Đặt LK (VD sản
  phẩm hết BH nhưng linh kiện bên trong còn BH); lần cấp chọn khác gợi ý lưu `lk_loai_goi_y` + lý do và hiện cảnh báo đỏ "Khác loại gợi ý".
- Đối tác = danh mục `doi_tac_bh` (tự nạp từ CRM, đánh dấu Karofi); Hãng = chữ CRM, Admin BH sửa được. Giá trị hiệu lực (Admin chốt > bằng chứng case DVBH) hiện thành cột Hãng / Đối tác
  trên bảng Tra cứu và bảng Admin BH (lọc chọn nhiều, sắp xếp). Cron 15 phút hỏi lại DVBH cho case còn thiếu Hãng / Đối tác (40 case / lần, mỗi case ≤ 1 lần / ngày).
- **Không còn báo thiếu hàng** (v1.176, 30/11/2026): cần linh kiện thì luôn "+ Đề xuất linh kiện" — kể cả khi kho hết; app Đặt LK tự kiểm tồn theo luồng của nó
  (đủ → tự duyệt vào phiếu; thiếu → "Chờ hàng" + ticket thiếu hàng TLK do Kho / Mua hàng xử lý; hàng về tự duyệt). Lý do chậm "Không có linh kiện" /
  "Hết hàng tồn kho" chỉ còn là lý do chậm, không tạo yêu cầu thiếu hàng; nút báo thiếu bỏ (API 410).
- **Ticket thiếu hàng cũ (THB) tự chuyển thành đơn đặt** (`lib/thbSangDat.ts`, cron 15 phút + nút Admin BH "⇢ Chuyển thành đơn đặt" ở tab 📦 Thiếu hàng):
  ticket còn mở hoặc "Hàng đã về" chưa đề xuất, của đơn vị `cho_chan_doan` đã giao NV → đề xuất DX = đơn đặt bên app Đặt LK (kèm mã THB); app Đặt LK chép
  tiến độ (Kho tiếp nhận / Chờ Mua hàng / Mua hàng đã đặt, ngày dự kiến, mã EO) sang TLK mới rồi đóng THB. Đã có đề xuất cùng mã → chỉ đóng ticket.
  Đơn vị chưa tới bước sửa → chờ tới mới chuyển. Lỗi → ghi `loi_gui` "CHUYEN_DAT_LOI…", thử lại sau 2 giờ. Tab 📦 Thiếu hàng + khối trong chi tiết đơn
  chỉ còn xem lịch sử / rút lại ticket cũ.
- **Đơn không ở bước NV sửa — đề xuất linh kiện đặt bù** (v1.179, mở rộng v1.181): khối "📦 Thiếu linh kiện — đặt hàng" ở chi tiết đơn vị, Admin BH / qtri bấm
  "+ Báo thiếu linh kiện" (v1.183; ở bước NV sửa nút của Admin BH là "+ Báo thiếu LK hộ NV" = đề xuất cấp LK hộ NV) khi đơn vị chưa kết thúc, không ở bước NV sửa (chờ phân loại / cần xem lại / chờ KTV bổ sung / chờ Admin xác nhận / chờ gộp phiếu trả),
  hướng khác Từ chối / Chuyển kho, phiếu trả chưa có hoặc nháp / chờ KT duyệt (KT duyệt rồi thì khoá). Bước NV sửa dùng đề xuất cấp LK cho NV. App Đặt LK kiểm
  tồn kho công ty của miền: còn đủ → không đặt (ghi nhật ký); thiếu → ticket THB chờ hàng (nguồn `doi_tra`) cho Kho / Mua hàng đặt bù về kho, tiến độ đồng bộ
  về. KHÔNG tạo đơn xuất kho — linh kiện vẫn xuất qua phiếu trả. Đơn vị sau đó sang NV sửa → ticket đang mở tự thành đơn cấp LK cho NV (`lib/thbSangDat.ts`).
- Cảnh báo "Hàng đã về — chờ đề xuất" và bắt lý do không dùng (`409 LK_DA_VE_CHUA_DUNG`, v1.164–v1.165) vẫn còn trong mã nhưng chỉ áp ticket cũ chưa kịp
  chuyển (tự hết sau khi hệ thống chuyển thành đơn đặt).

## 5. Xác nhận tiêu hao & trừ công nợ sửa chữa

- Chỉ đơn CÔNG NỢ SỬA CHỮA: NV xác nhận đã nhận → Admin BH xác nhận số dùng + xử lý xác (trả đối tác / lưu kho / tiêu huỷ / thất lạc —
  thất lạc có trừ hay không do Admin chọn) → app LK **tự tạo đơn "TRỪ CÔNG NỢ - SỬA CHỮA"** (và "TRẢ HÀNG CÔNG NỢ - SỬA CHỮA" cho
  phần không dùng) đi thẳng Kế toán, không qua Tác nghiệp. Sửa / huỷ xác nhận được tới khi Kế toán chốt.
- HỖ TRỢ SỬA CHỮA 0 ĐỒNG: không trừ công nợ nhưng vẫn xác nhận xác. MUA HÀNG SỬA CHỮA: không xác nhận xác.

## 6. Trả xác linh kiện

**Luồng trả xác độc lập với luồng sửa chữa** (chốt 09/12/2026): xác linh kiện thay khi sửa chữa trả được ngay khi đã có xác, **không chờ sản phẩm sửa xong** — Admin BH xác nhận tiêu hao (tab "NV đang giữ", đơn còn ở Chờ NV sửa) với xác "Trả đối tác" → xác vào Xác chờ gom → gom thùng → Kế toán duyệt như mọi xác; NV vẫn sửa tiếp / nộp kết quả / đóng đơn bình thường, trạng thái xác không chặn đơn và trạng thái đơn không chặn xác (`XAC_DX_CHO_GOM` không xét trạng thái đơn vị).

Xác chờ gom (đơn vị Đổi mới **hoặc Xác nhận trừ công nợ** (v1.166 — trừ nợ là trừ công nợ KTV, xác vẫn có; hai hướng này bắt buộc chọn xử lý xác khi phân loại,
nút nhanh mặc định "Trả đối tác") / **Huỷ / từ chối** (v1.215 — xử lý xác TUỲ CHỌN: mặc định "Không xử lý xác" như cũ, form huỷ (phân loại / nút nhanh /
hàng loạt) hiện ô nhắc chọn lại; đơn đã huỷ đổi được ở chi tiết đơn, kể cả bỏ chọn; loại xác "Huỷ / từ chối") / sửa có thay LK, xử lý xác "Trả đối tác", tính theo linh kiện B) → thùng trả xác `TX-…` (`nhap` →
`cho_ke_toan` → `da_duyet`; bắt buộc mã EO + ≥ 1 xác; 1 thùng 1 miền, 1 đối tác) → Kế toán duyệt (hoặc trả lại có lý do). Thêm / bớt xác
tới khi Kế toán duyệt (Kế toán không duyệt thùng rỗng); xác trong thùng thì không đổi xử lý xác / không lùi đơn. Luật 1 miền 1 đối tác áp cả bấm tay lẫn
import Excel (thùng mới từ import lấy đối tác + miền của xác đầu). Người gom "Huỷ gửi KT" khi chưa duyệt; thùng nháp rỗng xoá được. Kết quả ngoài thùng:
tiêu huỷ / thất lạc / không có xác / đã trả ngoài (+ "Lưu kho" ghi từ xác nhận tiêu hao) → tab "Đã xử lý khác", đưa lại chờ gom được; đơn trước
01/11/2026 coi như đã xử lý ngoài (cron 15 phút tự đánh dấu cả đơn cũ phân loại muộn). Hướng dẫn: `du an sua chua bao hanh/Huong-dan-Tra-xac-linh-kien_25-11-2026.html`.
BBBG (biên bản bàn giao): nút "⬇ Tải BBBG" trong chi tiết thùng sinh Excel 3 sheet (BBBG theo mẫu công ty — 1 mã B 1 dòng, cột Kiện, mã case ×n,
chữ ký; Chi tiết xác; Theo kiện); thùng chưa KT duyệt ghi "BẢN NHÁP". Mỗi xác trong thùng có **số kiện** (`xac_kien`, ghi hàng loạt trong chi tiết
thùng khi Nháp / Chờ KT; bỏ khỏi thùng thì xoá kiện). BBBG lập tay → "⬆ Import BBBG" (tab Xác chờ gom; Admin BH + Trả xác trong phạm vi đối tác):
mỗi mã case = 1 xác, ghép 1–1 qua 3 lượt mã B → mã A/C → lệch mã (`lib/ghepBbbg.ts`), kết luận theo trạng thái xác (khớp chờ gom / khớp A/C /
lệch mã / trong thùng khác / đã trả / đã có kết quả / không phải xác trả / chưa đủ ĐK / thừa / không có); chỉ dòng khớp (+ A/C nếu tick) qua được
luật thùng mới vào thùng (có sẵn hoặc tạo mới), ghi kiện theo ô "Số thùng" (ô gộp áp cho cả nhóm). Quy trình: `du an sua chua bao hanh/Quy-trinh-doi-chieu-BBBG-tra-xac_26-11-2026.md`.

**Kiểm soát xác / đối chiếu tồn kho xác** (v1.174, tab "📊 Kiểm soát xác" + "📋 Tất cả xác" — `GET /api/tra-xac/kiem-soat`, `/xac?nhom=tat_ca`):
tình trạng xác = chờ gom (chưa thùng, chưa kết quả) · trong thùng nháp · chờ KT duyệt · đã trả (thùng KT duyệt) · xử lý khác (có kết quả ngoài thùng).
"Chưa trả" = 3 trạng thái đầu; tuổi = số ngày lịch từ **ngày phát sinh xác** (đơn vị KTV gửi: Kho nhận thùng, không có thì lúc tạo đơn vị; xác sau sửa
chữa: Admin xác nhận tiêu hao / Kho xuất LK); mốc (v1.191) < 30 ngày / 30 – < 60 / 60 – 90 / > 90 (dưới 1 · 1 – 2 · 2 – 3 · trên 3 tháng; link cũ `moc=1_3t` tự đổi thành 2 mốc giữa). Bảng **tồn theo mốc × miền** (MB / MN / chưa khai báo + dòng Tổng) ở thẻ "Xác chưa trả đối tác": "chưa xử lý" = chưa trả (chờ gom + thùng nháp + chờ KT duyệt) — xác đã trả hoặc đã có kết quả ngoài (tiêu huỷ / thất lạc / không có xác / trả ngoài / lưu kho) là đã xử lý; bấm ô → Tất cả xác lọc `tt` + `moc` + `mien`. Tốc độ trả theo đối tác = TB ngày phát sinh → KT duyệt thùng. Tốc độ KT
duyệt = TB **giờ làm việc** (bỏ Chủ nhật + chiều thứ 7 từ 12:00, `gioLamViecBetween`) mỗi lần gửi KT → KT duyệt / trả lại (bỏ "Huỷ gửi"). Phạm vi theo miền; vai trò Trả xác chỉ đối tác được gán.

**Cảnh báo tồn trả xác** (v1.173, thẻ "Cảnh báo đơn tồn" — `lib/canhBao.ts`): "Xác tồn chưa vào thùng trả đối tác" (Admin BH, điều kiện = Xác chờ gom,
cảnh báo > 30 ngày lịch tính từ ngày phát sinh xác, đỏ > 60 ngày) và "Thùng trả xác chờ Kế toán xác nhận" (Kế toán + Admin BH theo dõi, cảnh báo > 16 giờ làm việc (bỏ Chủ nhật + chiều thứ 7), đỏ > 32h;
mốc = `gui_kt_luc`) và "Thùng trả xác nháp chưa gửi Kế toán" (v1.177, Admin BH, thùng `nhap` đã có ≥ 1 xác; cùng ngưỡng 16h / 32h giờ làm việc;
mốc = lúc Kế toán trả lại, không có thì lúc tạo thùng). Các giai đoạn khác giữ ngưỡng 24h / 72h.

**Mã EO thùng trả xác + nhắc việc Admin BH** (hiện trạng v1.190): mã EO nhập tay trong chi tiết thùng (hoặc khi tạo thùng — không bắt buộc lúc tạo),
**bắt buộc khi bấm "Gửi Kế toán"** (nút khoá, dòng chữ "Nhập Mã EO để gửi Kế toán"); app không có trường "mã MISA" cho thùng trả xác.
"Thùng chưa có mã EO" = thùng `nhap` đã có ≥ 1 xác, `ma_eo` trống (`THUNG_CHUA_EO_SQL`, `lib/xac.ts`; đếm `admin_thung_xac_chua_eo`). Nhắc Admin BH / Trả xác:
**popup khi mở app** (1 lần mỗi phiên, chỉ tài khoản Admin BH / Trả xác, liệt kê thùng cũ nhất trước, nút "Nhập mã EO" mở thẳng chi tiết thùng —
`NhacMaEo.tsx`, `GET /tra-xac/thung?trang_thai=nhap&chua_eo=1`) · pill đỏ "⚠ n chưa EO" trên tab Thùng nháp · mục đỏ "Thùng trả xác chưa có mã EO" trên
Trang chủ · số trên menu Trả xác (cộng với thùng KT trả lại) · Cảnh báo tồn (thùng nháp có xác > 16h giờ LV) · Trang chủ "📦 Thùng trả xác nháp".
Không có thông báo đẩy / việc eOffice riêng cho mã EO.
Số trên tab màn Trả xác (`useWorkload`, đếm phía server theo miền / đối tác được gán như danh sách): Xác chờ gom = `admin_xac_cho_gom` ·
Thùng nháp = `admin_thung_xac_nhap` (mọi thùng nháp, gồm KT trả lại) + pill `admin_thung_xac_chua_eo` · Chờ KT duyệt = `ketoan_thung_xac` (Kế toán / Admin hệ thống) hoặc
`admin_thung_xac_cho_kt` (Admin BH / Trả xác — chỉ để hiện số, không lên Trang chủ / menu / thông báo). Kiểm soát xác, Tất cả xác, Đã duyệt, Đã xử lý khác không có số.

## 6B. Đối chiếu công nợ linh kiện đối tác (TDH-007 · 3TNV-2601268 — ĐANG LÀM, chưa deploy, chưa có màn hình)

Làm theo BRD bản 7 (`thiet-ke/doi-chieu-cong-no-doi-tac.html`), chia 11 phần (bảng ở `nhat_ky_lam_viec.md` 31/12/2026). Mới xong phần 1: bảng dữ liệu + hàm tính; chưa nơi nào trong app gọi tới.

- **Cách tính duy nhất**: `doiSoat()` ở `backend/src/lib/doiChieu.ts` (hàm thuần). Theo từng đối tác, từng mã hàng: Lệch chưa rõ = Tồn 3T + Xác trả sau ngày số liệu + Xác treo − Số đối tác; mọi mã bằng 0 là Khớp
  (hai mã lệch ngược nhau vẫn là Có lệch). Đối tác = đầu mã hàng (BH002-034 → BH002), đuôi -C là dòng riêng.
- Xác trả sau: ngày trả > ngày số đối tác và ≤ ngày tồn 3T → cộng; số đối tác mới hơn tồn → trừ ngược. Xác chờ gom / thùng nháp / chờ duyệt / Kế toán đã duyệt mà chưa trả: không vào công thức, chỉ dùng gợi ý lý do.
  Xác lưu kho / tiêu huỷ / thất lạc / không có xác: cột riêng, không cộng.
- Xác treo: đóng trước theo bằng chứng của bên còn thiếu (ngày ghi sổ không muộn hơn ngày số liệu của bên đó), tính lệch sau; xác đã treo không tính ở "trả sau". Loại "chờ điều chỉnh sổ" chỉ đóng khi vừa có xác nhận
  vừa khớp số. Số và bằng chứng mâu thuẫn → `canKiem`, không tự chọn hộ. Sang kỳ thứ 3 → `treoQuaHan`.
- Chưa có số đối tác → `chua_co_so`, không điền số 3T thay; mã lạ / trùng / âm / của đối tác khác, thiếu tồn → `loi_du_lieu`. Tồn cũ quá 3 ngày, hai số khác ngày → cảnh báo, vẫn lập.
- Bảng (migration 0052): `dccn_doi_tac`, `dccn_lich` (mặc định TẮT; chung 5 / 8 / 12 / 15, BH004 6 / 10 / 14 / 15, Chủ nhật sang thứ Hai), `dccn_ky`, `dccn_ban` + `dccn_dong`, `dccn_treo`, `dccn_nhat_ky`.
  Bản báo cáo, dòng đối chiếu, nhật ký chỉ ghi thêm (trigger chặn sửa / xoá); từ bản 2 bắt buộc mã EO; xác treo không xoá, chỉ đóng có lý do.

## 7. Lịch chạy tự động

Cron mỗi 15 phút (`*/15 * * * *`) điều phối: đồng bộ đơn Odoo về app và đẩy trạng thái về DVBH theo các đợt trong ngày, danh bạ KTV /
khu vực từ app Đặt linh kiện mỗi giờ, ETX nhân sự (01:00), top linh kiện (02:00), báo cáo BO 1 lần / ngày, **thông báo tổng hợp 12h trưa**
theo vai trò (push + chuông), tự đóng phiếu trả 14 ngày, tự đánh dấu "đã xử lý ngoài" xác đơn trước 01/11/2026, **đẩy việc cần giải trình sang App Nhiệm vụ eOffice 30 phút / lần**. Chi tiết thứ tự: mục 12 của `Luong-Quy-Trinh-Tong-Bao-Hanh.html`.

## 8. Kết nối hệ khác

| Hệ | Nội dung |
|---|---|
| App Đặt linh kiện (`linh-kien-app`) | Danh mục LK / danh bạ KTV / khu vực (kéo về), phân loại LK (đẩy ngược), ticket thiếu hàng bảo hành, cấp linh kiện + trừ công nợ sửa chữa, gợi ý đơn BH (Service Binding + khoá đồng bộ) |
| DVBH | Tra case CRM, API luồng gửi bảo hành của 1 ca (case-timeline — từ v1.169 kèm tiến độ trả xác từng đơn vị: trạng thái xác + thùng TX; v1.170 thêm xác linh kiện sau sửa chữa; DVBH hiện ở bước 7–8 Chi tiết ca), đẩy trạng thái đơn Odoo + tóm tắt gửi BH theo ca (`lib/tomTatCa.ts`: số LK, giai đoạn thấp nhất, lần gửi xe cuối, thời gian xử lý lâu nhất; bỏ đơn huỷ / từ chối; chỉ ca có thay đổi, cùng request 15 phút) |
| Odoo | Kéo đơn bảo hành về, xuất file import kết quả |
| khovan | Đẩy thùng khi gửi thật; từ v1.216 khovan là nơi Kho nhận hàng ("Giao nhận tại kho"): khovan gọi `/api/partner/kho-action` — `ping`, `thung-dang-gui` (thùng đang về Kho để tick), `phieu-gui/trang-thai` (đối chiếu Admin BH đã nhận), `phieu-gui/:id/tiep-nhan` (`actor_email` = tài khoản Kho thật → ghi email vào người nhận kho; `bao_su_co` tuỳ chọn). Kho vẫn tiếp nhận được trực tiếp trên app này. **Từ v1.233 (14/12/2026) báo mọi bước về khovan** (`lib/khovanPushClient.ts` `baoThungKhovan` / `baoPhieuTraKhovan`: đọc trạng thái hiện tại → `POST khovan /api/v1/inbound/orders/:id/status`, best-effort): Kho tiếp nhận / báo sự cố (cả qua khovan), huỷ / mở lại / gửi lại thùng, KTV đồng ý huỷ; phiếu trả: Kho gửi, huỷ gửi, kết thúc không gửi, Kho xác nhận thay, KTV nhận, Kế toán trừ công nợ. Bảng ánh xạ trùng khovan `src/lib/raSoatDem.ts`. Cron tự đóng / tự huỷ không báo — khovan rà soát 00:00 giờ VN qua `GET /phieu-gui/trang-thai`, `GET /phieu-tra/trang-thai`, `GET /ra-soat/dang-mo` (thùng `da_gui` + phiếu trả `da_duyet_ke_toan`, khovan tạo bổ sung mã còn thiếu). **Từ v1.236 (14/12/2026)** mọi lần đẩy / báo trạng thái gửi kèm **khu vực** (BH-: miền thùng; TR-: miền phiếu trả, trống → miền đơn bảo hành), **PXK** (TR-: mã MISA "PXK…") và **mã sự cố** (case_id các đơn) — `thongTinKhovan`; API rà soát trả thêm 3 thông tin này; `GET /ra-soat/mien-case?ids=` (miền theo mã sự cố, khovan dùng tính khu vực đơn trả của app Đặt LK); **từ 15/12/2026** `POST /phieu-tra/:id/kho-in` (15/12/2026 — khovan đánh dấu Kho đã in phiếu trả; cờ `kho_da_in` cũng gửi kèm bản tin trạng thái + `/phieu-tra/trang-thai`, đồng bộ 2 chiều); `GET /tra-ma-yeu-cau?id=` — khovan tra 1 mã case DVBH / mã Lada cho ô "Mã yêu cầu" ở Nhận hàng / Sửa phiếu (cùng đường tra màn thêm đơn đổi trả: `lookupCaseEx` trước, dạng Lada → `traLada`), trả `{ ma, loai, found, loi, preview }` rút gọn; **từ 16/12/2026 (SLA + giải trình bước Kho trên khovan)** `GET /sla/dang-mo` — mọi thùng / phiếu trả đang ở bước chủ Kho có giải trình BO (2, 10, 11B), không lọc miền, kèm `han` (mốc tính + SLA giờ làm việc), `qua_han` (cùng luật tạm dừng / gia hạn), giải trình mới nhất của lần dừng hiện tại, bảng SLA + lý do chậm hợp bước Kho; `POST /giai-trinh` — Kho giải trình trên khovan ghi ngược về `giai_trinh_bh` (vai BO, người = `actor_email`, chỉ bước chủ Kho, ảnh là link sẵn), dùng chung `ghiGiaiTrinh()` với hộp Giải trình của app |
| App sửa chữa tại kho (đối tác, v1.212) | Bắn ca `mo_ca` / `huy_ca` khi giao NV (đơn khoá); nhận tiến độ + kết quả cuối qua `/api/partner/sc-kho/ket-qua` — mục 3B |
| ETX nhân sự | Tự duyệt / khoá tài khoản |
| App Nhiệm vụ eOffice (Cổng nhiệm vụ `taskFeedNhan`, mã app `bao-hanh-quan-tri`, secret TASK_FEED_KEY) | Việc **quá SLA bước, chưa ai giải trình** (cùng luật màn "Cần giải trình"), gửi ảnh chụp đủ 30 phút / lần (`lib/viecGiaiTrinhCong.ts`). Người nhận: bước Kho / Admin BH / Kế toán → mọi tài khoản giữ vai đó cùng miền (chưa gán / Cả 2 miền thấy hết, đơn chưa khai báo miền hiện cho mọi miền); bước NV sửa → NV được giao (người kiêm Admin / Kho / KT nhận cả bước NV theo miền); bước KTV giữ quá SLA + thời gian chuyển GS → Giám sát khu vực của KTV. KTV và Admin hệ thống (chỉ cờ quản trị) không nhận. id việc = `GT-<mã thùng / đơn / phiếu trả>-<bước>`, link mở thẳng `/<mã>`, gấp (🔴) khi quá 3 × SLA. Ghi giải trình → gửi "xong" ngay. Cài đặt › "App Nhiệm vụ eOffice": xem trước, đẩy ngay |

## BC KPIs nhân viên theo tháng (v1.158) — ĐÃ BỎ MENU từ v1.198 (dùng BC KPIs tháng bên dưới; API cũ còn, không màn nào gọi)

`#/bao-cao-kpi` (Admin hệ thống / Admin BH / View) — chỉ tính khi bấm "📥 Tải số liệu" (`GET /api/bao-cao-kpi?thang=YYYY-MM`, `lib/baoCaoKpi.ts`,
không cache, không cron), tải Excel 5 sheet. Ngưỡng 24 giờ SLA (liên tục, bỏ Chủ nhật) cho tháng trước 12/2026 — BC KPIs tháng từ 12/2026 theo giờ làm việc + SLA bước (xem mục KPI); Báo cáo BO từ tháng 12/2026: giờ làm việc, mỗi việc so SLA bước của nó; mốc bắt đầu của đơn vào bước trước khoảng nhật ký 60 ngày = lần vào trạng thái gần nhất (hoặc lúc tạo đơn vị, v1.203); tháng theo lúc làm xong; dòng bắt đầu từ dữ liệu AppSheet
chỉ đếm, không tính giờ; dòng đang chờ chỉ hiện ở tháng hiện tại, không vào tỷ lệ.

| KPI | Từ → đến | Người chịu | Ghi chú |
|---|---|---|---|
| Kho gửi hàng trả | Kế toán duyệt (lần vào `da_duyet_ke_toan` gần nhất) → Kho bấm Gửi (`da_gui`) | người bấm gửi, gom theo miền phiếu trả | |
| Admin BH xử lý | MIN(Kho nhận thùng + 2h, Admin xác nhận nhận thùng) (đơn không thùng: lúc tạo đơn) → lần đầu đơn vị rời tay Admin (sang trạng thái khác `cho_phan_loai` / `admin_can_xem_lai` / `cho_bo_sung_tt`) | người thao tác lần đó | Trừ giờ chờ KTV bổ sung; quá 24h mà có giải trình bên ngoại cảnh ở bước Admin → "Không xét"; SL xử lý = mọi đơn vị xong trong tháng |
| NV sửa chữa | Vào `cho_chan_doan` → nộp kết quả (`cho_admin_xac_nhan` / `san_sang_gom_phieu_tra` / `admin_can_xem_lai`), mỗi lượt giao 1 dòng | NV được giao (`nguoi_sua_chua`) | Đơn B2B chưa có trên hệ thống |

## BC KPIs tháng — bản chốt (v1.192)

`#/bao-cao-kpi-thang` (Admin hệ thống / Admin BH / View; từ v1.223 thêm Kế toán, Kho, NV / QL NV sửa chữa — cả 2 tab) — `routes/baoCaoKpiThang.ts`, `lib/baoCaoKpiThang.ts`, Excel ở FE `screens/shared/kpiThang.ts`.

- **Mốc chốt**: tháng đang chạy → đúng lúc bấm tải lần đầu / bấm Tính lại (v1.193); tháng đã qua → 00:00 ngày 1 tháng sau (= 24:00 ngày cuối tháng); tháng tương lai bị chặn.
  Mọi sự kiện từ mốc chốt trở đi coi như chưa xảy ra (trạng thái, ngày, KPI dựng lại từ `logs_bh`).
- **Bản chốt**: lần tải đầu của tháng → tính + lưu (`bao_cao_kpi_thang` meta; `bao_cao_kpi_thang_phan` JSON gzip base64 cắt ≤ 1,5 MB/phần). Tải sau dùng bản lưu.
  Chỉ "↻ Tính lại" (`POST /tinh {tinh_lai:true}`) mới tính lại, ghi đè. Không cron.
- **Tập dữ liệu** (1 dòng = 1 đơn vị linh kiện; đơn chưa tách = 1 dòng SL khai): *Kho xuất* = đơn vị của phiếu trả có lần `da_gui` ĐẦU TIÊN trong [ngày 1, mốc);
  *Tồn* = đã về Kho (Kho nhận / Admin nhận / tạo) trước mốc, tại mốc chưa xuất / huỷ / từ chối / chuyển kho / kết thúc không gửi. Thùng còn trên xe chưa tính.
- **KPI** — tháng từ 12/2026 (v1.201, bản chốt phiên bản 3): **giờ làm việc**, ngưỡng = SLA bước ở Cài đặt (Admin từng việc theo bước của việc; NV = SLA "NV sửa chữa";
  Kho = SLA "Kho gửi trả"; cột Admin trên dòng = tổng SLA tiếp nhận nội bộ + xác nhận SL + phân loại; Hạn SLA = bắt đầu + SLA giờ làm việc; bản chốt lưu `nguong`).
  Tháng trước 12/2026 (luật cũ) (giờ SLA bỏ Chủ nhật, mốc 24h; Hạn SLA = bắt đầu + 24h bỏ Chủ nhật, có cột "mốc SLA đang so" trên màn + Excel):
  **Admin BH theo TỪNG VIỆC, đúng hàm Báo cáo BO** (`tinhCaBo`, v1.198): nhận thùng nội bộ, xác nhận SL, phân loại, xác nhận hoàn tất, duyệt đề xuất LK, lập phiếu trả gửi KT —
  mỗi việc làm xong trong [01 tháng, mốc chốt) ≤ 24h = Đạt, người chịu = người bấm xong; NV (lượt đầu giao → nộp); Kho (KT duyệt gần nhất → gửi đầu).
  Đang chờ tại mốc = cột riêng, không vào tỷ lệ. AppSheet chỉ đếm. Bản chốt phiên bản 1 (trước v1.198, Admin khoảng gộp) → nhắc Tính lại.
- **Màn**: mở là hiện bản chốt mới nhất + bảng Admin (miền × người, theo việc), NV, Kho, tồn — không tính lại. Menu "BC KPIs" cũ (v1.158) đã bỏ (v1.198), link cũ mở màn này.
- **Tồn**: số ngày lịch từ về Kho → mốc, 5 mức (<1 · 1–3 · 3–7 · 7–30 · >30 ngày); bộ phận đang giữ suy từ giai đoạn tại mốc (Admin BH / KTV bổ sung / NV / Kế toán / Kho).

### Tab "Năng suất vai trò" (v1.222)

`GET /api/bao-cao-kpi-thang/nang-suat?thang=` (v1.223: Kế toán / Kho / NV-QL NV chỉ nhận dòng vai trò của mình, `pham_vi`; Admin hệ thống / Admin BH / View xem tất cả) — `lib/nangSuatVaiTro.ts` (danh mục `DANH_MUC`), FE `screens/shared/NangSuatVaiTro.tsx` + Excel `nangSuat.ts`. Tính trực tiếp, không lưu.
- **Nguồn**: `logs_bh` (bỏ người "Hệ thống", dòng "📝 Giải trình") + `thung_xac_log_bh`, thời gian trong [ngày 1, min(lúc tính, cuối tháng)).
- **1 lượt** = 1 dòng nhật ký khớp luật đầu tiên trong `DANH_MUC` (loại đối tượng + trạng thái cũ / mới + mẫu nội dung). Không khớp (ghi chú, đổi miền, sửa thông tin…) = không đếm.
  Vai trò theo luật (Tiếp nhận thùng = Kho kể cả Admin bấm hộ; nhận trực tiếp / từ chối thùng chưa nhận hàng → vai theo chữ đầu nhật ký "Kho…" / "Admin…"); người = người bấm.
  Loại: Duyệt / hoàn thành · Từ chối / trả lại · Khác. Số đối tượng = số thùng / đơn / phiếu khác nhau.
- **SLA**: luật có bước → giờ từ lúc VÀO trạng thái cũ (nhật ký gần nhất chuyển sang trạng thái đó, không có → lúc tạo) tới lúc bấm. Thao tác từ 12/2026: giờ làm việc so SLA bước
  (Cài đặt); trước đó 24h liên tục bỏ Chủ nhật. Thùng xác chờ KT: 16h giờ làm việc (`gioLamViecBetween`, như cảnh báo). Quá hạn + có `giai_trinh_bh` cùng đối tượng + bước,
  `luc >=` lúc vào bước = có giải trình. Chưa trừ tạm dừng chờ hàng / gia hạn ngoại cảnh. Tỷ lệ = trong SLA / (trong SLA + quá hạn).
- **Excel 3 sheet**: Báo cáo (tổng theo vai trò · vai trò × luồng × thao tác · vai trò × người) · Chi tiết (từng lượt) · Hướng dẫn (cách tính + danh mục thao tác + SLA).

## Màn Đơn bảo hành — tải Excel + cột lý do huỷ (v1.195–v1.196)

- Nút "⬇ Tải Excel" tải TOÀN BỘ danh sách đang lọc / sắp xếp của tab (mỗi lần 1000 dòng, tối đa 20.000).
- Cột **Lý do huỷ / từ chối** + **Ghi chú huỷ**: đơn vị Admin BH chọn hướng "Huỷ đơn bảo hành" → lý do chọn từ danh mục + ghi chú tuỳ chọn
  (`phieu_sua_chua_bh_ct.ly_do_tu_choi`, `ghi_chu_huy`); đơn cha thuộc thùng bị huỷ / bị từ chối tiếp nhận → lý do huỷ / từ chối thùng
  (`phieu_gui_bh.tu_choi_ly_do`). Đơn không huỷ để trống.
- Bảng trên màn (v1.196): tab **Đơn huỷ / từ chối** và **Đơn xong trong ngày** có cột "Lý do huỷ / từ chối" (lý do đậm đỏ, ghi chú huỷ dòng nhỏ dưới),
  ở cả chế độ Danh sách lẫn Theo KTV / Theo linh kiện. Lọc chọn nhiều theo lý do (phía server, `?ly_do=`, có "Không có lý do"), sắp xếp theo lý do.

## Giao diện (v1.206 — phong cách Apple / khung 3 cột)

- Khung `layout/AppShell.tsx`: cột 1 thanh icon màu thương hiệu (menu theo quyền `routesForUser`, số việc = `countKeys`), cột 2 menu phụ (tab của màn đang mở do `TabScreen` đưa vào qua
  `datCot2`, danh sách KTV gửi đơn `KtvMenu`, "Bước đang dừng" `BuocNav`), thanh trên (tiêu đề qua `useThanhTren`, ô `#tb-tren` cho công cụ bảng chính, ô tìm, ≡ BỘ LỌC), thanh việc đáy
  `components/ThanhViec.tsx` (mỗi màn làm việc tự khai: bước · vai trò · mô tả · 1 nút chính · nút phụ / ⋯). Điện thoại < 980px: thanh ứng dụng + lưới icon, cột 2 thành hàng viên thuốc.
- Ô tìm thanh trên: bảng CHÍNH của trang (ExcelToolbar / FilterBar đầu tiên, không nằm trong popup — `useOTimBang`) nhận chữ gõ làm ô tìm của mình (lọc phía server như cũ, chip "Ô tìm");
  đồng thời xổ "tìm nhanh": mở theo mã (`/tra-cuu/mo-theo-id`, quyền do route chi tiết kiểm), đơn khớp (chỉ vai trò xem toàn bộ: `/tra-cuu/don-vi?q=`), Lịch sử Serial / Case (`/lich-su?q=`).
  `?q=` trên URL điền sẵn ô tìm của mọi danh sách (`useListFilters`).
- ≡ BỘ LỌC mở các ô lọc nhanh của bảng chính (tấm trượt). Thao tác hàng loạt giữ nguyên luật cũ: có tick = dòng đã chọn; nút "cả trang / mọi đơn chờ" chỉ ở chỗ bản cũ đã có.
- v1.207: ô lọc theo dữ liệu ở mọi thanh lọc / Bộ lọc nhanh = **chọn nhiều** (`ui/ChonNhieuLoc.tsx`, gửi "a,b" → backend `eqFilters` IN); ô khoảng thời gian, mốc tồn, cảnh báo giữ chọn 1.
  Popup chi tiết đơn / thùng / phiếu trả: luồng ngang + "▾ Xem chi tiết" (`DetailParts.useMoChiTiet`, máy nhớ lựa chọn); thùng / phiếu trả: thu gọn chỉ ẩn cột nhật ký / trao đổi / ảnh.
  Chi tiết đơn: mốc tô nổi = bước thật đơn đang dừng (theo phiếu trả nếu đã vào phiếu), mốc đã qua mà thiếu nhật ký ghi "xong (không có nhật ký)"; nhãn giờ đếm theo bước đó, đơn kết thúc thì ẩn.
- v1.208: nút thao tác trên dòng / mục = `Btn variant="tint"` (nền xanh nhạt); nút xanh đặc chỉ ở thanh việc đáy + chân popup. `FilterBar total` → số dòng + Excel lên thanh trên;
  ô tìm màn tự viết → `useTimTren`; công cụ báo cáo → `CongCuTren` + `GiaiThich`. Lọc Người dùng (Duyệt / Vai trò / Miền) chọn nhiều — backend `/users` nhận "a,b" (vai trò = HOẶC).
- v1.209: cột 1 = **7 nhóm** (`layout/routes.ts` `NHOM_MENU` / `nhomMenu`, mỗi mục khai `nhom`): Trang chủ · KTV · Thùng & Đơn · Linh kiện · Trả về · Báo cáo · Quản trị; số nhóm = `totalOf`
  các mục con (Trang chủ = tổng mọi việc); bấm nhóm → mục con đầu có việc. Cột 2 = MỤC của nhóm (Trang chủ: VIỆC CẦN LÀM) → tab giai đoạn → KTV → Bước. Quyền xem từng mục không đổi.
- v1.226: mọi tab đơn của "Đơn bảo hành" là CÙNG 1 bảng (`QuanLyTraCuuScreen`, `GET /tra-cuu/don-vi` lọc sẵn `trang_thai` theo tab); thao tác Admin BH theo bước của từng dòng + chọn hàng loạt ở `shared/DonThaoTac.tsx`
  (popup lấy đủ dữ liệu qua `GET /admin/theo-ma`). NV / QL NV xem bảng này trong phạm vi đơn giao (`nvPhamVi`). "Thiếu hàng" vẫn là màn riêng.
  v1.228: chip KRF / B2B ở thanh trên, mọi tab (cả đơn đã kết thúc); bước đang dừng + các lọc nhanh trong ≡ BỘ LỌC; bảng cuộn trong khung, tiêu đề + lọc cột cố định. v1.234 / v1.235: ⚙ ẩn / hiện + kéo đổi vị trí cột ở cả chế độ Danh sách và chế độ nhóm (lưu trình duyệt, chung mọi tab, 2 bộ cài đặt riêng), mỗi dòng 1 dòng chữ. v1.232: chọn hàng loạt "Trang" (cả chế độ nhóm) + "Hết (N)" = mọi đơn khớp bộ lọc ở mọi trang (chỉ đơn có thao tác hàng loạt); giữ lựa chọn khi đổi trang / chế độ xem. v1.229: không còn đầu thẻ bảng — ⓘ / Excel / chế độ xem / Lọc cột hoặc Chọn trang / chip đối tác / số nhóm đều trên thanh trên.
- v1.225: màn "Thùng hàng" cũng dùng nhánh: Thùng tồn nháp, Thùng chờ tiếp nhận, Tồn quá 5 / 7 ngày (ngày làm việc, thùng đang gửi chưa tiếp nhận), Thùng đã bị huỷ, Kho nhận gần đây.
  Bảng "Chờ phân loại" có chip nhóm đối tác KRF (Karofi) / B2B (đối tác khác) / Chưa rõ kèm số ca. Hàng nút lọc theo cột (chế độ nhóm / điện thoại) mặc định chỉ hiện cột đang lọc + "⚙ Lọc theo cột".
- v1.224: màn "Đơn bảo hành" — tab tra cứu / kết thúc + "🙋 Đơn tôi đang xử lý" (Admin BH: đơn dừng ở bước chủ là Admin BH, trong miền) là NHÁNH ngay dưới mục ở cột 2 (`TabScreen tabNhanh`), không lên thanh trên.
- v1.213: màn có tab — tab hàng đợi việc (đếm số / gắn bước / cảnh báo) ở cột 2, tab tra cứu / kết thúc là tab chữ trên thanh trên (v1.219: công cụ bảng chính vẫn ở ngay trên thanh trên, không còn dải thứ 2); màn không có hàng đợi (Quản trị) giữ cả bộ ở cột 2.
- v1.211: chi tiết thùng (`GET /api/phieu-gui/:id`) xem được bởi người tạo, **người tạo hộ**, Kho, Admin BH, Admin hệ thống, Giám sát, View; popup chi tiết tải lỗi → báo lỗi + Thử lại.
- v1.219: công cụ báo cáo (CongCuTren, `#tb-tren2`) nằm TRONG thanh trên cạnh ô công cụ bảng — bỏ dải mỏng thứ 2; máy tính 980–1700px thanh trên tự gọn (tab chữ nhỏ, ô tìm 160px, "⬇ Excel", "ⓘ", chế độ xem chỉ biểu tượng ≤ 1500px), thiếu chỗ thì cuộn ngang bên trong, không xuống dòng; bảng chính đặt thẳng trên nền xám (thẻ bọc bảng trong suốt, tiêu đề xanh VIẾT HOA) như demo.
  Hướng dẫn sử dụng theo giao diện mới: `du an sua chua bao hanh/Huong-dan-v1.210/` (KTV, Admin BH, Trả xác — HTML + PDF).
- Nguồn màu / thành phần: `frontend/src/gd/demo.css` (chép từ skill, đổi màu bằng `scripts/doi_mau_demo_css.mjs`) + `gd/bo-sung.css`; token `styles/tokens.css`.

## 9. Tài liệu liên quan

`CLAUDE.md`, `DEPLOY.md`, `DESIGN_SYSTEM.md`, `SRS_tong_hop.md`, `nhat_ky_lam_viec.md`, thư mục `du an sua chua bao hanh/` (kế hoạch, phân tích,
hướng dẫn KTV / Admin BH / cấp LK & trả xác).

## Báo "Đã có bản mới" (v1.243)

App so tên file JS chính đang nạp (`/assets/index-<hash>.js`, đổi mỗi lần build) với bản trên máy chủ (`GET /api/phien-ban`, không cần đăng nhập, không cache) —
5 phút / lần + khi quay lại tab (tối thiểu 60 giây / lần). Khác → thanh kính mờ trên cùng "✨ Đã có bản mới của app" + **Tải lại** / **Để sau** (ẩn 30 phút).
Chạy vite dev (không có file hash) thì không kiểm. Mã: `backend/src/index.ts` (`/api/phien-ban`), `frontend/src/components/BanMoi.tsx`.

## Cửa sổ thông tin eOffice (popup Giám đốc)

`GET /api/cua-so` (không cần đăng nhập) → Worker gọi `csApi` eOffice bằng secret `CUA_SO_KHOA`, đệm 60 giây, kèm tranh SVG. Frontend `CuaSoThongTin` hiện mỗi lần mở app (và khi quay lại sau ≥ 10 phút ẩn), nút "Vào app" khoá theo `khoaNutGiay`. Lỗi / chậm / chưa có khoá → không hiện, vào app bình thường. Cùng 1 bộ mã ở mọi app hệ DVBH (bản gốc ở linh-kien-app).

## Thông báo đẩy (Web Push) — khoá VAPID & tự kiểm khoá

- Cặp khoá VAPID: khoá công khai trong `wrangler.jsonc` (`VAPID_SERVER_PUBLIC_KEY`), khoá bí mật là secret `VAPID_SERVER_PRIVATE_KEY`
  (bản gốc trong kho etx87-khoa). Đổi khoá thì mọi đăng ký cũ trên máy người dùng hết hiệu lực. Đổi lần gần nhất: 30/11/2026.
- Mỗi lần mở app (sau đăng nhập), app so khoá của đăng ký trên máy với khoá server: khác → tự huỷ + đăng ký lại (không hỏi lại nếu đã có quyền).
  Không tự sửa được (quyền bị thu hồi / chặn, đăng ký lỗi) → thẻ đáy màn hình "Thông báo trên máy này đã ngừng" + nút "Bật lại thông báo";
  "Để sau" chỉ ẩn trong phiên, lần mở sau vẫn nhắc tới khi bật lại hoặc người dùng tự tắt.
- Bấm "Bật thông báo" khi máy còn đăng ký khoá cũ → huỷ đăng ký cũ trước rồi mới đăng ký khoá mới.
