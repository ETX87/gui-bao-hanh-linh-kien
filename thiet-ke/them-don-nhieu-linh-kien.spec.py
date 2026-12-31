# BRD "Thêm đơn: tích nhiều linh kiện" — dựng: python ~/.claude/mau-BRD/dung_brd.py <file này> thiet-ke/them-don-nhieu-linh-kien.html
RAIL = ('<div class="rail" style="background:linear-gradient(#22a05a,#15803f)"><div class="lg"></div><div class="it">Trang chủ</div>'
        '<div class="it on">KTV</div><div class="it">Thùng &amp; Đơn</div><div class="it">Trả về</div></div>')
MENU = ('<div class="menu2"><h4>Kỹ thuật viên</h4><div class="mo-ta">Gửi hàng bảo hành về Kho</div><div class="m sub on">Gửi hàng bảo hành</div>'
        '<div class="m sub">Đơn của tôi</div><div class="m sub">Nhận hàng trả</div></div>')

LK = [("Cảm biến (A039-263)", "Đã đặt ×3", 1), ("Quạt (A039-174)", "Đã đặt ×1", 1), ("Mạch trung tâm (A039-052)", "Đã đặt ×3", 1), ("Mạch điều khiển (A039-051)", "Đã đặt ×1", 0)]


def pop(than, chan, w=600):
    return (f'<div class="fs"><div class="pop" style="max-width:{w}px;margin:0 auto"><div class="ph"><b>Thêm đơn bảo hành</b><span>×</span></div>'
            f'<div class="pb" style="padding:12px 14px">{than}</div><div class="pf">{chan}</div></div></div>')


CASE = ('<div class="in">SC2612160005</div><div style="margin:8px 0;background:#eefaf1;border-radius:10px;padding:8px 10px">'
        '<span class="st da">✔ Tìm thấy case</span> Khách hàng minh hoạ · Bếp từ · mua 18/10/2025</div>')
CHON = ('<div style="border:1px solid #e5e5ea;border-radius:12px;padding:8px 10px;margin-top:6px"><div class="lu">🔍 Gõ để tìm (không dấu cũng được)…</div>'
        + ''.join(f'<div class="dg" style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:6px 0;border-bottom:1px solid #f0f0f2"><span>{"☑" if c else "☐"} {"<b>" + t + "</b>" if c else t}</span><small>📦 {h}</small></div>' for t, h, c in LK)
        + '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px"><span class="lu">Đã chọn 3</span>'
          '<span><span class="btn">Bỏ chọn</span> <span class="btn p">Xong</span></span></div></div>')
P1 = pop(CASE + '<b>Linh kiện lỗi</b>: Đã chọn 3 linh kiện ▾' + CHON, '<span class="btn">Huỷ</span><span class="btn p">Thêm 3 đơn vào phiếu</span>')


def dong(ten, sl, mt, rieng=False, loi=""):
    m = f'<b style="color:#0071e3">{mt}</b>' if rieng else mt
    return (f'<div class="dg" style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:6px 0;border-bottom:1px solid #f0f0f2"><span><b>{ten}</b><br><small>{m}</small>' + (f'<br><small style="color:#c4161c">⛔ {loi}</small>' if loi else '')
            + f'</span><span style="white-space:nowrap">SL <span class="chip">{sl}</span> ×</span></div>')


DONG = (dong("Cảm biến (A039-263)", 1, "Bếp không nhận nồi") + dong("Quạt (A039-174)", 2, "Bếp không nhận nồi")
        + dong("Mạch trung tâm (A039-052)", 1, "Mạch cháy tụ nguồn", True))
CHUNG = ('<div style="margin:6px 0">Số lượng (chung): <span class="chip">1</span></div><div style="margin:6px 0">Mô tả lỗi (chung): <span class="chip">Bếp không nhận nồi</span></div>')
P2 = pop(CHUNG + '<p class="lu">Sẽ tạo 3 đơn riêng. Số lượng và mô tả lấy theo ô chung, sửa ở dòng nào chỉ áp cho linh kiện đó.</p>' + DONG
         + '<div style="margin:8px 0">Loại đối trừ: <span class="chip">Đổi trả ▾</span> · Ảnh (gắn vào tất cả các đơn): <span class="chip">📷 2 ảnh</span></div>',
         '<span class="btn">Huỷ</span><span class="btn p">Thêm 3 đơn vào phiếu</span>')
MB = ('<div class="mb"><div class="top"><span>Thêm đơn bảo hành</span><span>×</span></div><div style="padding:8px">' + CHUNG + DONG
      + '<div style="padding:10px 0;text-align:right"><span class="btn">Huỷ</span> <span class="btn p">Thêm 3 đơn vào phiếu</span></div></div></div>')
