# So khung giao diện app với demo skill — 2 chỗ lệch

Demo = `giao-dien-apple/references/mau-full-eo-mua-hang.html`: `#lk-ton` ↔ app `#/don?tab=hoan_tat` (bảng + thanh việc), `#po-ton` ↔ `#/don?tab=tat_ca`. Ảnh ghép: `so-sanh_<màn>_<rộng>.png`.

| Màn · rộng | Thành phần | Thuộc tính | Demo → App | Loại |
|---|---|---|---|---|
| lk-ton 1440 | Thanh việc (.dock) | height | 53px → 51px | lệch |
| lk-ton 1440 | Nút chính thanh việc | — | (không có ở app) | thiếu |
| lk-ton 1280 | Thanh việc (.dock) | height | 53px → 51px | lệch |
| lk-ton 1280 | Nút chính thanh việc | — | (không có ở app) | thiếu |
| lk-ton 390 | Nút chính thanh việc | — | (không có ở app) | thiếu |

**Giải thích phần lệch (06/12/2026, v1.210):** cả 2 dòng đều do trạng thái lúc chụp, không phải lệch kiểu — màn app chưa tick dòng nào nên thanh việc chưa có nút chính
(demo luôn có nút "Push NCC"), thanh việc vì thế thấp hơn 2px. Mọi thành phần khung còn lại (cột 1, cột 2, thanh trên, ô tìm, ≡ BỘ LỌC, vùng nội dung, khung bảng `.tw`,
tiêu đề cột, ô bảng, thanh ứng dụng điện thoại, thẻ `.mcard`) trùng 100% kích thước / style với demo ở 1440 · 1280 · 390px. Màu thương hiệu vàng → xanh lá là cố ý.
Chạy lại: `python scripts/so_khung_demo.py` (cần dev server local).
