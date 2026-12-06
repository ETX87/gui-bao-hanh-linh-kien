# Kế hoạch chuyển giao diện app Bảo hành đổi trả 3T sang phong cách Apple (khung 3T)

> Ngày lập: 06/12/2026 · Bản app lúc lập: v1.205 · Trạng thái: **ĐÃ TRIỂN KHAI ở v1.206** (người dùng chốt: chuẩn skill, không giữ giao diện cũ, điện thoại theo chuẩn mới — các câu "mở" §7 xử lý theo skill, xem `CLAUDE-full.md` mục v1.206)
> Yêu cầu nguyên văn: *"phân tích skill apple hiện có => lập kế hoạch chuyển đổi giao diện hiện tại sang. yêu cầu giữa 100% các chức năng hiện có. (thao tác, tính năng duyệt hàng loạt...)"*
> **Làn:** đầy đủ — đổi toàn bộ giao diện mọi vai trò, cần Giám đốc duyệt kế hoạch + các câu hỏi "mở" ở §7 trước khi làm.

---

## 1. Skill yêu cầu gì (tóm tắt 2 skill `giao-dien-apple` + `khung-giao-dien-3t`)

| Mảng | Quy định đã chốt |
|---|---|
| **Vẻ ngoài** | Nền `#f5f5f7`, thẻ trắng **không viền** + bóng mềm, bo 20px; nút **viên thuốc**; ô nhập nền xám không viền; huy hiệu nền nhạt chữ đậm; kính mờ cho thanh trên / popup / thanh đáy; màu có nghĩa (xanh lá = xong · cam = đang xử lý · đỏ = lỗi/quá hạn · tím = giải trình); số `tabular-nums`. |
| **Khung trang 3 cột** | Cột 1 thanh icon ~76px **màu thương hiệu của app** (app này: xanh lá icon `#21B16D → #15803F`) + logo thật `public/icon-192.png` · Cột 2 menu phụ kính mờ ~228px (tên trái – số phải, chia nhóm) · Cột 3 trang: **thanh trên** + vùng cuộn. |
| **Vị trí công cụ** | Tìm / lọc / tên bảng + "x / y dòng" / ☆ Bộ lọc / Cột ▾ / ↓ Excel / tab → **thanh trên**. Duyệt / xác nhận / tạo / hủy… → **thanh hành động đáy CỐ ĐỊNH** (1 nút chính + nút phụ, còn lại vào ⋯). Chip "đang lọc … ×" ngay trên bảng. Thẻ số (KPI) thu gọn. |
| **Bảng** | Kiểu Excel: lọc + sắp xếp trên tiêu đề, lọc giá trị = chọn nhiều, cột lọc tô cam, Excel xuất **mọi cột**; điện thoại → thẻ bố cục cố định + hàng chip lọc + bottom-sheet. |
| **Chọn nhiều** | Danh sách luôn cho tick; thanh việc: **không tick = làm cho mọi dòng đang lọc, có tick = cho dòng đã tick** — *không được mất chức năng hàng loạt của bản cũ*. |
| **Màn chi tiết** | Luồng mốc ngang + "▾ Xem chi tiết"; bấm mốc = lọc; tấm trượt (`TamTruot`) thay popup; điện thoại = bottom-sheet. |
| **Điện thoại (<980px)** | Thanh ứng dụng 1 dòng + lưới icon kiểu iOS; tiêu đề + tab dính trên; không tràn ngang ở 375/390px; thanh đáy tối đa 2 dòng chữ, 1 hàng nút. |
| **Kiểm tra** | So ảnh với demo (≤1% khác) ở 1440 · 1280 · 390; rà tràn ngang; kịch bản chạm; tải Excel thật kiểm cột. |

## 2. Hiện trạng giao diện & khoảng cách

