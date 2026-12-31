# Nhật ký làm việc — App Gửi bảo hành linh kiện / Bảo hành đổi trả 3T

> Mỗi đợt làm việc 1 mục, **mới nhất ở trên**: ngày, phiên bản, yêu cầu, đã làm gì, kiểm thử gì, việc còn dở. Chỉ ghi thêm, không xoá mục cũ.
> Không ghi tài khoản, mật khẩu, khoá hay mô tả lỗ hổng bảo mật vào file này (repo có thể công khai).

## 31/12/2026 — TDH-007 · 3TNV-2601268 (chưa deploy, chưa tăng phiên bản) Đối chiếu công nợ linh kiện đối tác: bắt đầu làm, chia 11 phần

- Yêu cầu (nguyên văn): "tiếp tục các dự án đang dở". Giám đốc duyệt BRD TDH-007 trên Trợ lý Mây 09:42 ngày 29/12/2026; làm theo BRD bản 7 `thiet-ke/doi-chieu-cong-no-doi-tac.html`. Hạn thẻ 09/01/2027.
- Chia phần (mỗi phần 1 kết quả riêng, 1 commit, tối đa 45 phút; xong 1 phần thì dừng chờ báo):

| Phần | Kết quả | Bước BRD | Cần có trước |
|---|---|---|---|
| 1 | Nền dữ liệu + hàm đối soát thuần, có phép thử | nền | — |
| 2 | Duyệt trả xác thành công: ngày trả trên thùng, báo Kế toán trừ tồn | 3 | — |
| 3 | Kéo tồn 3T (app Tồn Kho & Công nợ) + đối tác (app Phí & Giá), khớp mã | 1 | khoá API 2 app |
| 4 | Màn Đối tác (email, khớp mã) + Lịch chạy | 1, 2 | — |
| 5 | Import số đối tác, xem trước, xác nhận thì chạy đối soát và lưu bản báo cáo | 5, 6 | file số BH002, BH004 để thử |
| 6 | Danh sách kỳ, chi tiết kỳ, ghi trao đổi, tải Excel | 7 | — |
| 7 | Xác treo: nạp đầu kỳ, đưa vào, cập nhật vị trí, đóng, kết luận | xác treo | sheet "Theo dõi xác" |
| 8 | Email xin số + email kết quả (chờ 30 phút, Giữ lại, chế độ thử) | 4, 6 | email đối tác, hộp thư gửi |
| 9 | Lịch tự chạy, chạy bù, nhắc hạn, quá hạn | 2, 4 | — |
| 10 | Chốt số 2 trường hợp, khoá số, chạy lại đúng dòng, lưu vết | 8 | — |
| 11 | Trình EO 3 loại, xác nhận EO, khoá kỳ, mở lại kỳ | 9 | category + luồng duyệt thật trên eOffice |

- Vì sao phần 1 đi trước: mọi phần sau đều đọc / ghi các bảng này và dùng chung 1 hàm tính. Giai đoạn 2 (API đối tác, bước 10) tách riêng, khi đối tác có API.
- Công thức làm theo BRD bản 7: Tồn 3T + xác trả sau ngày số liệu + xác treo − số đối tác. Lời giao việc ghi "cộng xác trong thùng Kế toán đã duyệt mà đối tác chưa nhận" là công thức bản 5, bản 6 đã ghi là SAI
  (chốt 24/12: trừ tồn ở bước cuối). Chờ chủ hệ thống xác nhận lại.
- **Xong phần 1/11** (nền dữ liệu + hàm đối soát): migration `0052_doi_chieu_cong_no.sql` (7 bảng `dccn_*`, lịch mặc định TẮT), `backend/src/lib/doiChieu.ts`, phép thử `backend/test/doiChieu.test.ts`
  (chạy `npm test --workspace backend`). Chưa màn hình / route nào gọi tới, app đang chạy không đổi.
- Kiểm thử ở máy: 20 / 20 phép thử đạt, gồm số BH002 (78 · 75 · 3 xác trả sau → Khớp), BH004 và 5 dòng ví dụ xác treo trong BRD, trigger chặn sửa / xoá; typecheck + build qua; áp đủ mọi migration lên D1 tạm không lỗi.
  Chưa thử dữ liệu thật, chưa chạy migration trên D1 thật.
- Kế tiếp: phần 2 (duyệt trả xác thành công). Mở: xác nhận công thức bản 7; category + luồng duyệt eOffice; khoá API, email đối tác, file số BH002 / BH004.

## 31/12/2026 — v1.254 · TDH-077 · 3TNV-2601429 (không cần mã Mây: không đổi luồng, quy trình): Thêm đơn bảo hành — tích chọn nhiều linh kiện, tự tách thành đơn riêng

- Yêu cầu (nguyên văn): "cho phép tích chọn nhiều lk khi gửi bảo hành, khi tích như vậy, các thông tin nhập sẽ tính chung dữ liệu, lk sẽ tự tách thành các đơn riêng. có thể thay đổi số lượng, vấn đề mô tả".
- Đã làm: ô "Linh kiện lỗi" có checkbox chọn nhiều; từ 2 linh kiện trở lên hiện mỗi linh kiện 1 dòng, số lượng + mô tả lấy theo ô chung và sửa riêng được; mã case, loại đối trừ, ảnh dùng chung.
  App gửi lần lượt từng đơn qua đường thêm đơn cũ; ảnh chỉ tải lên Drive 1 lần, đơn sau dùng lại link. Lỗi giữa chừng → báo đã thêm mấy đơn, giữ lại phần chưa gửi. Không có migration.
- Kiểm thử ở máy (D1 máy): 3 linh kiện → 3 đơn đúng số lượng / mô tả; giả lỗi ở đơn 2 → bấm lại chỉ gửi 2 đơn còn thiếu; báo trùng đúng dòng; bỏ còn 1 linh kiện vẫn giữ số lượng / mô tả riêng;
  1211 và 390 px không tràn ngang. Ảnh thử bằng link giả, chưa thử tải ảnh thật lên Drive.
- BRD bản 1: `thiet-ke/them-don-nhieu-linh-kien.html` (làn thường) ↔ TDH-077 · 3TNV-2601429.
- Đã lên bản thật 31/12/2026: commit `2e4f270`, bản deploy `dee453ad`. Không có migration.
- Chủ hệ thống kiểm trên bản thật 31/12/2026 (nguyên văn): "đã kiểm, ảnh và đơn đều đúng, báo hoàn thành đi". Không còn việc dở.

## 29/12/2026 — v1.253 · MAY-00982 (chủ hệ thống chỉ định mã; không đổi luồng, quy trình): Chia Cài đặt hệ thống thành 5 tab

- Yêu cầu (nguyên văn): "Quản trị => Cài đặt hệ thống => chia thành các tab".
- Vì sao: 11 thẻ dồn 1 trang dài, khó tìm; 2 thẻ Sửa chữa tại kho nằm cạnh nhau dễ nhập nhầm (đã xảy ra 26/12).
- Đã làm: tab chữ trên thanh trên — SLA từng bước · Chia miền · Lý do chậm / huỷ · Kết nối app · Đồng bộ dữ liệu. `TabDef.con` + `?muc=` dùng chung ở `ui/TabScreen.tsx`; nội dung thẻ và quyền xem giữ nguyên.
  Thẻ trong màn này có khoảng đệm (trước chữ dính mép). Không có migration, không đổi backend.
- Kiểm thử: typecheck + build qua; chạy ở máy trên bản sao dữ liệu thử: đủ 11 thẻ ở 5 tab, đổi tab ghi `?muc=` lên URL, nút Back đúng tab, số đang gõ chưa lưu vẫn giữ khi đổi tab, không tràn ngang ở 1440 và 390 px.
- Đã lên bản thật 29/12/2026: commit `9bf760a`, bản deploy `5f5657f6`. Lúc kiểm sau deploy, tự kéo kết quả Sửa chữa tại kho đang BẬT (không phải do đợt deploy này, bật trong Cài đặt).

## 29/12/2026 — v1.252 · MAY-00982: Hiện đúng bước thật của lô bên app Sửa chữa tại kho (kéo vẫn TẮT)

- Yêu cầu (nguyên văn): "sao đơn này tồn 20 ngày rồi mà bên sctk vẫn tồn à?" → "Sửa hiện đúng bước" · "Hiện "Chờ linh kiện về", thử, deploy, vẫn tắt kéo; chưa sửa lỗi áp lại".
- Nguyên nhân: API ghi `buocDangO` = "B5 Lên đơn CRM" cho cả lô đã xong B5 và đang chờ linh kiện (bước 9 / 10 / 11 chạy bên trong B5).
- Đã làm: `tenBuocThat` trong `lib/scKhoKeo.ts` đọc bước con đang mở. Không có migration. Đơn đã lưu tên cũ sẽ đổi ở lượt kéo kế tiếp.
- Kiểm thử: typecheck qua; 8 ca tên bước + toàn bộ kịch bản kéo / xem thử cũ đạt; chạy với 85 lô đang xử lý thật (chỉ đọc): 33 lô "B5" → "Chờ linh kiện về", 1 → "KTV đang sửa chữa", 1 → "Chưa đặt linh kiện", 50 lô bước khác giữ nguyên.
- Đã lên bản thật 29/12/2026: commit `a21468d`, bản deploy `27372698`; kéo vẫn TẮT.
- Đã xảy ra 29/12 09:00: 1 lượt kéo thật (kéo tự động vẫn tắt, tức do nút "Kéo ngay") áp 4 đơn: 3 phiếu trả sang Kho, 1 chờ Admin; 0 lỗi.
- Còn dở (chủ hệ thống chưa cho sửa): đơn đã áp bị yêu cầu làm lại có thể nhận lại kết quả cũ khi lô chỉ đổi việc khác, vì so theo `capNhatLuc`; chưa lưu lịch sử từng lần kéo (FR-06).

## 29/12/2026 — v1.251 · MAY-00982: Người sửa lấy tên KTV Lada, "khách đến lấy" kết thúc luôn (kéo vẫn TẮT)

- Yêu cầu (nguyên văn): "Đồng ý cả 2" · "Lấy ktvLada, khach_den_lay kết thúc luôn; thử, deploy, vẫn tắt kéo".
- Đã làm (`lib/scKhoKeo.ts`): người sửa = `ketQuaSua.ktvLada`, bỏ cách dò bước theo giờ và ô ⓘ của Xem thử; bàn giao `khach_den_lay` → kết thúc luôn. Lô trả hàng chưa qua bước sửa vẫn ghi
  "Không qua bước sửa". Thẻ Cài đặt sửa chữ. Không có migration.
- Kiểm thử: typecheck qua; toàn bộ kịch bản API giả lập (kéo + xem thử) đạt, thêm ca khách đến lấy; chạy mã mới với API thật ở chế độ xem thử trên bản sao dữ liệu thử:
  5 case thật → 3 phiếu trả sang Kho, 1 chờ Admin, 1 chỉ tiến độ, 0 lỗi, 0 lệnh ghi. Chưa bấm Xem thử trong app bản thật.
- Đã lên bản thật 29/12/2026: commit `be293a9`, bản deploy `40350252`. Kiểm: trang chạy 1.251; D1 thật: kéo TẮT, đẩy TẮT, `sc_kho_keo` 0 dòng.
- Đã chốt 29/12/2026 (nguyên văn): "Máy về Kho" · "Giữ luật tạo phiếu trả sang Kho, phần kéo vẫn tắt" → lô "gửi hàng" bên kia vẫn tạo phiếu trả sang Kho, không đổi mã.
- Còn dở: bấm Xem thử trên bản thật với khoá mới, đối chiếu tên người sửa, rồi chủ hệ thống quyết định bật.

## 29/12/2026 — MAY-00982 (đổi khoá, không đổi mã) Khoá API lô hàng đã đúng; đối chiếu dữ liệu thật (kéo vẫn TẮT)

- Yêu cầu (nguyên văn): "chưa đổi khóa, tạo mã để tôi set mã mới" → "đã thêm key, check".
- Đã làm: chủ hệ thống đặt lại `SC_KHO_KEO_KEY` bằng `dat-khoa` (kho `etx87-khoa` bản 3 + Worker `suachua`). Gọi thẳng API bằng khoá trong kho, chỉ đọc: HTTP 200.
- Đối chiếu 5 đơn đang "Chờ NV sửa": cả 5 có đúng 1 lô — 3 sửa xong (đều bàn giao "gửi hàng"), 1 trả hàng (khách huỷ báo giá lần 1), 1 đang ở B5 Lên đơn CRM.
- Phát hiện (656 lô đã đóng từ 01/10/2026):
  - Bước KTV sửa chữa là `b11`, KHÔNG có trường người làm → bản v1.249 sẽ báo lỗi, không áp cho mọi lô sửa xong. Nguồn thay thế: `ketQuaSua.ktvLada` (có ở 255 / 255 lô có giờ sửa xong)
    hoặc người bấm Hoàn thành bước 11 trong nhật ký chi tiết lô (có lô là "hệ thống").
  - 364 / 619 lô sửa xong không có `ktvSua` (lô cũ) → không có giờ sửa xong, không tự áp.
  - Hình thức bàn giao `khach_den_lay` (45 lô) không có trong tài liệu bên kia, app chưa quy đổi.
- Còn dở: chờ chốt nguồn người sửa + cách hiểu `khach_den_lay`; chưa bấm Xem thử trong app (trình duyệt chưa đăng nhập).

## 27/12/2026 — MAY-00982 (đổi khoá bản thật, không đổi mã) Cất `SC_KHO_KEO_KEY` vào kho etx87-khoa, giá trị TẠM

- Trợ lý Mây báo 03:30 27/12: khoá `SC_KHO_KEO_KEY` của `suachua` trên Cloudflare chưa có bản gốc trong kho. Yêu cầu của chủ hệ thống: đặt khoá tạm trước, có khoá thật thì thay sau.
- Đã làm: `dat-khoa suachua SC_KHO_KEO_KEY` (kho trước, Cloudflare sau), đè lên khoá cũ vốn bị API báo 401 ngày 26/12.
- Kiểm: kho có bản 1 đang bật; Cloudflare có tên khoá; trang chủ app trả 200; kéo kết quả trên bản thật đang TẮT.
- **Còn dở: đây là khoá tạm, KHÔNG gọi được API.** Có khoá thật → chạy lại `dat-khoa suachua SC_KHO_KEO_KEY`, bấm "Xem thử" hết 401 rồi mới bật kéo.

## 26/12/2026 — TDH-007 · 3TNV-2601268 (không đổi mã) BRD Đối chiếu công nợ: sửa chữ bản 7

- Đã làm: rà bản 7 với góp ý Giám đốc (bước 6, 8, 9, xác treo): đủ. Sửa chữ còn theo bản 6: bước 4 là "lấy tồn 3T, gửi email xin số" (không phải "xuất báo cáo"); mốc luồng ghi "Đối soát, gửi kết quả". Nội dung luồng không đổi, giữ số bản 7.
- Kiểm: mở trang ở 1280px và 375px, không tràn ngang.
- Mở: category + luồng duyệt thật trên eOffice; hạn thẻ 09/01; xin mã MAY. Chưa viết mã.

## 26/12/2026 — TDH-007 · 3TNV-2601268 (không đổi mã) BRD Đối chiếu công nợ: chốt 4 câu của bản 7

- Mã: TDH-007 · 3TNV-2601268 (chưa có MAY). Yêu cầu (nguyên văn): "Chốt cả 4 câu. Ghi 4 câu vào mục Đã chốt của BRD; câu 4 vẫn mở, chưa viết mã".
- Đã chốt: email xin số không kèm số 3T · xác treo tối đa 2 kỳ rồi phải kết luận · dán mã EO, Admin hệ thống đối chiếu rồi xác nhận · lịch 5 / 8 / 12 / 15 (BH004: 6 / 10 / 14 / 15), trùng Chủ nhật sang thứ Hai.
- Đã làm: chuyển 4 câu sang mục "Đã chốt", giữ số bản 7 vì nội dung luồng không đổi.
- Mở: category + luồng duyệt thật trên eOffice (cần ảnh màn hình tạo EO); hạn thẻ 09/01; xin mã MAY. Chưa viết mã.

## 26/12/2026 — TDH-007 · 3TNV-2601268 (không đổi mã) BRD Đối chiếu công nợ linh kiện đối tác: bản 7 theo góp ý Giám đốc

- Mã: TDH-007 · 3TNV-2601268 (chưa có MAY). Giám đốc trả về (nguyên văn): "Bước 6: Hẹ thống tự động gửi mail cho đối tác theo email cài đặt. Bước 8: CHốt số, có 2 trường hợp xảy ra
  - Số giữ nguyên và 2 bên thống nhất clear. Phải ghi giải trình - Chạy lại số và dữ liệu do có sai sốt trong nhập liệu --> Trình EO và EO duyệt mới đc chạy (có thể chạy tay, sửa thay) và các việc này đều phải lưu vết.
  Ko đc tự ý sửa dữ liệu . Phải phân định đc các TH lệch số do "xác đang lênh đênh" và cho vào danh sách treo hay ntn đó để kỳ sau theo sát và ko bị tính vào nữa. Nói chung logic kỹ phần này.
  Bước 9: Trình EO làm rõ nội dung tiều đề, các Category, body , file đính kèm".
- Đã làm: BRD bản 7 (giữ bản 6 ở `…-v6.html` + `.spec.py`, số bước giữ nguyên). Công thức thêm khoản treo: Tồn 3T + trả sau ngày số liệu + treo − số đối tác. Danh sách treo 9 trường hợp, đóng theo bằng chứng từng xác
  TRƯỚC khi tính lệch (nếu suy từ con số tổng thì lệch mới cùng mã bị che). Ba loại EO: chốt số · chạy lại số · mở lại kỳ. Cập nhật file yêu cầu gửi Mây.
- Phát hiện từ tài liệu Word gốc: AMIS đang trừ tồn từ lúc KTV trả xác (Sổ chi tiết vật tư, TK 1542), khác luật chốt 24/12 (trừ ở bước cuối) → kỳ đầu nạp danh sách treo từ sheet "Theo dõi xác".
- Kiểm: 7 phép tính mẫu trong BRD ra đúng; mở trang ở 1280px và 375px, không tràn ngang. Chưa thử dữ liệu thật.
- Mở: 5 câu ở "Còn cần chốt" (email xin số có kèm số 3T, treo tối đa mấy kỳ, cách biết EO đã duyệt, category + luồng duyệt thật trên eOffice, lịch mặc định); hạn thẻ TDH-007 là 09/01; xin mã MAY. Chưa viết mã.

## 26/12/2026 — v1.250 (sửa lỗi · không cần mã Mây: không đổi luồng, quy trình) Lấy nhầm mã KTV cũ nên gán sai miền

- Yêu cầu (nguyên văn): "NS-3925 này miền nam mà? có set mb ở đâu vậy" → "Sửa lỗi này". Mã việc: chủ hệ thống báo việc sửa lỗi không có mã TDH / 3TNV.
- Nguyên nhân: app Đặt linh kiện đổi mã KTV thì chỉ đẩy mã mới sang, dòng mã cũ ở `ktv_lien_he_bh` còn nguyên khu vực cũ → 1 email 2 dòng, app lấy trúng dòng cũ (NS-3925 MB2 thay vì MN3).
- Đã làm: `mienOfKtv` + `computeEmailGs` ưu tiên dòng đồng bộ mới nhất; `POST /sync/ktv` cập nhật khu vực + miền gán của các mã cũ cùng email theo mã vừa về (giữ mã cũ để tra đơn Odoo / case).
- Kiểm thử: 10 kiểm tra trên D1 giả lập ở máy đều đạt (miền, GS, mã cũ theo mã mới, KTV khác không đổi, khu vực trống không lan, 2 dòng cùng lần đẩy); typecheck + build qua.
- Đã lên bản thật 26/12/2026: commit `445b643`, bản deploy `505e8ab3`; trang chạy 1.250. Sửa dữ liệu D1 thật 2 dòng danh bạ: NS-3925 MB2 → MN3, NS-3939 MB2 → PTDV_MN.
- Rà thùng cũ của các KTV có nhiều mã: 8 thùng còn sai miền (2 nháp, 6 đã huỷ, tháng 11); 30 thùng có GS trên đơn khác GS khu vực hiện tại. Chưa đổi, chờ chủ hệ thống.
- Còn dở: BH-002157 bị từ chối nhầm do sai miền, cần Admin bấm "↩ Rút lại" ở Thùng hàng › Từ chối.
- Còn dở: khu vực đổi bằng thao tác "xác nhận khu vực" ở app Đặt linh kiện có trường hợp chưa sang app này (5 mã đang lệch).

## 26/12/2026 — MAY-00982 (đổi cấu hình bản thật, không đổi mã) Xem thử lần đầu trên bản thật: API báo sai khoá

- Yêu cầu (nguyên văn): "Đã nạp khoá và lưu URL, kiểm tra kết quả Xem thử" → "Tôi đã đăng nhập".
- Đã làm: URL API lô hàng bị lưu nhầm ở thẻ "Sửa chữa tại kho (app đối tác)" → xoá ở đó, lưu sang thẻ "Kéo kết quả từ app Sửa chữa tại kho". Cả hai vẫn TẮT.
- Kết quả: bấm "Xem thử" 10:29 — 13 case gửi đi, API trả HTTP 401 "Thiếu hoặc sai khoá API", 0 lô. Không ghi gì vào đơn.
- Còn dở: nạp lại đúng khoá vào `SC_KHO_KEO_KEY` rồi "Xem thử" lại; chưa đối chiếu được dữ liệu thật.

## 26/12/2026 — v1.249 · MAY-00982: Nút "Xem thử" cho phần kéo kết quả app Sửa chữa tại kho (vẫn TẮT)

- Yêu cầu (nguyên văn): "Làm nút Xem thử" · "Thêm nút gọi API, hiện kết quả sẽ áp, không ghi gì; deploy, vẫn tắt".
- Vì sao: "Kéo ngay" ghi kết quả thật vào đơn kể cả khi tắt → cần cách đối chiếu dữ liệu thật trước khi bật, nhất là nguồn "người sửa".
- Đã làm: `keoKetQuaScKho` thêm `xemThu` (dùng chung luật ghép + quy đổi), `POST /admin/sc-kho/keo/xem-thu` (chỉ Admin hệ thống), thẻ Cài đặt thêm nút + cửa sổ bảng lọc / sắp xếp. Không có migration.
- Kiểm thử: băm toàn bộ bảng trước / sau xem thử không đổi, 0 lệnh ghi, không gọi app khác; 8 loại dòng ra đúng "Sẽ làm"; kéo thật ngay sau đó khớp xem thử; 22 kịch bản v1.248 vẫn đạt; xem trên trình duyệt
  1440 và 390 px với API giả lập, không tràn ngang. Typecheck qua. Chưa gọi API thật (chưa nạp khoá).
- Đã lên bản thật 26/12/2026: commit `2ce5bc2`, bản deploy `1330bd2f`. Kiểm: trang chạy 1.249; `/xem-thu` chưa đăng nhập trả 401; D1 thật chưa có cấu hình kéo (TẮT), `sc_kho_keo` 0 dòng.
- Còn dở: nạp secret `SC_KHO_KEO_KEY`, lưu URL (để tắt), bấm "Xem thử" đối chiếu với app Sửa chữa tại kho rồi mới bật.

## 26/12/2026 — v1.248 · MAY-00982: Đổi phần kéo kết quả sang API lô hàng 1.2 của app Sửa chữa tại kho (vẫn TẮT)

- Yêu cầu (nguyên văn): chuyển tin "API lô hàng Sửa chữa tại kho … vừa lên bản 1.2" → "Đồng ý cả 4" · "Sửa mã, thử ở máy, commit rồi deploy, vẫn để tắt".
- Vì sao: bản v1.246 gọi `POST` 200 mã theo đặc tả đề nghị; API thật là `GET ?id_crm=` tối đa 50 mã, mỗi lô một khối `ketQuaSua` → bật nguyên bản cũ sẽ lỗi 405.
- Đã làm: `lib/scKhoKeo.ts` gọi + quy đổi theo API 1.2 và 4 điểm đã chốt (`docs/yeu-cau/MAY-00982.md` mục 9B); `partnerScKho.ts` cho phép kết quả không có người sửa (lô trả hàng);
  thẻ Cài đặt sửa chữ. Thêm 2 chặn an toàn: lô đã áp cho đơn vị khác, lô xong trước khi đơn vị được tạo → không áp. Không có migration.
- Kiểm thử: 22 kịch bản với API giả lập trên bản sao dữ liệu local đều đạt (đang tắt không gọi; tiến độ ghi 1 lần; 4 hình thức bàn giao; trả hàng; thiếu người sửa; 2 lô; 2 dòng chờ; lô huỷ;
  lô đã áp đơn khác; lần sửa cũ; kéo lặp; làm lại; API 500; chưa nạp khoá; 120 case chia 50/50/20). Typecheck + build qua. Chưa gọi API thật (chưa có khoá), chưa xem thẻ Cài đặt trên trình duyệt.
- Đã lên bản thật 26/12/2026: commit `fb8d9b4`, bản deploy `2fce1f34`. Kiểm: trang chạy 1.248; D1 thật chưa có cấu hình kéo (đang TẮT, chưa có URL); chưa nạp `SC_KHO_KEO_KEY`.
- Còn dở: nạp secret `SC_KHO_KEO_KEY`, nhập URL, gọi thử chỉ đọc vài case để xác nhận tên trường người làm bước sửa (tài liệu bên kia không ghi rõ), rồi mới "Kéo ngay" / bật.

## 25/12/2026 — (sửa lỗi · không cần mã Mây: không đổi luồng, quy trình) Bỏ vai Admin BH của tài khoản kho miền Nam (sửa dữ liệu D1 thật, không đổi mã)

- Yêu cầu (nguyên văn): "kiểm tra sao các ca này lại bị đẩy lên yêu cầu kho giải trình trên app của GĐ? ca 26-1 ko tồn ở bước kho sao kho lại phải giải trình?" → "Đồng ý, tra đi" → "Bỏ vai Admin BH".
- Nguyên nhân: tài khoản kho dùng chung miền Nam giữ cả vai Kho và Admin BH → nhận việc giải trình bước 8 "Lập phiếu trả" (chủ bước Admin BH). Luật chia việc chạy đúng.
- Đã làm: 13:23 đặt `la_admin_bh` 1 → 0 cho đúng 1 tài khoản, giữ `la_kho = 1`, miền không đổi. Hoàn lại: bật lại vai Admin BH ở quản lý người dùng.
- Kiểm: đọc lại D1, 1 dòng đổi; miền Nam còn 3 tài khoản Admin BH. Chưa kiểm trên App Nhiệm vụ sau lần gửi kế tiếp.
- Còn dở: 395 đơn miền Nam ở bước 8 chưa có phiếu trả, cũ nhất từ 07/10/2026.

## 25/12/2026 — v1.247 (sửa lỗi · không cần mã Mây: không đổi luồng, quy trình) Sửa hiển thị thanh bước ở chi tiết đơn

- Yêu cầu (nguyên văn): "bước này phải lỗi của nv sửa chữa chứ sao lại là lỗi cần kho giải trình?" → "và đóng rồi sao bước 6 vẫn tồn" → "Sửa hiển thị".
- Nguyên nhân: đơn nhập từ AppSheet thiếu nhật ký NV nộp kết quả → bước 6 bị coi là chưa xong; app tô cam mốc chưa xong đầu tiên và gắn đồng hồ của bước Kho vào đó. Nhãn giờ ở góc đếm từ lần
  cập nhật đơn vị, không theo phiếu trả.
- Đã làm (`UnitDetailModal.tsx`): tô cam theo bước thật của đơn; mốc đã qua mà thiếu nhật ký ghi "xong (không có nhật ký)"; đơn kết thúc không còn mốc cam; nhãn giờ đếm và tô màu theo bước hiện tại,
  đơn kết thúc thì ẩn; đơn đã vào phiếu trả thì nhãn giờ không còn bấm để ghi lý do chậm (dùng nút "📝 Giải trình").
- Kiểm thử: typecheck + build qua; chạy ở máy trên bản sao dữ liệu thử, 12 đơn ở các bước 5, 5B, 6, 7, 8, 9, 10, hoàn tất, thất lạc, huỷ đều tô đúng; xem ở máy tính và khổ điện thoại 375px.
- Mã việc: chủ hệ thống báo "không có đây là fix lỗi" → commit, deploy không kèm mã TDH / 3TNV. Phát hiện: nút "Giao trực tiếp Kho" / "Trả trực tiếp KTV" không hỏi lý do chậm khi bước 8 quá SLA (đổi thì cần mã MAY + duyệt).
  D1 thật (chỉ đọc, 25/12): 395 đơn miền Nam ở bước 8 chưa có phiếu trả, 78 đơn có dấu vết AppSheet.

## 24/12/2026 — TDH-007 (không đổi mã) BRD Đối chiếu công nợ linh kiện đối tác: bản 6 (trừ tồn ở bước cuối của luồng trả xác)

- Mã: TDH-007 (chưa có MAY). Yêu cầu (nguyên văn): "trừ tồn khi admin duyệt trả xác thành công cho đối tác (bước cuối cùng của luồng)".
- Đã làm: BRD bản 6, giữ bản 5 ở `…-v5.html` + `.spec.py`. Bước 3 thành "Duyệt trả xác thành công" (Admin BH), duyệt xong báo Kế toán trừ tồn AMIS. Công thức: Tồn 3T + xác trả sau ngày số liệu của
  đối tác (tới ngày tồn 3T) − số đối tác; mọi xác chưa trả xong không cộng. Bản 5 hiểu "Kế toán duyệt thùng = trừ tồn" là SAI. Cập nhật file yêu cầu gửi Mây.
- Phát hiện: số BH002 tháng 7/2026 (78 · 75, lệch 3 = xác đối tác chưa qua lấy) cho thấy khi đó AMIS trừ tồn TRƯỚC khi trả xong, khác luật vừa chốt → Kế toán cần thống nhất.
- Kiểm: mở trang ở 1280px và 375px, không tràn ngang. Chưa thử dữ liệu thật.
- Mở: 5 câu ở "Còn cần chốt" (email có kèm số 3T, lịch mặc định, nguồn email đối tác, chốt khi còn lệch, cách trình EO); xin mã MAY. Chưa viết mã.

## 24/12/2026 — TDH-007 (không đổi mã) BRD Đối chiếu công nợ linh kiện đối tác: bản 5 (gia88, mail, lúc AMIS trừ tồn)

- Mã: TDH-007 (chưa có MAY). Yêu cầu (nguyên văn): "1. app giá là bên app gia88 đang sử dụng cho app linh kiện 2. hộp thư gửi mail sẽ áp dụng như hệ thống mail tự động đang dùng bên app mua doanh thu.
  3. Amis trừ tồn khi xác được xác nhận trả thành công".
- Tra cứu: API gia88 (`linh-kien-app/backend/src/lib/gia88Client.ts`, `/lkPrices?brand=3t`) chỉ trả bảng giá; trường `nhanHang` là mã đối tác (vd BH004), không có tên / email. Mail app Mua doanh thu
  (`lib/gmail.ts`, `routes/mail.ts`): Gmail chỉ gửi, 1 hộp thư Admin kết nối, hàng đợi, chế độ thử; chưa có đính kèm.
- Đã làm: BRD bản 5, giữ bản 4 ở `…-v4.html` + `.spec.py`. Công thức nay là Tồn 3T + xác thùng Kế toán đã duyệt mà đối tác chưa nhận − số đối tác; xác chờ gom / nháp / chờ duyệt KHÔNG cộng.
  Thay ý "tính ngay" của câu 2 chốt trước đó cùng ngày. Cập nhật file yêu cầu gửi Mây.
- Kiểm: mở trang ở 1280px và 375px, không tràn ngang. Chưa gọi API gia88, chưa thử dữ liệu thật.
- Mở: "xác nhận trả thành công" đang hiểu là Kế toán duyệt thùng, chờ xác nhận; email có kèm số 3T không; lịch mặc định; nguồn email đối tác; chốt khi còn lệch; cách trình EO; xin mã MAY. Chưa viết mã.

## 24/12/2026 — TDH-007 (không đổi mã) BRD Đối chiếu công nợ linh kiện đối tác: bản 4 (chốt 6 câu, thêm lịch · Phí & Giá · email · chốt số · EO)

- Mã: TDH-007 (chưa có MAY). Yêu cầu (nguyên văn): "Chốt cả 6 câu. Ghi 6 câu vào mục Đã chốt của BRD; chưa viết mã, chờ mã MAY"; tiếp theo: "1/Thiết lập lịch cho hệ thống luôn, chưa thấy logic lịch ở đây
  2/Ko cài đối tác mà kéo Đối tác từ app Phí & Giá về và khớp từ đó. Dữ liệu Amis phải ăn theo --> nếu chưa yêu cầu sửa 3/Đến ngày, hệ thống tự xuất ra báo cáo đối chiếu, tự gửi ttin email cho đối tác
  --> Úp dữ liệu đối tác --> Có phần theo dõi trao đổi --> Chốt số (có BB làm bằng chứng) --> Trình EO lưu lại".
- Đã chốt 6 câu: trả xác tính khi đối tác nhận thùng · tính xác ngay, ghi lý do AMIS chưa trừ · đối tác theo đầu mã hàng · chỉ Kế toán import · làm BH002, BH004 trước · hỏi API BH004 trước.
- Đã làm: BRD bản 4 (10 bước, Đ1–Đ10), giữ bản 3 ở `…-v3.html` + `.spec.py`; cập nhật `Yeu-cau-gui-May-Doi-chieu-cong-no-doi-tac.md`. Trao đổi, chốt số, trình EO nay nằm TRONG app (thay phạm vi cũ).
- Tra cứu: gửi email có mẫu đang dùng ở app Tính lương / Mua doanh thu (Gmail API, chỉ gửi). Chưa thấy tài liệu API app Phí & Giá và API tạo EO trong các thư mục đã tìm trên máy.
- Kiểm: mở trang ở 1280px và 375px, không tràn ngang. Chưa thử với dữ liệu thật.
- Mở: 7 điểm ở mục "Còn cần chốt" (email có kèm số 3T không, hộp thư gửi, lịch mặc định, chốt khi còn lệch, cách trình EO, API Phí & Giá, hỏi Kế toán về AMIS); xin mã MAY. Chưa viết mã.

## 24/12/2026 — TDH-007 (không đổi mã) BRD Đối chiếu công nợ linh kiện đối tác: bản 3 (chờ chốt)

- Mã: TDH-007 (chưa có MAY). Yêu cầu (nguyên văn): "TDH-007 Chờ BRD Đối chiếu công nợ linh kiện đối tác … kiểm tra BRD" → "Lập bản 3. Sửa đủ các điểm, gắn TDH-007, đổi câu 1 sang A, giữ bản 2".
- Kiểm bản 2 với mã trả xác đang chạy (`lib/xac.ts`, `routes/xac.ts`), phát hiện: đề xuất "Kế toán duyệt thùng = đã trả" báo lệch giả; xác lưu kho / tiêu huỷ / thất lạc gây lệch lặp lại;
  xác vào "chờ gom" không chờ AMIS trừ tồn; app gắn xác theo đối tác CRM còn BRD theo đầu mã hàng.
- Đã làm (`thiet-ke/doi-chieu-cong-no-doi-tac.html` + `.spec.py`): gắn TDH-007; câu 1 đề xuất A (đối tác nhận thùng), thêm bước 2 "Ghi ngày đối tác nhận xác" (nay 6 bước, trạng thái Đ1–Đ6);
  cột "Xác xử lý khác"; lý do lệch do AMIS trừ chậm / khác ngày số liệu; ghi rõ báo cáo không chia miền; người chốt là chủ hệ thống; nêu mốc 5–8/01/2027 rất gấp. Bản 2 giữ ở `…-v2.html` + `.spec.py`.
  Cập nhật `Yeu-cau-gui-May-Doi-chieu-cong-no-doi-tac.md` theo bản 3.
- Kiểm: mở trang ở 1280px và 375px, không tràn ngang. Chưa gọi lại API tồn, chưa đối chiếu dữ liệu thật.
- Mở: 6 câu ở mục "Còn cần chốt" (câu 1 mới là đề xuất, chưa chốt); hỏi Kế toán AMIS trừ tồn lúc nào, đơn Hỗ trợ sửa chữa 0 đồng có trừ không; xin mã MAY. Chưa viết mã.

## 24/12/2026 — (không đổi mã) Gỡ mã 3TNV-2601315 gắn nhầm khỏi BRD Đối chiếu công nợ

- Yêu cầu (nguyên văn): "ko phải, đây là mã cho nhiệm vụ "TDH-061 … Tích hợp đẩy ca phản ánh, khiếu nại chờ xử lý sang App Nhiệm vụ eOffice"" (việc của app Khiếu nại).
- Đã làm: gỡ mã khỏi BRD và file yêu cầu gửi Mây. BRD này vẫn CHƯA có mã. Thay cho mục nhật ký ngay dưới (gắn nhầm).

## 24/12/2026 — 3TNV-2601315 (không đổi mã) Gắn mã giao việc cho BRD Đối chiếu công nợ linh kiện đối tác

- Yêu cầu (nguyên văn): "mã giao việc "3TNV-2601315" thay cho mã MAY-xxxx".
- Đã làm: ghi mã vào nhãn đầu trang BRD bản 2 (`thiet-ke/doi-chieu-cong-no-doi-tac.html`) và file yêu cầu gửi Mây. Nội dung BRD không đổi. Từ nay commit / nhật ký của việc này dùng mã 3TNV-2601315.
- Mở: Giám đốc duyệt + trả lời 4 câu. Chưa viết mã.

## 23/12/2026 — (không đổi mã) BRD Đối chiếu công nợ linh kiện đối tác: bản 2 theo MẪU CHUẨN HTML (chờ duyệt)

- Mã việc Mây: chưa có. Yêu cầu (nguyên văn): "làm lại BRD "Đối chiếu công nợ linh kiện đối tác"" (tiếp yêu cầu "rà soát lại các BRD từng tạo mà chưa duyệt để tạo lại theo mẫu mới").
- Đã làm: `thiet-ke/doi-chieu-cong-no-doi-tac.html` (+ `.spec.py`, dựng bằng `~/.claude/mau-BRD/dung_brd.py`), 5 bước: cài đặt đối tác · import số · app tự đối soát · xem báo cáo · chuyển sang API.
  Phạm vi, công thức, quy tắc giữ như bản 1; 4 câu hỏi mở chuyển thành mục xin Giám đốc chốt, câu "khi nào coi là đã trả xác" và "ai import" có ví dụ A / B.
  Gỡ bản chữ `BRD-Doi-chieu-cong-no-linh-kien-doi-tac.md` (còn ở commit c84f094); sửa link BRD trong `Yeu-cau-gui-May-Doi-chieu-cong-no-doi-tac.md`.
- Kiểm: mở trang ở 1280px và 375px, không tràn ngang. Không đổi mã / dữ liệu.
- Mở: xin mã Mây, Giám đốc duyệt + trả lời 4 câu. Chưa viết mã.

## 22/12/2026 — (không đổi mã) BRD + mô tả xin mã Mây: số đối tác import trước, kéo API sau

- Yêu cầu (nguyên văn): "phần đối tác này ban đầu sẽ để cho nhân viên import, nhưng sau này sẽ sẵn sàng để kéo api tự động về => làm lại BRD và mô tả xin mã của mấy để tôi gửi cho mây". Mã việc Mây: chưa có.
- Đã làm: BRD 2 giai đoạn (1 = nhân viên import Excel, còn lại tự động; 2 = kéo API từng đối tác, 100%), import và API dùng chung một dạng số nên đổi cách lấy chỉ là đổi cài đặt. Bỏ kênh mail / Google Sheet.
  Yêu cầu gửi Mây rút thành mô tả ngắn để xin mã.