M3 = ('<div class="mk">' + RAIL + MENU + '<div class="main"><div class="hdr"><h2>Thùng BH-000101 · nháp</h2><div><span class="btn">+ Thêm đơn</span></div></div>'
      '<table class="lon"><tr><th>Đơn</th><th>Mã case</th><th>Linh kiện</th><th class="r">SL</th><th>Mô tả lỗi</th></tr>'
      '<tr><td><b>DH-000201</b></td><td>SC2612160005</td><td>Cảm biến (A039-263)</td><td class="r">1</td><td>Bếp không nhận nồi</td></tr>'
      '<tr><td><b>DH-000202</b></td><td>SC2612160005</td><td>Quạt (A039-174)</td><td class="r">2</td><td>Bếp không nhận nồi</td></tr>'
      '<tr><td><b>DH-000203</b></td><td>SC2612160005</td><td>Mạch trung tâm (A039-052)</td><td class="r">1</td><td>Mạch cháy tụ nguồn</td></tr></table>'
      '<div class="bar"><span>3 đơn trong thùng</span><span class="bt">Xác nhận đã gửi xe</span></div></div></div>')

AI = "<b>KTV · CTV · Trạm</b> (người tạo hộ: Admin BH, Giám sát)"
O_DAU = "KTV › <b>Gửi hàng bảo hành</b> › mở thùng nháp › <kbd>+ Thêm đơn</kbd>"