| Vùng | Hiện tại (v1.205) | Đích (Apple / khung 3T) | Mức đổi |
|---|---|---|---|
| Token màu / chữ | `styles/tokens.css`: `--brand-*` xanh lá, `--ink/--line/--field-*`, Plus Jakarta Sans, ô nhập **viền rõ** (cố ý cho người 40–50 tuổi) | Token Apple, giữ tên biến cũ; nền `#f5f5f7`, ô nhập không viền | Vừa — đổi giá trị biến, cả app đổi theo |
| Thành phần cơ bản | `ui/primitives.tsx` (Card, Btn, Badge, Input, Select, StatCard…), `ui/Modal.tsx` (54 nơi dùng), `StatusBadge`, `SlaBadge`, `MienBadge`, `DetailParts`, `LuongNgang` | Thẻ không viền, nút viên thuốc, popup → tấm trượt / bottom-sheet | Vừa — sửa ở component dùng chung |
| Khung trang | `layout/Shell.tsx` = Sidebar (thu gọn/mở, nhóm + số việc) · `KtvMenu` (menu 2 danh sách KTV) · `TopBar` · `BottomNav` (KTV thuần 4 tab) · `TestModeBanner` | AppShell 3 cột + thanh trên + thanh đáy cố định + lưới icon điện thoại | **Lớn** |
| Tab màn chung | `ui/TabScreen.tsx`: tiêu đề + tab viên thuốc trong trang, `?tab=` trên URL, số việc, "B{số bước}", ⏰ quá SLA, ⚠ cảnh báo, nút `actions` | Tab chữ gạch dưới **trên thanh trên**; công cụ bảng dải thứ 2 | Vừa |
| Bảng | `ui/Table.tsx` + `ui/ColumnFilter.tsx` (`ColHeader`, `FilterPopover`, `ExcelToolbar`) + `ui/FilterBar.tsx` (`useListFilters` — **lọc phía server qua URL**), `GroupedDonView` (xem theo danh sách / KTV / LK / SC, tick theo nhóm), `ReturnUnitTable`, `AdminUnifiedTable` (cột tuỳ chỉnh `useAdminCols`), `Pagination`, `ExcelExport` (xuất qua API nhiều sheet) | Markup bảng demo (`.tbl/.tw/.mcards/.mfil/.pop`), công cụ lên thanh trên | **Lớn** (giao diện) / không đổi logic |
| Thao tác | Nút xử lý nằm **trong thẻ trên đầu bảng** (vd PhanLoai: Bỏ chọn · ⚡ Xử lý nhanh hàng loạt · 🔩 Đổi linh kiện · Phân loại hàng loạt · ✔ Xác nhận SL hàng loạt · + Tạo đơn thủ công), nút trên dòng (Phân loại / ⚡ / Bổ sung) | Thanh việc đáy cố định (`ThanhViec`), nút trên dòng giữ | Vừa — chuyển chỗ, giữ hàm xử lý |
| Tìm nhanh toàn hệ thống | **Chưa có** (có `MoTheoId` mở theo mã, `/lich-su` tra Serial/Case) | Ô tìm thanh trên ≥2 ký tự → nhóm kết quả | Mới — cần 1 API `GET /api/tim-nhanh` |
| Thư viện | Tự viết hash router (`router/Router.tsx`), không có react-query / react-router | Kit mẫu `AppShell/TimNhanh` dùng react-router + react-query | Phải **viết lại AppShell theo router + `useWorkload` của app**, không thêm thư viện |

## 3. Nguyên tắc để giữ 100% chức năng

1. **"Thay vỏ, giữ ruột".** Không sửa API, hook dữ liệu (`usePagedApi`, `useListFilters`, `useWorkload`, `useAdminCols`…), state hay hàm xử lý của màn. Chỉ đổi: markup / class / vị trí đặt nút. Mỗi nút cũ phải còn đúng `onClick` cũ.
2. **Mở rộng component dùng chung, không thay bằng `BangDemo`.** `BangDemo` của kit lọc trên máy; bảng app lọc / phân trang **phía server qua URL** (link chia sẻ, F5, bộ lọc lưu). → Giữ `Table` + `ColumnFilter` + `useListFilters`, đổi markup sang class của `demo.css`, thêm khả năng đưa `ExcelToolbar` lên ô `#tb-tren` (học cơ chế `useChiemTb` của kit). Đúng luật CLAUDE.md toàn cục "đã có component bảng dùng chung thì mở rộng nó".
3. **Thanh việc giữ luật hàng loạt.** Mỗi màn khai `ThanhViec` từ CHÍNH các nút cũ: có tick → nút hàng loạt cũ (đổi nhãn "… (n đã chọn)"); không tick → nút hàng loạt theo bộ lọc nếu bản cũ có (vd "✔ Xác nhận SL hàng loạt", "Tạo phiếu (n đơn)"); nút mà bản cũ chỉ cho khi có tick thì vẫn chỉ hiện khi có tick (không tự thêm "làm cho mọi dòng đang lọc" ở chỗ backend chưa hỗ trợ).
4. **Có đường lùi.** Giữ `Shell` cũ trong 2–3 bản: `?cu=1` (hoặc công tắc trong menu người dùng) mở giao diện cũ — người dùng gặp lỗi vẫn làm việc được, so sánh chức năng cũ/mới dễ.
5. **Kiểm kê trước, đối chiếu sau.** Bước 0 sinh bảng kiểm kê toàn bộ nút / tab / bộ lọc / popup / phím tắt của từng màn; mỗi đợt chỉ xong khi mọi dòng của màn đó đánh dấu "còn, đã thử".
6. Cuốn chiếu theo đợt, mỗi đợt 1 bản `APP_VERSION`, commit → push `etx87` → deploy như luật dự án.