- Mở: đối tác làm trước, ai được import (đề xuất: chỉ Kế toán), đối tác nào cấp API, "Kế toán duyệt thùng = đã trả xác". Chưa viết mã.

## 22/12/2026 — (không đổi mã) BRD + yêu cầu Mây: báo cáo đối chiếu công nợ đối tác tự động 100%

- Yêu cầu (nguyên văn): "tôi muốn báo cáo này tự động 100% chỉ kéo dữ liệu từ các bên về". Mã việc Mây: chưa có.
- Đã làm: viết lại BRD và yêu cầu gửi Mây thành báo cáo chỉ xem, tự chạy theo lịch: kéo tồn 3T (API) + xác chưa trả (app này) + số đối tác (mail kèm Excel / Google Sheet / API),
  đối soát, lưu, thông báo. Bỏ nhập tay, xác nhận xác, chốt kỳ, trình EO trên app. Thay mức ≈ 60% ở mục nhật ký ngay dưới.
- Căn cứ: app Thư ký mua hàng đã tự quét Gmail và đọc file Excel đính kèm (`thu ky mua hang/TONG_HOP_LOGIC.md` §2) — dùng lại cách làm.
- Mở: hộp thư nhận file, đối tác làm trước, cách BH004 gửi số, "Kế toán duyệt thùng = đã trả xác". Chưa viết mã.

## 22/12/2026 — (không đổi mã) Yêu cầu gửi Mây: đối chiếu công nợ linh kiện đối tác, mức tự động ≈ 60%

- Yêu cầu (nguyên văn): "kế hoạch này cần tự động bao nhiêu %? tạo yêu cầu để tôi gửi cho mây". Mã việc Mây: chưa có, người dùng tự gửi.
- Đã làm: `du an sua chua bao hanh/Yeu-cau-gui-May-Doi-chieu-cong-no-doi-tac.md` (chấm 16 đầu việc: 10 / 16 ≈ 63%; giai đoạn 1 ≈ 56%, 2 ≈ 59%, 3 ≈ 63%). Ước tính theo đầu việc, chưa đo thời gian.
- Mở: 3 câu cần Giám đốc quyết trong yêu cầu. Chưa viết mã.

## 22/12/2026 — (không đổi mã) BRD đối chiếu công nợ đối tác: rút gọn, chỉ dùng số mới nhất

- Mã việc Mây: chưa có. Yêu cầu (nguyên văn): "ko cần chứng từ, chỉ cần số, chúng ta sẽ sử dụng số mới nhất theo thời gian định kỳ xuất báo cáo. chứ không cần kéo quá khứ về. khi kéo về sẽ lưu trên máy để tạo báo cáo."
- Đã làm: bỏ sổ chi tiết / mã sự vụ / tồn tháng cũ / việc xin API xuất hàng; tồn 3T + xác chưa trả lưu cùng lúc theo từng báo cáo; khác ngày với số đối tác thì cảnh báo; thêm cách đọc lệch âm / dương.
- Cách hiểu cần rà: "lưu trên máy" = lưu trong app theo từng báo cáo (mọi người có quyền cùng xem), không phải lưu ở máy tính cá nhân.
- Thay cho phần "Mở" của mục nhật ký ngay dưới (không xin `/xuat-hang`, không cần bản tồn đúng 31/12). Chưa viết mã.

## 22/12/2026 — (không đổi mã) BRD đối chiếu công nợ đối tác: gọi thử API app kho của Giám đốc

- Mã việc Mây: chưa có. Người dùng chuyển địa chỉ, tài liệu và khoá API "Tồn kho + Nhập hàng 3T" (khoá không ghi vào repo).
- Đã làm: gọi thử chỉ đọc (17 lượt), viết lại mục 11 BRD theo dữ liệu thật.
- Kết quả: tồn dùng được (BH002 = 17 dòng / 74 cái, khớp báo cáo AMIS trong file Word); phiếu nhập có từ 07/11/2026; **không có** tồn tháng cũ và chứng từ xuất / mã sự vụ.
  Suy ngược số trừ tồn từ đầu kỳ + nhập − cuối kỳ không tin được (một số mã ra âm).
- Mở: xin bổ sung `/xuat-hang` có mã sự vụ; cần bản tồn đến đúng 31/12/2026 cho kỳ đầu. Chưa viết mã.

## 22/12/2026 — (không đổi mã) BRD: Đối chiếu công nợ linh kiện đối tác

- Mã việc Mây: chưa có — cần khai báo trên Mây trước khi viết mã (làn đầy đủ).
- Yêu cầu (nguyên văn): "Xây dựng tính năng đối chiếu công nợ đối tác "Đối chiếu công nợ linh kiện đối tác" 1. Luồng quy trình sẽ là đối tác gửi hàng sang 3T nhập kho, 3T nhập kho rồi sẽ xuất cho KTV đi sửa chữa, KTV sửa chữa xong sẽ trả xác về cho admin BH, admin xác nhận và trả xác định kỳ cho đối tác. 2. Nhiệm vụ của chức năng này là đối soát xem công nợ thực tế (kéo về từ app tồn kho của giám đốc) có khớp với danh sách đối tác báo không? 3. Về logic là như vậy, đây là file mô tả luồng hoạt động cũ (việc tải từ amis hiện tại đã đẩy lên app kho của giám đốc rồi, chúng tả chỉ cần kéo API về là được) phân tích luồng rồi xây BRD chi tiết"
- Đã làm: `du an sua chua bao hanh/BRD-Doi-chieu-cong-no-linh-kien-doi-tac.md` — phân tích luồng 2 sổ, công thức (lệch chưa rõ = tồn 3T + xác chưa trả + hàng đang về − số đối tác),
  4 mâu thuẫn trong quy trình cũ, BR / FR, đối soát xác theo ca, đặc tả 2 API, nghiệm thu, giai đoạn, 5W1H.
- Kiểm: thử công thức trên số tháng 7/2026 của đối tác BH002 (đọc từ ảnh trong file Word) — đúng cả 18 mã (78 − 75 = 3 = xác chưa lấy); công thức cuối kỳ ghi trong file Word ra 130, không khớp số thật.
- Mở: 7 câu hỏi ở mục 17 BRD, trước hết là app kho của Giám đốc (chưa tìm thấy địa chỉ / tài liệu API trong các repo; cần có mã sự vụ và tồn tháng cũ). Chưa viết mã.

## 22/12/2026 — v1.246 · MAY-00982: Kéo kết quả sửa chữa từ app Sửa chữa tại kho theo mã case CRM (phương án A)

- Yêu cầu (nguyên văn): "Duyệt phương án A" (MAY-00982, BRD `docs/yeu-cau/MAY-00982.md`; yêu cầu gốc: "chúng ta quan tâm là làm sao kết nối với hệ thống sửa chữa tại kho để lấy được kết quả sửa chữa. chỉ vậy thôi.")
- Đã làm: cron 15 phút `keoKetQuaScKho` (`lib/scKhoKeo.ts`, chạy trước tự đóng ca) gọi `POST <URL>` `{"case_ids":[…]}` (khoá `SC_KHO_KEO_KEY`), ghép theo mã case (+ `ma_don_vi` / `ma_lk`),
  tiến độ ghi nhật ký, kết quả cuối áp như NV nộp (dùng chung `apDungKetQuaDoiTac` của cổng v1.211, thêm tham số nguồn); bảng `sc_kho_keo` (migration 0050); Cài đặt thẻ
  "🔄 Kéo kết quả từ app Sửa chữa tại kho" (bật / URL / Kéo ngay / lần kéo gần nhất + lỗi / bảng 50 đơn vị gần nhất lọc + sắp xếp); chi tiết đơn hiện tiến độ bên kia.
  Đặc tả gửi bên kia: `du an sua chua bao hanh/API-Keo-ket-qua-Sua-chua-tai-kho.html`. Mặc định TẮT.
- Kiểm thử local (API giả lập cổng 8790, dữ liệu local): tiến độ ghi 1 lần; case lạ bỏ qua; 2 dòng cùng mã LK không gửi `ma_don_vi` → báo lỗi, không áp; `ma_don_vi` → áp đúng
  ("Đã sửa xong" + bàn giao → kết thúc luôn, phiếu TR "KTV đã nhận"; "Không lỗi" → Chờ Admin xác nhận); thiếu `nguoi_sua` → lỗi rồi lần sau đủ thì áp; kéo lặp không áp trùng;
  dòng đã đóng vẫn được trả → bỏ qua (đã sửa từ "lỗi" thành "bỏ qua"); đơn làm lại + kết quả cũ → không áp, kết quả mới hơn → áp; API 500 → báo lỗi, giữ mốc "lỗi từ".
  Giao diện: thẻ Cài đặt hiện đúng, "Kéo ngay" báo toast lỗi; console không lỗi. Không thử nhánh "sửa xong chưa bàn giao" ở local (đẩy thùng sang khovan qua binding remote) —
  nhánh này dùng nguyên mã cổng v1.211 đang chạy.
- Đã lên bản thật 22/12/2026: migration 0050 áp D1 thật, deploy Worker suachua; kiểm tra: bảng `sc_kho_keo` có (0 dòng), chưa có cấu hình (đang TẮT), `/api/admin/sc-kho/keo` chưa đăng nhập trả 401.
- Việc còn dở: chờ app Sửa chữa tại kho cấp URL + khoá → nạp secret `SC_KHO_KEO_KEY`, nhập URL, "Kéo ngay" chạy thử theo mục 7 tài liệu đặc tả → bật tự động.
  Câu hỏi mở BRD mục 10 (2–5) vẫn mở.

## 22/12/2026 — MAY-00982 (không đổi mã) BRD gửi Mây: kết nối app Sửa chữa tại kho lấy kết quả sửa chữa theo ID CRM

- Mã việc Mây: MAY-00982 (người dùng báo 22/12/2026: "đã có mã MAY-00982"). Trạng thái duyệt + 5 câu hỏi mở trong BRD: mở.

- Yêu cầu (nguyên văn): "bỏ qua việc nội bộ đóngg 22 ca đi, chúng ta quan tâm là làm sao kết nối với hệ thống sửa chữa tại kho để lấy được kết quả sửa chữa. chỉ vậy thôi. xây dựng BRD để tôi gửi yêu cầu cho mây"
- Đã làm: thay bản đề xuất cũ bằng `du an sua chua bao hanh/BRD-Ket-noi-Sua-chua-tai-kho-lay-ket-qua.md` (làn đầy đủ): mục tiêu, bối cảnh, phạm vi (bỏ việc
  dọn ca tồn), 2 phương án (A kéo — app Sửa chữa tại kho cấp API tra theo mã case CRM, đề xuất chọn; B đẩy về cổng `sc-kho/ket-qua` có sẵn), BR / FR, đặc tả
  đầu vào / đầu ra, bảng quy đổi trạng thái (trùng cổng có sẵn), phi chức năng, tiêu chí nghiệm thu, 5 câu hỏi mở, 5W1H.
- Chưa sửa mã — chờ duyệt trên Mây.

## 22/12/2026 — (không đổi mã) Soạn đề xuất Mây: xin API kết quả sửa chữa theo ID CRM

- Yêu cầu (nguyên văn): "tôi cần làm 1 yêu cầu gửi mây để đề xuất xin cấp API kết quả sửa chữa theo ID CRM để đóng các ca tồn sửa chữa đang trên hệ thống."
- Đã làm: `du an sua chua bao hanh/De-xuat-May-API-ket-qua-sua-chua-theo-ID-CRM.md` (làn đầy đủ): hiện trạng số liệu thật 22/12 (66 ca đã tự đóng theo v1.245,
  còn 22 ca tồn đều có mã case CRM — 13 chờ LK, 9 không đặt LK chưa đủ 7 ngày), API cần xin (đầu vào mã case, đầu ra kết quả / ngày xong / người sửa / bàn giao),
  cách app dùng (cron 15 phút, đóng như NV nộp), 4 câu cần Giám đốc quyết (đang mở), 5W1H.
- Chưa gửi lên Mây (người dùng tự gửi).
- Viết lại cùng ngày theo bổ sung (nguyên văn): "kết quả từ app sửa chữa tại kho" · "trước đây cũng đã tạo sẵn cổng chờ rồi, giờ tạo lại đề xuất".
  Kiểm tra: cổng `POST /api/partner/sc-kho/ket-qua` (v1.211) chưa bật (0 lượt mở ca, 1 lời gọi thử); cổng chỉ nhận theo mã đơn vị + ca đã mở → 22 ca tồn sẽ bị `KHONG_CO_CA`.
  Đề xuất mới: sửa cổng nhận `case_id` CRM (kèm `ma_lk` tuỳ chọn) và nhận cả ca chưa mở đang ở "Chờ NV sửa"; app Sửa chữa tại kho gọi cổng mỗi khi NV báo xong
  + gửi 1 lần toàn bộ kết quả ca tồn. Chưa sửa mã — chờ duyệt trên Mây.

## 21/12/2026 — v1.245: Sửa lỗi ca tồn ở NV sửa chữa — tự đóng 7 ngày (không đặt LK) / 1 ngày (LK đã nhận hết)

- Yêu cầu (nguyên văn): "rà soát các đơn gửi nv sửa chữa tồn mà linh kiện đặt sửa đã nhận hết nếu từ khi nhận gửi sửa >7 ngày không đặt linh kiện sửa tự động đóng. nếu linh kiện đặt đều đã nhận hàng thì sau 1 ngày tự động đóng."
  Bổ sung (nguyên văn): "đây là fix lỗi ca tồn do không đồng bộ các hệ thống, không phải làm tính năng mới"
- Rà soát dữ liệu thật trước khi sửa (chỉ đọc): 88 đơn "Chờ NV sửa" đang mở — 25 không đặt LK (15 quá 7 ngày), 50 có đặt và đã nhận hết LK (cả 50 quá 1 ngày,
  cũ nhất từ 24/11), 13 còn LK chưa nhận (giữ nguyên); 0 đơn khoá do lượt mở.
