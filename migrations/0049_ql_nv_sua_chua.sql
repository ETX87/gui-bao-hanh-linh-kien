-- 04/12/2026 (v1.204) - vai tro "QL NV sửa chữa". Nguyen van: "Thêm vai trò QL NV sửa chữa. có quyền như NV sửa chữa nhưng được xem toàn bộ đơn
-- của tất cả các nv sửa chữa theo từng khu vực được setup" + "Ví dụ: NV A là QL sửa chữa => phân MB sẽ thấy tất cả đơn của NV sửa chữa MB có thể
-- vào tạo linh kiện, đóng ca... như nv sửa chữa". Pham vi = cot users.mien san co (MB / MN, trong = ca 2 mien).
ALTER TABLE users ADD COLUMN la_ql_nv INTEGER NOT NULL DEFAULT 0;