## 4. Bảng kiểm kê chức năng phải giữ (khung — bước 0 làm đầy đủ thành `docs/kiem-ke-giao-dien.md`)

### 4.1 Khung app (Shell)
- Menu theo quyền `routesForUser` (17 mục) + số việc từng mục (`countKeys`) + tooltip chi tiết (`countBreakdown`) + mục link ra ngoài (`href`).
- Menu 2 danh sách KTV có đơn cần xử lý (`KtvMenu`, lọc `?ktv=`, giữ khi đổi tab).
- Thanh trên: chuông thông báo (`ThongBaoBell`), cài app PWA (`InstallAppButton`), Chế độ test của Admin hệ thống (`TestMode` + banner), tài khoản / đăng xuất, `BuocNav`.
- Điện thoại: KTV thuần 4 tab đáy (Việc của tôi · Gửi hàng · Đơn của tôi · Nhận hàng) — **phải đổi sang lưới icon + vẫn giữ 4 lối tắt** (xem §7 câu 3).
- Lớp nổi toàn cục: `CuaSoThongTin`, `CanhBaoTon7Ngay`, `NhacMaEo`, `MoTheoId` (mở theo mã trên URL), `GiaiTrinhHost`, `BatLaiThongBao`, Toast, link truy cập trực tiếp (`deepLink`, `#/ktv/nhan-hang/TR-…`), chuyển tiếp link cũ (`legacyRoutes`).
- Màn đăng nhập / chờ duyệt / bị từ chối / bị khoá.

### 4.2 Màn chung có tab (TabScreen)
- Tab theo vai trò, `?tab=` trên URL, tự mở tab có việc, số việc, "B{số bước}", ⏰ số đơn quá SLA bước, ⚠ cảnh báo phụ, tooltip giải thích tab, ô `actions`.
- Thùng hàng (`/thung`), Đơn bảo hành (`/don` — 9 tab), Phiếu trả (`/phieu-tra`), Quản trị (`/quan-tri`).

### 4.3 Thao tác hàng loạt / chọn nhiều (bắt buộc còn đủ)