- Đã làm: cron `tuDongDongCaNv` (`routes/nvSuaChua.ts`) thêm 2 mốc `tu_dong_khong_lk_ngay` (mặc định 7) và `tu_dong_da_nhan_ngay` (mặc định 1) trong cấu hình SLA
  (`lib/buoc.ts`, `PUT /api/buoc/cau-hinh`, Cài đặt › SLA từng bước thêm 2 ô); mốc 30 ngày cũ giữ làm lưới an toàn. Cách đóng giữ nguyên ("Đã bàn giao máy — kết thúc
  luôn"), nhật ký đơn ghi lý do theo nhóm.
- Kiểm thử: typecheck; chạy đúng câu chọn đơn của cron trên dữ liệu thật (chỉ đọc) → 65 đơn (50 "đã nhận đủ LK", 15 "không đặt LK"), khớp rà soát. Cron đóng tối đa 15 đơn /
  15 phút → khoảng 1 giờ sau deploy hết tồn.
- Chưa có mã việc Mây (người dùng xác định là sửa lỗi, không phải tính năng mới).
- Đã lên bản thật 21/12/2026 (Worker suachua). Lượt cron đầu 14:46 đóng 15 đơn (4 "không đặt LK", 11 "đã nhận đủ LK"), đơn chuyển "Đã bàn giao máy — kết thúc luôn" kèm phiếu bàn giao; còn 73 đơn chờ NV sửa, phần đủ điều kiện còn lại đóng dần 15 đơn / 15 phút.

## 17/12/2026 — v1.244: Phiếu trả — nút tải Excel ở tab "Chờ tạo phiếu"

- Yêu cầu (nguyên văn, kèm ảnh tab "Chờ tạo phiếu" 140 đơn · 31 người nhận): "sao không thấy nút tải"
- Nguyên nhân: v1.242 chỉ gắn nút vào danh sách phiếu chung (`PhieuTraListCard`) + chi tiết phiếu; tab "Chờ tạo phiếu" là màn riêng (`AdminPhieuTraScreen`,
  tải hết đơn chờ rồi lọc tại máy) nên chưa có nút.
- Đã làm: `DonChoExcelButton` + `donChoCols` (`shared/phieuTraExport.tsx`), gắn qua `CongCuTren` lên thanh trên (máy tính; điện thoại hiện tại chỗ) cùng số đơn
  đang lọc. Xuất ngay danh sách đang lọc, không gọi lại server: người nhận, mã đơn vị, thùng, case, khách, LK trả / LK xác, hướng xử lý, đối trừ, kết quả,
  xử lý xác, NV sửa, miền, chờ từ, phiếu trả đang mở cùng KTV, mô tả lỗi.
- Kiểm thử: typecheck + build; local: tab Chờ tạo phiếu hiện "1 đơn · ⬇ Excel" trên thanh trên, bấm → `don-cho-tao-phieu-tra_….xlsx`, báo "Đã tải 1 đơn".

## 17/12/2026 — v1.243: Báo "Đã có bản mới — Tải lại" sau mỗi lần deploy

- Yêu cầu (nguyên văn): "sao ko thấy nút tải?" (sau v1.242) → nguyên nhân: tab mở từ trước lúc deploy vẫn chạy bản cũ tới khi F5 (máy chủ đã có v1.242) →
  đề xuất thêm thông báo "Đã có bản mới — bấm để tải lại" → "Làm luôn".
- Đã làm: Worker `GET /api/phien-ban` (đọc `index.html` qua ASSETS, trả tên file JS chính, `no-store`, không cần đăng nhập); FE `components/BanMoi.tsx`
  (gắn ở `main.tsx`): so với file đang nạp mỗi 5 phút + khi quay lại tab; khác → thanh kính mờ trên cùng "✨ Đã có bản mới của app" + Tải lại / Để sau (30 phút).
- Kiểm thử: typecheck + build; local qua Worker (localhost:8789, phục vụ bản build): cùng bản → không hiện; build lại (hash đổi) → `/api/phien-ban` trả hash mới,
  quay lại tab → thanh báo hiện (đè cả popup); bấm Tải lại → lên v1.243, thanh báo tắt.
- Lưu ý: tab đang mở bản ≤ v1.242 chưa có tính năng này → cần F5 tay 1 lần cuối; từ v1.243 trở đi tự báo.

## 17/12/2026 — v1.242: Phiếu trả — tải Excel danh sách chi tiết (danh sách + chi tiết phiếu)

- Yêu cầu (nguyên văn, kèm ảnh chi tiết TR-001586): "thêm nút tải danh sách chi tiết ở chi tiết và danh sách table chung"
- Đã làm: BE `GET /phieu-tra` thêm `chi_tiet=1` (1 dòng / đơn vị, áp đúng mọi bộ lọc của danh sách qua subquery, phân trang theo đơn vị, kèm tên + mã KTV nhận)
  và `ma=TR-xxx` (đúng 1 phiếu). FE `shared/phieuTraExport.tsx`: cột Excel dùng chung; nút "⬇ Excel" ở danh sách phiếu trả chung (`PhieuTraListCard`, mọi tab)
  + tab "KT đã xử lý" → file 2 sheet "Phieu tra" + "Chi tiet don vi"; nút "⬇ Tải chi tiết" ở khung "Đơn vị trong phiếu" của chi tiết phiếu (ẩn với KTV).
- Kiểm thử: typecheck + build; local (dev-login): `chi_tiet=1` tab Nháp = 9 dòng = tổng "Số đơn" 3 phiếu; `ma=TR-000102` = 5 đơn vị; `kt_da_xu_ly=1&q=…&chi_tiet=1` chạy
  không lỗi; bấm "⬇ Excel" tab Nháp → file `phieu-tra_nhap_….xlsx` 12 dòng (3 phiếu + 9 đơn vị); bấm "⬇ Tải chi tiết" TR-000102 → `chi-tiet_TR-000102_….xlsx`; console không lỗi.

## 17/12/2026 — v1.241: bước 2 "Vận chuyển về Kho" không bắt giải trình + khovan nhận được thùng tự huỷ

- Yêu cầu (chủ hệ thống, qua khovan): "1. SLA đổi trả bị sai rồi? sao không kéo SLA thực tế từ các hệ thống về => phân tích lại mốc và các xử lý từ các hệ gốc" → đối chiếu D1 thật: 5 thùng BH- trên màn Giải trình khovan đúng số liệu app này (KTV "đã gửi xe" 07–08/12, Kho chưa nhận, hạn 56h LV khớp khung giờ) → chốt "Không bắt Kho khi hàng chưa về" → bước 2 "Không ai giải trình" → lý do chậm lúc nhận "Bỏ luôn".
- Đã làm: `lib/buoc.ts` bước 2 `giai_trinh: "khong"` (SLA + cảnh báo trễ giữ nguyên để theo dõi); hàm `canLyDoCham()` (quá SLA VÀ bước có người giải trình) thay `quaHanBuoc` ở 3 chỗ bắt lý do chậm khi Kho tiếp nhận / báo sự cố (`routes/kho.ts` ×2, `partnerKho.ts` khovan); `/thung-dang-gui` thêm cờ `bat_ly_do`; giao diện `useSlaGate` không hiện ô lý do chậm ở bước không giải trình. Hệ quả: bước 2 rời danh sách "Cần giải trình" của Kho, việc App Nhiệm vụ, `/sla/dang-mo` cho khovan.
- Kiểm thử: typecheck backend + frontend.
- **Thêm cùng đợt — thùng tự huỷ vẫn nhận được qua khovan.** Nguyên văn: "hiện tại, thùng bảo hành quá 10 ngày hình như đang tự bị hủy, check xem có logic này không? nếu có thì vẫn cho phép khi nhận thùng, chọn ktv, danh sách thùng hiện sẽ thêm 1 nút "hiện thêm các thùng đã bị hủy do không gửi hàng gần đây" (trong 2 tháng gần nhất)". Có logic (v1.202 `tuHuyThungKhongVe`, 10 ngày lịch, giữ nguyên). `/thung-dang-gui?kem_huy=1` thêm thùng tự huỷ lý do "Không có hàng về kho" trong 60 ngày (`da_huy`, `huy_luc`, `gui_lai_bang` = thùng KTV đã gửi lại cùng đơn, chỉ tính đơn tạo SAU); `POST /phieu-gui/:id/tiep-nhan` nhận `mo_lai_huy` → thùng tự huỷ (≤ 60 ngày, chưa gửi lại) được mở lại về "đang gửi" bằng `moLaiThung` (gắn lại đơn Odoo như mở lại tay) rồi tiếp nhận; đã gửi lại → 409 `DA_GUI_LAI`. Thử câu SQL trên D1 thật (chỉ đọc): 27 thùng tự huỷ trong 60 ngày, 9 đã được gửi lại bằng thùng khác.
- Việc còn dở: phát hành (chờ cho phép) cùng khovan.

## 16/12/2026 — v1.240: API SLA + giải trình bước Kho cho khovan

- Yêu cầu (phiên khovan, kế hoạch chủ hệ thống đã duyệt): khovan kéo SLA + bắt buộc giải trình tồn / quá SLA từ các hệ gốc về, và ghi giải trình NGƯỢC về hệ gốc.
  Phần app này: 2 API cho khovan trong `routes/partnerKho.ts`.
- Đã làm:
  - `GET /api/partner/kho-action/sla/dang-mo` (chỉ đọc, không lọc miền): mọi thùng / phiếu trả đang ở bước chủ Kho có giải trình BO — bước 2 (thùng đang gửi về Kho),
    10 (Kho in / đóng gói / gửi trả), 11B (Kho đánh giá khiếu nại) — kèm hạn SLA (giờ làm việc), quá hạn (cùng luật tạm dừng / gia hạn của màn Cần giải trình),
    giải trình mới nhất của lần dừng bước hiện tại; + bảng SLA 3 bước + danh sách lý do chậm hợp bước Kho.
  - `POST /api/partner/kho-action/giai-trinh`: Kho giải trình trên khovan → ghi `giai_trinh_bh` (vai BO, người = email Kho khovan gửi), nhật ký
    "📝 Giải trình bước X (BO · qua Kho vận) [loại lỗi]: …", gỡ việc App Nhiệm vụ. Chỉ nhận bước chủ Kho (khác → FORBIDDEN); ảnh bằng chứng nhận sẵn link https (không tải lại).
  - Tách phần kiểm tra + ghi giải trình của `POST /api/buoc/giai-trinh` thành `ghiGiaiTrinh()` trong `lib/giaiTrinh.ts` (2 route dùng chung; route cũ giữ nguyên hành vi,
    thứ tự mã lỗi và quyền).
- Kiểm thử (local, khoá thử chỉ dùng local): khoá sai → 401; `/sla/dang-mo` trả 1 thùng bước 2 + 2 phiếu trả bước 10 với hạn / quá giờ đúng; POST đủ các lỗi
  MISSING_LY_DO_CHAM, MISSING_LOAI_LOI, REQUIRE_BANG_CHUNG, NOT_FOUND, LY_DO_KHONG_HOP_BUOC, ANH_KHONG_HOP_LE, FORBIDDEN (đơn ở bước Admin phân loại); ghi thành công
  → lần đọc sau `da_giai_trinh: true`, có người / lý do / lúc; nhật ký đúng câu. Đã xoá dữ liệu thử. Typecheck backend + frontend qua.
- Không đụng tới: dữ liệu thật, giao diện, số phiên bản (phiên khovan sẽ hỏi người dùng rồi phát hành theo thứ tự app Bảo hành → app Đặt LK → khovan).
- Việc còn dở: tăng `APP_VERSION` + deploy (chờ phiên khovan / người dùng).

## 15/12/2026 — v1.238: Sửa lỗi Admin BH thấy đơn khác miền ở màn Đơn bảo hành

- Báo lỗi (nguyên văn): "Danh sách đơn bảo hành đang hiện lẫn miền nam vào khu vực admin bh miền bắc" + "Đơn bên trả hàng cũng bị sai khu vực" (ảnh: xem như Lê Đình Toàn,
  Chờ phân loại có đơn KTV Bình Dương / CTV Tây Ninh).
- Vì sao bị: dữ liệu đúng (tài khoản Admin BH miền MB; DH-011026 / 011367 / 011431 miền MN, KTV khu vực MN1 — đọc D1 thật, chỉ SELECT, được người dùng cho phép) — lỗi mã:
  `routes/traCuu.ts` `scopeClause()` cho Admin BH `1=1` (mọi miền) nên `/tra-cuu/don-vi` (mọi tab / giai đoạn của Đơn bảo hành, gồm các giai đoạn trả hàng B8–B11) và
  `/tra-cuu/tong-quan` không lọc miền; chỉ nhánh "Đơn tôi đang xử lý" và menu nhóm KTV có lọc → lệch nhau.
- Đã sửa: `scopeClause` — Admin BH (không phải Admin hệ thống) áp `mienScope` (miền mình + chưa khai báo miền, miền trống / ALL = mọi miền), bỏ lọc trùng ở nhánh "của tôi".
  Danh sách phiếu trả (`/phieu-tra`, `/phieu-tra/san-sang`) vốn đã lọc miền; dữ liệu phiếu trả thật sạch (chỉ 3 phiếu cũ đã kết thúc trống miền) → không cần sửa.
- Kiểm thử (local, "Xem như người dùng" 1 Admin BH miền MB tạm tạo rồi xoá): Admin hệ thống thấy MB 15 / MN 12 / chưa khai báo 80; Admin BH MB: mọi giai đoạn MB 15 + chưa khai báo 80,
  "của tôi" MB 6 + 73, giai đoạn trả hàng MB 7 + 3 — không còn MN; phiếu trả không có MN; tổng quan 200.
- Không đụng tới: dữ liệu thật (không sửa bản ghi nào).
- Đã lên bản thật 15/12/2026 · v1.238 · commit 4f8d634 · Worker version e096c334.
- Việc còn dở: không.

## 15/12/2026 — v1.239: Đồng bộ cờ "Kho đã in phiếu" phiếu trả với khovan

- Yêu cầu (nguyên văn, phiên khovan): "danh sách chờ gửi hàng, thêm trạng thái chờ in phiếu, đã in, đã gửi chờ nhận tương tự các hệ thống đổi trả, linh kiện" — chốt "Đồng bộ 2 chiều", "Chỉ đánh dấu".
- Đã làm: `routes/partnerKho.ts` `POST /phieu-tra/:id/kho-in` (khovan báo đã in / chưa in — chỉ khi Kế toán đã duyệt, không đổi trạng thái chính; gọi lặp vô hại);
  `GET /phieu-tra/trang-thai` trả thêm `kho_da_in` (rà soát đêm của khovan); `lib/khovanPushClient.ts` bản tin phiếu trả chờ Kho gửi gửi kèm `da_in`;
  `routes/phieuTra.ts` Kho bấm in / bỏ in bên app → báo khovan ngay.
- Kiểm thử (local, khovan local ↔ app này local): khovan đánh dấu TR-000107 / TR-000108 → app này `kho_da_in = 1`, người in = email Kho thật; báo "chưa in" về khovan → khovan đổi + nhật ký. Typecheck.
- Đã lên bản thật 15/12/2026 · v1.239 · commit b9383d8 · Worker version 4cd3f46d (TRƯỚC khovan v1.050). Lần đầu deploy nhầm số 1.238 (phiên khác đã dùng lúc 14:18) → tăng 1.239 và deploy lại cùng code.
- Việc còn dở: kiểm 1 phiếu trả thật (Kho đánh dấu in trên khovan → tab "Kho đã in phiếu" bên này).

## 15/12/2026 — v1.237: API tra mã case / Lada cho khovan

- Yêu cầu (nguyên văn, phiên khovan): "mục nhập mã ID case hoặc id lada (giống bên hệ thống bên đổi trả)" — chốt "Tuỳ chọn, nhiều mã".
- Đã làm: `routes/partnerKho.ts` `GET /tra-ma-yeu-cau?id=` — dùng lại `lookupCaseEx` (case DVBH) rồi `laMaLada` / `traLada` (mã Lada), trả preview rút gọn (khách, sản phẩm, hãng, seri, KTV, tỉnh / huyện, tiến độ, mô tả lỗi, ngày mua). Chỉ đọc, không đổi dữ liệu.
- Kiểm thử: typecheck; khovan local gọi qua Service Binding → API trả đúng khung; tra DVBH thật không chạy ở local (nhánh "DVBH không phản hồi" trả `loi` đúng).
- Đã lên bản thật 15/12/2026 · v1.237 · commit 155b479 · Worker version 22dbfbec (trước khovan v1.043). API có mặt (401 khi thiếu khoá).
- Việc còn dở: thử 1 mã case + 1 mã Lada thật từ khovan.

## 14/12/2026 — v1.236: gửi khu vực / PXK / mã sự cố sang khovan + API miền theo mã sự cố

- Yêu cầu (nguyên văn, phiên khovan): "Các dữ liệu mặc định filter theo khu vực được setup của tài khoản đó. các data về có thêm khu vực MB, MN" +
  "Các đơn trả thì ưu tiên lấy theo PXK và mã sự cố SCxxxx Tscxxxxx" (chốt "Cả hai") → "Duyệt, làm theo".
- Đã làm: `lib/khovanPushClient.ts` `thongTinKhovan` (khu vực, PXK, mã sự cố của thùng BH- / phiếu trả TR-) gửi kèm ở `pushBoxToKhovan` + mọi lần báo trạng thái;
  `partnerKho.ts`: `phieu-gui/trang-thai`, `phieu-tra/trang-thai`, `ra-soat/dang-mo` trả thêm `mien`, `pxk`, `ma_su_co`; API mới `GET /ra-soat/mien-case`.
- Kiểm thử: typecheck; local app này ↔ khovan local ↔ app Đặt LK local (cấu hình tạm không trỏ bản thật): API trả đúng, khovan tính khu vực TRA- theo mã sự cố
  qua API mới; Kho gửi phiếu trả → khovan nhận trạng thái + thông tin. D1 local app này khôi phục sau khi thử.
- Lên bản thật 14/12/2026 sau khovan v1.030: Worker 18b17cd7 (gồm cả v1.234 / v1.235 của phiên khác). khovan rà soát ngay: BH- / TR- 0 lệch, khu vực BH- / TR- đủ 100%.

## 14/12/2026 — v1.235: Ẩn / hiện + kéo đổi vị trí cột cho chế độ xem nhóm

- Yêu cầu (nguyên văn): "áp dụng ẩn hiện cột cho chế độ nhóm" + "thiếu nút chọn cột" (ảnh khoanh ô trống đầu bảng nhóm).
- Đã làm: bảng Theo KTV / Theo linh kiện có nút ⚙ ở ô đầu tiêu đề (cùng ô tick nhóm) → tấm "Cột hiển thị" (tick ẩn / hiện, kéo ⠿ / ↑ ↓, Khôi phục mặc định) + kéo thả tiêu đề cột.
  Cột "ID đơn" ghim đầu. Lưu trình duyệt (`cot_bang_v1:don_bao_hanh_nhom`, riêng với chế độ Danh sách vì bộ cột khác), chung mọi tab Đơn bảo hành. Màn Trả xác giữ bộ cột cũ.
- Kiểm thử (local 1540px, Chờ phân loại · Theo linh kiện): ⚙ ở ô đầu; ẩn Serial → ⚙1, cột mất; kéo "Mô tả lỗi" thả vào "Trạng thái" → lên trước; 12 ô tiêu đề = 12 ô mỗi dòng; ô tick nhóm / dòng vẫn chạy; typecheck + build.
- Đã lên bản thật 14/12/2026 · v1.235 · commit 98ea5e6 · Worker version c4bc41ca.
- Việc còn dở: không.

## 14/12/2026 — v1.234: Ẩn / hiện + kéo đổi vị trí cột bảng chung (lưu trên trình duyệt) + mỗi dòng 1 dòng chữ

- Yêu cầu (nguyên văn): "Thêm chức năng ẩn, hiện các cột cần thiết, kéo di chuyển vị trí các cột để tiện thao tác cho người dùng. các setup lưu trên cache người dùng"
  (ảnh khoanh ô tiêu đề trống đầu bảng) + "2. Thu gọn các dòng trong table, 1 dòng chỉ dài 1 khung 1 dòng chữ".
- Đã làm (bảng chung "Đơn bảo hành", chế độ Danh sách):
  - Nút ⚙ ở ô tiêu đề đầu bảng → tấm "Cột hiển thị": tick ẩn / hiện, kéo ⠿ hoặc ↑ ↓ đổi vị trí, "Khôi phục mặc định"; số trên ⚙ = số cột đang ẩn.
  - Kéo thả trực tiếp tiêu đề cột để đổi chỗ. Cột ô tick + ID luôn đứng đầu.
  - Lưu localStorage (`cot_bang_v1:don_bao_hanh`) — theo trình duyệt / máy, dùng chung mọi tab Đơn bảo hành; cột riêng của tab (Kết quả NV, LK xin cấp, Lý do huỷ…) cũng ẩn / xếp được.
  - Mỗi dòng 1 dòng chữ: Giai đoạn chỉ còn nhãn nhóm (bước chi tiết ở tooltip + cột Bước đang dừng); Bước đang dừng = "tên bước · giờ/SLA" 1 dòng (chủ bước ở tooltip);
    Lý do huỷ = "lý do · ghi chú" 1 dòng; ô không xuống dòng, dòng cao 35px.
- Kiểm thử (local 1540px): dòng 35px đều; ẩn "Thao tác" + ↑ "Case" → bảng đổi ngay, lưu localStorage; kéo tiêu đề "Miền" thả vào "Giai đoạn" → Miền lên trước;
  tải lại trang vẫn giữ; typecheck + build.
- Giới hạn: chế độ Theo KTV / Theo linh kiện có bộ cột nhóm riêng, chưa áp ẩn / xếp cột.
- Đã lên bản thật 14/12/2026 · v1.234 · commit e1886bf · Worker version 62a00ac4.
- Việc còn dở: không.

## 14/12/2026 — v1.233: báo mọi bước thùng BH- / phiếu TR- về khovan + API cho khovan rà soát đêm

- Yêu cầu (nguyên văn, đối chiếu chéo ở khovan): "Check chéo giữa các hệ thống xem nhận trả, đã đồng bộ ok chưa?" → chọn "Cách B và 1 thời điểm giữa đêm,
  sẽ hỏi 1 lượt các đơn tồn để rà soát" → "Duyệt, làm theo".
- Vấn đề: khovan báo 123 phiếu TR- "Chờ gửi" trong khi thật chỉ 4 (Kho gửi / KTV nhận trên app này không báo về); 5 thùng BH- Kho đã tiếp nhận + 1 đã huỷ
  vẫn "Chờ nhận" bên khovan; 7 thùng gửi 06–07/12 không sang được khovan (khoá lỗi).
- Đã làm: `lib/khovanPushClient.ts` thêm `baoThungKhovan` / `baoPhieuTraKhovan` (đọc trạng thái hiện tại → báo khovan, lỗi chỉ log) gọi ở `kho.ts`
  (tiếp nhận, báo sự cố), `partnerKho.ts` (tiếp nhận qua khovan), `tuChoiThung.ts` (huỷ, mở lại, gửi lại, KTV đồng ý huỷ), `phieuTra.ts` (gửi, huỷ gửi,
  kết thúc không gửi, Kho xác nhận thay, KTV nhận, Kế toán trừ công nợ — thay `pushBoxDoneToKhovan` cũ). API mới cho khovan: `GET /phieu-tra/trang-thai`,
  `GET /ra-soat/dang-mo`.
- Kiểm thử: typecheck; local app này ↔ khovan local qua Service Binding (cấu hình tạm, không trỏ khovan thật): mọi bước trên báo về đúng trạng thái khovan,
  2 API mới trả đúng; D1 local khôi phục sau khi thử.
- Lên bản thật 14/12/2026 sau khovan v1.028: Worker 79c46488; `GET /api/partner/kho-action/ra-soat/dang-mo`, `/phieu-tra/trang-thai` không khoá trả 401 (có mặt).

## 14/12/2026 — v1.232: "Chọn trang" cho chế độ nhóm + nút "Chọn toàn bộ"

- Yêu cầu (nguyên văn): "1. Ô tick chọn trang cũng đưa vào chế độ nhóm 2. bổ sung thêm nút chọn toàn bộ".
- Đã làm (bảng chung "Đơn bảo hành", Admin BH):
  - Thanh trên có "☐ Trang" ở cả chế độ Danh sách lẫn Theo KTV / Theo linh kiện (chế độ nhóm: chọn các đơn của trang nhóm đang xem).
  - Nút "Hết (N)" = chọn toàn bộ đơn khớp bộ lọc ở MỌI trang (chỉ đơn ở bước có thao tác hàng loạt, báo số bỏ qua). Danh sách: tải hết từ server (tối đa 5.000);
    chế độ nhóm: các đơn đã tải (tối đa 1.000, có báo nếu còn thiếu).
  - Lựa chọn giữ khi đổi trang / đổi chế độ xem, chỉ bỏ khi đổi bộ lọc / tab hoặc bấm "Bỏ chọn". Popup hàng loạt lấy dữ liệu theo lô 200 mã.
  - Thanh trên gọn lại cho vừa: "⚙ Cột", chip đối tác kiểu gọn bỏ "Tất cả" (bấm lại chip đang chọn = bỏ lọc), khoảng cách nút 4px.
- Kiểm thử (local 1540px): Danh sách "Trang" chọn 20, "Hết (72)" chọn 71 (bỏ qua 1 đơn không có thao tác hàng loạt); đổi sang Theo linh kiện vẫn giữ 71 đã chọn; chế độ nhóm "Trang" chọn 71;
  thanh trên không tràn ở cả 2 chế độ; typecheck + build.
- Đã lên bản thật 14/12/2026 · v1.232 · commit 9d239fd · Worker version d90200e3.
- Việc còn dở: không.

## 14/12/2026 — v1.231: Đưa lại chọn nhiều đơn + nút thao tác ở chế độ xem Theo KTV / Theo linh kiện

- Yêu cầu (nguyên văn): "cho chức năng thao tác nhiều đơn quay lại" (ảnh: bảng nhóm theo linh kiện / KTV không có ô tick).
- Nguyên nhân: khi gộp 1 bảng chung (v1.226) chế độ nhóm chưa đánh dấu dòng "chọn được" (`selectable`) và chưa gắn nút thao tác (`actions`) → mất ô tick nhóm / dòng
  và nút Phân loại / ⚡ / Bổ sung / Xác nhận SL / Hoàn tất. Chế độ Danh sách không bị.
- Đã sửa (`TraCuu.tsx` gRows): `selectable` = dòng có thao tác hàng loạt (Admin BH), `actions` = nút theo bước của dòng.
- Kiểm thử (local): Chờ phân loại · Theo linh kiện — 83 ô tick (nhóm + dòng), tick nhóm "Bơm áp cao…" chọn 26 đơn → thanh việc "Phân loại hàng loạt (26) · Xử lý nhanh hàng loạt · Đổi linh kiện";
  71 dòng có nút thao tác; typecheck + build.
- Đã lên bản thật 14/12/2026 · v1.231 · commit 054d7d5 · Worker version 65caf702.
- Việc còn dở: không.

## 13/12/2026 — v1.230: Sửa lỗi ô tìm thanh trên làm nát chữ tiếng Việt khi gõ

- Yêu cầu (nguyên văn): "lỗi form chữ khi tìm kiếm" (ảnh: gõ "quang hùng" ra "quang hungùg").
- Nguyên nhân: ô tìm thanh trên lấy giá trị từ bảng chính đang mở; giá trị này về chậm 1 nhịp sau mỗi phím (bảng vẽ lại → báo lại thanh trên), React ghi đè ô bằng chữ cũ
  đúng lúc bộ gõ Telex / VNI đang thay dấu → chữ bị nát. Lỗi có từ khi ô tìm thanh trên điều khiển bảng chính (v1.206), lộ rõ khi gõ nhanh có dấu.
- Đã sửa (`layout/AppShell.tsx`): ô tìm giữ chữ đang gõ tại chỗ; chỉ nhận giá trị từ ngoài (Xoá lọc, đổi màn…) khi không đang gõ trong ô hoặc giá trị rỗng.
- Kiểm thử (local): gõ nhanh chuỗi "q → … → quang hu → quang hù → quang hùn → quang hùng" (giống bộ gõ thay dấu) → ô giữ đúng "quang hùng", bảng lọc theo chữ đó;
  rời ô rồi bấm "Xoá tất cả lọc" → ô tìm trống, bảng về 107 đơn; typecheck + build.
- Đã lên bản thật 13/12/2026 · v1.230 · commit f0f8111 · Worker version e1bd352a.
- Việc còn dở: không.

## 13/12/2026 — v1.229: Dồn hết phần đầu bảng chung lên thanh trên

- Yêu cầu (nguyên văn): "cho hết lên topbanner" (kèm ảnh khoanh vùng tiêu đề "Chờ phân loại" + ⓘ + Excel + chế độ xem + "Lọc theo cột" + dòng "31 nhóm linh kiện · 68 đơn / Thu gọn tất cả").
- Đã làm: bỏ hẳn phần đầu thẻ bảng; thanh trên (máy tính) = số đơn · ⓘ (rê chuột: tên tab + mô tả, bấm: giải thích Giai đoạn / A-B-C) · ⬇ (Excel) · ☰ 👷 🔩 · "⚙ Lọc cột" (chế độ nhóm)
  hoặc "☐ Chọn trang" (chế độ danh sách) · chip đối tác kiểu gọn (Tất cả · KRF · B2B · Chưa rõ) · "▸ N nhóm" (bấm thu gọn / mở hết nhóm). Bảng bắt đầu ngay dưới thanh trên.
  Bấm "⚙ Lọc cột" mới mở hàng nút lọc từng cột; cột đang lọc / sắp xếp vẫn hiện thành nút bên dưới. Điện thoại: các công cụ hiện tại chỗ như cũ.
- Kiểm thử (local 1540px): thanh trên không tràn (rộng nội dung = rộng ô), ô tìm còn 160px; chế độ nhóm / danh sách đều bắt đầu bảng ngay dưới; "Lọc cột" mở đủ nút cột; typecheck + build.
- Đã lên bản thật 13/12/2026 · v1.229 · commit d89dcd6 · Worker version 618249df.
- Việc còn dở: không.

## 13/12/2026 — v1.228: Chip KRF / B2B lên thanh trên (cả tab đơn xong), cố định tiêu đề bảng + lọc cột, chip bước vào ≡ Bộ lọc

- Yêu cầu (nguyên văn): "1. thêm chip KRF/B2B cho các tab đơn xong 2. đẩy tab b2b/ krf lên topbaner + cố định tiêu đề table + lọc cột, tab lọc cho vào bộ lọc chung".
- Đã làm: chip "Đối tác: Tất cả · KRF · B2B · Chưa rõ" (có số ca) chuyển lên thanh trên (ô công cụ `#tb-tren2`; điện thoại: hiện tại chỗ), có ở MỌI tab bảng chung kể cả Đơn xong trong ngày /
  Đơn xong / Đơn huỷ. Chip "Bước đang dừng" bỏ khỏi đầu bảng → vào ≡ BỘ LỌC (chọn nhiều) cùng Nhóm đối tác, SLA bước, Miền, KTV, Hãng, Đối tác, Hướng xử lý, NV sửa (+ Giai đoạn ở Mọi giai đoạn,
  Lý do huỷ ở tab huỷ). Bảng (Danh sách và Theo KTV / linh kiện) cuộn bên trong khung cao theo màn hình → dòng tiêu đề + phễu lọc cột luôn đứng yên trên cùng.
- Kiểm thử (local 1540px): thanh trên "Đối tác: Tất cả 72 · KRF 21 · B2B 0 · Chưa rõ 51"; cuộn bảng 400px tiêu đề giữ nguyên vị trí; ≡ BỘ LỌC đủ các ô (Bước đang dừng, Nhóm đối tác…);
  tab Đơn xong: chip KRF 7 = tổng 7; typecheck + build.
- Đã lên bản thật 13/12/2026 · v1.228 · commit 7d01259 · Worker version cf06f492.
- Việc còn dở: không.

## 13/12/2026 — v1.227: Chip KRF / B2B cho "Mọi giai đoạn" + đầu bảng chung gọn còn 2 dòng

- Yêu cầu (nguyên văn): "1. thêm chip KRF/B2B cho tab Mọi giai đoạn 2. rút gọn lại chỉ 2 dòng" (kèm ảnh đầu bảng Chờ phân loại chế độ Theo linh kiện).
- Đã làm: chip "Đối tác: Tất cả · KRF · B2B · Chưa rõ" (có số ca) hiện ở mọi tab bảng chung trừ 3 tab đơn đã kết thúc, gồm cả Mọi giai đoạn.
  Đầu bảng: dòng 1 = tiêu đề ngắn (mô tả đầy đủ ở tooltip) + nút ⓘ (mở giải thích Giai đoạn / A-B-C) + chip bước + chip đối tác (cuộn ngang khi hẹp) + "⬇ Excel" + chế độ xem chỉ biểu tượng;
  dòng 2 = "⚙ Lọc theo cột" / chip đang lọc + "Chọn tất cả". Bỏ dòng giải thích luôn hiện và dòng chip riêng.
- Kiểm thử (local, 1500px): Mọi giai đoạn KRF 40 · B2B 7 · Chưa rõ 60 = 107 khớp tổng, lọc KRF = 40; Chờ phân loại chế độ Theo linh kiện còn 2 dòng, chế độ Danh sách 1 dòng; typecheck + build.
- Lưu ý: màn hẹp (dưới khoảng 1400px) chip bước / đối tác cuộn ngang trong dòng 1, không xuống dòng.
- Đã lên bản thật 13/12/2026 · v1.227 · commit 94d072b · Worker version e718fa0c.
- Việc còn dở: không.

## 13/12/2026 — v1.226: Gộp 1 bảng chung cho các tab "Đơn bảo hành"

- Yêu cầu (nguyên văn): "3. giao diện quản lý đơn hàng tận dụng chung 1 giao diện quản lý" → hỏi lại (gộp hẳn hay chỉ đồng bộ kiểu dáng), người dùng chốt: "Gộp 1 bảng chung".
- Đã làm:
  - Các tab Chờ phân loại, Đang sửa (NV), Chờ xác nhận hoàn tất, Việc sửa của tôi, Đơn tôi đang xử lý, Mọi giai đoạn, Đơn xong… dùng CÙNG 1 bảng (khung bảng Tra cứu: lọc / sắp xếp
    kiểu Excel trên tiêu đề, 3 chế độ xem, tải Excel), mỗi tab chỉ lọc sẵn theo bước + tiêu đề riêng.
  - Cột "Thao tác" theo bước của từng dòng (Admin BH): Xác nhận SL · Phân loại · ⚡ Xử lý nhanh · Bổ sung · Hoàn tất; ô tick chọn hàng loạt + thanh việc đáy (Phân loại hàng loạt,
    Xử lý nhanh hàng loạt, Đổi linh kiện, Xác nhận SL, Xác nhận hoàn tất, Tạo đơn thủ công). Popup giữ nguyên như màn cũ; trước khi mở lấy đủ dữ liệu qua `GET /api/admin/theo-ma`.
  - Chip "Bước đang dừng" (tab nhiều bước) + chip "Đối tác KRF / B2B / Chưa rõ" có số ca trên bảng chung (`/tra-cuu/don-vi?dem_nhom_dt=1`, lọc `nhom_dt`).
  - Cột riêng theo bước: "LK xin cấp" (bước NV sửa), "Kết quả NV" + "Ghi chú NV" (bước xác nhận hoàn tất).
  - NV sửa chữa / QL NV dùng được bảng chung (chỉ đơn giao cho mình / trong miền, `?cua_nv=1`).
  - Gỡ màn cũ: PhanLoai, DangSua, XacNhan, nv/ViecCuaToi, AdminUnifiedTable (+ cài đặt cột, adminExcel). Giữ riêng "Thiếu hàng" (phiếu thiếu linh kiện, không phải đơn).
- Kiểm thử (local): typecheck + build; Chờ phân loại 72 dòng = tổng bảng cũ; nút Phân loại mở popup đủ dữ liệu; tick 2 dòng → thanh việc hiện Phân loại hàng loạt (2) và popup hàng loạt mở đúng;
  Chờ xác nhận hoàn tất có nút "✔ Hoàn tất" + cột Kết quả / Ghi chú NV; Đang sửa có cột LK xin cấp; Chế độ test xem như NV `nv1`: bảng chung trả đúng 1 đơn như API cũ, không thấy đơn NV khác; không lỗi console.
- Đã lên bản thật 13/12/2026 · v1.226 · commit 7e8f73a · Worker version 8ae59bdd.
- Việc còn dở: không.

## 12/12/2026 — v1.225: Nhánh "Thùng hàng", tab nhanh đối tác KRF / B2B, gọn hàng lọc theo cột

- Yêu cầu (nguyên văn): "1. mục thùng hàng cũng tách nhánh: Thùng tồn nháp, thùng chờ tiếp nhận, thùng tồn quá 5 ngày, thùng tồn quá 7 ngày, thùng đã bị hủy
  2. rút gọn các công cụ filer lại, thêm tab lọc nhanh theo đối tác KRF/B2B (có đếm số ca)
  3. giao diện quản lý đơn hàng tận dụng chung 1 giao diện quản lý" (kèm ảnh bảng "Đơn bảo hành cần xử lý" chế độ Theo linh kiện).
- Đã làm:
  - (1) Màn Thùng hàng bật `tabNhanh`: nhánh dưới mục "Thùng hàng" = 📝 Thùng tồn nháp (thùng nháp của KTV), 🚚 Thùng chờ tiếp nhận, 🟠 Tồn quá 5 ngày,
    🔴 Tồn quá 7 ngày (thùng đang gửi chưa tiếp nhận, tính ngày làm việc — mốc cảnh báo / SLA Kho tiếp nhận; lọc tồn `gt5` / `gt7` mới), 🗑 Thùng đã bị huỷ
    (tách khỏi tab Từ chối), Kho nhận gần đây (Kho). Còn ở "Theo giai đoạn": Thùng nháp / tạo hộ, Kho đã nhận — chờ Admin, Từ chối.
  - (2) Bảng Admin BH "Chờ phân loại": chip "Đối tác: Tất cả · KRF · B2B · Chưa rõ" kèm số ca (`GET /api/admin/dem-nhom-dt`, tính theo mọi bộ lọc đang chọn trừ ô này;
    đơn cha chưa tách = 1 ca, mỗi đơn vị = 1 ca), chọn nhiều = HOẶC, lọc `nhom_dt`; cùng dòng với chip "Bước đang dừng".
    Hàng nút lọc theo cột (chế độ Theo KTV / Theo linh kiện, điện thoại) chỉ còn cột đang lọc / sắp xếp + nút "⚙ Lọc theo cột" mở cả danh sách (`ExcelToolbar`, mọi màn).
  - (3) Chưa làm — yêu cầu chưa rõ phạm vi, đã hỏi lại người dùng (mở).
- Kiểm thử (local): typecheck + build; `dem-nhom-dt` = KRF 21 · B2B 0 · Chưa rõ 51 = tổng 72 khớp tiêu đề bảng; bấm KRF bảng còn 21; chế độ Theo linh kiện còn 1 nút lọc cột;
  Thùng hàng: nhánh hiện dưới mục, Tồn quá 5 / 7 ngày mở sẵn lọc (1 thùng tồn > 7 ngày local), Thùng đã bị huỷ hiện danh sách.
- Đã lên bản thật 12/12/2026 · v1.225 · commit 2b1113f · Worker version d8d8605a.
- Việc còn dở: mục 3 (chờ người dùng chốt).

## 12/12/2026 — v1.224: Cột Hãng / Đối tác trên danh sách đơn (tự kéo từ DVBH) + menu nhánh "Đơn bảo hành"

- Yêu cầu (nguyên văn): "danh sách đơn gửi bảo hành thiếu hãng, đối tác tự động kéo từ dvbh về" và
  "trong danh sách "Đơn bảo hành" => thêm danh sách nhánh (đơn tôi đang xử lý + chuyển các tab ở top xuống menu nhánh)".
- Đã làm:
  - Bảng Tra cứu (Mọi giai đoạn / Đơn xong / Đơn huỷ…) + bảng Admin BH (Chờ phân loại…): thêm cột **Hãng**, **Đối tác** (giá trị hiệu lực: Admin BH đã chốt,
    chưa chốt thì theo bằng chứng case DVBH), lọc chọn nhiều + "(Trống)", sắp xếp, có trong Excel Tra cứu. Bảng Admin BH: 2 cột hiện mặc định sau "Khách hàng".
  - Cron 15 phút `refreshSnapshotsThieuHangDoiTac`: bằng chứng case còn thiếu Hãng hoặc Đối tác (và Admin chưa chốt) → hỏi lại DVBH, tối đa 40 case / lần, mỗi case tối đa 1 lần / ngày, đơn mới trước.
  - Menu cột 2 "Đơn bảo hành": các tab trước nằm trên thanh trên (Mọi giai đoạn, Đơn xong trong ngày, Đơn xong, Đơn huỷ / từ chối) chuyển thành **nhánh** ngay dưới mục
    "Đơn bảo hành"; thêm nhánh **🙋 Đơn tôi đang xử lý** (Admin BH / qtri) = mọi đơn đang dừng ở bước của Admin BH (3, 4, 5, 7, 8) trong miền, chờ lâu nhất lên đầu
    (`GET /api/tra-cuu/don-vi?cua_toi=1`). Khung chung: `TabScreen tabNhanh` + `datNhanh` / `useNhanh` (gd/ThanhTren) — màn khác không đổi.
- Kiểm thử (local): typecheck + build; API tra cứu trả hang / doi_tac, lọc `hang=__none__`, sắp xếp `doitac`, danh sách giá trị lọc (cả `/admin/don-vi/loc-options`);
  `cua_toi=1` trả 84 đơn bước 5; xem màn 1400px: nhánh hiện dưới "Đơn bảo hành", thanh trên hết tab chữ, bảng Admin có 2 cột mới; không lỗi console mới.
- Đã lên bản thật 12/12/2026 · v1.224 · commit f066643 · Worker version 3ff93609.
- Lưu ý: số đỏ cạnh "Đơn tôi đang xử lý" cộng các bộ đếm việc Admin có sẵn (không gồm phiếu trả nháp), có thể lệch nhẹ với số dòng bảng.
- Việc còn dở: không.

## 10/12/2026 — v1.223: Mở BC KPIs tháng cho Kế toán, Kho, NV / QL NV sửa chữa

- Yêu cầu (nguyên văn): "cho các vai trò xem được "báo cáo"" → hỏi lại 3 câu, người dùng chốt: vai trò "Kế toán, Kho, NV / QL NV sửa chữa"; phạm vi tab Năng suất
  "Chỉ vai trò của mình"; tab Tốc độ KPIs "Mở cả 2 tab".
- Đã làm: `routes/baoCaoKpiThang.ts` mở cổng quyền cho `la_ke_toan`, `la_kho`, `la_nv_sua_chua`, `la_ql_nv` (cả bản chốt Tốc độ KPIs: xem, tải, tính lại); `GET /nang-suat` lọc dòng +
  danh mục theo vai trò người xem (`vaiNsDuocXem`: Kế toán → Kế toán, Kho → Kho, NV / QL NV → NV sửa chữa; Admin hệ thống / Admin BH / View xem tất cả), trả thêm `pham_vi`.
  Menu "BC KPIs tháng" + route FE mở cho 3 vai trò; màn + Excel ghi "Phạm vi: …".
- Kiểm thử (local, Chế độ test xem thử vai trò): Admin / View thấy 5 vai trò (67 lượt tháng 10); Kế toán chỉ Kế toán (3), Kho chỉ Kho (10), NV và QL NV chỉ NV (1);
  KTV, Giám sát vẫn 403; màn Kế toán có menu BC KPIs tháng, tab Năng suất chỉ 1 thẻ Kế toán.
- Đã lên bản thật 10/12/2026 · v1.223 · commit 1ac6629 · Worker version 1750d9a8.
- Việc còn dở: không.

## 10/12/2026 — v1.222: BC KPIs tháng thêm tab "Năng suất vai trò" (đếm lượt xử lý theo vai trò × luồng × thao tác, tải Excel 3 sheet)

- Yêu cầu (nguyên văn): "trong báo cáo KPIs thêm 1 tab nữa báo cáo năng suất xử lý theo từng vai trò (đếm theo số đơn xử lý cho từng luồng)
  ví dụ kế toán: tháng 11: tổng xử lý thao tác: 100, duyệt phiếu, 80, từ chối 10... tốc độ trong sla: 80%, số đơn quá hạn không giải trình: 10"
  + "cho phép tải về, 3 sheet báo cáo, chi tiết, hướng dẫn giống các báo cáo kpis đang có".
- Đã làm: backend `GET /api/bao-cao-kpi-thang/nang-suat?thang=` (`lib/nangSuatVaiTro.ts`, cùng quyền BC KPIs tháng) — đọc `logs_bh` + `thung_xac_log_bh` trong tháng,
  khớp DANH MỤC THAO TÁC (Kế toán / Kho / Admin BH / NV / KTV / gom thùng trả xác; luồng Thùng gửi về · Đơn sửa chữa · Phiếu trả · Trả xác · Cấp LK cũ), mỗi dòng khớp = 1 lượt;
  tính giờ từ lúc vào bước → lúc bấm so SLA bước, quá hạn có / không giải trình. Frontend: màn BC KPIs tháng thêm segmented "📅 Tốc độ KPIs | 👥 Năng suất vai trò" trên thanh trên;
  tab mới = thẻ từng vai trò (tổng thao tác, % trong SLA, quá hạn không giải trình, các thao tác chính) + bảng "vai trò × luồng × thao tác" + bảng "theo người" (lọc / sắp xếp tiêu đề cột);
  thanh việc đáy: "⬇ Tải báo cáo Excel" (3 sheet Báo cáo · Chi tiết · Hướng dẫn) + "↻ Tính lại". Tính trực tiếp mỗi lần mở, không lưu bản chốt.
- Kiểm thử (local D1): typecheck BE + FE; API tháng 09/10/12-2026 trả đúng vai trò, SLA lấy theo Cài đặt (Admin 4h, Kho tiếp nhận 56h, NV 16h, Kho gửi 8h, thùng xác 16h);
  dựng file Excel trong trình duyệt: đúng 3 sheet, XML hợp lệ, không chồng ô gộp; xem màn trên máy tính + điện thoại (375px), đổi tháng, chuyển lại tab Tốc độ KPIs vẫn chạy.
  Phát hiện khi thử và đã sửa: thao tác tháng 12 mà bước bắt đầu từ tháng 11 bị chấm luật cũ → chấm theo thời điểm thao tác.
- Đã lên bản thật 10/12/2026 · v1.222 · commit f8f6045 · Worker version 04fdbc9f. Kiểm bản thật: JS ghi 1.222, `/api/bao-cao-kpi-thang/nang-suat` không phiên trả 401.
- Mở: danh mục thao tác do app đề xuất (chưa được người dùng duyệt từng dòng) — xem sheet Hướng dẫn mục 4; tạm dừng chờ hàng / gia hạn ngoại cảnh chưa trừ khỏi giờ.
- Việc còn dở: không.

## 09/12/2026 — Xác nhận luật: trả xác độc lập với luồng sửa chữa (không đổi code)

- Yêu cầu (nguyên văn): "luồng trả xác riêng với linh kiện trong luồng quy trình sửa chữa, có thể trả khi sản phẩm chưa sửa xong (sản phẩm chưa sửa xong nhưng xác đã có thể trả luôn) => xác vẫn chạy luồng trả xác bt."
- Rà code (v1.220): `XAC_DX_CHO_GOM` (xác sau sửa chữa) không xét trạng thái đơn vị; `POST /api/de-xuat/xac-nhan-tieu-hao` không đòi đơn đã sửa xong
  (tab "NV đang giữ" = đơn còn Chờ NV sửa); NV nộp kết quả / đóng đơn không xét xác. → Hệ thống đã đúng luật, không sửa mã.
  Ràng buộc còn lại là CỐ Ý: xác đã vào thùng thì không sửa / huỷ xác nhận tiêu hao, không đổi xử lý xác / lùi đơn có xác đơn vị trong thùng.
- Kiểm thử (local D1, lần cấp "HỖ TRỢ SỬA CHỮA 0 ĐỒNG" để không đẩy đơn sang app Đặt LK thật): đơn `DH-000008-1` đang Chờ NV sửa → xác nhận tiêu hao
  xác "Trả đối tác" → xác vào Xác chờ gom (đơn vẫn `cho_chan_doan`) → tạo thùng `TX-000006` + EO → gửi KT → KT duyệt OK → sau đó NV nộp "Đã sửa xong" OK
  (tự tạo phiếu trả `TR-000108`).
- Đã ghi luật vào `TONG_HOP_LOGIC.md` §6, `SRS_tong_hop.md` §4, tài liệu trả xác mục 1.

## 10/12/2026 — v1.221: Nút "Huỷ gửi" cho Kho khi phiếu trả "Đang gửi KTV"

- Yêu cầu (nguyên văn): "thêm nút hủy cho admin hoặc kho khi đơn ở trạng thái "Đang gửi KTV"" → hỏi lại, người dùng chốt: "Huỷ gửi, về chờ Kho gửi"; vai trò "Kho, Admin hệ thống"
  (không mở cho Admin BH).
- Đã làm: backend `POST /phieu-tra/:id/huy-gui {ly_do}` (Kho / Admin hệ thống; chỉ phiếu `da_gui`; bắt buộc lý do) → `da_duyet_ke_toan`, xoá mã vận đơn, giữ "Kho đã in",
  nhật ký "Kho huỷ gửi, phiếu về chờ Kho gửi: <lý do> | Mã vận đơn cũ: …". Chi tiết phiếu trả: nút đỏ "✖ Huỷ gửi" cạnh "Kho xác nhận kết thúc (dự phòng)" → khối nhập lý do
  (nút xác nhận khoá khi chưa có lý do). Sau đó phiếu xử lý như bước chờ Kho gửi (gửi lại / đẩy ngược về Admin / kết thúc không gửi).
- Kiểm thử (local): typecheck; API thiếu lý do → `MISSING_LY_DO`; TR-000107 cho Kho gửi (vận đơn VD-TEST-1) → mở chi tiết thấy "✖ Huỷ gửi" → nhập lý do → phiếu về
  "Đã duyệt — chờ Kho đóng gói/gửi", mã vận đơn trống, nhật ký đúng, nút "Gửi hàng" hiện lại (dữ liệu local trở về trạng thái ban đầu).
- Đã lên bản thật 10/12/2026 · v1.221 · commit 8486173 · Worker version f7709d4a. Kiểm bản thật: JS ghi 1.221, `/api/phieu-tra/:id/huy-gui` không phiên trả 401.
- Ghi nhận: báo cáo BO / KPI tính lần Kho gửi theo nhật ký — phiếu huỷ gửi rồi gửi lại có thể tính 2 lần bấm gửi ở báo cáo KPI cũ (`baoCaoKpi`); bản chốt KPI tháng lấy lần gửi đầu nên không đổi.
- Việc còn dở: không.

## 08/12/2026 — v1.220: Nút sao chép ⧉ cạnh mọi giá trị mã / ID

- Yêu cầu (nguyên văn): "các vị trí có chứa giá trị ID thêm nút copy bên cạnh. => lưu vào skill giao diện apple"
- Đã làm:
  - Skill `giao-dien-apple` (ngoài repo): thêm dòng "Mã / ID (nút sao chép)" vào bảng thành phần + mục kiểm trước bàn giao.
  - Thành phần chung `ui/SaoMa.tsx`: nút ⧉ nhỏ; biết mã thì truyền `text`, không thì tự đọc mã trong ô chứa nó (chuỗi đầu tiên có chữ số — `DH-…`, `BH-…`, `TX-…`,
    `CASE-…`, `SC…`; bỏ phần "· tên khách"); ô trống tự ẩn; bấm chép đúng mã, đổi ✓ 1,2 giây, không mở dòng / popup.
  - Gắn tự động: bảng chung `Table` (cột có khoá / tiêu đề là mã: ID, Mã…, Case, Serial, Số phiếu, MISA, EO, PXK, Odoo, Thùng, Phiếu, Lần cấp, Đối tượng; cả thẻ điện thoại),
    ô thông tin chi tiết `Kv` có nhãn là mã, tiêu đề popup có mã (`XX-123…`). Gắn tay: bảng Chờ phân loại (mã đơn vị / đơn cha / nhóm, cột Mã đơn cha / Mã phiếu gửi),
    chế độ xem nhóm, đơn trong phiếu trả (mã + case), Import BBBG (mã case + mã xác), Import xác, Odoo, Điểm nghẽn (cột Đối tượng), Xác nhận tiêu hao, Sửa chữa tại kho.
    Chi tiết đơn bỏ nút sao chép riêng ở đầu popup (đã có nút ở tiêu đề).
  - Bảng máy tính: nút mờ, rõ khi rê chuột vào dòng; điện thoại luôn rõ.
- Kiểm thử (local): typecheck; 1440px — Chờ phân loại 20 nút, Mọi giai đoạn 56, Thùng 10, Phiếu trả 2, Xác chờ gom 4, Điểm nghẽn 108, đọc đúng mã (VD `DH-000009-8`,
  `BH-000009`, `CASE-2026-0009` không kèm tên khách); bấm nút ở bảng Thùng → chép `BH-000113`, hiện ✓, KHÔNG mở popup; tiêu đề popup thùng / đơn có nút;
  375px — thẻ thùng 9 nút, luôn hiện, không tràn ngang.
- Đã lên bản thật 08/12/2026 · v1.220 · commit f4e2df4 · Worker version 3e0c4087. Kiểm bản thật: JS ghi 1.220, có nút `.ma-sao`.
- Việc còn dở: các nút liên kết dạng chip trong chi tiết đơn (Phiếu gửi …, Đơn cha …) chưa có nút sao chép riêng (là nút mở — không lồng nút được).

## 08/12/2026 — Luật chung: công cụ luôn trên 1 dòng thanh trên (không đổi code app)

- Yêu cầu (nguyên văn): "Cập nhật luật chung" (sau v1.219 — luật chung còn ghi "màn có tab trên thanh trên: dải mỏng thứ 2 ngay dưới").
- Đã làm (ngoài repo, thư mục cấu hình Claude của máy): `~/.claude/CLAUDE.md` mục "Vị trí công cụ" → gộp chung vào đúng 1 dòng thanh trên kể cả màn có tab chữ, không thêm
  dải / dòng thứ 2, hẹp thì rút gọn nhãn / cuộn ngang bên trong; skill `khung-giao-dien-3t` (SKILL.md, mẫu AppShell luôn đặt `#tb-tren` trong `header.top`, CSS bỏ `.tb-tren.hang2`
  + thêm bộ gọn thanh trên 980–1700px) và skill `giao-dien-apple` (bảng vị trí công cụ).
- Kiểm thử: rà lại không còn chỗ nào ghi "dải mỏng thứ 2" / `.tb-tren.hang2` trong 3 nơi trên (chỉ còn chú thích ghi đã bỏ).
- Việc còn dở: các app khác đã dựng theo bản cũ (VD EO Mua hàng) vẫn còn dải thứ 2 cho tới khi sửa riêng từng app.

## 08/12/2026 — v1.219: Gộp dải công cụ thứ 2 lên thanh trên (bỏ dòng thừa chiếm diện tích)

- Yêu cầu (nguyên văn): "kiểm tra các màn giao diện, xử lý các giao diện bị tràn chiếm diện tích thế này, gộp hết chung về các dòng hiện có" (ảnh Đơn bảo hành:
  dải riêng "115 đơn · ⬇ Tải Excel" nằm dưới thanh trên).
- Nguyên nhân: v1.213 cho màn có tab chữ trên thanh trên đẩy công cụ bảng chính xuống 1 dải thứ 2; v1.210 công cụ báo cáo (Báo cáo BO, KPI, Điểm nghẽn) cũng ở dải thứ 2 riêng.
- Đã làm: `AppShell` luôn đặt ô `#tb-tren` (công cụ bảng chính) + `#tb-tren2` (công cụ báo cáo) TRONG thanh trên, bỏ 2 dải hàng 2. CSS máy tính 980–1700px gọn thanh trên:
  tab chữ 13px sát hơn, khoảng cách 10px, ô tìm 160px, tiêu đề tối thiểu 120px, ưu tiên giữ ô công cụ; "⬇ Tải Excel" → "⬇ Excel", "ⓘ Giải thích" → "ⓘ" (title giữ tên đủ);
  ≤ 1500px nút tải lại chỉ "↻" (giờ ở title), chế độ xem DS / KTV / LK / SC chỉ biểu tượng; ô nhập / chọn trong thanh trên cao 32px. Báo cáo BO đổi nhãn "Theo phòng ban / Theo nhân viên".
  Điện thoại giữ nguyên (công cụ hiện tại chỗ).
- Kiểm thử (local): typecheck; đo thanh trên (cao 57px, không xuống dòng) ở 10 màn — 1440px: Đơn BH, Thùng, Phiếu trả, Kiểm soát xác, Báo cáo BO / KPI / Điểm nghẽn, Người dùng
  đủ chỗ, Trả xác › Xác chờ gom hụt 6px (tab cuối cuộn); 1920px tất cả đủ chỗ; 1280px Đơn BH / Trả xác / Báo cáo BO phải cuộn ngang tab chữ / công cụ bên trong thanh trên;
  375px không tràn ngang, giữ như cũ.
- Đã lên bản thật 08/12/2026 · v1.219 · commit fe14408 · Worker version c2a6510e. Kiểm bản thật: JS ghi 1.219.
- Việc còn dở: màn hình ≤ 1366px có 3 màn (Đơn BH, Trả xác, Báo cáo BO) tab chữ / công cụ cuộn ngang trong thanh trên — thu cột 2 (») để đủ chỗ.

## 08/12/2026 — v1.218: Lọc + sắp xếp tiêu đề cột cho 3 bảng phụ màn Trả xác

- Yêu cầu (nguyên văn): "Làm tiếp 3 bảng" (3 bảng còn dở của v1.217).
- Đã làm (`TraXacScreen.tsx`, dùng `ui/LocTaiCho.tsx`):
  - Bảng xác trong chi tiết thùng trả xác (`XacTable`): lọc / sắp xếp tại chỗ, khoá bộ lọc trùng khoá bộ lọc server của cột nên ô lọc + nhãn giữ nguyên; "Đang lọc: x / y xác".
  - Kiểm soát xác — bảng tồn theo miền × mốc tuổi: lọc Miền / từng mốc / tổng, sắp xếp; dòng Tổng giữ nguyên (tính toàn bộ).
  - Kiểm soát xác — bảng tốc độ trả xác theo hãng / đối tác: thay sắp xếp tự viết bằng lọc + sắp xếp chung, mặc định vẫn "Chưa trả" giảm dần; ô tìm hãng giữ nguyên.
  - `useLocTaiCho` thêm tham số sắp xếp mặc định. Bộ lọc "Loại xác" thêm nhãn "Huỷ / từ chối" (loại mới từ v1.215).
- Kiểm thử (local, 1440 px): typecheck; Kiểm soát xác 2 bảng hiện nút lọc, bảng đối tác mặc định "Chưa trả ▼", bảng miền sắp "Trên 3 tháng" giảm dần → 2, 2, 1, Tổng cuối;
  chi tiết thùng TX-000005 (▾ Xem chi tiết) bảng xác có nút lọc, lọc "Loại" hiện lựa chọn từ dữ liệu thùng.
- Đã lên bản thật 08/12/2026 · v1.218 · commit 106b968 · Worker version 9ae510af. Kiểm bản thật: JS ghi 1.218.
- Việc còn dở: không.

## 08/12/2026 — v1.217: Lọc + sắp xếp kiểu Excel cho 15 bảng còn thiếu (popup, báo cáo, quản trị)

- Yêu cầu (nguyên văn): "1. các table thiếu chức năng filter" → sau khi rà, người dùng chọn "Làm hết 15 bảng".
- Đã làm:
  - Thành phần dùng chung mới `ui/LocTaiCho.tsx` (`useLocTaiCho` + `ThLoc` + `DongLoc`): lọc / sắp xếp TẠI CHỖ trên dữ liệu đã tải, dùng lại nguyên ô lọc tiêu đề cột
    của bảng server (chữ không dấu · chọn nhiều có ô tìm / Chọn tất cả · ngày 1 ngày / khoảng / mốc nhanh · số từ–đến), cột đang lọc tô cam, dòng "Đang lọc: x / y" + "× Xoá lọc".
  - 15 bảng: Kết quả đối chiếu Import BBBG · Import kết quả xác · Đơn chờ tạo / trong phiếu trả · Xác nhận SL hàng loạt · Chế độ xem Theo KTV / Theo linh kiện / Theo SC ·
    Xem trước Import / xuất Odoo · Báo cáo BO theo tháng · BC KPIs tháng (bảng miền × người, Admin theo từng việc, tồn bộ phận × số ngày) · Điểm nghẽn & trách nhiệm
    (mọi bảng nhỏ) · Cảnh báo đơn tồn (thêm cột Mức) · Xác nhận tiêu hao (trừ công nợ) · Người dùng · Đối tác · Xem trước việc giải trình (Cài đặt) · Sửa chữa tại kho.
  - **Người dùng phân trang server** → tiêu đề cột nối thẳng bộ lọc server sẵn có (Người dùng = ô tìm, Duyệt / Miền chọn nhiều, Khoá, mỗi cột vai trò = "có vai trò này");
    backend `GET /users` thêm `?sort=ten|trang_thai|mien|khoa|tao&dir=` (chỉ nhận khoá trong danh sách).
  - Quy tắc riêng: Xác nhận SL hàng loạt đang lọc → CHỈ xác nhận các đơn đang hiện + đang tick (có dòng nhắc); Xác nhận tiêu hao lọc chỉ để tìm, vẫn gửi đủ các lần cấp;
    báo cáo có dòng TỔNG thì dòng TỔNG giữ nguyên, tính trên toàn bộ.
- Kiểm thử (local): typecheck BE + FE; API `/users` sort tên tăng / giảm đúng, khoá sort lạ bị bỏ qua, lọc Miền + Duyệt nhiều giá trị đúng; giao diện 1440 px — Người dùng lọc
  cột Duyệt "Chờ duyệt" 31 → 3 (tiêu đề tô cam, thanh lọc trên đồng bộ); Phiếu trả lọc chữ cột ID → "Đang lọc: 0 / 1 đơn", Xoá lọc trả lại; Báo cáo BO sắp theo Số ca,
  Tổng cộng giữ cuối; Điểm nghẽn / KPI / Trả xác / Cài đặt hiện nút lọc, không lỗi console.
- Đã lên bản thật 08/12/2026 · v1.217 · commit 04e8ef0 · Worker version 296e8186. Kiểm bản thật: JS ghi 1.217, có dòng "Đang lọc:".
- Việc còn dở: 3 bảng phụ ở màn Trả xác — đã làm ở v1.218.

## 07/12/2026 — v1.216: API Kho cho khovan (Giao nhận tại kho 1 lần thao tác)

- Yêu cầu (nguyên văn, chủ hệ thống ở repo khovan): "mục đích của app này là: là nơi tập trung tất cả công việc của kho vận trên tất cả các dự án hiện có về chung 1 app, chỉ cần thao tác trên app này, kho vận không cần đăng nhập app khác vẫn có đủ chức năng và công cụ." → duyệt kế hoạch GĐ0 + GĐ1 ("Duyệt, làm theo"). Kế hoạch: repo khovan `KE_HOACH_GD0_GD1.md`.
- Đã làm (`routes/partnerKho.ts`, cùng khoá `KHOVAN_PARTNER_API_KEY`, chỉ THÊM — khovan bản cũ vẫn chạy):
  - `GET /api/partner/kho-action/ping` — khovan "Kiểm tra kết nối".
  - `GET /thung-dang-gui?q=&ktv=&mien=` — thùng "Đang gửi về Kho" (mã KTV / tên, miền, ngày gửi, ĐVVC, mã vận đơn, số đơn / LK, cờ quá SLA bước 2) để Kho tick ở khovan.
  - `GET /phieu-gui/trang-thai?ids=` — trạng thái thùng (Admin BH đã nhận / từ chối) để khovan đối chiếu 5 phút / lần.
  - `POST /phieu-gui/:id/tiep-nhan` nhận thêm `actor_email` (phải là tài khoản Kho đang hoạt động, không tự tạo tài khoản → `UNKNOWN_ACTOR`) → `nguoi_nhan_kho` ghi **email** thay tên hiển thị (KPI / SLA bước Kho đúng người); `bao_su_co` {ly_do, ghi_chu} như nút "Báo sự cố"; `WRONG_STATE` trả kèm trạng thái hiện tại; UPDATE có điều kiện `trang_thai = 'da_gui'` chống bấm trùng.
- Kiểm thử: typecheck 2 phía; local (khovan local ↔ app này local qua Service Binding): ping đúng khoá 200 / sai khoá 401, danh sách thùng, tiếp nhận báo `UNKNOWN_ACTOR` với email không phải Kho, `REQUIRE_LY_DO_CHAM` khi quá SLA → bổ sung lý do → tiếp nhận, `nguoi_nhan_kho` = email Kho, `trang-thai` trả đúng.
- Đã lên bản thật 07/12/2026 (giờ VN) · v1.216 · commit 084495c · Worker version 85e2230a. Kiểm bản thật: JS ghi 1.216, /api/partner/kho-action/ping không khoá trả 401.
- Việc còn dở: Kho cần tài khoản Kho (cùng email) ở app này để khovan báo được; chưa báo trạng thái huỷ / từ chối chủ động sang khovan (khovan tự đối chiếu).

## 07/12/2026 — v1.215: Đơn huỷ / từ chối được chọn lại hình thức xử lý xác (trả đối tác…)

- Yêu cầu (nguyên văn): "1. Các đơn bị hủy hoặc từ chối chon phép Admin BH chọn lại hình thức trả xác. 2. Khi hủy hoặc từ chối 1 đơn BH, cho phép admin BH
  chọn lại hình thức trả xác (mặc định vẫn như hiện tại - chỉ hiện nhắc nhở cảnh báo có chọn lại hay không thôi)" (kèm ảnh Import BBBG: DH-010353-1 / 010354-1
  kết luận "Không phải xác trả đối tác", ghi chú "Hướng xử lý: Từ chối").