BRD = {
    "ten": "Thêm đơn bảo hành: tích nhiều linh kiện, tự tách đơn",
    "ban": 1, "ngay": "31/12/2026", "lan": "thường", "ma_may": "TDH-077 · 3TNV-2601429",
    "thay": "Bản đầu", "trang_thai": "Chờ chốt",
    "phu": "App Bảo hành đổi trả 3T (suachua) › form Thêm đơn bảo hành. Tên khách, mã đơn, mô tả lỗi trong hình là minh hoạ.",
    "hien_trang": [
        "Form Thêm đơn chỉ chọn được <b>1 linh kiện mỗi lần</b>. Một case hỏng 3 linh kiện ⇒ KTV mở form 3 lần, nhập lại mã case, mô tả, chụp lại ảnh 3 lần.",
        "Yêu cầu của chủ hệ thống (31/12/2026): <i>“cho phép tích chọn nhiều lk khi gửi bảo hành, khi tích như vậy, các thông tin nhập sẽ tính chung dữ liệu, "
        "lk sẽ tự tách thành các đơn riêng. có thể thay đổi số lượng, vấn đề mô tả”</i>.",
    ],
    "khung_chung": "<b>Khung chung:</b> vẫn là form Thêm đơn hiện có, máy tính và điện thoại như nhau. <b>Dùng chung</b>: mã case, loại đối trừ, ảnh. "
                   "<b>Sửa riêng được từng linh kiện</b>: số lượng, mô tả lỗi. Mỗi linh kiện = <b>1 đơn riêng</b>, sau đó đi đúng luồng như đơn thêm lẻ. "
                   "Chỉ tích 1 linh kiện thì form giống như trước.",
    "cot_buoc": ["#", "Bước", "Ai", "Ở đâu", "Khi nào", "Kết quả"],
    "buoc": [
        {"so": 1, "ten": "Tích các linh kiện lỗi", "mo_ta": "1 mã case, tích 1 hoặc nhiều linh kiện",
         "ai": AI, "o_dau_ngan": "Thùng nháp · + Thêm đơn", "han": "khi đóng hàng gửi về Kho",
         "o_dau": O_DAU, "khi_nao": "Thùng còn nháp, chưa xác nhận gửi", "trang_thai": "Đã chọn linh kiện", "app_ghi": "Chưa ghi gì",
         "thao_tac": ["Nhập mã case (hoặc mã Lada) ⇒ <kbd>🔍 Kiểm tra</kbd>, như hiện nay.",
                      "Bấm ô <kbd>Linh kiện lỗi</kbd> ⇒ tích các linh kiện hỏng. Linh kiện đã đặt cho case vẫn xếp lên đầu.",
                      "Bấm <kbd>Xong</kbd>."],
         "ghi_lai": ["Chưa ghi dữ liệu.", "Linh kiện hết hạn bảo hành ⇒ cảnh báo riêng từng linh kiện (vẫn gửi được như hiện nay)."],
         "man_hinh": [{"tieu_de": "Màn hình bước 1 — máy tính", "html": P1, "chu_thich": "Danh sách không tự đóng khi tích; ô chọn hiện “Đã chọn 3 linh kiện”."}]},
        {"so": 2, "ten": "Nhập chung, sửa riêng khi cần", "mo_ta": "mỗi linh kiện 1 dòng",
         "ai": AI, "o_dau_ngan": "Cùng form", "han": "ngay sau bước 1",
         "o_dau": "Form Thêm đơn, khối dưới ô mô tả chung", "khi_nao": "Khối hiện khi tích từ 2 linh kiện", "trang_thai": "Đủ thông tin từng đơn", "app_ghi": "Chưa ghi gì",
         "thao_tac": ["Nhập <b>số lượng chung</b> và <b>mô tả lỗi chung</b> ⇒ tự điền xuống mọi dòng.",
                      "Linh kiện nào khác thì sửa số lượng / mô tả ngay ở dòng đó. Xoá trống = quay lại dùng ô chung.",
                      "Bấm <kbd>×</kbd> ở dòng ⇒ bỏ linh kiện đó.",
                      "Chọn loại đối trừ, chụp ảnh: áp cho tất cả các đơn."],
         "ghi_lai": ["Chưa ghi dữ liệu.", "Linh kiện đã có đơn còn hiệu lực cùng mã case ⇒ dòng báo đỏ kèm mã đơn cũ, khoá nút gửi tới khi bỏ dòng đó."],
         "man_hinh": [{"tieu_de": "Màn hình bước 2 — máy tính", "html": P2, "chu_thich": "Quạt sửa số lượng thành 2; Mạch trung tâm có mô tả riêng (chữ xanh); còn lại theo ô chung."},
                      {"tieu_de": "Màn hình bước 2 — điện thoại", "html": MB, "chu_thich": "Mỗi linh kiện 1 thẻ, nút gửi ghim đáy."}]},
        {"so": 3, "ten": "Gửi, app tự tách đơn", "mo_ta": "3 linh kiện thành 3 đơn trong thùng",
         "ai": AI, "o_dau_ngan": "Nút cuối form", "han": "ngay sau bước 2",
         "o_dau": "Form Thêm đơn › <kbd>Thêm 3 đơn vào phiếu</kbd>", "khi_nao": "Đủ mã case, mô tả, không trùng", "trang_thai": "3 đơn riêng trong thùng",
         "app_ghi": "Mỗi linh kiện 1 đơn DH-…, cùng mã case, số lượng / mô tả của dòng đó",
         "thao_tac": ["Bấm <kbd>Thêm 3 đơn vào phiếu</kbd> ⇒ nút hiện “Đơn 1/3…”, “Đơn 2/3…”.",
                      "Xong ⇒ form đóng, thùng có thêm 3 đơn. Muốn sửa / xoá đơn nào thì làm như đơn thường.",
                      "Đứt mạng giữa chừng ⇒ app báo “Đã thêm 1/3 đơn”, form giữ lại các linh kiện chưa gửi ⇒ bấm gửi tiếp."],
         "ghi_lai": ["Mỗi đơn vẫn qua đủ kiểm tra hiện nay: case đúng KTV, không trùng case + linh kiện.",
                     "Ảnh chỉ tải lên Drive 1 lần, các đơn cùng dùng link đó."],
         "man_hinh": [{"tieu_de": "Màn hình bước 3 — máy tính", "html": M3, "chu_thich": "3 đơn riêng trong cùng thùng, mỗi đơn đi tiếp luồng riêng."}]},
    ],
    "phan_quyen": {"tieu_de": "Phân quyền (giữ như hiện nay)", "cot": ["Vai", "Làm gì", "Cài thế nào"],
                   "dong": [["<b>KTV · CTV · Trạm</b>", "Thêm đơn vào thùng nháp của mình", "Không đổi"],
                            ["<b>Admin BH · Giám sát</b>", "Thêm đơn vào thùng mình tạo hộ", "Không đổi"],
                            ["Kho · Kế toán · NV sửa chữa", "Nhận / xử lý từng đơn như hiện nay", "Không đổi"]]},
    "anh_huong": [
        ("Không thay đổi", "Luồng, trạng thái đơn, phân quyền, SLA, công nợ, luật chặn trùng. Form Đơn dịch vụ của Admin BH và đơn kéo từ Odoo giữ nguyên."),
        ("Hệ thống liên quan", "Chỉ app Bảo hành đổi trả. Không đổi cơ sở dữ liệu, không đổi kết nối với Kho, DVBH, Đặt linh kiện."),
        ("Chi phí", "Không phát sinh chi phí dịch vụ ngoài."),
        ("Thời gian", "Đã viết và thử ở máy (bản 1.254), chưa lên bản thật. Có mã việc + chốt BRD là lưu mã nguồn và triển khai trong ngày."),
        ("Cách kiểm", "Tích 3 linh kiện, sửa số lượng dòng 2, mô tả dòng 3 ⇒ đúng 3 đơn, đúng số lượng / mô tả · thêm lại linh kiện vừa gửi ⇒ báo trùng, khoá nút · "
                      "kèm 1 ảnh ⇒ cả 3 đơn đều có ảnh · tích 1 linh kiện ⇒ như cũ · điện thoại 390px không tràn ngang."),
    ],
    "da_chot": {"ngay": "31/12/2026", "y": ["Tích được nhiều linh kiện; thông tin nhập dùng chung; mỗi linh kiện tự tách thành 1 đơn riêng.",
                                            "Số lượng và mô tả lỗi thay đổi được."]},
}