| Màn | Thao tác hàng loạt hiện có |
|---|---|
| Đơn BH › Chờ phân loại (`adminbh/PhanLoai`) | Tick đơn vị / tick theo nhóm KTV-LK-SC · ⚡ Xử lý nhanh hàng loạt (`FastActionsModal` bulk) · 🔩 Đổi linh kiện B/C (`BulkDoiLinhKienModal`) · Phân loại hàng loạt (`BulkPhanLoaiModal`) · ✔ Xác nhận SL hàng loạt theo đơn cha (`BulkXacNhanSoLuongModal`) · Bỏ chọn · + Tạo đơn thủ công (`DonDichVuModal`) · Excel 2 sheet |
| Đơn BH › Chờ xác nhận hoàn tất (`XacNhan`) | Tick → Xác nhận hoàn tất hàng loạt (`BulkXacNhanHoanTatModal`) · Bỏ chọn |
| Phiếu trả › Chờ tạo phiếu (`adminbh/PhieuTra`) | Theo KTV / Khách lẻ: không tick = cả nhóm, có tick = đơn đã chọn → Tạo phiếu (n) |
| Danh sách phiếu trả (`PhieuTraList`) | Kho: đánh dấu đã in / ↩ chưa in, gửi |
| Cấp linh kiện (`adminbh/DeXuatLinhKien`) | Tick ca → thao tác nhóm; tab PXK (sửa mã PXK…) |
| Thiếu hàng (`ThieuHangList`) | Quản lý tick → xử lý nhóm |
| Trả xác (`xac/TraXacScreen`) | Tick xác → Thêm vào thùng nháp · 🔥 Đã tiêu huỷ · ❓ Thất lạc · ∅ Không có xác · Đã trả ngoài hệ thống · Import kết quả xác (`ImportXac`) · Import BBBG (`ImportBbbg`) |
| Gửi hàng (`ktv/TaoPhieu`, `OdooDonPicker`) | Tick đơn Odoo chưa gửi → đưa vào thùng; tạo thùng mới / tạo hộ |
| Thùng nội bộ, Nhận hộ Kho (`ThungNoiBo`, `NhanHoKho`) | Tiếp nhận nội bộ (`TiepNhanNoiBoModal`), Nhận hộ Kho |
| Kho tiếp nhận (`kho/TiepNhan`) | Quét camera / QR, Xác nhận đã nhận, Báo sự cố, Kho từ chối thùng |
| Từ chối / huỷ thùng (`TuChoiThung`) | Huỷ nhầm · Huỷ thùng · Tạo trùng thùng · Gửi phản hồi · Từ chối & báo Kho · Gửi lại thùng đã huỷ |
| Linh kiện của tôi / Trừ công nợ (`nv/LinhKienCuaToi`, `TruCongNo`) | Nhận · Trả kho · Lưu kho · Trả đối tác · Excel |
| Danh mục linh kiện (`LinhKienScreen`), Odoo (`OdooImportExportModal`) | Tải danh mục xlsx · Import tháng BH / phân loại · Import / Export Odoo |
| Kế toán (`ketoan/Duyet`) | Duyệt trên AppSheet · Từ chối · Đẩy ngược |
| Quản trị (`qtri/*`) | Người dùng (vai trò, miền), Khu vực (gán Giám sát), Đối tác, KTV liên hệ, Cài đặt (đồng bộ ngay, giờ làm việc, cảnh báo, số ngày tự huỷ / tự đóng…) |
| Báo cáo | BC BO, BC KPIs tháng (tải / tính lại bản chốt, Excel 5 sheet), Điểm nghẽn, Lịch sử Serial / Case |

### 4.4 Popup chi tiết (giữ toàn bộ nội dung + nút)
`UnitDetailModal` (921 dòng), `PhieuGuiDetailModal` (PDF, In phiếu, chọn đơn, giao trực tiếp…), `PhieuTraDetailModal`, `ChanDoanModal`, `PhanLoaiModal`, `DeXuatLinhKien` (báo thiếu, báo thiếu hộ NV), `HoanTacModal`, `YeuCauBoSungModal`, `TraTrucTiepModal`, `GhiChuLog*`, `LichSuBaoHanh`… (29 file `*Modal.tsx`, 54 nơi dùng `Modal`).

## 5. Lộ trình theo đợt