- Đã làm:
  - BE: hướng `tu_choi` có xử lý xác TUỲ CHỌN (`coXacTuyChon`, `HUONG_GOM_XAC_SQL`). Phân loại / nút nhanh / hàng loạt nhận `xu_ly_xac` khi huỷ (không gửi = không xử lý xác,
    như cũ; ghi nhật ký "Xử lý xác (chọn khi huỷ)"). `PATCH /admin/don-vi/:id/xu-ly-xac` nhận cả đơn huỷ, cho bỏ chọn (null). `XAC_CHO_GOM` gồm đơn huỷ đã chọn
    "Trả đối tác" (bỏ loại trừ `ket_thuc_tu_choi`); danh sách xác loại mới `huy`; đối chiếu BBBG coi đơn huỷ + "Trả đối tác" là xác trả, đơn huỷ chưa chọn ghi
    hướng dẫn "muốn trả: mở đơn, chọn xử lý xác Trả đối tác". Luật đơn trước 01/11 (tự đánh dấu xử lý ngoài) KHÔNG áp cho đơn huỷ.
  - FE: form huỷ (Phân loại, Xử lý nhanh "Từ chối" / "Huỷ do không có hàng", Phân loại hàng loạt) có ô nhắc màu cam "Xác linh kiện của đơn huỷ…" mặc định
    "Không xử lý xác (mặc định)"; chi tiết đơn huỷ có ô chọn "Xử lý xác" (Không xử lý xác / Trả đối tác / Tiêu huỷ / Lưu kho) + dòng "Trả xác" khi chọn trả đối tác;
    màn Trả xác có nhãn loại "Huỷ / từ chối".
- Kiểm thử (local): typecheck; API — đơn huỷ PATCH "Trả đối tác" → có trong `/tra-xac/xac` (chờ gom) loại `huy`; PATCH null → bỏ chọn, nhật ký ghi 2 chiều;
  đơn Đổi mới PATCH null → `REQUIRE_XU_LY_XAC` (vẫn bắt buộc); phân loại Huỷ + "Trả đối tác" → lưu `tra_doi_tac` + nhật ký "Xử lý xác (chọn khi huỷ)";
  phân loại Huỷ không chọn → NULL như cũ. Giao diện 1440 px — form Phân loại chọn "Huỷ đơn bảo hành" hiện ô nhắc cam mặc định "Không xử lý xác";
  chi tiết đơn huỷ có ô "Xử lý xác" + "Trả xác: Chờ gom thùng trả xác".
- Đã lên bản thật 07/12/2026 · v1.215 · commit db8fe97 · Worker version 9e39b58f. Kiểm bản thật: JS ghi 1.215, có ô nhắc xác khi huỷ.
  Deploy cất tạm `partnerKho.ts` đang dở (không thuộc đợt này) rồi trả lại nguyên.
- Việc còn dở: không.

## 07/12/2026 — v1.214: Tick chọn đơn chờ Xác nhận SL để xác nhận hàng loạt đúng các đơn đã chọn

- Yêu cầu (nguyên văn): "sao các đơn này không có thao tác hàng loạt" (ảnh Đơn bảo hành cần xử lý, đơn DH-009149…154 "Chờ xác nhận SL (khai 1)" không có ô tick)
  → sau khi giải thích nút "Xác nhận SL hàng loạt" ở thanh việc đáy, người dùng chọn "Thêm ô tick".
- Đã làm (`AdminUnifiedTable`, `PhanLoai`, `BulkXacNhanSoLuongModal`):
  - Đơn cha chờ xác nhận SL có ô tick (bảng máy tính, thẻ điện thoại, chế độ Theo KTV / Theo linh kiện); ô tick tiêu đề "Chọn tất cả" gồm cả đơn cha + đơn vị.
  - Tick đơn cha → thanh việc đáy: nút chính "✔ Xác nhận SL (n đã chọn)" → bảng xác nhận chỉ gồm các đơn đã chọn (SL điền sẵn = SL khai, lệch ghi lý do).
    Tick cả đơn vị → nút chính vẫn "Phân loại hàng loạt", "Xác nhận SL (n đã chọn)" ở nút phụ. Không tick gì → như cũ ("Xác nhận SL hàng loạt (N)" cho mọi đơn đang lọc).
  - Phân loại / xử lý nhanh / đổi linh kiện hàng loạt chỉ lấy đơn vị đã tick (bỏ qua đơn cha lẫn trong lựa chọn). Đổi trang đơn cha → bỏ chọn.
- Kiểm thử (local, 1440 px): typecheck; DH-000004 / 000005 có ô tick; tick 2 → nút "✔ Xác nhận SL (2 đã chọn)" → bảng "… — 2 đơn đã chọn" đúng 2 dòng → xác nhận
  → 2 đơn tách thành đơn vị (tổng 72 → 74), ô tick tự bỏ.
- Đã lên bản thật 07/12/2026 · v1.214 · commit d290af0 · Worker version 48002440. Kiểm bản thật: JS ghi 1.214, có nút "Xác nhận SL (n đã chọn)".
  Lúc deploy cất tạm (git stash) thay đổi dở chưa commit của `partnerKho.ts` (không thuộc đợt này) rồi trả lại nguyên — bản thật KHÔNG chứa đoạn đó.
- Việc còn dở: không.

## 07/12/2026 — Dữ liệu: ghi bù nhật ký huỷ cho 104 đơn vị nhập từ AppSheet (không đổi code, không deploy)

- Yêu cầu (nguyên văn): "sao đơn này hủy nhưng lại không có ghi chú hủy và log hủy" (ảnh DH-001183-1, hướng xử lý Huỷ đơn bảo hành,
  lý do "Từ chối bảo hành (hủy bỏ xác linh kiện)") → sau khi giải thích, người dùng chọn "Ghi bù log".
- Nguyên nhân: đơn nhập từ AppSheet (đợt 19/10 và 01/11/2026). Lúc nhập, đơn vị huỷ được gán thẳng `ket_thuc_tu_choi` + lý do quy đổi, chỉ thùng /
  đơn cha / phiếu trả có dòng "Nhập từ AppSheet", đơn vị không có dòng nhật ký. Ô "Ghi chú huỷ" có từ v1.099 (09/11) và là ô tuỳ chọn → đơn cũ để trống.
  Mã app không lỗi: đường huỷ duy nhất (`applyPhanLoaiToUnit`) luôn ghi nhật ký.
- Đã làm (D1 thật, chỉ INSERT `logs_bh`, có chặn trùng): mọi đơn vị `ket_thuc_tu_choi` chưa có dòng nhật ký nào mà đơn cha có log "Nhập từ AppSheet" → thêm 1 dòng
  người thực hiện "Hệ thống", thời gian = `updated_at` của đơn vị, nội dung "Huỷ trên AppSheet (đơn nhập từ hệ cũ…) | Lý do huỷ: … | Ghi bù nhật ký 07/12/2026".
  104 dòng: 91 lý do "Từ chối bảo hành (hủy bỏ xác linh kiện)" + 13 lý do "Hủy đơn do không có hàng thực tế".
- Kiểm thử: DH-001183-1 đã có dòng nhật ký; đếm lại đơn vị huỷ không có nhật ký = 0.
- Việc còn dở: không.

## 07/12/2026 — v1.213: Sửa hàng lọc cột vỡ khung + thu gọn cột 2 (tab tra cứu lên thanh trên)

- Yêu cầu (nguyên văn): "1. bug hiện thị. 2. Thu gọn thành menu 2. 1 số tab đẩy lên tab topbaner" (kèm ảnh Đơn bảo hành › Chờ phân loại, chế độ "Theo linh kiện": hàng lọc cột thành khoảng trống lớn, chữ trôi giữa màn)
- Đã làm:
  - **Lỗi hiển thị**: hàng nút lọc cột (`ColumnFilter`) và thẻ điện thoại (`Table`) dùng class `app` — trùng class khung của bộ kit (`.gd .app` = lưới cao 100% màn hình)
    → hàng lọc phình cao cả màn. Đổi tên `mf-loc` / `mc-the`; máy tính hiện hàng nút dạng viên thuốc (đang lọc màu cam).
  - **Cột 2 gọn**: màn có tab (Đơn bảo hành, Thùng hàng, Phiếu trả, Trả xác) — tab **hàng đợi việc** (có đếm số việc / gắn bước / cảnh báo) ở lại cột 2;
    tab **tra cứu / kết thúc** (vd Mọi giai đoạn, Đơn xong trong ngày, Đơn xong, Đơn huỷ; KT đã xử lý, Đã kết thúc, Tất cả; Kho nhận gần đây; Kiểm soát xác, Tất cả xác, Đã duyệt, Đã xử lý khác)
    lên **tab chữ trên thanh trên**. Khi có tab chữ, công cụ bảng chính (số dòng, Excel, Cột…) xuống dải mỏng thứ 2 ngay dưới thanh trên (đúng luật skill).
    Quản trị (toàn danh mục, không có hàng đợi) giữ nguyên ở cột 2. Điện thoại: tab chữ thành hàng cuộn trong thanh trên, hàng viên thuốc chỉ còn hàng đợi.
- Kiểm thử (local): typecheck; 1440 px — Đơn BH cột 2 còn 5 tab, thanh trên 4 tab, bấm "Đơn xong" mở đúng `?tab=da_xong`; dải thứ 2 hiện "72 đơn · Tải Excel";
  hàng lọc cột cao 34 px (trước: cả màn); 375 px — hàng tab chữ + hàng viên thuốc đúng; quét Thùng / Phiếu trả / Trả xác / Quản trị đúng phân chia.
- Đã lên bản thật 07/12/2026 07:43 (giờ VN) · v1.213 · commit 4d57fe4 · Worker version 7ade29bf. Kiểm bản thật: JS ghi 1.213.
- Việc còn dở: không.

## 07/12/2026 — v1.212: Sửa chữa tại kho chuyển sang app đối tác (khoá đơn + API mở ca + cổng nhận kết quả)

- Yêu cầu (nguyên văn): "cơ chế chuyển nhân viên sửa chữa giờ chuyển API bắn sang cho app sửa chữa tại kho của sếp tôi. => khi 1 linh kiện chọn nv và chuyển sang sửa chữa => sẽ khóa trạng thái trên app và chỉ bắn API sang cho đối tác mở đơn mới + đồng thời nhận kết quả trạng thái thực tế về từ đối tác. cho đến khi đơn được xác định là sửa xong. sẽ đi tiếp luồng. => giờ tôi cần tạo 1 file hướng dẫn API sẽ bắn sang cho đối tác mở ca, bao gồm tất cả các thông tin hiện có. đối tác dùng dữ liệu gì thì họ tự lấy. => mở sẵn 1 cổng để đối tác trả kết quả sửa chữa về. gồm các trường hợp tin chúng ta cần. như trạng thái sửa chữa. người thực tế sửa. ngày sửa xong. ghi chú (nếu có). => mã khóa thực hiện đúng nguyên tắc đẩy lên etx87"
- Đã làm:
  - Cài đặt › "🏭 Sửa chữa tại kho (app đối tác)": bật / tắt + URL đối tác (chỉ Admin hệ thống sửa). **Mặc định TẮT** = luồng NV nội bộ như cũ.
  - Bật: mỗi lượt đơn vị vào "Chờ NV sửa" (phân loại / xử lý nhanh / hàng loạt / yêu cầu làm lại / lùi về NV) → tạo 1 lượt `sc_kho_ca`, **khoá đơn**
    (NV / QL NV / Admin không nộp kết quả, cron tự đóng ca bỏ qua) và `POST` bản tin `mo_ca` gồm toàn bộ dữ liệu đơn sang đối tác; lỗi thì cron 15 phút gửi lại.
  - Cổng `POST /api/partner/sc-kho/ket-qua` (khoá riêng): 5 trạng thái tiến độ (chỉ hiện lên đơn) + 4 kết quả cuối (= 4 kết quả NV; bắt buộc người sửa + ngày sửa xong)
    → mở khoá, đi tiếp luồng như NV nộp (sửa xong → tự vào phiếu trả sang Kho; khác → Admin xác nhận hoàn tất). Chống trùng theo `ma_su_kien`, lưu mọi lời gọi.
    `GET /api/partner/sc-kho/ca/<mã đơn vị>` để đối tác lấy lại gói dữ liệu.
  - Chi tiết đơn vị: băng "🔒 Đang sửa chữa tại kho" (trạng thái đẩy, đối tác báo gì, người sửa, ghi chú) + nút Admin "📤 Đẩy lại" / "🔓 Gỡ khoá" (huỷ lượt, báo đối tác `huy_ca`);
    ẩn nút nộp kết quả khi đang khoá. Lùi đơn khỏi bước NV → tự huỷ lượt.
  - Tài liệu cho đối tác: `du an sua chua bao hanh/API-Sua-chua-tai-kho-doi-tac.html` (2 chiều, bảng trường, trạng thái, mã lỗi, ví dụ, 5W1H). Migration `0047_sc_kho_doi_tac.sql`.
- Kiểm thử (local, đối tác giả lập): typecheck + build; giao NV → đối tác nhận đủ gói dữ liệu + khoá; NV nộp bị chặn `KHOA_SC_KHO`; sai khoá 401; tiến độ; trùng `ma_su_kien`;
  thiếu ngày / sai trạng thái 400; kết quả cuối (không lỗi → Chờ Admin xác nhận; sửa xong → phiếu trả TR tự tạo, lưu ảnh); gọi lại sau khi đóng → `trung`; gỡ khoá → đối tác nhận
  `huy_ca`, cổng trả `CA_DA_DONG`, NV nộp lại được; lùi về NV → mở lượt 2. Lỗi phát hiện khi thử và đã sửa: phiếu trả cần người tạo là tài khoản thật (dùng NV được giao);
  ghi chú NV lấy mã ca đối tác mới nhất.
- Đã lên bản thật 07/12/2026 (giờ VN) · v1.212 · commit 07be814 · Worker version 70468486 · migration 0047 đã áp D1 thật. Deploy từ git worktree sạch đúng commit
  (thư mục làm việc có thay đổi chưa commit của phiên khác — không đưa lên). Kiểm bản thật: JS ghi 1.212, cổng `/api/partner/sc-kho/ket-qua` trả 401 khi chưa có khoá.
- 07/12/2026: đã nạp 2 secret `SC_KHO_NHAN_KEY` / `SC_KHO_PUSH_KEY` lên Worker (kiểm cổng bản thật: đúng khoá → qua, khoá khác → 401). Bản tài liệu gửi đối tác
  KÈM KHOÁ: `du an sua chua bao hanh/Gui-doi-tac-KEM-KHOA/` — chỉ ở máy, `.gitignore` chặn (`*KEM-KHOA*`), không lên repo / etx87 (luật 5).
- Việc còn dở / mở: chưa có URL đối tác (cơ chế đang TẮT). Mở: SLA bước 6 khi đơn ở đối tác vẫn tính cho NV được giao
  (giải trình / KPI) — chưa chốt có tách riêng không; số việc "chờ NV sửa" của NV vẫn đếm đơn đang khoá.

## 06/12/2026 — v1.211: Người tạo hộ thùng xem được chi tiết thùng + popup chi tiết báo lỗi khi tải thất bại

- Yêu cầu (nguyên văn): "Sửa luôn" (lỗi ghi nhận ở v1.210: Chế độ test vai trò KTV — mở chi tiết thùng bị 403, popup quay vòng mãi).
- Nguyên nhân gốc (không chỉ Chế độ test): danh sách thùng `GET /api/phieu-gui` trả cả thùng **mình tạo hộ** (`nguoi_tao_ho`), mọi API sửa / gửi thùng cũng cho người tạo hộ
  (`ownsPhieuGui`), nhưng `GET /api/phieu-gui/:id` chỉ cho `nguoi_tao` → KTV tạo hộ thay đồng nghiệp thấy thùng trong danh sách nhưng mở ra 403. Thêm: 3 popup chi tiết
  (thùng, phiếu trả, đơn) khi tải lỗi đều quay vòng mãi — popup đơn có lưu lỗi nhưng không hiện.
- Đã sửa: backend cho `nguoi_tao_ho = mình` xem chi tiết thùng; khối dùng chung `TaiLoi` ("Không tải được chi tiết" + lý do + ↻ Thử lại) gắn vào popup thùng, phiếu trả, đơn.
- Kiểm thử: typecheck; local — vai trò KTV mở thùng tạo hộ BH-000110 / BH-000113: 403 → 200; giả lập 403 trên trình duyệt → popup hiện lỗi + Thử lại, bỏ chặn bấm Thử lại → tải được.
- Đã lên bản thật 16:28 06/12/2026 (giờ VN) · v1.211 · commit 1c4986c · Worker version a1d288bc.

## 06/12/2026 — v1.210: Đợt D bản đánh giá giao diện — so khung với demo skill + bộ hướng dẫn sử dụng mới (KTV / Admin BH / Trả xác)

- Yêu cầu (nguyên văn): "Làm đợt D" (V20 bản đánh giá: so ảnh với demo + chụp lại ảnh hướng dẫn KTV / Admin / Trả xác).
- So với demo (`scripts/so_khung_demo.py`, kết quả `du an sua chua bao hanh/So-sanh-demo/`): demo là app khác (EO Mua hàng, màu vàng, dữ liệu khác) nên không so điểm ảnh cả trang
  mà đo kích thước + style 20 thành phần khung ở cả hai bên tại 1440 / 1280 / 390px + ảnh ghép demo | app. Kết quả: khung trùng 100%; còn 2 dòng lệch do trạng thái
  (chưa tick nên thanh việc chưa có nút chính). Phát hiện khi so: app bọc bảng trong thẻ trắng ("thẻ trong thẻ") còn demo đặt bảng thẳng trên nền xám + tiêu đề xanh VIẾT HOA
  → sửa CSS: thẻ chỉ để bọc bảng chính → trong suốt, tiêu đề kiểu `.sec`.
- Hướng dẫn: tài liệu cũ (KTV v1.052, Admin BH, Trả xác — 91 ảnh) tả giao diện cũ cả ở lời (thanh menu dưới, nút Thoát, Tuỳ chỉnh cột…) nên viết **bộ mới v1.210** theo 6 mục
  5W1H (luật chung), ảnh chụp tự động từ app local (`scripts/chup_huong_dan.py`: khung đỏ đánh số vẽ theo vị trí phần tử thật, email thay bằng email ví dụ, ẩn banner / nút
  Chế độ test), dựng HTML tự chứa + PDF (`scripts/dung_huong_dan.py`): `du an sua chua bao hanh/Huong-dan-v1.210/` — KTV 11 ảnh (điện thoại), Admin BH 12 ảnh, Trả xác 8 ảnh.
  Bản cũ giữ nguyên làm lưu trữ.
- Lỗi giao diện phát hiện khi chụp và đã sửa: (1) tiêu đề mục popup (vd "ĐƠN TRONG THÙNG (1 ĐƠN / TỔNG 1 LK)") bị ép mỗi dòng 1 chữ trên điện thoại khi bên phải có nhiều nút →
  `Section` cho hàng nút xuống dòng; (2) công cụ báo cáo (Gộp / Tách, Tháng, Mở hết, Excel, Giải thích) bị đẩy vào vùng cuộn ẩn của thanh trên → đưa lên **dải mỏng thứ 2 ngay dưới
  thanh trên** (`#tb-tren2`, đúng skill); (3) ô lọc trong tấm "≡ Bộ lọc" ép 5 cột chồng chữ → 2 cột, nhãn trên ô; (4) màn "Đơn của tôi" (KTV) còn ô tìm giữa trang → lên thanh trên.
- Ghi nhận (chưa sửa, ngoài phạm vi giao diện): ở Chế độ test "xem như vai trò KTV", danh sách thùng hiện cả thùng của KTV khác nhưng mở chi tiết bị 403 và popup quay vòng mãi
  (không báo lỗi). Chỉ ảnh hưởng chế độ test của Admin hệ thống.
- Kiểm thử: typecheck; so khung 3 cỡ màn; chụp 31 ảnh (0 lỗi khung); xem trực quan bộ hướng dẫn HTML.
- Đã lên bản thật 16:16 06/12/2026 (giờ VN) · v1.210 · commit 9a57f47 · Worker version 4a806d18.

## 06/12/2026 — v1.209: Đợt C bản đánh giá giao diện — gom cột 1 thành 7 nhóm + Trang chủ, bảng báo cáo, Logic, mã ID

- Yêu cầu (nguyên văn): câu hỏi "Đợt C gom cột 1 thành 7 nhóm hay chỉ tự thu cột 2?" → người dùng chọn "Gom 7 nhóm".
- Đã làm:
  - **V5 / V6** cột 1 từ 17 mục còn **7 nhóm**: Trang chủ · KTV (Gửi hàng, Đơn của tôi, Nhận hàng) · Thùng & Đơn (Thùng hàng, Đơn bảo hành) · Linh kiện (Cấp LK, LK của tôi) ·
    Trả về (Phiếu trả, Trả xác) · Báo cáo (Điểm nghẽn, BC BO, KPIs tháng, Lịch sử) · Quản trị (Quản trị, Logic). Số việc nhóm = tổng hàng đợi các mục con (không cộng trùng),
    Trang chủ = tổng mọi việc. Bấm nhóm → mở mục con đầu tiên có việc. Cột 2: nhóm "MỤC" (mục con + số) → tab giai đoạn → KTV gửi đơn → Bước đang dừng; Trang chủ: cột 2 = "VIỆC CẦN LÀM"
    (mọi mục đang có việc + số). Quyền xem từng mục giữ nguyên (`routesForUser`); đường dẫn cũ giữ nguyên. Nhóm chỉ có 1 mục hiện thẳng tên mục. Điện thoại: lưới chuyển mục giữ đủ mục,
    hàng viên thuốc = mục con của nhóm + tab; KTV thuần giữ 4 lối tắt. Nút phụ thanh trên (vd File import Odoo) xuống hàng riêng trên điện thoại.
  - **V10** Trang chủ: bỏ vạch màu trái của "Cảnh báo đơn tồn" / "Cần giải trình" (mức độ = huy hiệu trên tiêu đề), nhãn nhóm xanh VIẾT HOA, bảng trong khung `.tw`.
  - **V15** bảng tự viết (báo cáo / dashboard) trên điện thoại: cột đầu dính trái khi cuộn ngang. **V16** trang Logic: chèn lớp CSS Apple vào tài liệu khi hiển thị (đầu trang thẻ trắng,
    chữ hệ thống) — không sửa file tài liệu gốc. **V19** mã ID: chữ hệ thống đậm 650 + số tabular thay chữ đơn cách.
- Kiểm thử: typecheck; local 1440px 16 màn (nhóm đúng được tô, mục đúng được chọn ở cột 2, không tràn, ≤ 1 thanh việc, 0 lỗi console); 390px 12 màn (không tràn, thanh đáy sát đáy);
  KTV thuần (Chế độ test) máy tính 2 nhóm, điện thoại 4 lối tắt; xem trực quan Trang chủ, Logic, Phiếu trả điện thoại.
- Đã lên bản thật 15:34 06/12/2026 (giờ VN) · v1.209 · commit 8134d39 · Worker version 6b9c3a6d.
- Còn lại: đợt D (V20) — so ảnh với demo + chụp lại ảnh hướng dẫn KTV / Admin / Trả xác.

## 06/12/2026 — v1.208: Sửa đợt A + B theo bản đánh giá giao diện (skill Apple)

- Yêu cầu (nguyên văn): "kiểm tra giao diện từng màn hình mới => dựa theo skill đánh giá vấn đề còn chưa hợp lý => đưa ra phương án" → bản đánh giá
  `du an sua chua bao hanh/Danh-gia-giao-dien-Apple_06-12-2026.md` (20 vấn đề V1–V20, 4 đợt) → "Làm cả đợt A + B".
- Đợt A (sửa lỗi):
  - **V1** quy tắc CSS demo `.gd button{font;color:inherit}` / `.gd input…{font}` đè class Tailwind → chữ trắng trên nút xanh / đen thành chữ đen, cỡ chữ nút sai (đo 11/11 nút sai).
    Đổi sang `:where(.gd)` (độ ưu tiên 0) trong `gd/demo.css` + `scripts/doi_mau_demo_css.mjs`. Đo lại: 0 nút sai.
  - **V2** ô tìm / thanh lọc của bảng chính không lên thanh trên ở lần mở đầu (Kho tiếp nhận, Cấp LK) → `useOTimBang` nghe thay đổi đăng ký, tự vẽ lại.
  - V17 nhãn cột 2 Quản trị = "Danh mục"; V18 chữ 9–10px trong màn → 11px; V11 rãnh segmented tự viết (Đơn Odoo mới / Thùng của tôi…) nền xám iOS.
- Đợt B (đúng luật vị trí công cụ):
  - **V3** 40 nút thao tác trên dòng / mục (Phân loại, Xác nhận SL, Xác nhận tiếp nhận, Giải trình, Lưu từng mục Cài đặt, thẻ việc KTV…) → nút **"tint"** (nền xanh nhạt chữ xanh đậm,
    `Btn variant="tint"`, `scripts/nut_dong_tint.py`); khối xanh đặc chỉ còn ở thanh việc đáy + chân popup. Đo: 0 nút xanh đặc ngoài thanh đáy (trừ nút "Tra cứu" của form Lịch sử).
  - **V4** `FilterBar` nhận `total` / `unit` → "x thùng / phiếu / KTV…" + Excel lên thanh trên (10 danh sách); điện thoại hiện số dòng ở hàng chip.
  - **V7** ô tìm giữa trang lên thanh trên (`ui/TimTren.ts`): Thiếu hàng, LK của tôi, Khách hàng, Đối tác, Người dùng, Giám sát KV, Chờ tạo phiếu. Bảng phụ trong dashboard giữ tại chỗ.
  - **V8** lọc chọn nhiều: Chờ tạo phiếu (Đối trừ / Hướng XL / Miền), Người dùng (Duyệt / Vai trò / Miền — backend `GET /users` nhận "a,b", thử local: 28+3=31, 3+3=5 do 1 người 2 vai trò);
    Khách hàng: Loại / Đang dùng = segmented (2 giá trị đối lập / chế độ).
  - **V9** báo cáo: chọn tháng, khoảng ngày, Gộp / Tách (segmented iOS), Mở hết, Excel → thanh trên (`ui/CongCuTren.tsx`); đoạn giải thích dài → nút "ⓘ Giải thích" (tấm trượt).
    Chip tháng đang chọn (KPIs tháng) nền đen.
  - **V12** điện thoại: luồng ngang popup (thùng / phiếu trả) = chấm + "B1…" 1 hàng không cuộn + ô tóm tắt cam. **V13** điện thoại: tiêu đề thẻ đầu trang trùng tên màn → ẩn.
    **V14** thanh việc nhận nhãn ngắn trên điện thoại (`chinh.ngan`): Phân loại (n), Xác nhận SL (n), Hoàn tất (n), Tạo phiếu (n), Tạo thùng (n)…
- Kiểm thử: typecheck BE + FE; local: đo lại V1 / V3 trên 5 màn (0 sai); rà 1440px 50 màn / tab (không tràn, không 2 thanh việc; còn 2 ô tìm bảng phụ dashboard — giữ);
  rà 390px 56 màn / tab (không tràn, thanh đáy sát đáy, 0 lỗi console); xem trực quan Kho tiếp nhận, Chờ phân loại, Báo cáo BO, popup phiếu trả (điện thoại).
- Đã lên bản thật 11:47 06/12/2026 (giờ VN) · v1.208 · commit a3f68cd · Worker version 96d6ccfc.
- Còn lại (đợt C / D, cần chốt): gom menu cột 1 / cột 2 trống (V5, V6), Trang chủ thẻ Tổng hợp (V10), bảng báo cáo trên điện thoại (V15), trang Logic (V16), mã ID chữ đơn cách (V19),
  so ảnh demo + chụp lại hướng dẫn (V20).

## 06/12/2026 — v1.207: Rà soát toàn bộ ~100 màn hình → chuyển hoàn toàn sang giao diện skill Apple

- Yêu cầu (nguyên văn): "rà soát lại 100 màn hình giao diện => chuyển đổi hoàn toàn sang giao diện skill apple".
- Kiểm kê: 97 file màn + 29 component dùng chung; đếm mẫu kiểu cũ còn sót (khung viền xám, tiêu đề thẻ cũ, link gạch chân, nút tác động trong trang, ô lọc chọn 1).
- Đã làm (chỉ đổi vỏ / chỗ đặt nút, không đổi API / logic):
  - **Bộ lọc chọn nhiều**: ô lọc theo dữ liệu (KTV, linh kiện, người, trạng thái…) ở mọi thanh lọc đổi sang ô tick chọn nhiều (`ui/ChonNhieuLoc.tsx`: tìm không dấu, Chọn tất cả /
    Bỏ chọn, viền xanh + × khi đang lọc, tóm tắt "A +2"); gửi "a,b" — đã thử trên local 41/41 khoá lọc của 17 danh sách: số dòng "A,B" = A + B. Ô khoảng thời gian / mốc tồn / cảnh báo
    (danh sách cố định, backend nhận 1 giá trị) giữ chọn 1. Xoá `AdminFilterBar.tsx`, `LocSelect` (không màn nào dùng).
  - **Thanh việc đáy** thêm cho: Chờ tạo phiếu trả (Tạo phiếu (n) / Tự động gộp / Chọn tất cả đang lọc), Danh sách phiếu trả (Kho đánh dấu in cả trang), Kho tiếp nhận ("📷 Quét mã thùng"
    thành nút chính), Danh sách KTV, BC KPIs tháng (Tải / Tính lại), Điểm nghẽn, Báo cáo BO (Tính lại), Trả xác (Import BBBG / Import kết quả).
  - **Popup chi tiết**: thùng (Tạo → Gửi xe → Kho nhận → Admin nhận nội bộ / Đã huỷ) và phiếu trả (Tạo → Gửi KT → KT duyệt → Kho in → Kho gửi → KTV nhận, khiếu nại / thất bại đỏ) có
    luồng ngang + "▾ Xem chi tiết"; chi tiết đơn: mặc định luồng + tóm tắt + cảnh báo, "▾ Xem chi tiết" xổ các mục + nhật ký. Máy nhớ lựa chọn mở / thu. Ô nhập thao tác luôn hiện.
  - Khối dựng popup (`DetailParts`): mục = thẻ trắng bo 16 bóng mềm trên nền xám, nhãn VIẾT HOA, chip viên thuốc, cảnh báo khối nền nhạt; ô xem "Danh sách / Theo KTV / …" = segmented
    control iOS; phân trang « ‹ › »; hộp chọn kính mờ; ảnh bo 14.
  - Thay chữ class hàng loạt (`scripts/chuyen_mau_apple.py`): 27 tiêu đề thẻ, 20 link bỏ gạch chân. CSS chung: khung / ô con viền xám → nền xám không viền; khung cảnh báo viền màu →
    khối nền nhạt; ô nhập / nút tự chế viền → kiểu Apple; tab viên thuốc cũ → tab chọn nền đen.
  - Thanh trên không bao giờ tràn (ô công cụ co lại + cuộn trong); bỏ nút "⚙ Bộ lọc nhanh" trùng với ≡ BỘ LỌC.
- Kiểm thử: typecheck + build; rà tự động 57 màn / tab (16 menu + mọi tab giai đoạn) ở **1440px** (0 lỗi console, không màn nào 2 thanh việc, không khung viền cũ > 40px; sửa tràn
  ngang 4 tab Trả xác) và **390px** (57/57: không tràn ngang, thanh đáy bottom = innerHeight); xem trực quan popup thùng, phiếu trả, chi tiết đơn.
- Đã lên bản thật 11:07 06/12/2026 (giờ VN) · v1.207 · commit 41ce6e1 · Worker version 84dd8c00.
- Còn lại: chưa so ảnh tự động với demo; ảnh hướng dẫn cũ cần chụp lại; trang Cài đặt giữ nút "Lưu" theo từng mục (mỗi mục 1 nhóm cấu hình độc lập).

## 06/12/2026 — v1.206: Chuyển 100% giao diện sang phong cách Apple / khung 3 cột (skill giao-dien-apple + khung-giao-dien-3t)

- Yêu cầu (nguyên văn): "phân tích skill apple hiện có => lập kế hoạch chuyển đổi giao diện hiện tại sang. yêu cầu giữa 100% các chức năng hiện có. (thao tác, tính năng duyệt hàng loạt...)"
  rồi "tự động chuyển lần lượt các bước. => chuyển đổi 100% sang giao diện chuẩn skill => không cần giữ giao diện cũ => giao diện điện thoại cũng chuyển theo chuẩn mới".
- Kế hoạch: `du an sua chua bao hanh/Ke-hoach-Chuyen-Giao-Dien-Apple_06-12-2026.md`. Người dùng chốt: theo chuẩn skill, KHÔNG giữ giao diện cũ (bỏ `?cu=1`), điện thoại theo chuẩn mới.
  Các câu "mở" trong kế hoạch xử lý theo skill: nút chính = màu thương hiệu xanh lá đậm; ô nhập không viền; chữ = stack hệ thống (bỏ Plus Jakarta Sans); KTV điện thoại = hàng viên thuốc + thanh việc đáy.
- Đã làm (giữ nguyên API / hook dữ liệu / hàm xử lý — chỉ đổi vỏ và chỗ đặt nút):
  - Khung 3 cột mới `layout/AppShell.tsx` thay Shell / Sidebar / TopBar / BottomNav (đã xoá): cột 1 icon xanh lá + số việc + tooltip giải thích số, chuông, tài khoản (Chế độ test, Cài app, Đăng xuất,
    phiên bản); cột 2 = tab giai đoạn của màn đang mở + "KTV gửi đơn" (?ktv=) + "Bước đang dừng"; thanh trên = tiêu đề, công cụ bảng chính (số dòng, Excel, Bộ lọc nhanh), ↻ tải lại,
    ô tìm (lọc bảng trang đang mở + tìm nhanh toàn hệ thống: mở theo mã, đơn khớp, Lịch sử Serial / Case), ≡ BỘ LỌC. Điện thoại: thanh ứng dụng xanh + lưới icon kiểu iOS, cột 2 thành hàng viên thuốc.
  - CSS demo của skill chép vào `frontend/src/gd/demo.css` (đổi màu vàng → xanh lá bằng `scripts/doi_mau_demo_css.mjs`) + `gd/bo-sung.css`; token `styles/tokens.css` theo bảng Apple; component
    dùng chung (nút viên thuốc, thẻ không viền, huy hiệu, ô nhập, thẻ số gọn, popup kính mờ / bottom-sheet điện thoại, toast viên thuốc, bảng kiểu demo + thẻ điện thoại bố cục cố định, hộp lọc cột).
  - Thao tác tác động / hàng loạt chuyển xuống **thanh việc đáy cố định** (`components/ThanhViec.tsx`): Chờ phân loại (Phân loại / Xử lý nhanh / Đổi LK hàng loạt, Xác nhận SL hàng loạt, Tạo đơn thủ công),
    Chờ xác nhận hoàn tất, Cấp LK (Đồng ý cấp / Duyệt MISA / Xác nhận tiêu hao hàng loạt; PXK Đã in / Chưa in / Đã xuất), Thiếu hàng (Đã nắm), Thùng chờ nhận nội bộ, Trả xác (Tạo thùng, Thêm vào thùng nháp,
    Tiêu huỷ / Thất lạc / Không có xác / Trả ngoài), Gửi hàng KTV (Tạo thùng, Tạo thùng từ đơn Odoo), Khách hàng, Danh mục LK, Người dùng, Việc của tôi (KTV). Màn mở trong popup → thanh việc hiện thành hàng nút trong popup.
  - Luồng bước trong chi tiết đơn + `ui/LuongNgang` đổi sang dạng đường nối mốc tròn (xong xanh lá, đang xử lý cam nháy, quá SLA đỏ, bỏ qua viền đứt).
- Kiểm thử: typecheck + build; chạy local (dev-login, D1 local) 16 màn ở 1440px: không lỗi console, không tràn ngang; thử tick 2 đơn → thanh việc đổi "Phân loại hàng loạt (2)" + nút phụ / ⋯;
  ô tìm thanh trên lọc bảng (25 / 105, chip "Ô tìm") + tìm nhanh mở chi tiết đơn; 390px: thanh đáy sát đáy (bottom = innerHeight), lưới icon, KTV thuần (Chế độ test) có 4 lối tắt + "📦 Gửi hàng".
- Đã lên bản thật 06:51 06/12/2026 (giờ VN) · v1.206 · commit 766f0ea · Worker version 246a0fd7.
- Còn lại / chưa làm: chưa so ảnh tự động với demo (công cụ `so_anh.py`); ảnh trong các file hướng dẫn KTV / Admin là giao diện cũ, cần chụp lại; bộ lọc ô chọn cũ (`FilterSelect`) vẫn chọn 1 giá trị như trước.

## 04/12/2026 — v1.205: Tự đóng đơn chờ NV sửa chữa đã đủ linh kiện quá 30 ngày

- Yêu cầu (nguyên văn): "đơn chờ sửa chữa sau khi có đủ hàng quá 30 ngày tự đóng auto".
- Đã hỏi + chốt: đóng theo "Đã bàn giao máy — kết thúc luôn" (không tạo phiếu trả gửi Kho); mốc = lần cấp linh kiện cuối đã xong, đơn không có đề xuất LK tính từ lúc giao NV.
- Đã làm: cron 15 phút `tuDongDongCaNv` (`routes/nvSuaChua.ts`, tối đa 15 đơn / lượt): đơn vị "Chờ NV sửa" đã giao NV, không còn đề xuất luồng cũ chưa xuất, mốc (lần đề xuất
  LK cuối đổi trạng thái / Kho xuất, hoặc lúc giao NV) quá **30 ngày lịch** → tự xác nhận đã nhận các lần cấp qua app Đặt LK (Kho chưa gửi = chưa đủ hàng → bỏ qua, thử lại
  sau) → kết quả "Đã sửa xong" + "Đã bàn giao máy (kết thúc luôn)", nhật ký "🔒 Tự đóng: đủ linh kiện từ dd/mm/yyyy, quá 30 ngày NV chưa nộp kết quả". Số ngày ở Cài đặt ›
  SLA từng bước (0 = tắt).
- Kiểm thử: typecheck BE + FE, build. Chưa chạy trên dữ liệu thật.
- Lưu ý: hiện 128 đơn vị ở bước NV (nhiều đơn từ tháng 4 / tháng 9) — sau deploy cron đóng dần 15 đơn / 15 phút các đơn đủ điều kiện.

## 04/12/2026 — v1.204: Vai trò "QL NV sửa chữa" (theo miền)

- Yêu cầu (nguyên văn): "Thêm vai trò QL NV sửa chữa. có quyền như NV sửa chữa nhưng được xem toàn bộ đơn của tất cả các nv sửa chữa theo từng khu vực được setup" + "Ví dụ: NV A là QL sửa chữa => phân MB sẽ thấy tất cả đơn của NV sửa chữa MB có thể vào tạo linh kiện, đóng ca... như nv sửa chữa" + "phân quyền đang có trong settings rồi" (ảnh ô Miền: Chưa gán (thấy tất cả) / Miền Bắc / Miền Nam / Cả 2 miền).
- Đã làm:
  - Migration 0049: `users.la_ql_nv`. Tick ở Admin hệ thống › Người dùng (cột vai trò "QL NV sửa chữa"); phạm vi = ô **Miền** sẵn có của tài khoản.
  - QL có mọi quyền NV sửa chữa (`loadUser` bật `la_nv_sua_chua`) + thấy và thao tác trên **mọi đơn vị đã giao NV thuộc miền mình** (Chưa gán / Cả 2 miền = mọi miền;
    đơn chưa khai báo miền luôn thấy): danh sách "Việc của tôi" (thêm cột + lọc "NV được giao"), đếm menu, Tra cứu, Việc theo bước / Cần giải trình, Linh kiện NV
    (chọn NV), chi tiết đơn vị; nộp kết quả / đóng ca hộ NV, đề xuất linh kiện hộ NV, sửa / huỷ đề xuất, xác nhận đã nhận LK. Nhật ký ghi "QL NV sửa chữa … hộ NV x";
    đơn cấp LK bên app Đặt LK vẫn mang tên NV được giao. Việc quá SLA bước NV trong miền cũng đẩy App Nhiệm vụ cho QL. "Chế độ test" có vai trò QL NV sửa chữa.
- Kiểm thử: typecheck BE + FE, build, migration local, câu lọc phạm vi chạy trên D1 local. Chưa thử với tài khoản QL thật.

## 04/12/2026 — v1.203: Báo cáo BO — không bỏ sót việc của đơn vào bước trước khoảng nhật ký 60 ngày (+ trả lời "không thấy NV sửa chữa")

- Yêu cầu (nguyên văn): "sao trong báo cáo BO tháng 11 +12 tôi ko thấy nv sửa chữa nào".
- Tra D1 thật (chỉ đọc, được đồng ý): báo cáo đang lưu tháng 11 có NV = **1 ca** (fotohuongthanh — Admin nộp hộ DH-005938-1), tháng 12 = **0**. Đúng với dữ liệu:
  cả tháng 11 chỉ 1 lần chuyển "Chờ NV sửa → Chờ Admin xác nhận", tháng 12 không có. Hiện **128 đơn vị đang ở bước NV** (nvk.joseph86: 90, cũ nhất 15/09;
  fotohuongthanh: 38, cũ nhất 24/04). ~50 đơn có kết quả NV trong tháng 11 là đơn nhập AppSheet được Admin "Xác nhận hoàn tất" hàng loạt (không qua NV nộp).
  9 đơn bị Admin lùi từ "Chờ NV sửa" về "Chờ phân loại". → Nguyên nhân chính: NV chưa nộp kết quả trên app, không phải báo cáo lọc mất.
- Lỗi phát hiện kèm (máy đếm sai luật): `tinhCaBo` chỉ lấy mốc bắt đầu của đơn vị TẠO trong 60 ngày trước tháng → đơn vị vào bước trước khoảng đó mà làm xong trong
  tháng bị bỏ qua (tháng 11: 6 việc phân loại). Đã sửa: lấy mọi đơn vị; dòng nhật ký đầu tiên trong tháng của đơn cũ → tìm lần vào trạng thái đó gần nhất (ngoài khoảng
  60 ngày), không có thì lấy lúc tạo đơn vị.
- Kiểm thử: typecheck; truy vấn đếm số việc bị bỏ sót (tháng 11: 6, tháng 12: 0). Bản báo cáo đã lưu trong ngày: bấm "Tính lại" để thấy số mới.

## 04/12/2026 — v1.202: Tự huỷ thùng gửi quá 10 ngày Kho chưa nhận + KTV gửi lại thùng đã huỷ

- Yêu cầu (nguyên văn): "2. Thùng ấn gửi quá 10 ngày auto bị hủy với lý do (không có hàng về kho) - KTV có thể tìm thấy thùng bị hủy và gửi lại nếu cần" (kèm ảnh màn Kho "Chờ tiếp nhận (39)", 21 thùng tồn trên 3 ngày, lâu nhất 28 ngày).
- Đã làm:
  - Cron 15 phút `tuHuyThungKhongVe` (`lib/tuChoiThung.ts`): thùng "đang gửi về Kho" (không đang từ chối, Kho chưa nhận) có mốc gửi (lần cuối vào `da_gui`) quá
    **10 ngày lịch** → huỷ bằng hàm huỷ thùng đang gửi có sẵn, lý do "Không có hàng về kho — gửi dd/mm, quá 10 ngày Kho chưa tiếp nhận (hệ thống tự huỷ)…";
    đơn cha → `huy_thung`, đơn Odoo về "Chưa gửi"; push + trao đổi thùng báo KTV. Mỗi lượt tối đa 50 thùng. Số ngày sửa ở Cài đặt › SLA từng bước (0 = tắt).
  - KTV (chủ thùng / người tạo hộ) hoặc Admin BH / Kho: chi tiết thùng đã huỷ khi chưa về Kho → nút **"↻ Gửi lại"** (`POST /api/tu-choi-thung/:id/gui-lai`) → thùng
    về **nháp**, đơn cha về chờ xác nhận SL, gắn lại đơn Odoo nếu chưa nằm ở thùng khác; đơn đã gửi bằng thùng khác thì giữ huỷ (tránh trùng). KTV sửa vận chuyển rồi
    "Xác nhận đã gửi xe" như thường (mốc gửi tính lại). Danh sách thùng KTV: dòng "Bước tiếp" ghi "Đã huỷ (không về Kho) — mở thùng bấm ↻ Gửi lại".
- Trả lời câu hỏi kèm (nguyên văn): "3. đơn tồn lâu do sửa chữa chậm hiện tại bị quá sla đang yêu cầu ai giải trình" → bước 6 "NV sửa chữa" (chủ bước NV, giải trình
  loại BO): **NV sửa chữa được giao đơn** giải trình (ghi lý do chậm khi nộp kết quả hoặc bấm Giải trình); lý do được chọn bên chịu: NV / Admin BH / Kho / Ngoại cảnh;
  việc quá SLA đẩy sang App Nhiệm vụ cho NV đó (người kiêm Admin / Kho / Kế toán nhận cả bước NV theo miền). Không đổi mã.
- Kiểm thử: typecheck BE + FE, build. Chưa chạy trên dữ liệu thật.
- Lưu ý khi deploy: lượt cron đầu tiên sẽ huỷ mọi thùng đang gửi đã quá 10 ngày (ảnh: nhiều thùng 24–28 ngày) — gửi lại / mở lại được.

## 04/12/2026 — v1.201: BC KPIs tháng chấm theo giờ làm việc + SLA từng bước (từ tháng 12)

- Yêu cầu (nguyên văn): "Đổi KPI tháng luôn" (trả lời câu hỏi sau v1.200: "Có đổi BC KPIs tháng sang SLA giờ làm việc từng bước không?").
- Đã làm:
  - BE `lib/baoCaoKpiThang.ts` (phiên bản bản chốt 3): tháng từ 12/2026 đếm **giờ làm việc**; Admin từng việc so SLA bước của việc (= Báo cáo BO; tiếp nhận nội bộ /
    xác nhận SL / phân loại / lập phiếu trả 4h, xác nhận hoàn tất 8h, duyệt đề xuất LK 8h); NV so SLA "NV sửa chữa" (16h); Kho so SLA "Kho gửi trả" (8h); cột Admin
    trên dòng (khoảng gộp) = 4 + 4 + 4 = 12h; "Kho nhận + 2h" = 2 giờ làm việc; hạn SLA = cộng giờ làm việc. Bản chốt lưu thêm `nguong` + SLA từng việc.
    Tháng trước 12/2026 giữ luật cũ (24h liên tục bỏ Chủ nhật).
  - FE màn + Excel: nhãn theo ngưỡng của bản chốt đang xem ("≤ 16h LV", "Quá 8h LV", "≤ SLA từng việc"…; tháng cũ vẫn "≤ 24h"); bản chốt tháng 12 tính trước khi đổi
    hiện nhắc bấm "↻ Tính lại".
- Kiểm thử: typecheck BE + FE, build. Chưa tính lại bản chốt tháng 12 trên dữ liệu thật (cần người có quyền bấm Tính lại).

## 04/12/2026 — v1.200: SLA từng bước tính theo giờ làm việc (từ tháng 12) + mốc cảnh báo + cài đặt khung giờ

- Yêu cầu (nguyên văn): "SLA từ tháng 12h sửa lại theo từng mốc. tính theo giờ làm việc (8h làm việc - cảnh báo 2h cuối) - các mốc này có thể settings" + bảng mốc (Kho · Tiếp nhận thùng KTV gửi (thùng): 7*8h (tối đa 7 ngày - 5 ngày hiện cảnh báo) · Kho · Gửi trả phiếu đã duyệt 8h · Kho · Đánh giá KTV báo không nhận hàng 8h · Admin BH: (không thời gian nằm ở sang nv sửa chữa) — Tiếp nhận thùng nội bộ từ Kho 4h làm việc · Xác nhận số lượng 4h · Phân loại đơn 4h · Lập phiếu trả, gửi Kế toán 4h · Kế toán · Duyệt phiếu trả 8h) + "tháng 12".
- Đã hỏi + chốt: khung giờ "T2–T6 8:00–12:00 + 13:00–17:00, T7 sáng"; bước không có trong bảng "Giữ số ngày, đổi ra giờ làm việc" (24h → 8h, 48h → 16h, 72h → 24h).
- Đã làm:
  - Đồng hồ SLA chung (`lib/sla.ts` + bản sao FE `lib/format.ts`) = **giờ làm việc**: chỉ đếm trong khung giờ cài đặt; `hoursSince`, `slaCutoffVn`, `gioSlaBetween`,
    `congGioSla`. Khung giờ nạp từ cấu hình bước (middleware `/api/*` + đầu cron).
  - Mốc mới (giờ LV): Kho tiếp nhận 56 (cảnh báo ở 40 = hết ngày thứ 5), Kho gửi trả 8, Kho đánh giá khiếu nại 8, Admin tiếp nhận nội bộ / xác nhận SL / phân loại /
    lập phiếu trả (chờ gộp + nháp) 4, Kế toán duyệt 8; KTV đóng thùng 8, từ chối thùng 8, KTV bổ sung 8, NV sửa 16, Admin xác nhận hoàn tất 8, KTV nhận hàng 24;
    chuyển Giám sát 8. Cảnh báo "sắp hết hạn" = 2 giờ cuối (cài riêng từng bước).
  - Cấu hình cũ lưu trước v1.200 (giờ liên tục) bị bỏ qua — dùng mặc định mới (`phien: 2`).
  - Cài đặt › "SLA từng bước (giờ làm việc)": thêm cột Cảnh báo + khung giờ làm việc từng thứ (nút ↺ Khung mặc định).
  - Badge SLA: xanh trong hạn · **vàng = 2 giờ cuối** · đỏ = quá SLA (trước: vàng = quá SLA, đỏ = quá 3×). "Tồn x ngày" = ngày làm việc (8h).
  - Cảnh báo đơn tồn: giai đoạn trùng bước dùng SLA bước (quá hạn > SLA, nguy hiểm > 3×SLA) + đếm "sắp hạn"; giai đoạn khác 8h / 24h LV.
  - Lọc cố định "quá hạn / nguy hiểm / tồn 1–2–3 ngày" đổi sang 8 / 16 / 24h LV.
  - Báo cáo BO: tháng từ 12/2026 tính giờ LV + mỗi việc so SLA riêng của bước (hiện "SLA ≤ 4h LV" cạnh tên việc); tháng trước giữ luật cũ.
- Kiểm thử: typecheck BE + FE, build; chạy thử thuật toán (T6 8–17h = 8h, nghỉ trưa không tính, T6 16h → T2 9h = 6h, đêm = 0, hạn 4h từ T6 15h = T7 10h,
  mốc cắt SQL khớp `hoursSince` với 1/4/8/16/56h). Chưa xem trên dữ liệu thật / trình duyệt.
- Còn mở: ~~BC KPIs tháng vẫn luật cũ~~ → đã đổi ở v1.201.
  Cảnh báo thùng trả xác (16h / 32h, v1.175) giữ đồng hồ cũ "bỏ CN + chiều T7".

## 03/12/2026 — v1.199: Phiếu trả — nhắc đơn cùng KTV còn sót ngoài phiếu

- Yêu cầu (nguyên văn, chuyển lời NV): "a ơi cái ca bơm mã này SC2611120669 e đã lên đơn misa chung với đơn này TR-001153 rồi nhưng quên không add ca này vô phiếu, nên nó vẫn ở phần chờ lên đơn, a xem thêm ca này vô đơn TR-001153 trên app giúp em được không" => "có giải pháp gì nếu sau này lại bị không bạn?" · "Đồng ý, làm luôn" (Lớp A + B).
- Tra dữ liệu thật (chỉ đọc): TR-001153 đã ở trạng thái Đã gửi (18 đơn vị); ca SC2611120669 = đơn vị DH-009202-1, cùng KTV, cùng loại Đổi trả, vẫn chờ tạo phiếu trả.
  Phiếu đã gửi nên app không thêm được — gắn tay vào TR-001153 là việc ghi D1 thật, **mở** (chờ chủ hệ thống quyết).
- Đã làm: BE `GET /phieu-tra/san-sang` trả thêm `phieu_mo` (phiếu mở cùng KTV + loại đối trừ); `GET /phieu-tra/:id/con-sot` (Admin BH / KT / Kho) liệt kê đơn còn sót.
  FE: nút "＋ Thêm vào TR-…" ở dòng nhóm KTV màn Đơn chờ tạo phiếu (phiếu KT đã duyệt → nhãn "⚠ đã duyệt KT"); cảnh báo vàng trong chi tiết phiếu trả
  (Admin BH có nút thêm); bấm "Gửi duyệt kế toán" mà còn đơn sót → hỏi Thêm N đơn rồi gửi / Bỏ qua / Huỷ. Khách lẻ, đối tác không nhắc.
- Kiểm thử: typecheck BE + FE, build; chạy local (dev-login): `san-sang` trả `phieu_mo` đúng; nút "Thêm vào TR-000102" hiện ở nhóm KTV; chi tiết TR-000102 hiện cảnh báo
  4 đơn; Gửi duyệt hiện hộp hỏi; bấm "Thêm 4 đơn vào phiếu" → phiếu 5 đơn vị, nhật ký ghi, cảnh báo tắt; console không lỗi.
- Xử lý dữ liệu (chủ hệ thống chốt nguyên văn: "Gắn vào TR-001153"): đã gắn DH-009202-1 (SC2611120669) vào TR-001153 trên D1 thật (có điều kiện chặn: chỉ khi
  đơn chưa thuộc phiếu nào + còn chờ tạo phiếu), ghi 2 dòng nhật ký "Bổ sung đơn quên" (phiếu + đơn vị). Kiểm lại: TR-001153 có 19 đơn vị (trước 18).

## 03/12/2026 — v1.196: Đơn bảo hành — cột "Lý do huỷ / từ chối" trên bảng

- Yêu cầu (nguyên văn, trả lời câu hỏi "Có cần thêm cột … vào bảng trên màn hình của tab Đơn huỷ / từ chối không?"): "Có, thêm cột"
- Đã làm: tab Đơn huỷ / từ chối + Đơn xong trong ngày thêm cột "Lý do huỷ / từ chối" (lý do + ghi chú huỷ) ở chế độ Danh sách và nhóm Theo KTV /
  Theo linh kiện (`GroupedDonView` thêm cột tuỳ chọn `lyDo`, có cả thẻ điện thoại); lọc chọn nhiều + sắp xếp phía server (`?ly_do=`, `sort=lydo`).
  Lý do thùng là chữ tự do có thể chứa dấu phẩy → server khớp thêm cả chuỗi nguyên vẹn.
- Kiểm thử: typecheck + build; chạy local (dev-login): API lọc 1 lý do / nhiều lý do / "Không có lý do" / danh sách giá trị lọc đúng; xem tab ở chế độ
  Danh sách và Theo linh kiện thấy cột + ô lọc checkbox.

## 03/12/2026 — v1.195: Đơn bảo hành — file Excel thêm lý do huỷ / từ chối

- Yêu cầu (nguyên văn, kèm ảnh tab "Đơn huỷ / từ chối"): "tải dữ liệu về thiếu lý do hủy/ lý do từ chối"
- Nguyên nhân: truy vấn danh sách (`allRowsSql`, `routes/traCuu.ts`) không lấy cột lý do nên file Excel không có.
- Đã làm: BE trả thêm `ly_do_huy` (đơn vị: `ly_do_tu_choi`; đơn cha thùng huỷ / bị từ chối: `phieu_gui_bh.tu_choi_ly_do`) + `ghi_chu_huy`;
  file Excel thêm 2 cột "Lý do huỷ / từ chối", "Ghi chú huỷ" sau cột Hướng xử lý (áp dụng mọi tab của màn Đơn bảo hành).
- Kiểm thử: typecheck BE + FE.

## 03/12/2026 — v1.198: BC KPIs tháng — Admin BH chấm theo từng việc (như Báo cáo BO), cột mốc SLA, bỏ menu "BC KPIs" cũ

- Yêu cầu (nguyên văn): "Cách A" (chọn cách chấm KPI Admin BH theo từng bước như Báo cáo BO) · "báo cáo thêm cột mốc sla đang so sánh" · "menu kpis và kpis tháng giống nhau, bỏ kpis"
- Đã làm:
  - KPI Admin BH trong BC KPIs tháng dùng ĐÚNG hàm của Báo cáo BO (`tinhCaBo`, tách ra từ `tinhBaoCaoBo`): mỗi việc Admin (nhận thùng nội bộ, xác nhận SL, phân loại,
    xác nhận hoàn tất, duyệt đề xuất LK, lập phiếu trả gửi KT) làm xong trong [01 tháng, mốc chốt) ≤ 24h SLA = Đạt. Bản chốt mới lưu thêm `admin_ca`, phiên bản cách tính = 2;
    bản chốt cũ (phiên bản 1) vẫn xem được, màn + Excel nhắc bấm "↻ Tính lại".
  - Mốc SLA: hàm `hanSla` (bắt đầu + 24 giờ, bỏ trọn Chủ nhật). Excel sheet Tốc độ Admin BH viết lại: A miền × người (cột "Mốc SLA đang so"), B theo từng việc
    ("Tính từ → đến"), C người × việc (% đạt), D chi tiết từng việc (bắt đầu tính, hoàn thành, hạn SLA, giờ SLA, kết quả, vượt mốc, có lọc). Data chi tiết: bỏ 2 cột Admin
    khoảng gộp, thêm "NV: bắt đầu tính", "NV: hạn SLA (mốc so)", "Kho: hạn SLA (mốc so)". Màn: bảng Admin miền × người + bảng theo việc, cột Mốc SLA ở mọi bảng KPI.
  - Bỏ menu "🎯 BC KPIs" (màn `BaoCaoKpi.tsx` xoá); link cũ `#/bao-cao-kpi` mở BC KPIs tháng. API `/api/bao-cao-kpi` cũ còn giữ (không còn màn gọi).
- Kiểm thử: typecheck + build; local tháng 10: KPI tháng Admin 29/33 = 87,9% khớp Báo cáo BO 29/33 = 87,9%, từng người khớp; hạn SLA đúng luật bỏ Chủ nhật
  (bắt đầu thứ 7 06:22 → hạn thứ 2 06:22; bắt đầu Chủ nhật → hạn 00:00 thứ 3); mở Excel bằng Excel 16 thật, chụp sheet Admin; link cũ mở đúng màn mới, menu chỉ còn "KPIs tháng".
- Lưu ý: bản chốt tháng 11 trên app thật tạo bằng cách tính cũ → cần bấm "↻ Tính lại" một lần.

## 03/12/2026 — v1.197: BC KPIs tháng — mở màn hiện sẵn bản chốt + bảng KPI trên màn; giải thích lệch SLA Admin

- Yêu cầu (nguyên văn): "1. báo cáo kpis này đã tính rồi sao không hiện sẵn mà mỗi lần lại phải ấn chạy lại là sao? 2. Theo như báo cáo thì tỷ lệ SLA của các admin đều đạt trên 90% sang file kpis lại thấp như vậy"
- (1) Nguyên nhân: màn luôn mở ở tháng hiện tại (chưa có bản chốt) nên trông như phải tính lại; bảng theo người chỉ có trong Excel.
  Đã làm: mở màn tự chọn tháng có bản chốt mới nhất (nếu tháng hiện tại chưa có); hiện sẵn 3 bảng Admin BH (miền × người), NV sửa chữa, Kho (miền × người gửi)
  ngay trên màn từ bản chốt — không tính lại. Menu "BC KPIs" cũ (v1.158) vẫn tính mỗi lần bấm "Tải số liệu" theo yêu cầu cũ.
- (2) Nguyên nhân (đọc code, chưa đối chiếu số thật): "Báo cáo BO" chấm SLA Admin theo TỪNG BƯỚC riêng (nhận thùng nội bộ, xác nhận SL, phân loại, hoàn tất —
  mỗi bước ≤ 24h tính từ lúc vào bước đó, theo tháng làm xong), còn KPI tháng (giống BC KPIs v1.158) chấm 1 khoảng GỘP từ MIN(Kho nhận + 2h, Admin nhận thùng)
  tới lúc linh kiện rời tay Admin (gồm cả nhận + xác nhận SL + phân loại) và tính trên tập linh kiện Kho xuất trong tháng + tồn (có ca Admin xử lý từ tháng trước).
  Gộp nhiều bước vào 1 ngưỡng 24h nên tỷ lệ thấp hơn. Người dùng chọn "Cách A" — đã làm ở v1.198.
- Kiểm thử: typecheck + build; local: xoá bản chốt tháng 12 ở D1 local → mở màn tự chọn tháng 10, hiện bảng Admin / NV / Kho không cần bấm.

## 03/12/2026 — v1.194: BC KPIs tháng — làm đẹp file Excel

- Yêu cầu (nguyên văn): "thiếu tô màu và làm đẹp báo cáo"
- Kiểm tra: mở file v1.193 bằng Excel thật trên máy — màu nền, viền, định dạng % vẫn có; có thể người dùng xem bằng trình xem không hỗ trợ đủ hoặc thấy chưa đủ đẹp
  (đã hỏi — người dùng trả lời: "Excel máy tính").
- Đã làm: Tổng quan thêm 7 ô KPI lớn đầu trang (3 ô tỷ lệ Admin / NV / Kho tô xanh-cam-đỏ theo mức đạt, 4 ô Kho xuất / Tồn / Tồn >7 ngày / >30 ngày);
  thanh dữ liệu (data bar) trong ô cột Tổng tồn, SL xử lý Admin, Tổng xét NV; ẩn lưới ô mọi sheet; Data chi tiết: sọc dòng đậm hơn, tô màu cột Giai đoạn / Bộ phận
  theo bộ phận, mã linh kiện in đậm, nới cột Miền / Mã yêu cầu, dòng tiêu đề cao hơn; trang in ngang, vừa 1 trang ngang, lặp dòng tiêu đề.
  Bộ ghi `lib/xlsxStyled.ts` thêm `gridlines`, `dataBars`, `print`.
- Kiểm thử: typecheck + build; dựng file từ bản chốt local, mở bằng Excel 16 thật và chụp từng sheet (ô KPI, thanh dữ liệu, màu cột KPI hiện đúng).

## 03/12/2026 — v1.193: BC KPIs tháng — mốc chốt tháng đang chạy = đúng lúc bấm

- Yêu cầu (nguyên văn, trả lời câu hỏi mở ở v1.192 "00:00 đầu ngày tải hay tới lúc bấm?"): "Tính tới lúc bấm"
- Đã làm: tháng đang chạy → mốc chốt = đúng lúc bấm tải lần đầu / bấm Tính lại (BE `mocChotCua`); tháng đã qua giữ 24:00 ngày cuối tháng.
  Màn + Excel ghi "số liệu tính đến HH:mm dd/mm/yyyy (lúc bấm tải)"; nhắc "bản chốt đã cũ" với tháng đang chạy khi bản lưu từ ngày trước. Câu hỏi mở v1.192 đã đóng.
- Kiểm thử: typecheck + build; local: Tính lại tháng 12 → mốc = giờ bấm (15:43:25), tháng 10 vẫn 00:00 01/11; màn hiện đúng nhãn.

## 03/12/2026 — v1.192: Menu "BC KPIs tháng" — báo cáo KPIs tính sẵn theo tháng, lưu bản chốt, Excel 5 sheet

- Yêu cầu (nguyên văn): "tạo 1 menu bc kpis tháng tải về báo cáo KPis tính toán sẵn chia theo tháng. thời gian chốt sẽ là tính đến 00:00 đêm ngày hôm đó nếu tải trong tháng, còn không sẽ tính đến 24h ngày cuối tháng nếu tải tháng cũ. data sẽ tính khi có người tải về sau đó không tự tính lại, chỉ tính lại khi có người ấn tính lại) + có hiện thị thời gian báo cáo được tạo. (data gồm ca kho xuất trong tháng báo cáo + đơn tồn tính theo thời điểm tạo hoặc tháng báo cáo đó - ví dụ 1/12 kho xuất thì 30/11 vẫn tính tồn cho tháng 11) File có 5 sheet: 1. các sheet KPIs dữ liệu tính toán theo mẫu file đã gửi tham khảo. các chỉ số cần, mẫu thì có thể thay đổi cho phù hợp hoặc dễ hiện thị 2. "Data chi tiết" sẽ lấy danh sách trong tháng theo các cột có sẵn kèm + các cột dùng để tính toán KPIs, tốc độ... 3. Hướng dẫn, mô tả chi tiết các cột dữ liệu, cách tính kpis 4. Thêm tính năng tô màu, tạo viền để làm đẹp báo cáo" (kèm file mẫu "Báo cáo bh 2610.xlsx": Tốc độ Admin BH · Tốc độ NV Sửa chữa · Tốc độ kho · Chi tiết · Hướng dẫn)
- Hiểu "00:00 đêm ngày hôm đó" = 00:00 đầu ngày tải — đã được trả lời ở v1.193: "Tính tới lúc bấm" (đã sửa).
- Đã làm: menu mới `#/bao-cao-kpi-thang` (Admin hệ thống / Admin BH / View; menu "BC KPIs" cũ giữ nguyên). Bấm "⬇ Tải báo cáo Excel": tháng chưa có bản chốt
  → server tính + lưu (bảng mới `bao_cao_kpi_thang` + `_phan`, migration 0048, JSON nén gzip) rồi tải file; đã có → dùng đúng bản đã lưu, không tính lại.
  "↻ Tính lại" (hỏi xác nhận) ghi đè theo mốc chốt mới. Màn hiện mốc chốt, giờ tạo, người tạo, số dòng, nhắc khi có thể chốt mới hơn; 3 thẻ KPI, 4 thẻ khối lượng,
  bảng tồn bộ phận × số ngày, danh sách các tháng đã chốt.
- Dữ liệu: linh kiện Kho xuất (lần gửi đầu của phiếu trả) trong tháng + linh kiện tồn tại mốc chốt (dựng lại trạng thái từ nhật ký). KPI Admin / NV / Kho cùng luật BC KPIs v1.158.
- Excel (bộ ghi mới `lib/xlsxStyled.ts`: màu nền / chữ, viền, định dạng % / ngày, đóng băng tiêu đề, lọc tự động, màu tab, nén): Tổng quan KPIs · Tốc độ Admin BH · Tốc độ NV & Kho ·
  Data chi tiết (49 cột, nhóm cột tô màu) · Hướng dẫn (mốc chốt, phạm vi, cách tính, màu, mô tả từng cột).
- Kiểm thử: typecheck BE + FE, build; D1 local: tính tháng 10 / 11 / 12, tháng tương lai bị chặn, lưu → đọc lại khớp số dòng; tải lần 2 trả đúng bản cũ, "Tính lại" tạo bản mới;
  mở file Excel bằng openpyxl (5 sheet, đóng băng, lọc, % + màu + viền, ngày Excel thật); xem màn trên máy tính và 390px. Chưa chạy trên dữ liệu thật (cần đo thời gian tính tháng 11).

## 03/12/2026 — v1.191: Báo cáo nhanh xác tồn chưa xử lý theo mốc tuổi × miền

- Yêu cầu (nguyên văn): "1. Mục trả xác: thêm báo cáo nhanh số lượng xác tồn chưa xử lý (trả xác hoặc tiêu hủy thành công...) dưới 1 tháng,  trên 1 tháng, trên 2 tháng, lâu hơn 3 tháng, có thể ấn vào để xem ds chi tiết. phân theo miền và tổng"
- Hiểu "chưa xử lý" theo luật đã chốt (v1.174): xác **chưa trả** = chờ gom + trong thùng nháp + chờ KT duyệt; đã trả (KT duyệt) hoặc có kết quả ngoài thùng
  (tiêu huỷ, thất lạc, không có xác, trả ngoài, lưu kho) = đã xử lý. Tuổi = ngày lịch từ ngày phát sinh xác (không đổi).
- Đã làm (tab "📊 Kiểm soát xác"): mốc cũ "1 – 3 tháng" tách thành "1 – 2 tháng" (30 – < 60 ngày) và "2 – 3 tháng" (60 – 90); thẻ số thành 5 ô (Tổng + 4 mốc);
  thêm bảng Miền Bắc / Miền Nam / Chưa khai báo miền + dòng Tổng × 4 mốc + cột Tổng chưa xử lý; bấm ô → "Tất cả xác" lọc sẵn (tình trạng chưa trả + mốc + miền),
  tải Excel ở đó. Cột "Mốc tồn" trong Excel theo 4 mốc. Link / bộ lọc cũ `moc=1_3t` tự đổi thành 2 mốc mới.
- Kiểm thử: typecheck BE + FE, build. Chưa xem bằng tài khoản thật.

## 02/12/2026 — v1.190: Nhắc thùng trả xác chưa có mã EO — trên tab + popup khi vào app

- Yêu cầu (nguyên văn, sau đề xuất nhắc riêng mã EO ở v1.189): "thêm vào tab + nhắc nhở popup khi vào app"
- Đã làm: đếm "thùng nháp đã có xác mà chưa có mã EO" phía server (`admin_thung_xac_chua_eo`, theo miền / đối tác được gán). Tab Thùng nháp thêm pill đỏ
  "⚠ n chưa EO" cạnh số thùng nháp (TabDef `warnKeys` / `warnLabel` — dùng lại được cho tab khác); Trang chủ thêm mục đỏ "Thùng trả xác chưa có mã EO";
  số trên menu Trả xác cộng thêm số này. Popup `NhacMaEo` hiện 1 lần mỗi phiên mở app cho Admin BH / vai trò Trả xác khi còn thùng chưa EO: danh sách
  thùng (cũ nhất trước, số xác, đối tác, miền, tạo mấy ngày trước), nút "Nhập mã EO" mở thẳng chi tiết thùng; đóng thùng thì danh sách tự tải lại.
  `GET /tra-xac/thung` nhận thêm `chua_eo=1`.
- Kiểm thử: typecheck BE + FE, build. Chưa xem popup bằng tài khoản Admin BH thật (app cần đăng nhập Google).
- Mở: thông báo đẩy / việc eOffice cho thùng chưa EO — chưa làm.

## 02/12/2026 — v1.189: Số tồn trên tab màn Trả xác + giải thích vì sao Admin BH chưa nhập mã EO

- Yêu cầu (nguyên văn, kèm ảnh tab "📦 Thùng nháp": TX-000002, Nháp, 354 xác, KAROFI, Mã EO "Chưa có", MB, cập nhật 11:28 28/11/2026):
  "tại sao tôi thấy admin bh không nhập mã misa? họ không thấy cảnh báo nhắc nhở à? => điền thêm số lượng còn tồn vào tab cho tôi"
- Trả lời (đọc mã): cột trên màn là **Mã EO** (thùng trả xác không có trường mã MISA). Mã EO không bắt buộc lúc tạo thùng / import BBBG, chỉ bắt buộc khi bấm
  "Gửi Kế toán". Nhắc Admin BH trước đây chỉ có: Trang chủ "📦 Thùng trả xác nháp" (xếp theo số, dễ chìm sau "Xác chờ gom" hàng nghìn; mobile chỉ 4 mục đầu)
  và Cảnh báo tồn "Thùng trả xác nháp chưa gửi Kế toán" (từ v1.177 — 30/11, > 16h giờ LV). Tab "Thùng nháp" chỉ đếm thùng KT trả lại → TX-000002 không
  hiện số; menu Trả xác không đếm thùng nháp; không có thông báo đẩy / việc eOffice; không có nhắc riêng "chưa có mã EO". Không tra được D1 thật trong phiên này.
- Đã làm: tab Thùng nháp đếm mọi thùng nháp (`admin_thung_xac_nhap`, đã có sẵn phía server); tab Chờ KT duyệt hiện số cho cả Admin BH / Trả xác
  (khoá mới `admin_thung_xac_cho_kt`, cùng phạm vi miền / đối tác; không lên Trang chủ / menu / thông báo). Kế toán giữ `ketoan_thung_xac`.
- Kiểm thử: typecheck BE + FE, build. Chưa xem bằng tài khoản Admin BH thật.
- Mở (chờ người dùng chọn): nhắc riêng thùng nháp chưa có mã EO (nhãn trên Trang chủ / menu / thông báo đẩy / eOffice).

## 02/12/2026 — v1.188: Thẻ đơn KTV — bấm đơn mở chi tiết đơn, bấm mã thùng mới mở thùng

- Yêu cầu (nguyên văn): "khi click vào 1 đơn thì mở UI của đơn đó (mục đơn của tôi). khi click vào thùng thì mới mở thùng"
- Trước: bấm thẻ đơn mở thùng chứa đơn (hoặc phiếu trả nếu đang trả về).
- Đã làm (`KtvCards.tsx`, `DonCuaToi.tsx`, `KtvHome.tsx`): bấm thẻ → `UnitDetailModal` của đơn (đơn vị cần bổ sung ưu tiên; backend đã cho KTV chủ thùng xem, chỉ xem);
  đơn chưa tách đơn vị → mở thùng như cũ (chưa có UI chi tiết đơn). Mã thùng trên thẻ thành nút "📦 BH-…" mở thùng. Dải "📬 … đang trả về" thành nút riêng mở
  phiếu trả (nhiều phiếu → chọn), hiện cả khi đơn đang trả về 1 lần (trước đó cả thẻ làm việc này). Áp cả thẻ đơn ở Trang chủ KTV.
- Kiểm thử: typecheck BE + FE, build. Chưa bấm thử bằng tài khoản KTV thật.

: "Đơn của tôi" (KTV) — ô tìm tìm trên mọi đơn

- Yêu cầu (nguyên văn): "vai trò KTV, chức năng tìm tổng đơn trước có, giờ đi đâu rồi?" → sau giải thích + đề xuất: "Làm luôn"
- Nguyên nhân: tới v1.047 KTV có màn "Tra cứu tiến độ đơn của tôi" tìm trên mọi đơn. Từ v1.048 thay bằng "Đơn của tôi" chia 3 tab, ô tìm chỉ tìm
  trong tab đang mở → tìm đơn đã xong khi đang ở tab "Đang xử lý" báo "Không có đơn nào khớp".
- Đã làm: có từ khoá → backend bỏ lọc nhóm + bước, trả mọi đơn khớp (`tim_moi_nhom`), đếm số đơn khớp theo từng nhóm; FE không tô tab nào, hiện
  dòng "🔎 Đang tìm trên mọi đơn … x đơn khớp", ẩn chip bước; bấm 1 tab = xoá ô tìm và mở nhóm đó. Thẻ đơn vẫn có nhãn trạng thái để biết đơn ở nhóm nào.
- Kiểm thử: typecheck BE + FE, build. Chưa thử bằng tài khoản KTV thật trên production.

## 01/12/2026 — v1.186: Nhãn trạng thái đơn trong chi tiết thùng có màu theo trạng thái

- Yêu cầu (nguyên văn, kèm ảnh chi tiết thùng BH-001262 — các nhãn "1 Đang trả về bạn" và "1 Không bảo hành (đã huỷ)" cùng màu xám): "các trạng thái đơn khác nhau cho màu khác nhau"
- Nguyên nhân: nhãn trạng thái từng đơn ở khối "Đơn trong thùng" bị gán cứng màu xám (`tone="gray"`), dù mỗi trạng thái đã có màu riêng.
- Đã làm: nhãn lấy màu theo trạng thái — KTV dùng màu nhãn kiểu KTV (`lib/ktvStage.ts`: chưa gửi xám · trên xe / kho nhận xanh dương · đang xử lý vàng ·
  chuẩn bị trả tím · đang trả cam · đã nhận xanh lá · bổ sung / khiếu nại / thất lạc đỏ), BO dùng màu giai đoạn (`GIAI_DOAN`); thêm chấm tròn đầu nhãn.
  "Không bảo hành (đã huỷ)" đổi xám → **đỏ** cho nổi bật. Nhãn của BO ghi theo giai đoạn thực tế (đã vào phiếu trả thì theo trạng thái phiếu trả), giống nhóm "Trạng thái LK".
- Kiểm thử: typecheck BE + FE.

## 30/11/2026 — v1.185: Kết quả đổi khoá VAPID trên production

- Thứ tự đã chạy: khoá bí mật mới vào kho etx87-khoa (`dat-khoa --chi-kho`) → commit + đẩy origin/etx87 → deploy (khoá công khai mới) → cài
  `VAPID_SERVER_PRIVATE_KEY` đọc thẳng từ kho → xoá 7 dòng đăng ký thông báo cũ trong D1 (id ≤ id lớn nhất trước deploy).
- Kiểm thử: khoá bí mật trong kho ký thử 1 thông báo bằng đúng thư viện app dùng → chữ ký JWT hợp lệ với khoá công khai mới; trang chủ 200 và
  bundle đang chạy có đoạn tự kiểm khoá. Chưa thử nhận thông báo thật trên máy người dùng — xác nhận khi người dùng mở app và tự đăng ký lại.

## 30/11/2026 — v1.185: Đổi khoá thông báo đẩy (VAPID) + app tự kiểm khoá, báo người dùng bật lại

- Yêu cầu (nguyên văn): "Làm, đổi cả 4 app" + "sửa code để các app liên quan tự kiểm tra lại 1 mã sai để báo lại người dùng bật cấp quyền lại"
- Lý do: khoá bí mật VAPID đang chạy trên Cloudflare không có bản gốc trong kho khoá etx87-khoa (Trợ lý Mây báo 30/11), Cloudflare không cho đọc lại →
  sinh cặp khoá mới: bản gốc vào kho trước (`dat-khoa`), rồi mới cài lên Cloudflare. Khoá công khai mới ghi trong `wrangler.jsonc`.
- Đã làm: `frontend/src/hooks/usePushNotifications.ts` mỗi lần mở app tự KIỂM KHOÁ: đăng ký trên máy gắn khoá công khai khác khoá server
  (`/api/thong-bao/push/vapid-public-key`) → tự huỷ đăng ký cũ + đăng ký lại bằng khoá mới (đã có quyền thì không hỏi lại). Không tự sửa được (quyền bị thu hồi /
  bị chặn, đăng ký lỗi) → `components/BatLaiThongBao.tsx`: thẻ đáy màn hình "Thông báo trên máy này đã ngừng" + nút "Bật lại thông báo" / "Để sau"
  (ẩn trong phiên; mở app lần sau vẫn nhắc tới khi bật lại hoặc tự tắt). Bấm bật khi máy còn đăng ký khoá cũ → huỷ trước rồi đăng ký mới (trước đây
  trình duyệt từ chối hoặc dùng lại đăng ký cũ). Nhiều chỗ dùng hook chỉ kiểm 1 lần / trang và đồng bộ trạng thái cho nhau.