| Đợt | Nội dung | Phạm vi file chính | Bản | Kiểm thử chốt đợt |
|---|---|---|---|---|
| **0. Chuẩn bị** | Sinh `docs/kiem-ke-giao-dien.md` (script quét mọi `<Btn>`, tab, `Modal`, `selected`, `ExcelExportButton`, `FilterDef` theo file + đọc tay các màn lớn) · chép kit `gd/` (`demo.css`, `bo-sung.css`, `ThanhTren`, `Khoi`, `BoLoc`), `components/ThanhViec`, `ChonNhieu` · chế độ dữ liệu mẫu `?mau=1` (chỉ localhost) · chụp ảnh "trước" mọi màn ở 1440/390 làm mốc | `frontend/src/gd/*`, `docs/` | — (chưa deploy) | Build xanh, giao diện chưa đổi |
| **1. Token + thành phần cơ bản** | Đổi giá trị `tokens.css` theo Apple (giữ tên biến; nút chính theo màu thương hiệu xanh lá đậm — §7 câu 1); `primitives` (Card không viền, Btn viên thuốc, Badge, Input nền xám + focus xanh), `StatusBadge/SlaBadge/MienBadge`, `Modal` → kính mờ + phóng .97, điện thoại = bottom-sheet; `Toast` viên thuốc đen mờ | `styles/tokens.css`, `ui/primitives.tsx`, `ui/Modal.tsx`, `ui/*Badge.tsx`, `ui/Toast.tsx` | +0.001 | Mọi màn mở được, không vỡ bố cục; so ảnh trước/sau |
| **2. Khung 3 cột** | `AppShell` mới (viết theo kit nhưng dùng `useRoute` + `routesForUser` + `useWorkload`): cột 1 icon xanh lá + logo, cột 2 = nhóm menu + `KtvMenu`, thanh trên (tiêu đề, chuông, cài app, test mode, tài khoản, ô `#tb-tren`), thanh đáy cố định (khung rỗng), điện thoại = thanh ứng dụng + lưới icon + 4 lối tắt KTV. Giữ `Shell` cũ sau `?cu=1` | `layout/AppShell.tsx` (mới), `layout/*`, `App.tsx` | +0.001 | Mọi mục menu + số việc khớp bản cũ; deep link; test mode; dock `bottom = innerHeight` khi cuộn |
| **3. TabScreen + bảng dùng chung** | Tab lên thanh trên (giữ B-bước, ⏰, ⚠, số, tooltip, `?tab=`); `Table` đổi markup demo + thẻ điện thoại bố cục cố định (thêm khai báo `m` cho cột); `ColumnFilter` popover kiểu Apple; `ExcelToolbar` (ô tìm, ☆, Cột, Excel, "x / y") đưa lên `#tb-tren`, chip lọc ở lại trên bảng; `GroupedDonView`, `ReturnUnitTable`, `AdminUnifiedTable`, `Pagination` theo kiểu mới; tick chọn có ở cả thẻ điện thoại | `ui/TabScreen.tsx`, `ui/Table.tsx`, `ui/ColumnFilter.tsx`, `ui/FilterBar.tsx`, `ui/GroupedDonView.tsx`, `screens/adminbh/AdminUnifiedTable.tsx`, `ReturnUnitTable.tsx` | +0.001 | Lọc / sắp xếp vẫn gửi server (xem Network), link có bộ lọc mở đúng, Excel tải đủ cột, cột tuỳ chỉnh còn |
| **4. Thanh việc — màn Admin BH** | Chuyển nút xử lý sang `ThanhViec` cho: Chờ phân loại, Đang sửa, Chờ xác nhận hoàn tất, Thiếu hàng, Thùng nội bộ / Nhận hộ Kho, Khách hàng | `screens/adminbh/*`, `screens/chung/DonBaoHanhScreen.tsx`, `ThungHangScreen.tsx` | +0.001 | Thử đủ thao tác hàng loạt §4.3 (có tick / không tick) trên dữ liệu local |
| **5. Phiếu trả · Cấp LK · Trả xác · Kế toán · Kho** | Như đợt 4 cho `PhieuTra`, `PhieuTraList`, `DeXuatLinhKien` (admin + shared), `TraXacScreen` + Import, `ketoan/Duyet`, `kho/TiepNhan`, `TuChoiThung`, `TruCongNo`, `LinhKienCuaToi` | các file tương ứng | +0.001 | Như trên |
| **6. Popup chi tiết → tấm trượt + luồng ngang** | `UnitDetailModal`, `PhieuGuiDetailModal`, `PhieuTraDetailModal`, `ChanDoanModal`, `PhanLoaiModal`…: luồng mốc ngang (đồng bộ `LuongNgang` với `LuongMoc` của kit) + "▾ Xem chi tiết", khối Thông tin đơn, nút chính ở chân tấm (flex-wrap) | `screens/shared/*Modal.tsx`, `ui/LuongNgang.tsx`, `ui/DetailParts.tsx` | +0.001 | Mọi nút trong popup còn; mở chồng (giải trình) đúng lớp |
| **7. KTV điện thoại** | Việc của tôi, Gửi hàng, Đơn của tôi, Nhận hàng, `AddDonMobileSheet`, `KtvCards`: bottom-sheet, thẻ, thanh đáy 1 nút chính + ⋯ | `screens/ktv/*` | +0.001 | 375 / 390px không tràn ngang; luồng tạo thùng → gửi → nhận trọn vẹn |
| **8. Báo cáo · Quản trị · Tìm nhanh** | BC BO, KPIs tháng, Điểm nghẽn (biểu đồ có số trên cột), Logic, Lịch sử, `qtri/*`, Cài đặt; API `GET /api/tim-nhanh?q=` (đơn `DH-…`, thùng, phiếu trả `TR-…`, case CRM, serial, KTV — mỗi nhóm ≤ 6, theo phạm vi quyền) + ô tìm thanh trên | `screens/shared/BaoCao*`, `screens/qtri/*`, `backend/src/routes/traCuu.ts` (hoặc file mới) | +0.001 | Tìm ra đúng theo quyền (KTV chỉ thấy đơn mình) |
| **9. Nghiệm thu & dọn** | Đối chiếu 100% bảng kiểm kê; so ảnh với demo; viết lại hướng dẫn KTV / Admin (ảnh chụp dữ liệu mẫu); sau 2–3 bản ổn định thì bỏ `Shell` cũ + `?cu=1`; cập nhật `DESIGN_SYSTEM.md` | `DESIGN_SYSTEM.md`, `du an sua chua bao hanh/Huong-dan-*` | +0.001 | Bảng kiểm kê đủ "còn, đã thử" |