- Dọn dữ liệu: sau deploy xoá các dòng đăng ký thông báo tạo trước lần đổi khoá trong D1 (đã vô hiệu, gửi tới đều bị từ chối).
- Kiểm thử: build + typecheck frontend qua; khoá bí mật đọc lại từ kho suy ra đúng khoá công khai mới. Kết quả sau deploy ghi ở mục kế tiếp.
- Ảnh hưởng người dùng: ai mở app sau khi đổi sẽ tự đăng ký lại; người chưa mở app sẽ không nhận thông báo đẩy cho tới lần mở kế tiếp.

## 30/11/2026 — v1.184: Câu dẫn khối lịch sử thiếu hàng khớp tên nút mới

- Khối "📦 Thiếu hàng" (lịch sử ticket cũ, bước NV sửa) ghi đúng nút đang có: Admin BH "+ Báo thiếu LK hộ NV", NV "+ Đề xuất linh kiện". Phát hiện khi chụp ảnh hướng dẫn.

## 30/11/2026 — v1.183: Đổi tên nút / tiêu đề cho Admin BH theo chữ "thiếu linh kiện" + hướng dẫn HTML

- Yêu cầu (nguyên văn): "đổi tên tiêu đề và nút cho admin bh, vì họ chỉ hiểu là thiếu hàng mới tạo. => sau đó tạo hướng dẫn chi tiết html kèm ảnh minh họa"
- Đã làm (chỉ đổi chữ, không đổi luồng):
  - Đơn không ở bước NV sửa: khối "📦 Thiếu linh kiện — đặt hàng", nút **"+ Báo thiếu linh kiện"**, form "Báo thiếu linh kiện — DH-…", nút gửi "Gửi báo thiếu".
  - Đơn ở bước NV sửa: nút của Admin BH (tạo hộ NV) đổi "+ Đề xuất hộ NV" → **"+ Báo thiếu LK hộ NV"**. NV sửa chữa vẫn thấy "+ Đề xuất linh kiện".
  - Hướng dẫn HTML 5W1H có ảnh chụp app thật: `du an sua chua bao hanh/Huong-dan-Bao-thieu-linh-kien_30-11-2026.html`.
- Kiểm thử: typecheck BE + FE.

## 30/11/2026 — v1.182: Đổi tên khối đặt bù để không trùng khối đề xuất cấp LK cho NV

- Phát hiện khi kiểm tra v1.181 trên production (DH-002497-1, Sửa chữa, đã sửa xong, chờ gộp phiếu trả): chi tiết đơn có 2 khối cùng tên "🔩 Đề xuất linh kiện"
  (lịch sử cấp LK cho NV + khối đặt bù mới). Đổi tên khối đặt bù thành "🔩 Đề xuất linh kiện — đặt bù kho".
- Kiểm thử v1.181 trên production (tài khoản Admin hệ thống): nút "+ Đề xuất linh kiện" hiện ở đơn trên, form "Đề xuất linh kiện (đặt bù kho)" mở đúng — đóng, không gửi.

## 30/11/2026 — v1.181: Gộp nút "+ Đề xuất linh kiện" cho Admin BH ở mọi bước (thay báo thiếu)

- Yêu cầu (nguyên văn): (1) "với đơn không gửi sửa chữa thì sẽ hiện chức năng đề xuất linh kiện thay cho báo thiếu linh kiện => khi báo như vậy sẽ đi theo luồng thiếu lk bình thường cho đến khi lk bên linh kiện app được kế toán duyệt" (2) "nhưng admin bh đang báo không thấy hiện nút đặt lk đề xuất (với trường hợp này) nên mở nút báo thiếu lk hay gộp chung vào mục tạo lk đề xuất cho admin BH"
- Đã hỏi + chốt: (1) Giữ cách v1.179 — đơn không qua NV sửa chỉ đặt bù về kho (kiểm tồn, thiếu thì ticket chờ hàng), KHÔNG tạo đơn xuất bên app Đặt LK
  (linh kiện vẫn xuất qua phiếu trả). (2) Không mở lại nút báo thiếu — gộp vào nút "+ Đề xuất linh kiện".
- Nguyên nhân Admin BH không thấy nút: v1.179 chỉ hiện khi đơn vị đã chốt hướng **Đổi mới** và đang **chờ gộp phiếu trả**; đơn ở bước khác (chờ phân loại,
  cần xem lại, chờ KTV bổ sung, chờ Admin xác nhận) hoặc hướng khác (trả lại KTV, xác nhận trừ nợ, dịch vụ tính phí) không có nút nào.
- Đã làm: `loiDatBuDoiTra` mở rộng — mọi đơn vị chưa kết thúc, không ở bước NV sửa, hướng khác Từ chối / Chuyển kho, phiếu trả chưa có hoặc nháp / chờ KT duyệt.
  Bước NV sửa trả `DANG_SUA_CHUA` (dùng khối đề xuất cấp LK cho NV như cũ). Chi tiết đơn vị: khối "🔩 Đề xuất linh kiện" hiện ở mọi bước không phải NV sửa
  (Admin BH luôn thấy nút khi còn đề xuất được). Đơn sau đó chuyển sang NV sửa → yêu cầu đang chờ hàng tự thành đơn cấp LK cho NV (`lib/thbSangDat.ts`, v1.176).
- Kiểm thử: typecheck BE + FE.

## 30/11/2026 — v1.180: Thẻ thông tin case hiện thêm "KTV triển khai"

- Yêu cầu: kiểm lỗi giống app Đặt LK v1.582 (ca SC2611260496 của KTV triển khai dienmaykp.mn bị báo "không phải ca của bạn") bên app đổi trả khi KTV tạo đơn; người dùng chọn "Có, thêm luôn" phần hiển thị.
- Kết quả kiểm: app này KHÔNG có lỗi — mọi chỗ so khớp (tra case, thêm đơn, cron xác minh, phiếu trả) đã khớp Trạm HOẶC KTV triển khai từ v1.076.
- Đã làm (chỉ hiển thị): thẻ "✔ Tìm thấy case" khi thêm đơn + khối bằng chứng case trong chi tiết đơn hiện thêm dòng "KTV triển khai" khi khác Trạm;
  câu cảnh báo "Sai mã sự vụ" ghi cả Trạm lẫn KTV triển khai.
- Kiểm thử: typecheck backend + frontend 0 lỗi. Chưa chụp trên production.

## 30/11/2026 — v1.179 (app Đặt LK v1.581): Đề xuất linh kiện cho đơn đổi trả (Đổi mới) — đặt bù khi kho thiếu

- Yêu cầu (nguyên văn, kèm ảnh chi tiết thùng BH-001303 — đơn KAROFI, Đổi mới, Đổi trả, khối Thiếu hàng (0)): "linh kiện đổi trả, không gửi nv sửa chữa cũng hiện đề xuất linh kiện để đặt hàng (nếu thiếu)".
- Đã hỏi + chốt: (1) "Chỉ đặt bù khi thiếu" — app Đặt LK kiểm tồn; đủ → không đặt; thiếu → yêu cầu chờ hàng cho Kho / Mua hàng mua về kho, KHÔNG xuất kho
  (linh kiện vẫn xuất qua phiếu trả, không trừ 2 lần). (2) Hiện "Từ khi chốt Đổi mới tới lúc KT duyệt phiếu trả".
- Đã làm:
  - BE: `POST /api/thieu-hang/doi-tra/:unitId` (Admin BH / qtri) — điều kiện `loiDatBuDoiTra` (hướng `doi_moi`, `san_sang_gom_phieu_tra`, phiếu trả chưa có
    hoặc `nhap` / `cho_ke_toan_duyet`); mỗi mã 1 dòng `thieu_hang_bh` nguồn `doi_tra`, trùng mã đang mở thì bỏ qua; gửi ngay sang app Đặt LK kèm `kiem_ton`.
    Kho còn đủ → xoá dòng chờ + nhật ký "kho công ty còn đủ"; thiếu → ticket THB chờ hàng như cũ. `guiThieuHangCho` chạy lại (cron 15 phút) nhưng CHỈ dòng nguồn `doi_tra`.
  - App Đặt LK v1.581: `POST /suachua-partner/thieu-hang-bh` nhận `kiem_ton` → tồn khả dụng kho công ty của miền (tồn gốc − SL đơn còn hiệu lực các khu vực cùng miền;
    LK "không kiểm tồn" = đủ; miền không rõ = không kiểm) ≥ SL → trả `du_hang`, không mở ticket.
  - FE: chi tiết đơn vị Đổi mới có khối **"🔩 Đề xuất linh kiện — đổi trả"** (thay khối Thiếu hàng) + nút "+ Đề xuất linh kiện" (dùng lại form đề xuất, lời dẫn riêng);
    toast báo mã nào kho đủ / mã nào đã đặt bù (mã ticket).
- Kiểm thử: typecheck BE + FE suachua, `tsc` backend app Đặt LK, `npm run build` qua. Chưa thử trên dữ liệu thật.
- Còn mở: đơn Đổi mới có hàng về (ticket "Hàng đã về") chưa có cảnh báo riêng — Admin BH thấy ở tab 📦 Thiếu hàng (nhóm "Cần xem").

## 30/11/2026 — v1.179: case-timeline gợi ý đơn chưa xong cùng mã LK của KTV (DVBH giải trình thiếu LK)

- Yêu cầu (chủ hệ thống, bên DVBH): "danh sách DDH- và DH- đề xuất hiện thêm cả các đơn cùng mã linh kiện của chính ktv đang xử lý ... thì load cả các mã DH-
  của ktv đó đang chưa xong".
- Đã làm: `GET /api/partner/v1/case-timeline` thêm `ktv=<ma_ktv,..>&ma_lk=<mã>` (tuỳ chọn) → gộp thêm ≤ 30 đơn cha CHƯA XONG cùng mã LK do KTV đó gửi
  (`ktv_lien_he_bh` email_dang_nhap + gmail → `phieu_gui_bh.nguoi_tao`): không `huy_thung`, chưa tách đơn vị hoặc còn đơn vị chưa kết thúc mà phiếu trả chưa
  "KTV đã nhận" / "kết thúc không gửi"; 180 ngày gần nhất.
- Kiểm thử: typecheck; chạy câu SQL trên D1 thật (chỉ đọc) với KTV thanhlv.trambhptdv-hcm + LK 2008010460 → 9 đơn (13 đơn trừ 4 huỷ thùng), 738 dòng đọc.

## 30/11/2026 — v1.178: API case-timeline nhận thêm mã đơn DH- (DVBH giải trình thiếu LK)

- Yêu cầu (chủ hệ thống, bên DVBH): "phát sinh thêm trường hợp thiếu linh kiện do đơn bảo hành gửi trả ktv chưa có linh kiện để trả" → DVBH v1.680 cho GS chọn /
  nhập tay mã đơn gửi BH `DH-…` khi giải trình thiếu linh kiện; cần kiểm mã có tồn tại và đã trả LK cho KTV chưa.
- Đã làm: `GET /api/partner/v1/case-timeline` thêm tham số tuỳ chọn `ma_don=DH-…,DH-…` (≤ 20, bỏ mã DDH-) — gộp thêm các đơn đó (đơn KTV gửi chung với ca khác)
  vào kết quả; mỗi đơn trả thêm `case_id` (mã ca ghi trên đơn). Không truyền `ma_don` = như cũ.
- Kiểm thử: typecheck backend + frontend.

## 30/11/2026 — v1.177: Cảnh báo thùng trả xác nháp chưa gửi Kế toán (Admin BH)

- Yêu cầu (nguyên văn): "tôi thấy có 1 thùng nháp được tạo mà chưa đẩy sang kế toán => cái này có cảnh báo cho admin BH không?" → trả lời: chưa có; xác đã vào
  thùng nháp còn rơi khỏi cảnh báo "Xác tồn chưa vào thùng". Người dùng: "Có, thêm cảnh báo".
- Đã làm: thẻ "Cảnh báo đơn tồn" thêm giai đoạn **"Thùng trả xác nháp chưa gửi Kế toán"** (`lib/canhBao.ts`, key `thung_xac_nhap`): Admin BH theo miền, chỉ
  thùng `nhap` đã có ít nhất 1 xác (thùng rỗng không tính). Mốc = lúc Kế toán trả lại (nếu có) hoặc lúc tạo thùng; Admin tự "Huỷ gửi KT" không đặt lại mốc.
  Tính giờ làm việc (bỏ Chủ nhật + chiều thứ 7): vàng > 16h, đỏ > 32h. Bấm mở tab "📦 Thùng nháp". Thêm thời gian TB 30 ngày (tạo / bị trả lại → gửi KT).
- Kiểm thử: typecheck BE + FE 0 lỗi; câu SQL chạy được trên D1 local. Chưa xem trên dữ liệu thật.
- Còn mở: ngưỡng 16h / 32h đang tạm lấy bằng ngưỡng thùng chờ Kế toán — chờ chốt.

## 30/11/2026 — v1.176 (app Đặt LK v1.580): Bỏ báo thiếu hàng — chuyển hết về đặt linh kiện

- Yêu cầu (nguyên văn, kèm ảnh chi tiết đơn DH-006253-1 khoanh khối Đề xuất linh kiện + Thiếu hàng): "bỏ tính năng báo thiếu lk => mặc định chuyển hết về đặt, thiếu thì sang bên app linh tự tính toàn theo luồng. các đơn sửa chữa đang tồn bước thiếu lk => tự chuyển sang thành đơn đặt luôn. => bên app linh kiện các đơn thiếu linh kiện tiếp nhận từ đơn thiếu bên sửa chữa thì tự sinh ra đơn đặt chờ đúng logic."
- Đã làm:
  - **Bỏ tạo báo thiếu hàng mới**: lý do chậm "Không có linh kiện" / "Hết hàng tồn kho" không còn tự tạo yêu cầu thiếu hàng (`lib/logs.ts`); nút
    "+ Báo thiếu hàng" ở chi tiết đơn bỏ; `POST /api/thieu-hang/don-vi/:id` trả 410 `DA_BO_BAO_THIEU`; không gửi yêu cầu "Chờ gửi" sang app Đặt LK nữa.
    Cần linh kiện → "+ Đề xuất linh kiện" (đơn đặt bên app Đặt LK — app đó tự kiểm tồn: đủ → tự duyệt; thiếu → "Chờ hàng" + ticket TLK như mọi đơn).
  - **Tự chuyển đơn đang tồn thiếu hàng** (`lib/thbSangDat.ts`, cron 15 phút + nút "⇢ Chuyển thành đơn đặt" ở tab 📦 Thiếu hàng cho Admin BH): ticket
    còn mở + ticket "Hàng đã về" chưa đề xuất, của đơn vị đang ở bước sửa (đã giao NV) → tạo đề xuất DX (nguồn đổi trả) = đơn đặt bên app Đặt LK, kèm
    mã ticket THB. Bên app Đặt LK chép tiến độ THB (Kho đã tiếp nhận / Chờ Mua hàng / Mua hàng đã đặt + ngày dự kiến + mã EO) sang ticket chờ hàng TLK
    mới, rồi đóng THB ("Đã rút lại", ghi chú "đã chuyển thành đơn đặt DDH-…"). Đơn vị đã có đề xuất cùng mã → chỉ đóng ticket. Đơn vị chưa tới bước sửa →
    để nguyên, chuyển khi tới. Lỗi (vd NV chưa có tài khoản app Đặt LK) → ghi lỗi trên dòng, thử lại sau 2 giờ. Mỗi lần chuyển ghi nhật ký đơn vị.
  - Khối "📦 Thiếu hàng" ở chi tiết đơn chỉ còn hiện khi có ticket cũ (lịch sử) + dòng giải thích đã bỏ báo thiếu.
- Kiểm thử: typecheck BE + FE (suachua) và backend app Đặt LK 0 lỗi. KHÔNG chạy được truy vấn D1 thật để đếm số đơn tồn (bị chặn quyền) — số đơn đã
  chuyển xem ở nhật ký Worker `[thbSangDat]` hoặc bấm nút "Chuyển thành đơn đặt" (báo số đã chuyển / lỗi). Chưa thử luồng 2 app nối nhau ở local.
- Còn mở: ticket thiếu hàng của đơn vị đã rời bước sửa (đã nộp kết quả / đổi hướng) mà còn mở — chưa có luật; hiện để nguyên, Admin BH "Rút lại" tay.

## 30/11/2026 — v1.175: Giờ làm việc (bỏ CN + chiều T7) cho Kế toán duyệt xác · Sửa lỗi tạo đơn báo trùng

- Yêu cầu (nguyên văn): "1. bỏ chủ nhật và nửa ngày thứ 7
2. Check bug, khi người dùng tạo đơn trong phiếu, tạo xong bị báo lỗi không tạo trùng phải tắt đi mở lại thùng mới hiện danh sách đơn vừa tạo"
- Đã làm:
  1. `lib/sla.ts` thêm `gioLamViecBetween` / `gioLamViecSince`: đồng hồ liên tục, trừ cả ngày Chủ nhật + thứ 7 từ 12:00. Áp vào **tốc độ Kế toán duyệt**
     (màn Kiểm soát xác) và cảnh báo **"Thùng trả xác chờ Kế toán xác nhận"** (16h / 32h, TB 30 ngày). SLA các bước khác giữ nguyên (chỉ bỏ Chủ nhật).
  2. Lỗi tạo đơn: lần gửi trước **đã lưu xong trên server** nhưng máy không nhận được trả lời (hết 45 giây chờ khi mạng yếu / tải ảnh lâu, hoặc bấm 2 lần
     sát nhau) → lần sau bị chặn "không thể tạo trùng", hộp thêm đơn vẫn mở, đóng hộp cũng không tải lại danh sách → phải đóng thùng mở lại. Sửa:
     - Backend: chèn đơn **có điều kiện** (chỉ ghi khi chưa có đơn còn hiệu lực cùng case + linh kiện) — 2 request đồng thời không tạo ra 2 đơn.
     - App: khoá bấm đúp tức thì (`useRef`); gặp báo trùng / hết thời gian / mất mạng → hỏi lại server, nếu đơn trùng nằm trong **chính thùng này** thì
       báo "Đơn DH-… đã được thêm vào thùng (lần gửi trước đã lưu xong)" + đóng hộp + tải lại danh sách; cảnh báo đỏ trong form ghi rõ "đã nằm trong
       thùng này rồi"; đóng hộp thêm đơn luôn tải lại danh sách đơn của thùng.
- Kiểm thử: typecheck BE + FE; hàm giờ làm việc 4 ca (T7 8–11h = 3h; T7 10h → T2 8h = 10h; T6 17h → T2 9h = 28h; trong CN = 0); local: 3 request tạo cùng
  1 đơn cùng lúc → đúng 1 đơn (201), 2 request còn lại 400 kèm mã đơn trong cùng thùng; đơn không chọn linh kiện và đơn linh kiện khác vẫn tạo bình thường;
  đã xoá dữ liệu thử.
- Còn mở: "giờ làm việc" vẫn tính cả buổi tối / đêm các ngày thường (chỉ bỏ CN + chiều T7) — chưa chốt có giới hạn khung giờ trong ngày không.

## 30/11/2026 — v1.174: Kiểm soát xác linh kiện + Đối chiếu tồn kho xác

- Yêu cầu (nguyên văn): "1.Kiểm soát xác linh kiện 2/Đối chiếu tồn kho xác linh kiện. Tuân thủ các nguyên tắc xây dựng phần mềm đã nót
Tôi muốn khi vào app có thể xem đc, hiện tại còn bao nhiêu xác chưa trả, xác tồn chia theo các mốc dưới 1 tháng, 1 - 3 tháng, trên 3 tháng, xác đã trả xong, xác đang chờ kế toán duyệt, tốc độ trả xác theo hãng, tốc độ kế toán duyệt xác tb (theo giờ làm việc). các số liệu đề có thể click vào để vào trực tiếp ds xác (filter theo danh sách đó), tải về được theo ds filter để tiện đối soát"
- Đã làm:
  - Màn **Trả xác › 📊 Kiểm soát xác** (Admin BH, Trả xác, Kế toán, Giám sát, View, Admin hệ thống): ô số xác chưa trả (= chờ gom + trong thùng nháp
    + chờ Kế toán duyệt) chia theo tuổi **dưới 1 tháng / 1 – 3 tháng / trên 3 tháng**, xác đã trả xong (KT duyệt thùng), xác chờ KT duyệt, xác xử lý khác;
    **tốc độ Kế toán duyệt** (TB 30 ngày, TB từ đầu, lâu nhất — giờ SLA hệ thống, không tính Chủ nhật; mỗi lần gửi KT → KT duyệt / trả lại, bỏ lần
    Admin "Huỷ gửi"); bảng **theo hãng / đối tác** (chưa trả, chờ KT, đã trả, đã trả 30 ngày, TB số ngày phát sinh → trả, xác chưa trả lâu nhất) có
    sắp xếp tiêu đề + ô tìm không dấu; điện thoại thành thẻ.
  - Mọi con số bấm được → tab mới **📋 Tất cả xác** lọc sẵn (`?tt=` tình trạng, `?moc=` mốc tồn, `?doi_tac=`, `?tra=30n`). Danh sách thêm cột Tình trạng,
    Phát sinh · số ngày tồn (vàng ≥ 30, đỏ > 90), Thùng · EO, KT duyệt trả; lọc Excel trên tiêu đề (chọn nhiều) + bộ lọc nhanh; **⬇ Tải Excel** đúng
    danh sách đang lọc, sheet "Doi soat xac" thêm cột tình trạng, ngày phát sinh, số ngày tồn, mốc tồn, thùng, EO, gửi KT, KT duyệt.
  - Backend `routes/xac.ts`: `GET /api/tra-xac/kiem-soat`; `GET /api/tra-xac/xac?nhom=tat_ca` (lọc `tt`, `moc`, `thung`, `ps`, `tra`). Ngày phát sinh xác
    dùng chung `lib/xac.ts` `XAC_NGAY_PS_*` (Kho nhận thùng / xác nhận tiêu hao / Kho xuất LK); cảnh báo "Xác tồn" v1.173 đổi sang cùng mốc này
    (trước dùng lần cập nhật cuối của đơn vị — dễ bị làm mới). `useListFilters` nhận giá trị lọc ban đầu.
- Kiểm thử: typecheck BE + FE; local D1 (12 xác mẫu): tổng hợp 6 chưa trả (1 chờ gom · 3 thùng nháp · 2 chờ KT, cả 6 ở mốc 1 – 3 tháng), 1 đã trả,
  5 xử lý khác; lọc `tt+moc`, `tt+doi_tac` (Karofi 4 = bảng), `da_tra+30n`, sắp xếp ngày phát sinh đều khớp; bấm "Chưa trả 4" của Karofi mở đúng 4 xác
  lọc sẵn; Tải Excel lấy đủ danh sách lọc; giao diện 1440px + 375px.
- Còn mở: "giờ làm việc" đang hiểu = giờ SLA hệ thống (24h liên tục bỏ Chủ nhật) — chưa chốt có phải khung 8h–17h hay không; "hãng" đang hiểu = đối tác
  nhận xác của đơn; số liệu tính từ đầu (không chọn kỳ) trừ cột "30 ngày"; xác đơn trước 01/11/2026 nằm ở "xử lý khác".

## 30/11/2026 — v1.173: Thẻ "Cảnh báo đơn tồn" thêm xác tồn + thùng trả xác chờ Kế toán

- Yêu cầu (nguyên văn): "tồn xác và chờ kế toán xác nhận xác đã đẩy lên popup cảnh báo tồn chưa?" → "Thêm vào cảnh báo" → "cảnh báo với xác quá 30 ngày chưa xử lý với admin bh + cảnh báo quá 16h chưa xác nhận phiếu trả xác với kế toán."
- Đã làm (`backend/src/lib/canhBao.ts`, `frontend/src/screens/shared/CanhBaoTonDon.tsx`):
  - Giai đoạn **"Xác tồn chưa vào thùng trả đối tác"** (Admin BH, theo miền, đơn vị "xác"): đúng điều kiện tab "Xác chờ gom" (2 nguồn: đơn vị Đổi mới /
    Trừ công nợ + linh kiện cấp sửa chữa đã xuất). Mốc = lần cập nhật cuối của đơn vị / lúc xác nhận tiêu hao hoặc Kho xuất. Cảnh báo (vàng) khi quá
    **30 ngày lịch**, đỏ khi quá 60 ngày. Bấm → `/tra-xac?tab=cho_gom`.
  - Giai đoạn **"Thùng trả xác chờ Kế toán xác nhận"** (Kế toán; Admin BH thấy để theo dõi): thùng `cho_ke_toan`, mốc = lúc gửi KT. Cảnh báo khi quá
    **16 giờ SLA** (bỏ Chủ nhật), đỏ khi quá 32h. Bấm → `/tra-xac?tab=cho_kt`. TB xử lý tính từ nhật ký thùng (gửi KT → KT duyệt / trả lại).
  - Mỗi giai đoạn nay có ngưỡng riêng (mặc định vẫn 24h / 72h giờ SLA); thẻ ghi "(cảnh báo > 30 ngày / 16h)" cạnh tên, cột đổi tên "Quá hạn" / "Nguy hiểm".
  - Giám sát / View không thấy giai đoạn thùng xác (thùng không gắn KTV).
- Kiểm thử: typecheck BE + FE; chạy 2 câu SQL mới trên D1 local (có 1 thùng chờ KT, nhật ký thùng 17 dòng) — không lỗi.
- Còn mở: mức đỏ (60 ngày / 32h = gấp đôi ngưỡng cảnh báo) là tạm đặt, người dùng chưa chốt; vai trò "Trả xác" (không phải Admin BH) chưa thấy giai đoạn xác tồn trong thẻ (vẫn thấy ở việc cần làm).

## 28/11/2026 — v1.172: Popup cảnh báo KTV — linh kiện tồn quá 7 ngày chưa gửi

- Yêu cầu (nguyên văn): "với linh kiện gửi bảo hành đã có trên hệ thống quá 7 ngày (đơn kéo từ odoo) hoặc tạo nháp trong thùng chưa gửi. mỗi lần ktv vào sẽ hiện popup cảnh báo nhắc nhở. yêu cầu xử lý gấp. Đặc biệt lưu ý với các đơn hãng không phải Karofi, Livotec, Korihome (là hãng khác). có link ấn đến vị trí các vùng cần xử lý)"
- Đã làm:
  - API `GET /api/odoo-don/canh-bao-7-ngay` (`routes/odooDon.ts`): 2 nhóm của KTV đang đăng nhập — (1) đơn Odoo chờ gửi (new / repairing, chưa vào thùng,
    chưa bấm "Không gửi") có ngày tạo Odoo quá 7 ngày; (2) đơn trong thùng **nháp** chưa gửi (thùng KTV tạo hoặc tạo hộ), mốc = ngày tạo đơn Odoo gốc nếu
    kéo từ Odoo, không thì lúc thêm vào thùng. Hãng = hãng Admin đã chốt, chưa chốt thì theo case CRM; **hãng khác** = có hãng mà không chứa Karofi /
    Livotec / Korihome. Đơn Odoo chưa có bản lưu case (chưa biết hãng) → làm bản lưu ngầm (tối đa 15 case / lần), lần mở sau hiện hãng.
  - Popup `CanhBaoTon7Ngay` (gắn ở `App.tsx`, mọi tài khoản có vai KTV / CTV / Trạm): hiện 1 lần mỗi phiên mở app khi có ≥ 1 linh kiện tồn; 3 ô đếm
    (đơn Odoo · đơn trong thùng nháp · hãng khác), dòng đỏ "Đặc biệt lưu ý … HÃNG KHÁC", hãng khác xếp lên đầu + tô đỏ. Link: "Đến danh sách đơn Odoo ›
    chọn sẵn" → `#/ktv/tao-phieu?tab=odoo&chon=…` (mở tab Đơn Odoo mới, tick sẵn các đơn quá hạn để bấm "Tạo thùng"); mỗi thùng nháp có nút
    "Mở thùng & gửi" mở thẳng chi tiết thùng (đóng chi tiết thì popup tải lại số liệu). Nút "Để sau" đóng.
  - `TaoPhieu.tsx` đọc `?tab=` / `?chon=` trên đường dẫn.
- Kiểm thử: typecheck BE + FE; local (dữ liệu mẫu tạm, đã xoá): đơn 2 ngày tuổi không vào, Karofi không gắn cờ, Sunhouse gắn "Hãng khác", đơn Odoo trong
  thùng nháp lấy mốc ngày Odoo; popup hiện ở 800px và 375px; link Odoo tick đúng 2 đơn quá hạn; "Mở thùng & gửi" mở đúng thùng.
- Còn mở: popup hiện lại mỗi lần mở app (mỗi phiên trình duyệt), chưa có cách "tắt hôm nay"; số ngày tính theo lịch (có Chủ nhật).

## 28/11/2026 — v1.171: Chi tiết thùng trả xác — hoàn thiện giao diện điện thoại

- Yêu cầu (nguyên văn): "hoàn thiện lại giao diện UI chi tiết cho bản mobile" → chọn màn "Thùng trả xác (suachua)".
- Hiện trạng (chụp 390px): luồng 5 bước bị cắt phải cuộn ngang; dòng trạng thái + 2 nút chen nhau; mỗi xác là thẻ 10 ô nhãn–giá trị (~350px / xác);
  thanh Ghi kiện vỡ hàng, ô nhập rất hẹp; nút "Gửi Kế toán duyệt" mờ không rõ lý do (chỉ có tooltip, điện thoại không rê chuột được).
- Đã làm (chỉ điện thoại < 768px, bản máy tính giữ nguyên): `LuongNgang` mốc tối thiểu 62px + nhãn 2 dòng trên điện thoại (5 mốc vừa 1 màn, dùng chung
  mọi màn có luồng ngang); khối trạng thái chữ lớn tô màu theo tình trạng, 2 nút "⬇ Tải BBBG" / "▾ Xem chi tiết" viên thuốc cao 40px dưới luồng;
  danh sách xác dạng danh sách gọn (`XacListMobile`: mã + loại, tên linh kiện B, case · khách · KTV, viên "Kiện n" / "Chưa kiện", ✕ Bỏ có hỏi lại);
  thanh Ghi kiện 2 hàng (Chọn tất cả / Chưa có kiện (n), ô số kiện rộng + "Ghi", "Xoá kiện của n xác" khi có chọn); chân trang ghi lý do khi chưa gửi
  Kế toán được ("Nhập Mã EO…" / "Thêm xác…", cả máy tính).
- Kiểm thử: typecheck FE, build xanh; chạy local (dữ liệu mẫu, thùng TX-000005) ở 390px: luồng 5 mốc không cuộn ngang, xác ~85px, chọn xác / đếm
  "Đã chọn 1/1" / hiện "Xoá kiện" đúng; khung máy tính vẫn bảng + thanh cũ, không lỗi console. Chưa thử với thùng nhiều xác thật trên điện thoại.

## 27/11/2026 — v1.170: case-timeline trả thêm xác linh kiện sau sửa chữa (cho DVBH bước 7–8)

- Yêu cầu (nguyên văn, bên DVBH): "kéo thông tin xác lk vào bước 7-8".
- Đã làm (`routes/partnerCase.ts`): mỗi đơn vị thêm `xac_sua_chua[]` = đề xuất cấp linh kiện đã xuất của đơn vị (cùng định nghĩa "xác sửa chữa" ở
  `routes/xac.ts`: đã vào thùng / đã có kết quả / đủ điều kiện chờ gom — `XAC_DX_CHO_GOM`): mã + tên LK, SL (SL dùng nếu có), trạng thái xác, giờ xuất,
  giờ xử lý, thùng trả xác. Nhãn trạng thái xác dùng chung `XAC_KQ_LABEL` (thêm "Lưu kho" còn thiếu ở v1.169). 1 truy vấn theo `unit_id`.
- Kiểm thử: typecheck BE + FE; câu SQL chạy trên D1 local.

## 27/11/2026 — v1.169: API case-timeline trả thêm tiến độ trả xác (cho DVBH Chi tiết ca bước 7–8)

- Yêu cầu (nguyên văn, bên DVBH): "Bước 7 và 8 là tiến độ trả xác linh kiện từ app đổi trả bảo hành. (trường hợp có gửi bh mới có trả xác - chưa có thì hiện
  chưa có linh kiện bảo hành gửi nên chưa có xác - nếu có link kiện gửi về đổi trả thì mới chuyển sang dạng trạng thái chờ xử lý xác."
- Đã làm (`routes/partnerCase.ts`): mỗi đơn vị trong `GET /api/partner/v1/case-timeline` thêm khối `xac` — `co_xac` (hướng Đổi mới / Trừ công nợ hoặc đã có
  xử lý / trạng thái xác), `xu_ly_xac`, `tt` + `tt_label` (chờ xử lý xác / trong thùng / đã trả / xử lý ngoài / tiêu huỷ / thất lạc / không có xác), `xl_luc`,
  `xl_ghi_chu`, `thung` (thùng trả xác TX-: trạng thái nháp / chờ kế toán / kế toán đã duyệt, đối tác, mã EO, giờ tạo / gửi KT / KT duyệt). Chỉ ĐỌC, thêm
  1 truy vấn theo khoá chính `thung_xac_bh` (vài dòng / lần mở ca). Trường cũ giữ nguyên.
- Chưa gồm xác sửa chữa (`de_xuat_linh_kien_bh`) — chỉ xác của đơn vị gửi BH.
- Kiểm thử: typecheck BE + FE.

## 27/11/2026 — v1.168: Chi tiết thùng — nhóm đơn theo trạng thái LK thực tế

- Yêu cầu (nguyên văn): "thêm nhóm theo trạng thái của lk (chờ tiếp nhận, đang sửa, bị từ chối... theo trạng thái thực tế)".
- Đã làm (`PhieuGuiDetailModal.tsx`): ô "Nhóm theo" thêm "Trạng thái LK". Giai đoạn mỗi đơn vị tính giống `routes/traCuu.ts` (`tra_` + trạng thái phiếu trả nếu
  đã vào phiếu trả, không thì trạng thái đơn vị; đơn chưa tách theo trạng thái thùng). Nhóm xếp theo thứ tự `GIAI_DOAN`, đầu nhóm "icon nhãn · x đơn · y LK";
  đơn có LK ở nhiều trạng thái hiện ở mỗi nhóm. KTV: nhóm theo nhãn rút gọn (`ktvUnitStage` / `ktvDonStage`).
- Kiểm thử: typecheck BE + FE, build xanh. Chưa thử trên giao diện thật (cần đăng nhập).

## 27/11/2026 — v1.167: Chi tiết thùng — nhóm / sắp xếp đơn theo mã sự cố, mã linh kiện + tổng đơn / tổng LK

- Yêu cầu (nguyên văn): "thêm chức năng nhóm theo mã sự cố, nhóm theo mã linh kiện, sort theo mã linh kiện, sort theo mã sự cố. hiện tổng đơn (24 đơn/tổng 26 LK)"
  (kèm ảnh chi tiết thùng BH-001206).
- Đã làm (`PhieuGuiDetailModal.tsx`): gộp 2 bản sao danh sách đơn (bố cục KTV/điện thoại và bố cục máy tính) thành 1 khối dùng chung; tiêu đề + chip tóm tắt
  hiện "N đơn / tổng M LK"; thanh công cụ "Nhóm theo" (Không nhóm / Mã sự cố / Mã linh kiện) + "Sắp xếp" (thứ tự thêm vào thùng / Mã linh kiện ↑↓ / Mã sự cố ↑↓)
  + nút "× Bỏ nhóm / sắp xếp"; nhóm có đầu nhóm "mã · tên LK · x đơn · y LK", đơn không có mã xếp cuối. Lựa chọn nhớ trên máy (localStorage). Thanh chỉ hiện khi
  thùng ≥ 2 đơn. Thao tác cũ (bấm đơn mở chi tiết, sửa / xoá đơn nháp) giữ nguyên.
- Kiểm thử: typecheck BE + FE, build xanh. Chưa thử trên giao diện thật với dữ liệu thùng (cần đăng nhập).

## 27/11/2026 — v1.166: Đơn "Xác nhận trừ công nợ" cũng có xác — bắt buộc chọn xử lý xác, xác "Trả đối tác" vào Quản lý xác

- Yêu cầu (nguyên văn): "logic các đơn này là như nào nhỉ" (6 dòng Import BBBG ra "Không phải xác trả đối tác"); "trừ công nợ là trừ công nợ của kTV, còn xác
  thì vẫn có, vẫn phải xác định có trả đối tác hay không".
- Nguyên nhân: app chỉ coi đơn vị **Đổi mới** + xử lý xác "Trả đối tác" là xác trả nhà máy; hướng **Xác nhận trừ công nợ** không có ô xử lý xác nên xác không
  bao giờ vào "Xác chờ gom" (D1 thật: 298 đơn vị trừ nợ, tất cả `xu_ly_xac` trống — 109 đơn trước 01/11, 189 đơn sau).
- Đã làm: thêm `HUONG_CO_XAC = doi_moi + xac_nhan_tru_no` (BE + FE `lib/constants.ts`). Phân loại đơn lẻ / hàng loạt hướng trừ nợ bắt buộc chọn xử lý xác;
  nút nhanh "Trừ công nợ" mặc định "Trả đối tác" (giống Đổi mới nhanh); chi tiết đơn sửa được xử lý xác + dòng "Trả xác"; `XAC_CHO_GOM`, xác đã xử lý ngoài,
  import xác, đánh dấu đơn trước 01/11, Import BBBG (`ghepBbbg`) tính cả đơn trừ nợ. Màn Trả xác thêm loại xác "Trừ công nợ (KTV gửi về)".
- Kiểm thử: typecheck BE + FE, build xanh; thử `ghepBbbg` (trừ nợ + Trả đối tác → "Khớp – chờ gom"; chưa chọn / lưu kho → "Không phải xác trả"); điều kiện
  chờ gom mới chạy được trên D1 thật (chỉ đọc).
- Dữ liệu cũ — nguyên văn duyệt: "Điền hàng loạt". Đã ghi D1 thật (27/11/2026): 298 đơn vị trừ nợ `xu_ly_xac` trống → "Trả đối tác" (298 dòng nhật ký đơn,
  không đổi `updated_at`); chạy ngay bước đánh dấu đơn trước 01/11 (giống cron): 109 đơn → "Đã xử lý ngoài hệ thống". Kết quả: 189 xác trừ nợ chờ gom,
  109 xác "đã xử lý ngoài". 6 đơn trong ảnh Import BBBG (DH-001936-1 … DH-001942-1) thuộc nhóm trước 01/11 → nếu thật sự đã giao KAROFI đợt BBBG thì
  "Đưa lại chờ gom" rồi gom (đúng quy trình §2 tài liệu BBBG).

## 26/11/2026 — v1.165: Đề xuất điền sẵn linh kiện đã về + nộp kết quả hỏi lý do không dùng

- Yêu cầu (nguyên văn): "mà thay thế là thế nào? nv báo thiếu, hàng về thì họ phải chọn lại theo mã hàng đã về chứ?"; "làm điền sẵn, những vẫn cho chọn mã
  khác, nếu khi xác nhận sửa xong mà không chọn lk báo thiếu (đã về) thì hiện cảnh báo nhắc nhở và hỏi lý do lk A báo thiếu đã được đặt về, tại sao không sử dụng?"
- Đã làm: `DeXuatFormModal` tự điền các ticket "Hàng đã về" chưa đề xuất (mã + SL + ghi chú mã ticket), vẫn đổi / xoá / thêm được; `ChanDoanModal` hiện cảnh
  báo đỏ + ô bắt buộc "Lý do không sử dụng linh kiện đã về" (chặn cả nút Nộp kết quả lẫn Bàn giao máy); backend `POST /nv/don-vi/:id/chan-doan` kiểm
  `lkDaVeChuaDung()` trước mọi bước ghi → `409 LK_DA_VE_CHUA_DUNG` nếu thiếu lý do (≥ 5 ký tự), nộp xong ghi nhật ký đơn vị "⚠ Không dùng linh kiện báo thiếu ĐÃ VỀ".
- Kiểm thử: typecheck BE + FE, build xanh. Chưa thử thao tác trên giao diện thật (cần tài khoản NV có đơn thuộc diện — hiện 12 đơn MN).
- Ghi chú: "mã thay thế" ở mục v1.164 = NV chọn mã khác mã đã về; nay được phép nhưng phải ghi lý do lúc nộp kết quả.

## 26/11/2026 — v1.164: Cảnh báo "Hàng đã về — đề xuất linh kiện để sửa chữa" cho ticket thiếu hàng

- Yêu cầu (nguyên văn): "mã "SC2611090581" này đã tạo đơn linh kiện, nhưng bên app linh kiện lại không tìm thấy =>> check bug"; "logic đơn thiếu hàng này
  có tự động sau khi hàng về sẽ đẩy sang đặt hàng sửa chữa không?"; "vậy thì phải tạo cảnh báo cho các bên biết đơn đó hàng đã về, có thể đặt để sửa chữa".
- Tra D1 thật (chỉ đọc): DH-006253-1 không có đề xuất / đơn đặt nào, chỉ 4 ticket THB-000144 → 147 (mã case đúng cả 2 bên) → không phải lỗi dữ liệu;
  app Đặt LK v1.566 thêm gợi ý ticket THB khi danh sách Đơn hàng tìm ra 0 đơn. Ticket "Hàng đã về" không tự tạo đề xuất (đúng logic hiện có).
- Đã làm: `HANG_VE_CHO_DX_SQL` (lib/thieuHang.ts) = hàng đã về + đơn vị đang sửa + chưa đề xuất cùng mã LK; số việc `nv_hang_ve_cho_dx` (NV được giao)
  và `admin_hang_ve_cho_dx` (Admin BH theo miền) trên menu / trang chủ / thông báo 12h; push ngay cho NV khi ticket chuyển "Hàng đã về"
  (`apDungTicketLk` nhận `env`); `/api/thieu-hang` thêm nhóm `cho_de_xuat` + cờ `cho_de_xuat` từng dòng; chi tiết đơn có dòng xanh + nhãn "Chờ đề xuất LK".
- Kiểm thử: typecheck BE + FE, build xanh; chạy điều kiện trên D1 thật (chỉ đọc): 12 đơn vị đang thuộc diện cảnh báo (MN, cùng 1 NV, mã 2013100243),
  8 đơn vị hàng về khác đã đề xuất nên không bị báo. Chưa thử push trên điện thoại thật.
- Mở: hàng về khi đơn vị chưa giao NV (`cho_phan_loai`) chỉ có cảnh báo cũ "đã có kết quả" cho Admin BH; đề xuất bằng mã thay thế không tắt cảnh báo.

## 26/11/2026 — v1.163: Hướng dẫn HTML trả xác thêm Ghi kiện / Tải BBBG / Import BBBG + sửa ưu tiên ghép Import BBBG

- Yêu cầu (nguyên văn): "Cập nhật hướng dẫn" (trả lời câu hỏi cập nhật hướng dẫn HTML trả xác — ảnh chụp, 5W1H — cho 3 tính năng mới).
- Đã làm: `du an sua chua bao hanh/Huong-dan-Tra-xac/nguon.html` thêm mục 6 "Ghi số kiện & tải BBBG" (6.1 / 6.2 theo 5W1H) và mục 7 "Import BBBG lập tay"
  (5W1H + bảng kết luận → việc cần làm), cập nhật tổng quan, phân quyền, mã lỗi, tình huống; 4 ảnh mới (tx-13…16) chụp Chrome headless 1366×860 từ app
  local bằng `chup.mjs` (CDP), ảnh BBBG Excel dựng từ dữ liệu giả (`bbbg_mau.mts` + `xem_bbbg.py`); dựng lại `Huong-dan-Tra-xac-linh-kien_25-11-2026.html`.
- Sửa mã (phát hiện khi chụp ảnh): Import BBBG ghép nhầm dòng vào đơn vị KHÔNG phải xác (vd đơn sửa chữa cùng case) khi xác thật của case đã nằm
  trong thùng khác → báo sai "Không phải xác trả đối tác". `lib/ghepBbbg.ts` ưu tiên xác trả đối tác (kể cả đang trong thùng) trước đơn vị khác →
  báo đúng "Đang trong thùng khác". Kiểm lại dữ liệu đợt 18/11: kết quả không đổi (467 / 15 / 16 / 9 / 3 / 1, 13 app thiếu).
- Kiểm thử: typecheck BE; hướng dẫn mở bằng Chrome headless — 11 mục, 17 ảnh tải đủ, liên kết menu đúng.

## 26/11/2026 — v1.162: Trả xác — nút Tải BBBG theo thùng, số kiện từng xác, Import BBBG theo mã case + mã hàng

- Yêu cầu (nguyên văn): "Làm cả 3" (trả lời câu hỏi làm phần bổ sung cho app: nút Tải BBBG, số kiện, import theo case).
- Đã làm: (1) migration `0047_xac_kien.sql` (`xac_kien` trên đơn vị + đề xuất); `PATCH /api/tra-xac/thung/:id/kien` ghi / xoá kiện hàng loạt
  (thùng Nháp / Chờ KT), bỏ xác khỏi thùng thì xoá kiện; chi tiết thùng có thanh "📦 Ghi kiện" + cột Kiện + cảnh báo "n xác chưa ghi kiện".
  (2) Nút "⬇ Tải BBBG" (`lib/bbbgXlsx.ts`): Excel 3 sheet — BBBG theo mẫu công ty (1 mã B 1 dòng, Kiện, mã case ×n, tổng, khung ký; chưa duyệt ghi
  BẢN NHÁP), Chi tiết xác, Theo kiện; `lib/xlsx.ts` thêm ô số, gộp ô, kiểu ô. (3) "⬆ Import BBBG" (tab Xác chờ gom, `ImportBbbg.tsx` +
  `POST /api/tra-xac/import-bbbg` + `lib/ghepBbbg.ts`): đọc BBBG lập tay (cột Mã hàng + MYC nhiều mã, ô Số thùng gộp), ghép 1–1 qua 3 lượt
  B → A/C → lệch, xem trước theo kết luận (lọc chọn nhiều), tải file kết quả đối chiếu, chỉ đưa dòng khớp (+ A/C nếu tick) vào thùng có sẵn / mới,
  ghi kiện. `lib/xlsxRead.ts` thêm `readSheetFileFull` (giữ đúng số dòng Excel + vùng gộp ô).
- Kiểm thử: typecheck BE + FE sạch; logic ghép chạy trên dữ liệu thật đợt 18/11 (fixture tra D1) ra đúng 467 khớp / 15 A/C / 16 lệch / 9 đã có kết quả /
  3 không phải xác trả / 1 thừa / 13 app thiếu, không ghép trùng xác; local: import file BBBG thử (dòng 8–12, ô gộp kiện, khác miền, từ chối, không có mã)
  → tạo TX-000005, ghi kiện, nhật ký thùng; Tải BBBG local + dựng BBBG 54 mã hàng từ dữ liệu thật, mở bằng openpyxl đúng bố cục.
- Còn mở: chưa đưa 482 xác đợt 18/11 vào thùng trên app thật (chờ người dùng kiểm 29 xác lệch rồi tự Import BBBG); chu kỳ gom thùng chưa chốt.

## 26/11/2026 — Đối chiếu BBBG trả xác KAROFI 18/11 với D1 thật + logic / quy trình BBBG (tài liệu, không đổi mã)

- Yêu cầu (nguyên văn): "nhân viên gửi cho tôi mẫu duyệt trả xác như sau, phân tích vấn đề,=> đưa ra phương án phù hợp";
  "tách các mã "MYC" thành từng ID rồi gắn với linh kiện trả tại cột B rồi đối chiếu với data thật để đánh giá"; "tôi cần logic và cách xử lý sau này".
- Đã làm: tách 511 dòng (451 mã case / Lada) từ BBBG lập tay, tra D1 thật CHỈ ĐỌC, ghép 1–1 với xác app (ưu tiên mã B, rồi A/C).
  Kết quả: 467 khớp chờ gom · 15 khớp theo A/C · 16 lệch mã · 9 đã xử lý ngoài · 3 đơn trừ nợ · 1 thừa; 13 xác app có mà BBBG thiếu;
  1 case đối tác NSKX; 799 xác KAROFI MB chờ gom không có trong BBBG; app chưa có thùng TX nào.
- Tài liệu: `du an sua chua bao hanh/Quy-trinh-doi-chieu-BBBG-tra-xac_26-11-2026.md` (nguyên tắc, logic ghép, bảng xử lý theo kết luận, quy trình chuẩn,
  xử lý chuyển tiếp) + thư mục `Doi-chieu-BBBG-tra-xac-KAROFI_18-11/` (script + Excel kết quả; JSON dữ liệu thật không đưa lên repo).
- Còn mở: chu kỳ gom thùng; đề xuất app (nút tải BBBG theo thùng, số kiện, import BBBG theo case + mã hàng) chờ duyệt; chưa đưa 482 xác khớp vào thùng.

## 25/11/2026 — v1.161: Trả xác — luồng ngang trong chi tiết thùng + bảng thùng lọc chọn nhiều kiểu Excel

- Yêu cầu (nguyên văn): "Làm tiếp" (trả lời câu hỏi "Làm tiếp 2 chỗ giao diện Trả xác còn mở (luồng ngang, bộ lọc chọn nhiều)?").
- Đã làm: (1) component dùng chung `ui/LuongNgang.tsx` (mốc nối 1 đường, màu như thanh bước chi tiết đơn: xong xanh + giờ + "+khoảng cách",
  đang chờ xanh dương nổi, chưa tới xám, bỏ qua gạch, lỗi đỏ; rê chuột xem giờ / người). Chi tiết thùng trả xác: luồng 5 mốc Tạo thùng → Gom xác →
  Nhập mã EO → Gửi Kế toán (hoặc mốc đỏ "KT trả lại") → KT duyệt, dòng "Đang chờ: …", nút "▾ Xem chi tiết / ▴ Thu gọn" xổ tổng hợp LK, danh sách
  xác, nhật ký; ô thông tin (đối tác, EO) khi được sửa và nút thao tác luôn hiện. (2) Tab Thùng nháp / Chờ KT / Đã duyệt: bỏ thanh ô `<select>` chọn 1,
  dùng `ExcelToolbar` + lọc trên tiêu đề cột (Đối tác, Miền, Người tạo, KT duyệt chọn nhiều; Mã thùng, EO, Ghi chú theo chữ; Số xác từ–đến;
  Cập nhật / KT duyệt lúc theo ngày) + sắp xếp; BE `/api/tra-xac/thung` thêm `textFilters`, `numFilters`, lọc ngày `cn` / `kt`, `sort`.
- Kiểm thử (local): API lọc nhiều miền (HOẶC), 1 miền, EO, số xác ≥ 2, 2 đối tác, sắp theo số xác giảm; ảnh chụp: chi tiết thùng nháp / chờ KT
  (thu gọn + xổ) / bị trả lại (mốc đỏ) / đã duyệt, hộp lọc cột Miền. Typecheck + build sạch. Tài liệu trả xác cập nhật ảnh + mô tả.
- Sửa dữ liệu (lỗi của đợt v1.160): lần đánh dấu tay 44 xác ghi giờ UTC (08:30:47) thay vì giờ VN → đã sửa 44 dòng nhật ký + 44 `xac_xl_luc`
  thành 15:30:47 (D1 thật). Hàm cron dùng `nowVN()` nên không bị. Kiểm sau deploy: production trả bản 1.161; cron chưa phát sinh dòng mới (chưa có xác đơn cũ nào lọt thêm).

## 25/11/2026 — v1.160: Đánh dấu 44 xác đơn trước 01/11/2026 "đã xử lý ngoài" + cron tự đánh dấu

- Yêu cầu (nguyên văn): "Có, đánh dấu" (trả lời câu hỏi đánh dấu 44 xác đơn trước 01/11 là "đã xử lý ngoài hệ thống").
- Dữ liệu D1 thật (được đồng ý): lưu danh sách 44 đơn vị trước khi sửa (đều xác Đổi mới, 0 xác sau sửa chữa) → ghi 44 dòng nhật ký đơn
  (`he-thong`) + đặt `xac_tt = 'ngoai'`, giờ xử lý, ghi chú luật; giữ nguyên `updated_at`. Kiểm lại: còn 0 xác đơn trước 01/11 chờ gom; chờ gom còn 3.031.
- Nguyên nhân: migration 0031 chỉ đánh dấu 1 lần; đơn cũ phân loại Đổi mới + "Trả đối tác" sau đó lọt lại. Còn 62 đơn vị đơn cũ chưa phân loại → sẽ lặp.
- Sửa mã: `danhDauXacDonCu()` (`lib/xac.ts`) chạy trong cron 15 phút, đánh dấu + ghi nhật ký các xác đơn cũ mới lọt;
  bỏ qua xác người dùng đã "Đưa lại chờ gom" (có nhật ký đưa lại).
- Kiểm thử: typecheck + build; SQL của hàm giống câu đã chạy thành công trên D1 thật (44 dòng). Chưa chạy thử cron trên local.

## 25/11/2026 — Đếm thùng trả xác trộn đối tác trên D1 thật (chỉ đọc, không đổi dữ liệu)

- Yêu cầu (nguyên văn): "Có, đếm giúp" (đồng ý chạy truy vấn chỉ đọc trên D1 thật sau v1.159).
- Kết quả: **0 thùng trả xác** từng được tạo (`thung_xac_bh` = 0, nhật ký thùng = 0, 0 lần import kết quả xác) → không có bản ghi nào bị lỗi import trộn đối tác.
- Ghi nhận thêm: 3.075 xác Đổi mới "Trả đối tác" đang chờ gom (MB 1.356, MN 1.719; đơn từ 04/10 tới 25/11/2026) — module trả xác chưa được dùng thật.
  Trong đó **44 xác thuộc đơn tạo trước 01/11/2026**, trái luật "đơn trước 01/11/2026 coi như đã xử lý ngoài" (migration 0031 / 0039 chỉ đánh dấu 1 lần
  lúc chạy; các đơn này được gán xử lý xác "Trả đối tác" sau đó). Chưa sửa — sửa cần ghi D1 thật, chờ người dùng quyết.

## 25/11/2026 — v1.159: Rà soát luồng trả xác — sửa 4 lỗi nhỏ + tài liệu HTML 5W1H

- Yêu cầu (nguyên văn): "rà soát lại luồng trả trả xác linh kiện, kiểm tra xem đã có tài liệu hướng dẫn, mô tả html chưa?" → sau báo cáo rà soát, chọn "Làm cả hai" (sửa lỗi + bổ sung tài liệu).
- Rà soát: tài liệu `Huong_dan_cap_LK_sua_chua_tra_xac.html` (v1.143) đã có phần trả xác, code trả xác không đổi từ đó → nội dung đúng nhưng thiếu:
  huỷ gửi KT, xoá thùng rỗng, tab Đã xử lý khác / đưa lại, cách import, luật 1 miền, nhiều mã lỗi; chưa theo 5W1H. `Luong-Quy-Trinh-Tong-Bao-Hanh.html`
  chưa có làn trả xác.
- Đã sửa mã: (1) nhãn "Lưu kho" thiếu ở FE (tab Đã xử lý khác / Excel / bộ lọc hiện mã `luu_kho`); (2) **import "Vào thùng" không giữ luật 1 thùng 1 đối tác**
  (v1.142) và thùng mới từ import không ghi đối tác → nay chặn từng dòng + ghi đối tác cho thùng; (3) Kế toán duyệt được thùng rỗng (khi đã bớt hết xác
  lúc chờ duyệt) → chặn `THUNG_RONG`; (4) "Huỷ gửi KT" / "Xoá thùng" thiếu kiểm miền như các thao tác thùng khác. Thêm câu báo cho 5 mã lỗi trả xác.
- Tài liệu: mới `du an sua chua bao hanh/Huong-dan-Tra-xac-linh-kien_25-11-2026.html` (5W1H, luồng ngang, 9 ảnh chụp app chạy thử, phân quyền, mã lỗi,
  tình huống; nguồn + ảnh + `build.py` ở `Huong-dan-Tra-xac/`); thêm làn "♻️ Thùng xác" vào Hình 4 + khối luồng trả xác ở mục 6 của luồng tổng; link từ mục 4.4 tài liệu cũ.
- Kiểm thử (local D1, dữ liệu mẫu): tạo / gửi / duyệt thùng; chặn `MIEN_MISMATCH`, `REQUIRE_MA_EO`, `THUNG_CON_XAC`; import: dòng khác đối tác với thùng mới
  và thùng có sẵn bị báo lỗi, thùng tạo từ import có đối tác + miền; tab Đã xử lý khác hiện "Lưu kho". Typecheck + build sạch.
- Còn mở: chưa đếm trên D1 thật số thùng đã lỡ trộn 2 đối tác qua import (cần đồng ý chạy truy vấn đọc); thùng trả xác chưa có luồng ngang trong
  chi tiết, bộ lọc tab Thùng nháp / Chờ KT / Đã duyệt còn ô chọn 1 giá trị (chưa theo luật lọc chọn nhiều).

## 25/11/2026 — v1.158: BC KPIs nhân viên theo tháng (nút tải số liệu + tải Excel)

- Yêu cầu (nguyên văn): "đây là báo cáo kpis tháng 10 của tôi cho nhân viên. hãy phân tích các chỉ số => liệt kê các số liệu cần thiết
  => báo cáo các số liệu có trên hệ thống => đề xuất phương án triển khai => xây dựng trên app mục BC KPIs cho phép tải về (bc này không cần
  chạy liên tục, chỉ cần thêm nút load bc, thì mới load số liệu khi cần)".
- Phân tích file Excel KPI T10 (3 KPI: Kho gửi hàng trả, Admin BH < 24h, NV sửa chữa < 24h; 2 lỗi công thức) + bảng số liệu có / chưa có trên hệ thống:
  `du an sua chua bao hanh/BC-KPIs_Phan-tich_25-11-2026.md`.
- Đã làm: `backend/src/lib/baoCaoKpi.ts` + `GET /api/bao-cao-kpi?thang=` (không cache, không cron); màn `#/bao-cao-kpi` "🎯 BC KPIs"
  (`screens/shared/BaoCaoKpi.tsx`): mở ra không tải, bấm "📥 Tải số liệu" mới tính; 3 thẻ tỷ lệ, 3 bảng tổng hợp, bảng chi tiết lọc / sắp xếp kiểu Excel,
  "⬇ Tải Excel" 5 sheet. Quyền: Admin hệ thống / Admin BH / View. Không có migration.
- Kiểm thử: typecheck + build sạch; chạy hàm tính trên SQLite dựng từ toàn bộ migration + dữ liệu mẫu (đúng hạn, quá hạn, trừ chờ KTV bổ sung 48h,
  Không xét do giải trình ngoại cảnh, bỏ Chủ nhật, Kho chưa gửi / NV đang sửa quá 24h) — kết quả khớp tính tay. Chưa xem giao diện trên trình duyệt
  (màn cần đăng nhập Google); chưa chạy trên dữ liệu thật.
- Còn mở: đơn B2B chưa có trên hệ thống; NV có loại trừ ca chờ linh kiện không; KPI 24h vs SLA bước NV 48h.

## 24/11/2026 — Tách CLAUDE.md thành bản rút gọn + CLAUDE-full.md (không đổi code)

- Yêu cầu (Trợ lý Mây theo lời Giám đốc): CLAUDE.md ~930 KB làm phiên Claude đám mây đầy bộ nhớ ngay khi mở → rút dưới ~10 KB, chi tiết sang tệp riêng.
  Anh Thái: *"tạo riêng 1 file claude.md rút gọn cho đối tác, 1 file claude-full.md để dành cho việc lưu chi tiết các công việc sau này"*.
- Đã làm: `git mv CLAUDE.md CLAUDE-full.md` (giữ nguyên nội dung, thêm đầu đề); `CLAUDE.md` mới ~8,5 KB: hệ thống, lệnh, 9 luật bắt buộc, vai trò,
  bản đồ mã, giao diện, tài liệu, mục Trợ lý Mây (ba làn, máy chạy sai luật). Từ nay lịch sử chi tiết ghi vào `CLAUDE-full.md`.
- Kiểm thử: `wc -c CLAUDE.md` = 8.483 byte. Không đổi mã nguồn, không deploy.

## 24/11/2026 — v1.157: Cửa sổ thông tin eOffice (popup Giám đốc)

**Yêu cầu (nguyên văn):** "làm luôn cho toàn bộ hệ thống app dvbh: đặt lk, đổi trả, ông thợ, vi phạm, tiếp nhận..." (+ "thêm cả muahang", "cả ccdc") — tài liệu "API Cửa sổ thông tin — dành cho app ngoài (ETX87)".

**Đã làm:** chép nguyên bộ mã mẫu từ linh-kien-app v1.556: `backend/src/lib/cuaSoThongTin.ts` + `GET /api/cua-so` (không cần đăng nhập; Worker gọi `csApi` eOffice bằng secret `CUA_SO_KHOA`, đệm 60 giây, kèm tranh SVG) và `frontend/src/components/CuaSoThongTin.tsx` (gắn ở điểm render gốc, ngoài App → hiện cả màn đăng nhập, phủ trên mọi popup). Hiện mỗi lần mở app + khi quay lại sau ≥ 10 phút ẩn; nút "Vào app" khoá `khoaNutGiay` giây; Esc / Back chỉ đóng sau khi hết khoá. API lỗi / chậm / chưa đặt khoá → không hiện, vào app bình thường.

**Kiểm thử:** build 0 lỗi; sau deploy gọi `/api/cua-so` trên production trả đúng cửa sổ đang bật. Giao diện đã xem trên linh-kien-app (cùng 1 component).

**Còn dở:** đang dùng chung mã khoá với các app khác — nên xin mã riêng cho app này ở eOffice › Quản trị › Cửa sổ thông tin › Kết nối app ngoài rồi đặt lại secret `CUA_SO_KHOA`.

## 23/11/2026 — v1.156: Huỷ thùng đang gửi về Kho (thùng AppSheet cũ) + mở lại

- Yêu cầu: "đẩy sang dạng hủy (nhưng vẫn cho mở lại nếu cần) - đã có logic rồi" (37 thùng AppSheet cũ treo "Đang gửi về Kho", 75 đơn).
- Đã làm: dùng lại logic huỷ thùng có sẵn (`huyThungCore` dùng chung cho luồng Admin từ chối và huỷ trực tiếp), thêm `moLaiThung` (chưa từng có).
  Route `POST /tu-choi-thung/:id/huy`, `/:id/mo-lai`. Nút "🗑 Huỷ" ở Kho › Đang gửi về Kho (dòng + chi tiết), Admin › Thùng đang gửi về Kho
  (chi tiết); "↺ Mở lại" ở danh sách Thùng đã huỷ. Huỷ hàng loạt 37 thùng AppSheet trên production bằng SQL cùng logic (xem dưới).
- Kiểm thử: chạy local — thiếu lý do 400, huỷ → thùng da_huy, đơn huy_thung, Odoo gỡ + last_status cho_gui; huỷ lần 2 400; mở lại → thùng
  về da_gui, đơn về chờ xác nhận SL, Odoo gắn lại, ghi chú sạch; mở lại lần 2 400. Giao diện: hộp huỷ + gợi ý lý do, danh sách đã huỷ, Mở lại.

## 23/11/2026 — v1.155: Đẩy việc cần giải trình quá hạn sang App Nhiệm vụ eOffice

- Yêu cầu: "kiểm tra logic của app nhiệm vụ: đây các nhiệm vụ cần giải trình quá hạn chờ giải trình."
- Kiểm tra: app chưa từng nối Cổng nhiệm vụ (đã có khoá `bao-hanh-quan-tri` do BOD cấp nhưng chưa dùng) → việc giải trình chỉ hiện trong app.
- Đã làm: `lib/congNhiemVu.ts` (gửi cổng, thử lại lỗi 5xx), `lib/viecGiaiTrinhCong.ts` (tính 1 lần toàn hệ thống bằng đúng luật "Cần giải
  trình", chia cho từng người, gửi ảnh chụp đủ). Cron 15 phút chạy 30 phút / lần; ghi giải trình gửi "xong" ngay. API `GET /buoc/cong-nhiem-vu`
  (+`?xem_truoc=1`), `POST /buoc/cong-nhiem-vu/day`, `/thu`. Cài đặt có thẻ "📲 App Nhiệm vụ eOffice". Khoá nạp vào secret TASK_FEED_KEY.
- Kiểm thử: typecheck + build sạch; chạy 2 truy vấn (chỉ đọc) trên D1 production: 346 việc bước BO + 174 việc bước KTV (cho GS), ~20 nghìn
  dòng đọc / lần; mô phỏng chia: 21 người nhận, nhiều nhất GS Phạm Duy Khánh 172, Phùng Thị Doanh 147, KHO VẬN 3T 108. Kết quả gửi thật: xem dưới.
- Ghi nhận: nhiều việc tồn từ dữ liệu AppSheet cũ (VD thùng "đang gửi về Kho" từ 11/2025) cũng vào danh sách — đúng như màn "Cần giải trình".
  Cổng chỉ hiện 20 dòng / người (gộp "+N việc khác"); lần gửi đầu của app không bắn thông báo.

## 21/11/2026 — v1.154: Hướng xử lý "Dịch vụ tính phí" → MUA HÀNG SỬA CHỮA (+ linh-kien-app v1.548)

- Yêu cầu: "khi admin bh duyệt sẽ chọn loại hình thức tính phí => từ đó suy ra loại đề xuất luôn (song song với hạn bảo hành - ưu tiên cái
  này trước)".
- Đã làm: `loaiDeXuatSuaChua` (backend `lib/doiTac.ts` + bản sao FE `lib/constants.ts`) nhận thêm hướng xử lý: `dich_vu_tinh_phi` → MUA HÀNG SỬA
  CHỮA, xét TRƯỚC trong / ngoài bảo hành; còn lại giữ quy tắc cũ. Áp ở loại gửi kèm khi tạo đơn cấp LK (`loaiDeXuatCuaDonVi`), chi tiết đơn BH
  ("Cấp linh kiện sửa chữa"), hộp phân loại / duyệt, sửa thông tin BH. API `don-vi-sua-chua` vốn đã trả `huong_xu_ly` → app Đặt LK dùng cùng quy tắc.
  Lần cấp đã tạo trước đó giữ loại cũ.
- Kiểm thử: typecheck 0 lỗi. Chưa bấm thử trên giao diện.

## 21/11/2026 — v1.153: Giải trình có phân loại lỗi + bằng chứng

- Yêu cầu: "khi giải trình sẽ thêm lựa chọn: Sau khi giải trình bắt lỗi: lỗi nội bộ, lỗi đối tác, lỗi của tôi, khác. Bằng chứng của việc
  giải trình nếu không phải lỗi của bản thân".
- Đã làm: migration `0046` thêm `giai_trinh_bh.loai_loi` (noi_bo / doi_tac / ban_than / khac), `bang_chung`, `bang_chung_anh` (JSON link Drive).
  `POST /api/buoc/giai-trinh` bắt buộc `loai_loi` (`MISSING_LOAI_LOI`); khác `ban_than` mà không có mô tả lẫn ảnh → `REQUIRE_BANG_CHUNG`; ảnh qua
  `chuanHoaAnh` lên Google Drive trước khi ghi. Nhật ký ghi "[Lỗi đối tác] … | Bằng chứng: … (kèm N ảnh)". Hộp giải trình: 4 nút phân loại,
  khung "📎 Bằng chứng" (mô tả + chụp / chọn ảnh) khi không phải lỗi của mình, dòng nhắc thiếu gì; khối "📝 Giải trình" hiện nhãn phân loại +
  bằng chứng + ảnh thu nhỏ. Hộp giải trình bắt buộc (cổng `REQUIRE_GIAI_TRINH`) dùng chung nên cũng có.
- Kiểm thử: typecheck 0 lỗi; chạy local: thiếu phân loại / thiếu bằng chứng bị chặn, ảnh đi đường tải Drive, mô tả → ghi được, "Lỗi của tôi"
  không cần bằng chứng; giao diện ghi giải trình "Lỗi đối tác" + bằng chứng → hiện đúng ở khối Giải trình. Chưa thử tải ảnh lên Drive thật.
- Ghi nhận: migration 0046 đã được lệnh áp migration của phiên song song (deploy v1.152) áp luôn lên production lúc 10:03.
- Còn dở: báo cáo "Điểm nghẽn & trách nhiệm" chưa thống kê theo phân loại lỗi.

## 21/11/2026 — v1.152: Cảnh báo lần cấp LK chọn "Khác loại gợi ý" (+ linh-kien-app v1.547)

- Yêu cầu: "sẽ cho ktv chọn lại, nhưng trên app đổi trả và app linh kiện, sẽ hiện cảnh báo rất rõ ràng cho các đơn vị, bộ phận liên quan biết
  linh kiện này đang được chọn loại đề xuất khác với đề xuất thực tế phải chọn. (vì trong thực tế, sp hết bảo hành nhưng lk bên trong sp có thể
  vẫn còn bảo hành)".
- Đã làm: migration `0045` thêm `de_xuat_linh_kien_bh.lk_loai_goi_y` + `lk_loai_goi_y_ly_do`, đồng bộ từ `/suachua-partner/don-sc` (`donScLinhKien.ts`).
  `LoaiKhacGoiY` (`TruCongNo.tsx`) hiện chip đỏ ở Cấp linh kiện, Linh kiện của tôi, hộp xác nhận tiêu hao; khối giải thích ở chi tiết đơn BH.
  Việc tạo đơn trừ công nợ vẫn theo loại ĐANG CHỌN (`lk_loai`).
- Kiểm thử: typecheck 0 lỗi. Chưa bấm thử trên giao diện.

## 21/11/2026 — v1.151: Tạo đơn theo mã Lada (chung ô Mã yêu cầu) + tài liệu 5W1H (+ linh-kien-app v1.544)

- Yêu cầu: "Đặt đơn sửa chữa có cho phép tạo từ mã lada không? bổ sung thêm cột nhập mã lada và kéo API theo mã Lada về. nếu không tìm được
  báo không thấy và cảnh báo người dùng tự chịu trách nhiệm (mã lada sẽ không có ký tự SC ở đầu) - tốt nhất là gộp chung trong cùng 1 cột mã
  yc" + "tạo tài liệu html hướng dẫn riêng cho tính năng ưu tiên hiện thị theo mã ID đã đặt hàng và tìm đơn theo mã ID lada ... theo nguyên
  tắc 5W 1H".
- Đã làm: linh-kien-app `GET /api/suachua-partner/lada?id=` (dùng lại `lookupLada` + cache 10 phút, token chỉ nằm bên đó); `lk-theo-case`
  khớp thêm `dat_don_hang.ma_lada`. App này `lib/lada.ts` (`laMaLada` = 1 chữ + ≥5 số, `traLada`, `ladaSnapshot`); `kiemTraCase`: DVBH không
  thấy (hoặc lỗi) mà mã có dạng Lada → tra Lada: thấy → tạo được, lưu bằng chứng; không thấy / lỗi → chặn `LADA_NOT_FOUND` /
  `LADA_KHONG_PHAN_HOI` trừ khi gửi `xac_nhan_lada`. Migration 0044: `phieu_sua_chua_bh.loai_ma`, `lada_tim_thay`. `GET /case-lookup` trả
  `loai: "lada"` + `lada`; "Đồng bộ lại" bằng chứng cũng tra Lada. Giao diện: ô "Mã yêu cầu (case SC… hoặc mã Lada)", khung xanh thông tin
  Lada, khung đỏ + ô tích "tự chịu trách nhiệm"; nhãn "Mã Lada" / "Lada không thấy" ở bảng Admin, dòng ghi chú trong thùng, banner chi tiết đơn.
- Tài liệu `du an sua chua bao hanh/Huong-dan-Uu-tien-LK-va-Ma-Lada_21-11-2026.html` (5W1H, 6 ảnh chụp app chạy thử). Nguyên tắc 5W1H ghi vào
  CLAUDE.md chung (mọi dự án).
- Kiểm thử: typecheck 2 repo sạch; chạy local với Worker giả app Đặt LK: Lada thấy / không thấy (chặn rồi tích thì tạo) / lỗi / mã SC vẫn qua
  DVBH đều đúng, DB lưu `loai_ma` + bằng chứng + nhật ký. Chưa thử với hệ Lada thật (cần deploy linh-kien-app).

## 20/11/2026 — v1.150: Ưu tiên linh kiện đã đặt bên app Đặt LK khi chọn mã case (+ linh-kien-app v1.539)

- Yêu cầu: "khi họ chọn 1 mã ID => ưu tiên hiện top danh sách các mã họ đã đặt hàng bên linh kiện app liên quan đến mã ID đó - chỉ tính mã
  chưa bị hủy hoặc từ chối" (VD app LK đặt A, B, C theo SC123 → KTV gửi BH chọn SC123 → A, B, C lên đầu danh sách linh kiện).
- Đã làm: linh-kien-app `GET /api/suachua-partner/lk-theo-case?case_id=` (khớp `dat_don_hang.ma_yeu_cau_su_co` có index + `dat_don_case`, nhận
  SC / Sc / sc; bỏ đơn trả hàng + đơn 'TN tu choi' / 'Tu choi' / 'Da huy'; gom theo mã LK, cộng SL). App này `GET /api/case-lookup/lk-da-dat?id=`
  chuyển tiếp qua Service Binding `LINHKIEN_SERVICE`. Frontend `useLkDaDat` (trễ 400ms, nhớ theo case trong phiên) + `lkOptionsUuTien`: linh
  kiện đã đặt (có trong danh mục) lên đầu, nhãn "📦 Đã đặt ×SL", dòng nhắc dưới ô chọn. Áp ở: Thêm đơn (desktop + mobile, sau khi mã case
  kiểm tra hợp lệ), Sửa đơn thùng nháp, Tạo đơn dịch vụ / khách lẻ. Không tính theo người đặt (đơn đặt cho case nào cũng tính). Không có migration.
- Kiểm thử: typecheck 2 repo sạch; câu truy vấn chạy trên D1 linh-kien-app thật (case SC261012203 ra 6 linh kiện, 26 dòng đọc). Chưa bấm thử
  giao diện trên bản thật.

## 18/11/2026 — v1.148: Sửa lỗi đẩy tóm tắt theo ca

- Lần cron 11:45 sau deploy v1.147 lỗi "too many SQL variables": câu tính tóm tắt bind danh sách mã ca 2 lần (lô 90 → 180 tham số, D1 tối đa
  100). Giảm lô còn 45 mã ca.

## 18/11/2026 — v1.147: Đẩy tóm tắt gửi bảo hành THEO CA sang DVBH (migration 0043)

- Yêu cầu (bên DVBH, "Quản lý tồn" > Danh sách chi tiết): "Số lk thực tế đã gửi về (dựa theo api bảo hành đã tạo ở tất cả các trạng thái - trừ
  đơn bị từ chối, bị hủy)", "Trạng thái đổi trả BH: trạng thái của đơn gửi đổi trả thấp nhất ... + 1 cột diễn giải", "Tốc độ tồn đổi trả";
  "tận dụng tối đa các API đã có sẵn ... dữ liệu kéo về không dàn trải mỗi 1 báo cáo lại kéo 1 lần".
- Đã làm: `lib/tomTatCa.ts` — bước mới "Đẩy tóm tắt theo ca" trong cron 15 phút (`lib/odooSync.ts runOdooSync`), gửi kèm field `ca` trong
  `POST /api/partner/sync/sua-chua-trang-thai` SẴN CÓ của DVBH (không thêm API/luồng kéo). Mỗi ca: số LK (bỏ thùng huỷ / đơn vị huỷ-từ chối;
  đơn chưa tách = SL khai), số LK theo từng giai đoạn, giai đoạn thấp nhất, lần gửi xe cuối (`ngay_gui_xe`), cờ hoàn tất và thời gian xử lý
  lâu nhất (gửi xe → kết thúc) khi mọi LK đã xong. Chỉ gửi ca có thay đổi (hash trong `ca_tom_tat_sync`), chỉ xét đơn 120 ngày gần đây, ca đã
  xong hết không xét lại trừ khi có đơn mới. Màn Cài đặt hiện thêm số "tóm tắt ca" đã đẩy.
- Kiểm thử: typecheck sạch; chạy hàm tính trên D1 local (38 ca): giai đoạn thấp nhất / số LK đúng; endpoint DVBH local nhận + bỏ bản tin cũ.

## 18/11/2026 — v1.146: Cảnh báo thời gian tồn của thùng hàng

- Yêu cầu: "danh sách các thùng hàng, thêm cảnh báo thời gian tồn cho các vai trò xác định được thùng đang tồn bao lâu rồi mà kho chưa xử lý".
- Đã làm: `GET /api/kho/thung-ton?tt=da_gui|cho_admin` (Kho / Admin BH / qtri, theo miền) đếm 4 mức tồn + thùng lâu nhất; bộ lọc `?ton=` cho danh sách thùng Kho + Admin; xếp thùng cũ nhất lên đầu (trước là mới nhất lên đầu). Giao diện: thanh "⏱ Tồn" (bấm mức để lọc, bấm mã thùng lâu nhất để mở) ở Kho › Đang gửi về Kho, Kho › Chờ bàn giao, Admin › Thùng đang gửi về Kho / chờ tiếp nhận nội bộ; huy hiệu "Tồn x ngày y giờ" theo SLA bước (sửa: trước đây Kho dùng mốc 24h, bước 2 thực tế 48h); ô lọc "Thời gian tồn"; KTV: cột "Bước tiếp" ghi "Chờ Kho nhận · đã gửi x", đỏ khi quá SLA.
- Kiểm thử: typecheck sạch; local: 3 thùng chia đúng 3 mức, thứ tự cũ nhất trước, lọc từng mức đúng, KTV 403; giao diện thanh tồn + bấm "Trên 3 ngày" lọc đúng 1 thùng.

## 18/11/2026 — v1.145: Kho từ chối thùng chưa nhận được hàng + cảnh báo KTV