Ước lượng: đợt 0–3 là nền (≈ 40% công sức, đổi diện mạo cả app); đợt 4–8 cuốn chiếu từng nhóm màn; mỗi đợt deploy được độc lập.

## 6. Rủi ro & cách giữ an toàn

| Rủi ro | Cách xử lý |
|---|---|
| Mất nút / mất thao tác hàng loạt khi chuyển chỗ | Bảng kiểm kê §4 + đối chiếu mỗi đợt; giữ nguyên hàm xử lý, chỉ đổi chỗ gọi; `?cu=1` làm đường lùi |
| Bảng mất lọc phía server / link bộ lọc cũ | Không thay `useListFilters`; kiểm Network mỗi bảng; giữ tham số URL cũ |
| CSS demo đè Tailwind (preflight) | Nạp `demo.css` → `bo-sung.css` sau `tokens.css`; vá theo mục "Bẫy đã gặp" của skill |
| Người dùng 40–50 tuổi khó thấy ô nhập không viền (lý do `--field-border` hiện tại) | Ô nhập nền xám đậm hơn + nhãn rõ; xin chốt §7 câu 2 |
| Thanh đáy che dòng cuối / mất trên Safari iPhone | `position:fixed` + `100dvh` + `padding-bottom` ≥ chiều cao thanh; kiểm bằng `getBoundingClientRect` |
| Màn lớn (UnitDetailModal 921 dòng, TraXacScreen 1.272 dòng) dễ vỡ | Làm riêng 1 đợt, chỉ đổi khung bao + chân nút, không tách lại logic |
| Hướng dẫn sử dụng cũ (ảnh) lệch giao diện | Đợt 9 chụp lại bằng dữ liệu mẫu |

## 7. Câu hỏi mở (cần Giám đốc / chủ hệ thống chốt trước đợt 1)

1. **Màu nút chính:** skill cho 2 hướng — token Apple xanh dương `#0071e3`, nhưng luật bố cục 01/12/2026 nói *nút + điều khiển theo màu thương hiệu của app, tông đậm*. Đề xuất: **xanh lá đậm `#15803F`** (màu thương hiệu app này) cho nút chính / tab chọn / ô tick, giữ xanh dương làm màu link. — *mở*
2. **Ô nhập không viền** (Apple) vs quy tắc hiện tại "nền lõm + viền RÕ cho người 40–50 tuổi". Đề xuất: nền xám không viền theo Apple, focus vòng màu rõ. — *mở*
3. **KTV điện thoại:** skill thay thanh tab đáy bằng lưới icon + thanh việc đáy. KTV đã quen 4 tab đáy (v1.048). Đề xuất: thanh việc đáy cho thao tác, 4 lối tắt KTV đặt hàng viên thuốc dưới thanh ứng dụng. — *mở*
4. **Font:** giữ Plus Jakarta Sans (đang dùng) hay chuyển stack hệ thống (SF / Segoe UI) như skill khuyên? — *mở*
5. **Thứ tự đợt:** đề xuất ưu tiên màn Admin BH (đợt 4) vì dùng nhiều thao tác hàng loạt nhất; hay ưu tiên KTV điện thoại (đợt 7)? — *mở*
6. **Đường lùi `?cu=1`:** giữ bao lâu (đề xuất 3 bản sau khi xong đợt 8)? — *mở*

## 8. Định nghĩa "xong"

- 100% dòng trong `docs/kiem-ke-giao-dien.md` được đánh dấu "còn, đã thử" trên giao diện mới (máy tính + điện thoại).
- Checklist "Kiểm trước khi bàn giao" của skill `giao-dien-apple` đạt; so ảnh dữ liệu mẫu ≤ 1% khác ở phần khung; không tràn ngang ở 375 / 390px.
- Mỗi đợt có mục `nhat_ky_lam_viec.md`, `CLAUDE-full.md`, cập nhật `SRS_tong_hop.md` (mục giao diện) và `DESIGN_SYSTEM.md`; báo cáo 5W1H.