- Yêu cầu: "ở giai đoạn thùng hàng, KTV gửi hàng, kho có quyền từ chối vì có thể thùng đó chưa gửi về thực tế, hiện trong danh sách chờ làm rối thông tin của kho. Nếu kho từ chối sẽ đẩy cảnh báo nghiêm trọng về cho KTV để KTV nắm được thông tin".
- Đã làm: migration 0042 (`phieu_gui_bh.kho_tc_ly_do/boi/luc/lan`); `POST /api/kho/phieu-gui/:id/tu-choi` (Kho / Admin BH / qtri, đúng miền, lý do bắt buộc): thùng `da_gui` → `nhap`, dòng trao đổi + nhật ký, Web Push ngay cho KTV + người tạo hộ. Số việc `ktv_kho_tu_choi` (menu Gửi hàng, Trang chủ, thông báo 12h mục gấp). Nút "⛔ Chưa nhận được" ở Kho › Đang gửi về Kho (dòng + chi tiết thùng) và Admin "Thùng đang gửi về Kho"; hộp lý do có gợi ý. KTV: thẻ đỏ trên cùng Trang chủ, banner đỏ trong chi tiết thùng, cột "Bước tiếp". Kho thấy nhãn "Từng bị từ chối N lần".
- Kiểm thử: typecheck sạch; local 9/9 API (KTV bị 403, thiếu lý do 400, từ chối 2 lần 400, rời danh sách + số việc Kho giảm, KTV số việc = 1, thùng về nháp kèm lý do, thông báo 12h có mục, gửi lại yêu cầu giải trình bước 1). Giao diện: thẻ đỏ KTV (375px), banner chi tiết thùng, hộp từ chối của Kho → thùng rời danh sách.
- Còn dở: chưa báo huỷ sang khovan (thùng bên đó vẫn "chờ xử lý"); chưa thử push trên điện thoại thật.

## 17/11/2026 — Tạo bộ tài liệu tổng hợp

- Yêu cầu: "dựa theo nguyên tắc tạo 3 file bắt buộc, rà soát toàn bộ các repo và tạo 3 file rồi đẩy lên repo etx87".
- Tạo `nhat_ky_lam_viec.md` (file này), `TONG_HOP_LOGIC.md`, `SRS_tong_hop.md`.
- Phần "Lịch sử dựng lại từ Git" bên dưới sinh tự động từ commit (bỏ commit gộp nhánh + commit tự động Workflow Mây). Từ nay ghi tay mục mới ở trên.

## Lịch sử dựng lại từ Git (290 commit, 2026-09-02 → 2026-11-17)

### 2026-11-17
- docs: ghi nhan deploy v1.144 (`3ade3fa`)
- v1.144: Dien giai MISA phieu tra lay ten KTV gan nhat theo ma (doi ten tram Odoo lam 39/200 ma co nhieu ten) (`743bc7b`)

### 2026-11-16
- docs: ghi nhan deploy v1.143 (`c0eaad4`)
- v1.143: HO TRO SUA CHUA 0 DONG van xac nhan xac (khong tru cong no), gui kem loai de xuat khi tao don cap LK (khong phu thuoc tra nguoc), hop de xuat ghi dung loai, tai lieu huong dan cap LK sua chua / duyet xac / tra xac / tru cong no (`21f8636`)
- docs: ghi nhan deploy v1.142 (`60db4fe`)
- v1.142: Hang + Doi tac don BH (danh muc doi tac, lay tu CRM, bat buoc khi giao NV sua chua), loai cap linh kien theo doi tac/bao hanh, chi CONG NO SUA CHUA xac nhan tieu hao, sua/huy xac nhan tieu hao truoc khi KT chot, vai tro Tra xac theo doi tac (`6918b97`)
- docs: ghi nhan deploy v1.141 (`24d935c`)
- v1.141: Chan tao trung don cung ma case + cung linh kien (tru don cu bi tu choi / huy) - canh bao do tren form them don, ap ca don tu Odoo va sua don (`2acd87c`)
- docs: ghi nhan deploy v1.140 (`2603371`)
- v1.140: NV bat buoc xac nhan Da nhan linh kien truoc khi dong don sua chua (dong don chua xac nhan -> canh bao, tu xac nhan da nhan du), Cap LK tach tab NV dang giu / Cho Admin xac nhan (don sua xong), so viec chi dem don sua xong (`35bacfb`)
- docs: ghi nhan deploy v1.139 (`819db88`)
- v1.139: Tru cong no sua chua cho NV - Admin BH xac nhan tieu hao tung lan cap (dung / tra kho / xac), tu tao don TRU CONG NO - SUA CHUA + TRA HANG CONG NO - SUA CHUA ben app Dat LK, man Linh kien cua toi, dung thao tac KT cap linh kien o app doi tra (migration 0040) (`b351a5c`)
- docs: phan tich luong tru cong no sua chua cho NV sua chua (chua sua code) (`9f18477`)
- docs: ghi nhan deploy v1.138 (`ed7559b`)
- v1.138: Import ket qua xac hang loat bang Excel (file mau 3 sheet Nhap lieu / Huong dan / Thung dang mo, xem truoc + ap dung) + nut Tai Excel theo bo loc o Don BH, Tra xac, Cap linh kien (`77d480a`)
- docs: ghi nhan deploy v1.137 (`2bba183`)
- v1.137: Tra xac - them xac linh kien sau sua chua (de xuat cap LK da xuat), nut hang loat Xac da tieu huy / That lac / Khong co xac, loc ngay xu ly tu-den, nhom theo ma SC, o tim gon (migration 0039) (`194dc1d`)
- docs: ghi nhan deploy v1.136 (`54c1e29`)
- v1.136: Tra xac - 3 che do xem Danh sach / Theo KTV / Theo linh kien (chon ca nhom de tao thung) + loc kieu Excel (LK A/B/C, KTV, mien, case, mo ta, thoi gian, sap xep) (`cc811b7`)
- v1.135: nang so phien ban (trung so v1.134 voi phien song song) + ghi nhan CLAUDE.md (`4502a27`)
- v1.134: sua index dem 'Don cua toi' (615k -> 2,2k rows/lan), tu dong xac nhan phieu tra KTV sau 14 ngay + dong phieu AppSheet, bo bat buoc giai trinh khi KTV bam Da nhan, 'Buoc dang dung' mac dinh an - chi tai khi mo (`daa72a2`)
- docs: ghi nhan deploy v1.134 (`8cda335`)
- v1.134: Don bao hanh - loc kieu Excel cho moi tab (ca che do Theo KTV / Theo linh kien), thanh loc cu an sau 'Bo loc nhanh', them 3 tab Don xong trong ngay / Don xong / Don huy-tu choi (khong dem, 20 dong/trang) (`9ce2aac`)
- v1.133: Cap linh kien sua chua chuyen han sang app Dat linh kien - de xuat moi tao ngay don CONG NO SUA CHUA ben do qua API, sua LK/SL va huy khi Ke toan chua xu ly, dong bo trang thai 2 chieu (ca don dat ben linh-kien-app), dong luong cap cu cho don moi (migration 0038) (`8271fb1`)
- v1.132: API goi y don bao hanh tra them ten san pham + ten khach (tu bang chung case / danh ba khach hang) (`6f39b86`)
- docs: ghi nhan deploy v1.131 (`af15873`)
- feat: API goi y don bao hanh cho linh-kien-app (CONG NO SUA CHUA) - GET /api/partner/sync/don-vi-sua-chua (v1.131) (`26b961d`)

### 2026-11-15
- docs: ghi nhan deploy v1.130 (`692ee24`)
- feat: quan tri theo buoc vong 2 - loc buoc dang dung moi danh sach, ly do cham theo buoc, bat buoc giai trinh buoc KTV, tam dung/gia han dong ho (v1.130) (`e89bea8`)
- docs: ghi nhan deploy v1.129 (`a29beab`)
- feat: thong bao tong hop 12h theo vai tro (Web Push + chuong) + bao cao Diem nghen & trach nhiem (v1.129) (`72212e6`)
- docs: ghi nhan deploy v1.128 (`5c2098d`)
- feat: quan tri theo buoc - 11 buoc co SLA rieng, giai trinh theo trach nhiem (KTV/TNGS/BO), loc buoc dang dung, tai lieu HTML (v1.128) (`72ed4a5`)

### 2026-11-14
- docs: ghi nhan deploy v1.127 (`fcbaef3`)
- feat: gom giai doan don BH thanh 9 nhom theo luong, bang Moi giai doan loc kieu Excel + tai Excel (v1.127) (`56ed840`)
- perf(d1): menu KTV / loc giai doan loc truoc bang index, o loc cot 1 cau json_group_array, menu KTV dung tu tai khi tab an; kem bang kieu Excel + kiemTraCase da chay tu v1.125 (v1.126) (`206876f`)

### 2026-11-13
- docs: ghi nhan deploy v1.125 (`5f468f0`)
- feat: giao dien Tao don thu cong 95% man hinh, 2 cot, chon KTV / khach bang danh sach (v1.125) (`e706916`)
- docs: ghi nhan deploy v1.124 (`a85745a`)
- feat: tao don thu cong - tao ho KTV hoac khach le / NPP + danh ba khach hang (v1.124) (`244121c`)
- docs: ghi nhan deploy v1.123 (`4e6fbe9`)
- feat: bao cao BO dem ca NV sua xong ben AppSheet vao cot Tu AppSheet (v1.123) (`79de827`)
- docs: ghi nhan deploy v1.122 (`c9bc81e`)
- feat: Admin BH tu choi tiep nhan thung - Kho / KTV phan hoi, 7 ngay tu huy, rut lai (v1.122) (`743cb01`)
- docs: ghi nhan deploy v1.121 (`8923433`)
- feat: ten hien thi uu tien ma CRM danh ba KTV > ETX > Admin khai bao (v1.121) (`163b6c9`)
- docs: ghi nhan deploy v1.120 (`88faec2`)
- feat: bao cao BO tu tinh 1 lan / ngay, luu sync_state + nut Tinh lai (v1.120) (`8964b02`)
- docs: ghi nhan deploy v1.119 (`1fa06ca`)
- chore: tang phien ban v1.119 (bao cao BO bang chung, trung so voi v1.118 tra xac) (`6d4709f`)
- feat: bao cao BO 1 bang chung, gop theo phong ban / tach theo nhan vien (v1.118) (`95e19ed`)
- docs: ghi nhan deploy v1.118 (`eaf6fe6`)
- feat: module tra xac linh kien - thung tra xac cho nha may, ma EO, Ke toan duyet (v1.118) (`c878dcf`)
- docs: ghi nhan deploy v1.117 (`be491e5`)
- fix: bao cao BO tinh viec sua chua cho NV duoc giao (v1.117) (`ed37cf6`)
- docs: ghi nhan deploy v1.116 (`a0a19c0`)
- fix: menu 2 (danh sach KTV) chi hien o man xu ly danh sach don (v1.116) (`104d4dd`)
- docs: ghi nhan deploy v1.115 (`6600e17`)
- feat: bao cao ket qua lam viec BO theo thang (v1.115) (`4eebe6d`)

### 2026-11-12
- docs: ghi nhan chuyen xong anh cu sang Google Drive, D1 con 29.9 MB (`7cf4d47`)
- feat: anh luu tren Google Drive (qua linh-kien-app), chuyen dan anh cu khoi D1 (v1.114) (`a248b86`)
- docs: ghi nhan deploy v1.113 (`4e4e198`)
- feat: Don cua toi tach tab Huy / tu choi khoi Da xong (v1.113) (`7543a2d`)
- feat: day phieu cap linh kien sang linh-kien-app thanh don SUA CHUA TAI KHO chi xem (v1.112) (`d4e1f23`)
- docs: ghi nhan deploy v1.111 (`7bd55db`)
- feat: GS bo sung thong tin thay KTV khi don cho KTV bo sung (v1.111) (`ced3267`)

### 2026-11-11
- docs: ghi nhan deploy v1.110 (`5011797`)
- fix: gui don co anh khong chan 60s, hien % tai anh len, nen anh nho hon (v1.110) (`abff87d`)
- docs: ghi nhan deploy v1.109 (`04a1375`)
- fix: phieu thung ma linh kien dai khong xuong dong (v1.109) (`42e472f`)
- docs: ghi nhan deploy v1.108 (`debcb83`)
- feat: tab Thung nhap cua KTV cho Admin / Kho / GS + nut tai PDF phieu thung (v1.108) (`2e63ffa`)
- docs: ghi nhan deploy v1.107 (`6eca146`)
- fix: phieu in thung giu nguyen bo cuc ban xem web (v1.107) (`bf6ad4f`)
- docs: ghi nhan deploy v1.106 (`fefe0cc`)
- fix: phieu in thung vo kho khi in / luu PDF (v1.106) (`4fd09b1`)
- docs: ghi nhan deploy v1.104 + v1.105 (`e035629`)
- feat: Ke toan sua / bo sung ma PXK cap linh kien khi Kho chua xu ly (v1.105) (`fbc93d1`)
- feat: in phieu danh sach don gui kem thung hang (v1.104) (`03d1660`)
- docs: ghi nhan deploy v1.103 (`b63270f`)
- feat: man Logic he thong cho vai tro BO (v1.103) (`0ea39a0`)
- docs: muc 12 logic van hanh & lich chay tu dong cho vai tro BO (`f5666c0`)
- docs: trang HTML mo ta luong quy trinh tong bao hanh doi tra (`c6ecba3`)
- docs: trang HTML mo ta luong cap linh kien bao hanh (`a756ca7`)
- docs: ghi nhan deploy v1.102 (`bf3da6b`)
- fix: xoa don co anh trong thung nhap bi INTERNAL_ERROR (v1.102) (`632b76f`)

### 2026-11-10
- docs: ghi nhan deploy v1.101 (`e38c317`)
- feat: NV nop ket qua - nut Da ban giao may (ket thuc luon) + sua o anh chong nhau (v1.101) (`aeb06b2`)
- docs: ghi nhan deploy v1.100 (`9a1adb5`)
- feat: Admin BH nop ket qua sua chua ho NV (v1.100) (`0e589d9`)

### 2026-11-09
- docs: ghi nhan deploy v1.099 (`14bc8c3`)
- feat: huy/tu choi don - ly do bat buoc ca nut Huy do khong co hang + ghi chu tuy chon (v1.099) (`51f6218`)

### 2026-11-08
- docs: ghi nhan deploy v1.098 (`da4ebc4`)
- fix: bam don trong thung/phieu tra mo long chuyen chi tiet sang don do (v1.098) (`995ed08`)
- docs: ghi nhan deploy v1.097 (`ab461e2`)
- feat: bam don trong phieu mo UI chi tiet (ca KTV) + tra DVBH chuan hoa ma case chu hoa (v1.097) (`524e4f8`)
- docs: ghi nhan deploy v1.096 (`31770ca`)
- fix: 'Them vao phieu' treo tren dien thoai - gioi han thoi gian doc anh/gui don/tra case DVBH, bao loi ro, mo lai nut (v1.096) (`0a72d06`)

### 2026-11-06
- feat: mo thang theo ID tren duong dan /DH-..(-n) /BH-.. /TR-.. (v1.095) (`9550388`)
- docs: ghi nhan deploy v1.094 (`2d1e8b0`)
- ui: ma case noi bat trong khoi Khach hang & case (v1.094) (`4a47617`)
- fix: Kho/Ke toan mo duoc chi tiet don + bao loi thay vi quay vo han (v1.093) (`4e42fba`)
- docs: ghi nhan deploy v1.092 (`339adec`)
- perf: Cap LK chi dem cac tab con viec (v1.092) (`6e8d2c4`)
- docs: ghi nhan deploy v1.091 (`8335875`)
- feat: Cap LK dem theo ca, Kho gom theo phieu PXK, ma case khong phan biet hoa/thuong (v1.091) (`ab3d8cd`)
- fix: case-timeline loc log phieu dung chung + luong quy trinh tung don vi (v1.090) (`975d293`)
- feat: API doi tac case-timeline cho dvbh (luong gui bao hanh cua 1 ca) (v1.089) (`389b62b`)

### 2026-11-05
- docs: ghi nhan deploy v1.088 (`c5fa8af`)
- fix: chuan hoa anh truoc khi tai + hien ly do khoa nut them don (v1.088) (`d33c184`)
- docs: ghi nhan deploy v1.087 (`893bb88`)
- fix: o anh tach Chup anh / Chon anh co san tren dien thoai (v1.087) (`a381e25`)
- docs: ghi nhan deploy v1.086 (`4fd8a07`)
- feat: menu KTV dem theo tab Cap linh kien + ma DH phieu tra mac dinh = ma phieu (v1.086) (`51f4f93`)
- docs: ghi nhan deploy v1.085 (`0a4fd68`)
- feat: menu KTV dem theo tab dang mo (v1.085) (`87824d0`)
- docs: ghi nhan deploy v1.084 (`a1c6bfa`)
- feat: Admin lui don cho xac nhan hoan tat ve buoc NV sua, bo de xuat tat (v1.084) (`12175e7`)
- docs: ghi nhan deploy v1.083 (`d868b9e`)
- feat: Admin BH de xuat linh kien khi don cho xac nhan hoan tat (v1.083) (`85f1561`)
- docs: ghi nhan deploy v1.082 (`a61ab40`)
- fix: Admin he thong thay nut thao tac trong UI chi tiet don (v1.082) (`5c59836`)
- docs: ghi nhan deploy v1.081 (`ab5dc21`)
- fix: KTV dang nhap lan dau tu phan mien ngay (v1.081) (`9689d2d`)
- docs: ghi nhan deploy v1.080 (`1b27f8a`)
- feat: tu phan mien tai khoan KTV theo khu vuc danh ba linh-kien-app (v1.080) (`919b747`)
- docs: ghi nhan deploy v1.079 (`2f220b1`)
- feat: man Nguoi dung hien ten theo danh ba KTV (ma) Ten (v1.079) (`4ee0b87`)
- docs: ghi nhan deploy v1.078 (`7f121b9`)
- fix: o Duyet / Mien man Nguoi dung khong bi co mat chu (v1.078) (`8e13c44`)
- docs: ghi nhan deploy v1.077 (`31bab8a`)
- fix: ghi chu ma KTV chung email + tang toc bo sung KTV trien khai (v1.077) (`3b13baf`)
- docs: ghi nhan deploy v1.076 (`0134d2e`)
- feat: KTV trien khai duoc tao don + KTV tao ho KTV khac (v1.076) (`997ae22`)

### 2026-11-04
- feat: dong bo tai khoan voi danh ba KTV / ETX, ten cong ty thay ten Google (v1.075) (`be71637`)
- feat: Kho thay menu Cap linh kien sua chua (v1.074) (`3c41eb4`)
- docs: ghi nhan deploy v1.073 (`da3cfaf`)
- feat: phieu cap linh kien - giai doan Kho cho in / da in / da xuat sau KT, Kho thay phieu cap LK (v1.073) (`213b1d4`)
- v1.072: TopBar - loi chao / ten dung ten tai khoan tren he thong (ETX nhan su > danh ba KTV > ten Google) thay vi ten Google (`e41a2eb`)
- docs: ghi nhan deploy v1.071 + linh-kien-app v1.437 (`9e6ce01`)
- feat: thieu hang bao hanh - ly do cham 'Khong co linh kien'/'Het hang ton kho' tu tao ticket ben linh-kien-app, trang thai bao nguoc ve don goc (v1.071) (`0936524`)
- docs: ghi nhan deploy v1.070 (`e6b137e`)
- feat: menu 2 danh sach KTV dang gui don, bam ten de loc (v1.070) (`2ab6123`)
- docs: ghi nhan deploy v1.069 (`101a52a`)
- feat: KT gom viec ve menu Phieu tra (cap linh kien theo case), Kho trang thai in phieu + tach 2 tab (v1.069) (`9c6ac62`)
- docs: bo sung 166 don AppSheet con sot (don bh fix 2) (`a3216e2`)

### 2026-11-03
- docs: ghi nhan deploy v1.068 (`fe1c978`)
- fix: KTV co nhieu ma trong danh ba bi bao nham Sai ma su vu (v1.068) (`7484152`)
- docs: sua 282 don AppSheet ma case NHAP MA THU CONG (`b9eb098`)
- docs: ghi nhan deploy v1.067 (`28a39c3`)
- feat: loc nguoi chi hien ten, case trong ngay chua dong bo DVBH van tao (chua xac minh), chon copy le ma yeu cau (v1.067) (`e6a936d`)
- docs: ghi nhan deploy v1.066 (`8480f41`)
- feat: lui lai don, KT tru cong no, KT xac nhan cap linh kien, SL don vi 1/N, ten theo ETX, doi LK B/C hang loat (v1.066) (`9241fc9`)

### 2026-11-02
- docs: ghi nhan deploy v1.065 (`95672f5`)
- feat: Don bao hanh xem nhom theo KTV / linh kien + SL dat, SL duyet, serial, ngay mua, ngay SX (v1.065) (`aad509b`)
- docs: ghi nhan deploy v1.064 (`07266ba`)
- feat: Ma yeu cau theo linh kien duoi Dien giai MISA trong chi tiet phieu tra (v1.064) (`891a4d3`)
- docs: ghi nhan deploy v1.063 (`5bdc209`)
- feat: Ke toan nhap / sua ma MISA phieu tra truoc khi Kho xu ly (v1.063) (`9799334`)
- docs: ghi nhan deploy v1.062 (`8d0e641`)
- feat: Kho / Admin BH nhan truc tiep thung nhap cua KTV, bo qua buoc gui (v1.062) (`c372319`)
- docs: ghi nhan deploy v1.061 (`6c71b0e`)
- feat: Dien giai MISA trong chi tiet phieu tra (ma kho MN 6803 / MB 6804, ten KTV theo CRM, danh sach MYC) (v1.061) (`8c8619b`)

### 2026-11-01
- docs: ghi nhan deploy v1.060 + linh-kien-app v1.432 (`995254b`)
- feat: GS phu dong bo tu linh-kien-app (khu vuc chon tren tai khoan GS), nguon khu_vuc_gs_bh, dong bo moi gio (v1.060) (`e65d4f0`)
- docs: ghi nhan deploy v1.059 (`a7b3e13`)
- feat: 1 khu vuc nhieu Giam sat cung phu trach - tich chon nhieu GS, GS chinh (v1.059) (`c7a84f2`)
- docs: ghi nhan deploy v1.058 (`66f6e76`)
- feat: nut File import Odoo chuyen sang man Phieu tra, mac dinh chi xuat don da xu ly xong (v1.058) (`bd962c8`)
- docs: ghi nhan deploy v1.057 (`b5c8c2e`)
- feat: danh gia lech linh kien A/B/C + chon khoang ngay cho bo loc thoi gian (v1.057) (`bcfebe5`)
- docs: ghi nhan deploy v1.056 (`a915e53`)
- feat: loc giai doan (co nhom da sua xong / dang gui KTV...) o tab Moi giai doan man Don bao hanh (v1.056) (`2a88b20`)
- docs: ghi nhan nhap lan cuoi du lieu AppSheet (01/11/2026) (`43b36a0`)

### 2026-10-31
- docs: ghi nhan deploy v1.055 (`1f89372`)
- feat: bam don trong thung nhap de sua linh kien A, so luong, mo ta loi, loai doi tru (v1.055) (`8ca95b8`)
- docs: ghi nhan deploy v1.054 (`67aea83`)
- feat: KTV mo thang phieu tra tu the don dang tra ve (nhieu lan tra cho chon), bao thieu theo tung mon, Kho danh gia that lac theo mon (v1.054) (`82cc416`)
- docs: ghi nhan deploy v1.053 (`1bbb246`)
- fix: 3 diem giao dien KTV - nut Kiem tra khong cat chu, form Bo sung gui kem anh, nhac kiem tra thong tin xe tu dien (v1.053) (`b4342f9`)
- docs: ghi nhan deploy v1.052 (`1ec4eef`)
- docs: tai lieu huong dan KTV hien truong co anh + kich ban quay video; fix: chi tiet thung hien dung giai doan don da tra (v1.052) (`acee82c`)
- docs: ghi nhan deploy v1.051 (`f9ddc6d`)
- feat: gop man hinh trung chuc nang thanh 4 man chung co tab theo giai doan - Thung hang / Don bao hanh / Phieu tra / Quan tri, link cu tu chuyen tiep (v1.051) (`60b2484`)
- docs: ghi nhan deploy v1.050 + phuong an gop man hinh trung chuc nang (`aa301e6`)
- feat: bo loc Canh bao / Thoi gian / LK A-B-C cho moi danh sach + tim khong dau theo case, ten khach, linh kien (v1.050) (`4f824b7`)
- docs: ghi nhan deploy v1.049 (`c6a5433`)
- fix: bo cuc dien thoai + may tinh - het tran ngang, the/bang gon, loc thu gon tren dien thoai, cot SLA bang Admin (v1.049) (`6361bb9`)

### 2026-10-30
- docs: ghi nhan deploy v1.048 (`a318a2c`)
- feat: giao dien mobile KTV - Viec cua toi, Don cua toi (gom don chua ve Kho), Gui hang 2 tab, nhan hang dang the, chon nhanh ma case (v1.048) (`eb6a777`)
- docs: ra soat giao dien mobile KTV hien truong (11 van de + phan bien + de xuat) (`33a22b1`)
- docs: ghi nhan deploy v1.047 (`e0a1301`)
- feat: bao khovan khi Admin BH tiep nhan, FAST ghi B=A, cong case mem khi DVBH loi, huy hieu "Lan N" (v1.047) (`da0ecfc`)

### 2026-10-29
- docs: ghi nhan deploy v1.046 (`3d7c035`)
- feat: 3 linh kien cua don - KTV chon (A) / thuc te gui ve (B, quan ly xac) / doi moi (C) (v1.046) (`f7b1225`)

### 2026-10-27
- feat: doi ten trang web thanh 'Bao hanh doi tra 3T' (v1.045) (`f4948a9`)

### 2026-10-21
- docs: ghi nhan deploy v1.044 (`fb8b12e`)
- feat: KTV chon mien kho nhan thung (gui khac khu vuc) (v1.044) (`6250e7d`)
- feat: keo khu vuc phu trach cua tai khoan nhan su tu linh-kien-app 1 lan/ngay + dong bo tay, tu suy mien (v1.043) (`85a2b99`)
- feat: tab Da xu ly cho Ke toan (phieu tung duyet/tu choi/day nguoc) (v1.042) (`5dbe2ac`)
- docs: ghi nhan deploy v1.041 (`0d68d17`)
- feat: tim kiem cho cac danh sach con sot (thung cho nhan noi bo, thung dang gui ve Kho, tab Odoo Da gui/Huy bo, Giam sat khu vuc) (v1.041) (`3dd921a`)
- feat: bam thung cho tiep nhan de mo xem ben trong va tiep nhan ngay trong chi tiet (v1.040) (`8d2eafd`)
- fix: loc phieu tra loi ambiguous column trang_thai (v1.039) (`4de1a2f`)
- feat: bo loc + tim kiem cho moi bang danh sach don/phieu, ghi chu khi NV bao ket qua sua chua (v1.038) (`4cf9b68`)
- feat: menu rieng KTV dang sua cho Admin BH (v1.037) (`a1b3129`)
- feat: Admin BH tao de xuat linh kien thay NV sua chua (v1.036) (`7ae6278`)
- docs: ghi nhan deploy v1.035 (`674c484`)
- feat: 10 yeu cau di tat luong - tim don Odoo, Admin tao ho/nhan ho Kho bo qua Kho, tu luu bang chung case dvbh, FAST doi moi mac dinh tra xac doi tac, MISA khong bat buoc, menu Phieu da gui ke toan, NV sua xong day thang sang Kho, tra cuu moi giai doan (v1.035) (`f9b8377`)

### 2026-10-19
- docs: ghi nhan deploy v1.034 (`824bae4`)
- feat: man len phieu tra - bang nhom theo KTV + tao nhieu phieu, sua phieu (them/bot don, doi linh kien) toi khi KT duyet, Kho/KT day nguoc, bo loc tim kiem (migration 0015, v1.034) (`7a93279`)
- docs: don 7 thung test khovan, xu ly xac tra doi tac, sua PAXL, nhap 82 de xuat linh kien AppSheet (khong doi code) (`27c274b`)
- docs: tai lieu huong dan Word co anh minh hoa cho vai tro KTV (khong doi code) (`3bfe9ab`)
- docs: xoa du lieu test production + nhap 656 don bao hanh that tu AppSheet (khong doi code) (`1ce1dce`)
- feat: file import Odoo mac dinh khoang ngay -3 .. +1 (v1.033) (`7533966`)

### 2026-10-16
- feat: bo loc danh sach nguoi dung (duyet / khoa / vai tro / mien / ETX), loc o server (v1.032) (`bef5377`)
- feat: tu duyet tai khoan co tren ETX nhan su, tu khoa khi nghi viec / tu mo khi di lam lai (danh ba ETX lay tu linh-kien-app), the dong bo ETX o Cai dat + nhan ETX o Nguoi dung (migration 0014, v1.031) (`b79afb1`)

### 2026-10-13
- docs: dieu tra dong bo khu vuc KTV tu linh-kien-app (nguon thieu khu_vuc_ma, khong phai loi dong bo) (`de11bc0`)

### 2026-10-12
- docs: ket qua bo sung ID import Odoo sau deploy v1.030 (`6a7b7fc`)
- fix: cron Odoo bo sung External ID (ma_import_odoo) cho don keo ve truoc 10/10 - hoi lai dvbh theo ?ids=, con tro rieng (v1.030) (`049c17d`)
- docs: ghi nhan da deploy v1.028-v1.029 len production (migration 0012 + 0013) (`3b93543`)
- feat: de xuat linh kien sua chua (NV xin cap = don con cua don bao hanh, Admin BH len MISA roi cap / tu choi, khong gioi han so lan, man Cap linh kien sua chua) + NV nop 4 ket qua (Da sua xong / Khong sua duoc / Khong co loi / Chi kiem tra tu van, cot moi ket_qua_nv) + Kho ghi phuong an xu ly khi gui that bai (migration 0013, v1.029) (`607af79`)
- feat: lam not de xuat ra soat Admin BH (o tim tu khoa, tiep nhan nhieu thung + sua ket ly do cham, xac nhan hoan tat hang loat, ten khach + badge Het BH tu bang chung case, cot so don) + Kho danh gia khieu nai khong nhan duoc hang (gui thanh cong / that bai - trang thai gui_that_bai) + ghi nhan so tien thu hoi tu hang (migration 0012, v1.028) (`fd08deb`)
- feat: giao truc tiep tu lay ten KTV, nho cach giao hang tren may, nut Luu nhap gui sau, canh bao don ton + thoi gian xu ly TB theo vai tro, lich su bao hanh theo Serial / ID case (v1.027) (`a17ca20`)

### 2026-10-11
- feat: danh muc linh kien tai xlsx / import thang BH + phan loai / sua phan loai tay ca dong dong bo, phan loai day nguoc ve linh-kien-app chi dong co thay doi (service binding LINHKIEN_SERVICE, cron gui lai), an menu Mua hang (v1.026) (`f0e3c76`)
- feat: chia 2 mien Bac/Nam + chua khai bao - don tu gan mien theo khu vuc KTV, nguoi xu ly gan mien phu trach, loc hang doi, doi mien + chuyen luon KTV, tu khoa o Cai dat (v1.025) (`bd70d3d`)
- feat: hinh thuc gui 'Giao truc tiep' (an DVVC/van don, nhan Nguoi giao hang/Ngay giao), khoi van chuyen: hinh thuc + ngay gui hang 1, 3 o con lai hang 2 (v1.024) (`e6a0e7c`)
- feat: sidebar gon - moi muc chi con ten + so viec (bo icon, dong mo ta), nhom vai tro ten + tong, thu gon dong 34px (v1.023) (`47b23c9`)
- feat: moi UI chi tiet (don/phieu gui/phieu tra) chiem 95% rong x 95% cao man hinh desktop, cot nhat ky 440px tu xl (v1.022) (`426c35d`)
- feat: UI chi tiet don bao hanh tat ca trong mot - tien trinh 8 buoc + dang o, lien ket xem nhanh tai cho (phieu gui/don cha/phieu tra/Odoo), toi da 2 lop modal, khach hang & case co han BH + xem them, nguoi lien quan, trao doi ngay trong chi tiet, nut sao chep (v1.021) (`112fa7f`)

### 2026-10-10
- feat: dong bo toan bo UI chi tiet (phieu tra, phieu gui) theo khuon 2 cot, DetailParts dung chung, nhat ky + tien do phieu gui, Kho nhap van don, Esc chi dong modal tren cung (v1.020) (`c70d492`)
- feat: thiet ke lai UI chi tiet don bao hanh - modal cao theo noi dung, 2 cot, khoi tom tat + xu ly chi truong co gia tri, don vi cung lo, nhat ky gop co tab loc (v1.019) (`c0fffeb`)
- feat: menu chia nhom theo vai tro, dem so viec tung vai tro + tung muc (cong nhieu hang doi), huy hieu so tren BottomNav (v1.018) (`37b52a9`)
- feat: giao dien web gon - bang toi da 2 dong (~30px), 20-25 dong/man hinh, topbar 1 dong, card/thanh loc/khoi phia tren thu gon (v1.017) (`356483b`)

### 2026-10-09
- feat: ten thay gmail, nhac Kho cho ban giao Admin BH, xac nhan SL hang loat, nut thao tac sau ma ID, bo loc 6 tieu chi + chon tat ca o bang Admin BH, nhat ky co dau (migration 0009) (v1.016) (`291f755`)
- docs: tai lieu huong dan co hinh anh cho vai tro Admin bao hanh (PDF + HTML) (`37a8fdc`)
- feat: tai file import ket qua ve Odoo (ID/Trang thai/Ngay hoan thanh/Ghi chu), dong bo ma_import_odoo (migration 0008) (`3359a2c`)
- feat: don Odoo - doi ten 'Huy don loi', tach 3 tab Chua gui / Da gui (phan trang server) / Huy bo, 20 don/trang (v1.015) (`f95d5e2`)
- feat: don Odoo cho gui - xac nhan 'khong gui' (tao nham tren Odoo) + mo lai, bao trang thai khong_gui ve dvbh (v1.014) (`83d60b8`)

### 2026-10-05
- feat: phan trang 20 dong (bang Admin theo don cha), cot Phan loai LK tu linh-kien-app, canh bao doi de xuat KTV, chon xu ly xac 1 lan khi Doi moi nhanh + FAST hang loat (v1.013) (`95c2f47`)
- fix: ra soat Admin BH - tran 100 don cha, FAST Tu choi hoi ly do huy, hang loat theo de xuat doi tru + gop phieu tra, gui duyet tu luu ma, top linh kien tinh ca don doi moi (v1.012) (`f27191c`)
- feat: nut Kiem tra ma case, nho nha xe theo KTV, ten (ma) linh kien, link CRM, top linh kien 30 ngay, cache danh muc + tim khong dau, tao thay khi case lech KTV (v1.011) (`01245a4`)
- fix(ui): modal nho bi gian het man hinh (lop Tailwind ghep dong), danh sach SearchableSelect bi cat trong modal (portal), icon vien trang (v1.010) (`1b259ce`)
- docs: ghi nhan cron Odoo production da chay sau khi deploy lai (`ae7ff21`)
- feat: sap xep lai menu Admin theo quy trinh + Che do test (xem thu vai tro / xem nhu gmail nguoi dung that) (v1.009) (`d44d2bd`)

### 2026-10-04
- feat: keo don bao hanh Odoo tu dvbh (cron 15 phut), KTV chon don vao thung, day trang thai gui sua nguoc ve dvbh (v1.008) (`0a74bbc`)
- feat(ui): ap dung design system App Khieu nai (xanh la) + SLA bo Chu nhat + sua gui phieu rong/tu dong gop (v1.007) (`b070771`)

### 2026-09-09
- feat: link truy cap truc tiep 1 phieu tra theo ID (v1.006) (`cab78a2`)

### 2026-09-08
- fix(ux): ra soat UX toan he thong theo vai tro - sua 14/16 phat hien (v1.005) (`ee2ae6e`)
- feat: bo sung "Xac nhan ket thuc" + "Kho xac nhan ho" cho don TR-, tra xac cho doi tac (`a34b43d`)
- chore: cap nhat icon PWA (apple-touch-icon, icon-maskable-512) (`9ae1d31`)
- feat: partner routes cho khovan goi vao thay Kho thao tac (nguyen tac Kho chi qua app kho van) (`a06f9b9`)

### 2026-09-07
- fix: khong tao phieu nhap thua + day khovan tre + sua layout mobile de chong (`cde1579`)
- fix: sua loi FK "tao ho don" cho KTV chua dang nhap + them module Giam sat khu vuc (`f95a73b`)
- feat: báo trước thùng hàng "chờ xử lý" sang khovan lúc tạo + API tra cứu lại theo ID (`1e9de56`)

### 2026-09-06
- Them muc menu "Mua hàng" tro sang linhkien.dichvu3t.workers.dev (`244c250`)

### 2026-09-05
- v1.002 - Tao ho don bao hanh + ma su co bat buoc/khop KTV + UI to hon + fix linh kien mobile (`acfe9a1`)
- Hien thong bao phien ban he thong o goc duoi-trai sidebar + chot quy uoc versioning (`ff6ad4b`)
- Nut Cai dat vao man hinh chinh chu dong (khac shortcuts thu dong cua manifest) (`610e417`)
- Phan trang that (server LIMIT/OFFSET) cho toan bo bang du lieu (`49859c7`)

### 2026-09-04
- Module quan ly danh sach KTV (#/qtri/ktv) - vá gap tu dong duyet tai khoan (`a147d61`)
- QA vong 4: anh khi KTV tao don + man mobile rieng cho Them don bao hanh (`ab89636`)
- QA vong 3: case-lookup autocomplete + QR that + SearchableSelect + phan trang linh kien (`ed56843`)
- QA vong 2: port dung 3 khoang cach thuc su voi prototype-html (`426ea61`)
- Admin (la_qtri) thanh superuser - nhin/thao tac duoc moi module (`c2b5850`)
- CLAUDE.md: ghi lai deploy that dau tien len production (Worker suachua) (`18f8c92`)
- Don dep AppSheet export cu, cap nhat wrangler.jsonc voi D1 database_id that (`15fcb3d`)
- DEPLOY.md: cap nhat checklist khop voi trang thai that (Giai doan 3-6 da xong) (`aa859f4`)
- Giai doan 6: PWA/mobile co ban (icon that, manifest, service worker) (`d76ce46`)
- Giai doan 4: Toan bo 13 man hinh frontend that (React) cho Worker suachua (`841bde2`)
- Giai doan 3: Toan bo route nghiep vu backend cho Worker suachua (`aef5642`)
- Giai doan 1: scaffold ha tang Worker "suachua" doc lap (`fe26c21`)
- Chot cau hoi #6 (vi tri ma nguon suachua) + phat hien mau dong bo that co san (`98aa82a`)

### 2026-09-03
- Chot 5 cau hoi mo bao cao Cloudflare + phat hien co che dong bo day (push) (`e505134`)
- Phan tich lien ket voi Dat mua linh kien + ke hoach chuyen doi len Cloudflare (`8720282`)
- Them 10 nut Xu ly nhanh (FAST) cho don bao hanh + bam so gio SLA de ghi ly do cham ngay (`905e921`)
- Can nut thao tac trong footer cua UI chi tiet sang phai (`9137a28`)
- Them duong gach chia ranh gioi cot luon hien o bang thong nhat Admin BH (`44c6fa2`)
- SLA don gian hoa + tuy bien cot bang Admin BH + tu dong gop phieu tra (`94d4b7f`)
- Cot trang thai len vi tri 2 + day du nut thao tac trong UI chi tiet (`dc81c41`)
- Loi chao len topbar, gop settings admin, sidebar mac dinh thu gon (`879e92d`)

### 2026-09-02
- Chuyen nut thao tac cua UI chi tiet len top tieu de modal (`e809ecb`)
- Sort log moi nhat len dau + danh gia lai visual hierarchy toan he thong (`adbf5ee`)
- Mobile: chuyen menu tu drawer sang bottom tab bar co dinh (`be51bd6`)
- UI overhaul: bang 1 dong, modal tran man hinh, log day du, gam mau ro rang (`d5280c7`)
- Them nguyen tac bat buoc: CLAUDE.md la nhat ky lich su song cua du an (`8d1c893`)
- Init repo: chot toan bo dac ta + prototype module Sua chua bao hanh (`02a0684`)
