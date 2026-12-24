# BRD "Đối chiếu công nợ linh kiện đối tác" — dựng: python ~/.claude/mau-BRD/dung_brd.py <file này> thiet-ke/doi-chieu-cong-no-doi-tac.html
RAIL = ('<div class="rail" style="background:linear-gradient(#22a05a,#15803f)"><div class="lg"></div>'
        '<div class="it">Tổng quan</div><div class="it">Xử lý đơn</div><div class="it">Trả xác</div><div class="it on">Báo cáo</div></div>')
MENU = ('<div class="menu2"><h4>Báo cáo</h4><div class="mo-ta">Báo cáo &amp; tra cứu</div>'
        '<div class="m sub">Báo cáo BO theo tháng</div><div class="m sub">BC KPIs tháng</div>'
        '<div class="m sub on">Đối chiếu công nợ đối tác</div></div>')


def may(main):
    return '<div class="mk">' + RAIL + MENU + '<div class="main">' + main + '</div></div>'


def bang(cot, dong, so=()):
    r = lambda i: ' class="r"' if i in so else ''
    return ('<div style="overflow-x:auto"><table class="lon"><tr>' + ''.join(f'<th{r(i)}>{c} ▾</th>' for i, c in enumerate(cot)) + '</tr>'
            + ''.join('<tr>' + ''.join(f'<td{r(i)}>{x}</td>' for i, x in enumerate(d)) + '</tr>' for d in dong) + '</table></div>')


ST = {"khop": '<span class="st da">Khớp</span>', "lech": '<span class="st qua">Có lệch</span>',
      "chua": '<span class="st toi">Chưa có số đối tác</span>', "loi": '<span class="st tim">Lỗi dữ liệu</span>'}

DS = bang(["Kỳ", "Đối tác", "Trạng thái", "Nguồn", "Số đối tác (đến ngày)", "Tồn 3T (đến ngày)", "Chênh lệch", "Xác chưa trả", "Lệch chưa rõ"], [
    ["01/2027", "<b>BH002</b>", ST["khop"], "Import", "78 (31/12)", "75 (05/01)", "−3", "3", "<b>0</b>"],
    ["01/2027", "<b>BH004</b>", ST["lech"], "Import", "120 (31/12)", "117 (06/01)", "−3", "2", '<b style="color:#d70015">−1</b>'],
    ["01/2027", "<b>BH00x</b>", ST["chua"], "—", "—", "64 (05/01)", "—", "1", "—"]], (4, 5, 6, 7, 8))

M_DS = may('<div class="hdr"><h2>Đối chiếu công nợ đối tác <span class="lu" style="font-size:10px;font-weight:400">3 / 3 dòng</span></h2>'
           '<div><span class="chip">Kỳ 01/2027 ▾</span><span class="chip">Đối tác ▾</span><span class="chip">Trạng thái ▾</span><span class="btn">Excel</span></div></div>'
           + DS + '<div class="bar"><span>Còn 1 đối tác chưa có số trong khung ngày 5–8</span><span class="bt">⬆ Import số đối tác</span></div>')

P_IMPORT = ('<div class="fs"><div class="pop"><div class="ph"><b>Import số đối tác</b><span>×</span></div><div class="pb" style="padding:12px 14px">'
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px"><span class="chip on">Đối tác: BH002</span><span class="chip">Ngày số liệu: 31/12/2026</span>'
            '<span class="chip">📄 BH002_ton_T12.xlsx</span><span class="btn">Tải file mẫu</span></div>'
            '<div style="margin-bottom:8px">Cột mã hàng: <span class="chip">“Mã VT” ▾</span> Cột số lượng cuối kỳ: <span class="chip">“Tồn cuối” ▾</span> <small style="color:#8e8e93">đã nhớ từ lần trước</small></div>'
            + bang(["Mã trong file", "Mã 3T", "Số lượng", "Kiểm tra"], [
                ["BH002-034", "BH002-034", "12", '<span class="st da">Đạt</span>'],
                ["BH002-041", "BH002-041", "9", '<span class="st da">Đạt</span>'],
                ["BH004-007", "—", "2", '<span class="st qua">Mã của đối tác khác</span>']], (2,))
            + '</div><div class="pf"><span>19 dòng · 1 dòng lỗi · tổng 78 cái (dòng đạt)</span><span><span class="btn">Chọn lại file</span> '
              '<span class="btn khoa">Xác nhận (còn 1 dòng lỗi)</span></span></div></div></div>')

MB_IMPORT = ('<div class="mb"><div class="top"><span>Import số đối tác</span><span>×</span></div><div class="bd">'
             '<div class="dg"><span>Đối tác</span><b>BH002</b></div><div class="dg"><span>Ngày số liệu</span><b>31/12/2026</b></div>'
             '<div class="dg"><span>File</span><b>BH002_ton_T12.xlsx</b></div>'
             '<div class="dg"><span>Kết quả đọc<br><small>18 dòng · tổng 78 cái</small></span><span class="st da">Không có lỗi</span></div>'
             '<div style="padding:10px 0;text-align:right"><span class="btn">Chọn lại file</span> <span class="btn p">Xác nhận</span></div></div>'
             '<div class="ft"><span>Tổng quan</span><span class="on">Báo cáo</span><span>Thêm</span></div></div>')

LUONG = ('<div style="overflow-x:auto"><div class="tl" style="min-width:420px">' + ''.join(f'<div class="s ok"><i>✓</i><b>{t}</b>{g}</div>' for t, g in [
    ("Đến lịch", "05/01 08:00"), ("Có số đối tác", "05/01 09:12"), ("Lấy tồn 3T + xác", "+1 phút"),
    ("Đối soát", "+1 phút"), ("Lưu báo cáo", "+1 phút"), ("Gửi thông báo", "+1 phút")]) + '</div></div>')


def chi_tiet(tieu_de, dong, tt):
    return may(f'<div class="hdr"><h2>‹ {tieu_de} {tt}</h2><div><span class="chip">Bản 1 ▾</span><span class="chip">Mọi mã ▾</span><span class="btn">▾ Xem chi tiết</span><span class="btn p">Tải Excel</span></div></div>'
               + (LUONG if "BH002" in tieu_de else LUONG.replace("05/01", "06/01")) + bang(["Mã hàng", "Số đối tác (A)", "Tồn 3T (B)", "Chênh lệch (B − A)", "Xác chưa trả (X)", "Lệch chưa rõ", "Xác xử lý khác", "Lý do gợi ý"], dong, (1, 2, 3, 4, 5, 6)))


M_CT = chi_tiet("BH002 · kỳ 01/2027", [
    ["BH002-034", "12", "11", "−1", "1", "0", "0", "Khớp · 1 xác chưa trả đối tác"],
    ["BH002-041", "9", "8", "−1", "1", "0", "0", "Khớp · 1 xác chưa trả đối tác"],
    ["BH002-017", "6", "5", "−1", "1", "0", "0", "Khớp · 1 xác chưa trả đối tác"],
    ["… 15 mã khác", "51", "51", "0", "0", "0", "0", "Khớp"],
    ["<b>Tổng 18 mã</b>", "<b>78</b>", "<b>75</b>", "<b>−3</b>", "<b>3</b>", "<b>0</b>", "<b>0</b>", ""]], ST["khop"])

M_LECH = chi_tiet("BH004 · kỳ 01/2027", [
    ["BH004-007", "10", "8", "−2", "1", '<b style="color:#d70015">−1</b>', "1", "1 xác thất lạc, đối tác chưa trừ nợ"],
    ["BH004-012", "7", "6", "−1", "1", "0", "0", "Khớp · 1 xác chưa trả đối tác"],
    ["… các mã khác", "103", "103", "0", "0", "0", "0", "Khớp"],
    ["<b>Tổng</b>", "<b>120</b>", "<b>117</b>", "<b>−3</b>", "<b>2</b>", '<b style="color:#d70015">−1</b>', "<b>1</b>", ""]], ST["lech"])

MB_CT = ('<div class="mb"><div class="top"><span>‹ BH004 · 01/2027</span>' + ST["lech"] + '</div><div class="bd">'
         '<div class="dg"><span>Đối tác / Tồn 3T<br><small>31/12 / 06/01</small></span><b>120 / 117</b></div>'
         '<div class="dg"><span>Xác chưa trả</span><b>2</b></div><div class="dg"><span><b>Lệch chưa rõ</b></span><b style="color:#d70015">−1</b></div>'
         '<div class="dg"><span><b>BH004-007</b><br><small>đối tác 10 · 3T 8 · xác 1 · thất lạc 1</small></span><span class="st qua">−1</span></div>'
         '<div class="dg"><span><b>BH004-012</b><br><small>đối tác 7 · 3T 6 · xác 1</small></span><span class="st da">0</span></div>'
         '<div style="padding:10px 0;text-align:right"><span class="btn p">Tải Excel</span></div></div>'
         '<div class="ft"><span>Tổng quan</span><span class="on">Báo cáo</span><span>Thêm</span></div></div>')

P_CAI = ('<div class="fs"><div class="pop" style="max-width:560px;margin:0 auto"><div class="ph"><b>Cài đặt đối tác · BH002</b><span>×</span></div><div class="pb" style="padding:12px 14px">'
         '<div style="margin:5px 0">Mã AMIS: <span class="chip">BH002</span> Đối tác trên CRM: <span class="chip">Đối tác B2 ▾</span></div>'
         '<div style="margin:5px 0">Khung ngày hằng tháng: <span class="chip">từ ngày 5</span> <span class="chip">đến ngày 8</span></div>'
         '<div style="margin:5px 0">Cách lấy số: <span class="seg"><span class="on">Import</span><span>API</span></span></div>'
         '<div style="margin:5px 0">Người nhận thông báo: <span class="chip">Kế toán, Admin BH ▾</span></div>'
         '<div style="margin:5px 0">Bảng nối mã: <span class="chip">0 mã riêng</span> · Xác cũ chưa trả: <span class="chip">đã nạp danh sách</span></div>'
         '</div><div class="pf"><span></span><span class="btn p">Lưu</span></div></div></div>')


M_THUNG = ('<div class="mk">' + RAIL.replace('it on', 'it').replace('<div class="it">Trả xác', '<div class="it on">Trả xác')
           + '<div class="menu2"><h4>Trả xác</h4><div class="mo-ta">Gom &amp; trả xác đối tác</div><div class="m sub">Xác chờ gom</div><div class="m sub">Thùng nháp</div>'
             '<div class="m sub">Chờ KT duyệt</div><div class="m sub on">Đã duyệt</div></div><div class="main">'
             '<div class="hdr"><h2>Thùng đã duyệt <span class="lu" style="font-size:10px;font-weight:400">3 / 3 thùng</span></h2>'
             '<div><span class="chip">Đối tác ▾</span><span class="chip">Đối tác nhận ▾</span></div></div>'
           + bang(["☐", "Thùng", "Đối tác", "Số xác", "Kế toán duyệt", "Đối tác nhận"], [
               ["☑", "<b>TX-000101</b>", "BH002", "3", "28/12/2026", '<span class="st dang">Chưa nhận</span>'],
               ["☐", "<b>TX-000102</b>", "BH004", "2", "29/12/2026", '<span class="st dang">Chưa nhận</span>'],
               ["☐", "<b>TX-000098</b>", "BH002", "5", "10/12/2026", '<span class="st da">12/12/2026</span>']], (3,))
           + '<div class="bar"><span>Đã chọn 1 thùng · 3 xác · Ngày nhận: <span class="chip">02/01/2027</span></span><span class="bt">✔ Đối tác đã nhận</span></div></div></div>')

MB_THUNG = ('<div class="mb"><div class="top"><span>‹ TX-000101</span><span class="st dang">Chưa nhận</span></div><div class="bd">'
            '<div class="dg"><span>Đối tác</span><b>BH002</b></div><div class="dg"><span>Số xác</span><b>3</b></div>'
            '<div class="dg"><span>Kế toán duyệt</span><b>28/12/2026</b></div><div class="dg"><span>Ngày đối tác nhận</span><span class="chip">02/01/2027</span></div>'
            '<div style="padding:10px 0;text-align:right"><span class="btn p">✔ Đối tác đã nhận</span></div></div>'
            '<div class="ft"><span>Tổng quan</span><span class="on">Trả xác</span><span>Thêm</span></div></div>')


# Câu 1 đề xuất A nên đảo màu nhận xét so với mặc định của ab() (A đỏ / B xanh)
XANH = lambda t: f'<span style="color:#1f8f3a">{t}</span>'
DO = lambda t: f'<span style="color:#c4161c">{t}</span>'


def tbl(cot, dong):
    return ('<div class="bang"><table><tr>' + ''.join(f'<th>{c}</th>' for c in cot) + '</tr>'
            + ''.join('<tr>' + ''.join(f'<td>{x}</td>' for x in d) + '</tr>' for d in dong) + '</table></div>')


BRD = {
    "ten": "Đối chiếu công nợ linh kiện đối tác",
    "ban": 3, "ngay": "24/12/2026", "lan": "đầy đủ", "ma_may": "TDH-007", "thay": "Thay bản 2 (23/12)", "trang_thai": "Chờ chốt · chưa có mã MAY",
    "phu": "App Bảo hành đổi trả 3T › Báo cáo › Đối chiếu công nợ đối tác (màn mới). Làn đầy đủ vì đụng công nợ linh kiện với đối tác và kết nối hệ khác. "
           "Số trong màn hình là số minh hoạ; riêng tổng của BH002 (78 · 75 · 3) lấy từ file đối chiếu tháng 7/2026. "
           "<b>Bản 3 đổi gì:</b> tính trả xác theo ngày đối tác nhận (thêm bước 2), thêm cột Xác xử lý khác, thêm lý do lệch do AMIS trừ chậm và do khác ngày, nêu rõ không chia miền, thêm câu 2 và 3 cần chốt.",
    "hien_trang": [
        "Mỗi tháng Kế toán <b>tải tồn AMIS, chép tay</b> vào file mẫu cùng số đối tác, rồi hỏi thêm số xác chưa trả.",
        "Khi đối tác không gửi số, cách cũ <b>lấy số của chính 3T điền thay</b>. Hai bên cùng một nguồn nên gần như luôn “khớp”, không phát hiện được lệch.",
        "Công thức cuối kỳ trong tài liệu cũ (Đầu + Xuất − Nhập) <b>bị ngược</b>: áp vào số BH002 ra 130, trong khi số đúng là 78.",
        "Đã thử cách tính mới trên số BH002 tháng 7/2026: đối tác 78, 3T 75, lệch 3, đúng bằng số xác đối tác chưa qua lấy; <b>cân đối đúng cả 18 mã</b>.",
        "Tồn 3T đã lấy được tự động: gọi thử app Tồn Kho &amp; Công nợ ngày 22/12/2026, BH002 có 17 dòng, 74 cái, khớp báo cáo AMIS.",
    ],
    "khung_chung": "<b>Cách tính, theo từng đối tác và từng mã hàng:</b><br>Chênh lệch = Tồn 3T − Số đối tác báo (số âm nghĩa là đối tác ghi nhiều hơn).<br>"
                   "<b>Lệch chưa rõ = Tồn 3T + Xác chưa trả − Số đối tác báo.</b> Bằng 0 là khớp.<br><b>Xác chưa trả</b> = xác chờ gom, trong thùng nháp, chờ Kế toán duyệt, và thùng đã duyệt mà <b>đối tác chưa nhận</b> tính đến ngày số liệu (câu 1 cần chốt).<br><b>Xác xử lý khác</b> (lưu kho, tiêu huỷ, thất lạc, không có xác) đứng cột riêng, không cộng vào công thức, dùng làm lý do gợi ý.<br><br><b>Không chia miền:</b> báo cáo cộng mọi kho và mọi xác cả hai miền, kể cả khi người xem chỉ phụ trách một miền, vì đối tác chỉ gửi một số chung.<br><br>"
                   "<b>Hai giai đoạn:</b> giai đoạn 1, Kế toán import file số đối tác, app tự đối soát và lập báo cáo. Giai đoạn 2, app tự kéo số qua API của đối tác, bỏ hẳn việc import. Ngày đối tác nhận xác (bước 2) vẫn do người ghi ở cả hai giai đoạn, nếu chốt câu 1 theo A. "
                   "Hai cách đưa số vào cùng một chỗ, nên chuyển đối tác sang API chỉ là đổi cài đặt.<br><br>"
                   "<b>Màn hình:</b> bảng kiểu Excel (lọc, sắp xếp trên tiêu đề cột, bộ lọc chọn nhiều), chia trang 50 / 100 / 200 dòng; điện thoại hiện dạng thẻ, cuộn tự tải thêm.",
    "cot_buoc": ["#", "Bước", "Ai", "Ở đâu", "Khi nào", "Trạng thái khi xong"],
    "buoc": [
        {"so": 1, "ten": "Cài đặt đối tác", "mo_ta": "khai một lần khi thêm đối tác", "ai": "<b>Admin hệ thống</b>",
         "o_dau_ngan": "Cài đặt đối tác", "han": "một lần cho mỗi đối tác", "o_dau": "Đối chiếu công nợ đối tác › <kbd>Cài đặt đối tác</kbd>",
         "khi_nao": "Khi thêm đối tác; làm lại khi đối tác đổi mẫu file, đổi API hoặc có mã hàng mới", "trang_thai": "Đ1 · Sẵn sàng nhận số",
         "app_ghi": "Cài đặt của đối tác, người sửa, giờ sửa",
         "thao_tac": ["Bấm <kbd>Cài đặt đối tác</kbd> ⇒ chọn đối tác ⇒ khai mã AMIS, <b>đối tác tương ứng trên CRM</b>, khung ngày, người nhận thông báo.",
                      "Chọn <b>Cách lấy số</b>: <kbd>Import</kbd> (giai đoạn 1) hoặc <kbd>API</kbd> (giai đoạn 2).",
                      "Đối tác không dùng mã <b>BH…</b> thì nạp bảng nối mã của họ với mã 3T.",
                      "Nạp danh sách <b>xác cũ chưa trả</b>, vì app đang coi xác của đơn trước 01/11/2026 là đã xử lý ngoài hệ thống.",
                      "Thùng Kế toán đã duyệt từ trước ⇒ ghi ngày nhận một lượt ở bước 2; thùng chưa ghi vẫn tính là chưa trả. Bấm <kbd>Lưu</kbd>."],
         "ghi_lai": ["Cài đặt theo từng đối tác; khoá API cất trong kho bí mật, không hiện trên màn hình.",
                     "Mẫu Log: “Admin hệ thống sửa cài đặt BH002: khung ngày 5–8, cách lấy số Import”."],
         "man_hinh": [{"tieu_de": "Màn hình bước 1 — máy tính", "html": P_CAI,
                       "chu_thich": "Hộp cài đặt; trên điện thoại hiện thành tấm trượt từ dưới lên với cùng các ô."}]},
        {"so": 2, "ten": "Ghi ngày đối tác nhận xác", "mo_ta": "thao tác mới, có khi chốt câu 1 theo A", "ai": "<b>Admin BH · Trả xác</b> · Admin hệ thống",
         "o_dau_ngan": "Trả xác › Đã duyệt", "han": "ngay khi đối tác lấy thùng", "o_dau": "Trả xác › tab <kbd>Đã duyệt</kbd> › <kbd>✔ Đối tác đã nhận</kbd>",
         "khi_nao": "Khi đối tác lấy thùng xác; muộn nhất trước khi import số đối tác", "trang_thai": "Đ2 · Đối tác đã nhận xác",
         "app_ghi": "Ngày đối tác nhận, người ghi, giờ ghi",
         "thao_tac": ["Mở <kbd>Trả xác</kbd> › tab <kbd>Đã duyệt</kbd>, lọc <b>Đối tác nhận: Chưa</b>.",
                      "Tick một hoặc nhiều thùng đối tác đã lấy ⇒ chọn <b>ngày nhận</b> theo biên bản bàn giao.",
                      "Bấm <kbd>✔ Đối tác đã nhận</kbd>. Ngày nhận sau hôm nay hoặc trước ngày Kế toán duyệt ⇒ app báo lỗi, không ghi.",
                      "Ghi nhầm ⇒ mở thùng, sửa hoặc xoá ngày nhận; báo cáo đã lập không đổi, muốn cập nhật thì chạy lại."],
         "ghi_lai": ["Ngày nhận nằm trên thùng, áp cho mọi xác trong thùng. Kế toán vẫn duyệt thùng như hiện nay.",
                     "Đối tác nhận <b>sau</b> ngày số liệu ⇒ kỳ đó vẫn tính là chưa trả, vì sổ đối tác lúc ấy chưa trừ.",
                     "Mẫu Log: “Admin BH ghi đối tác BH002 đã nhận thùng TX-000101 ngày 02/01/2027: 3 xác”."],
         "man_hinh": [{"tieu_de": "Màn hình bước 2 — máy tính", "html": M_THUNG, "chu_thich": "TX-000101 nhận ngày 02/01, sau ngày số liệu 31/12, nên kỳ 01/2027 vẫn tính 3 xác chưa trả."},
                      {"tieu_de": "Màn hình bước 2 — điện thoại", "html": MB_THUNG, "chu_thich": "Mở một thùng đã duyệt để ghi ngày nhận."}]},
        {"so": 3, "ten": "Import số đối tác", "mo_ta": "việc tay mỗi kỳ của giai đoạn 1", "ai": "<b>Kế toán</b> · Admin hệ thống",
         "o_dau_ngan": "Nút Import số đối tác", "han": "ngày 5–8 hằng tháng (BH004: 6–10)", "o_dau": "Báo cáo › Đối chiếu công nợ đối tác › <kbd>⬆ Import số đối tác</kbd>",
         "khi_nao": "Ngày 5–8 hằng tháng, BH004 ngày 6–10; app nhắc mỗi ngày tới khi có số. Ngoài khung vẫn import được", "trang_thai": "Đ3 · Đã có số đối tác",
         "app_ghi": "Số từng mã, ngày số liệu, file gốc, người import, giờ nhận",
         "thao_tac": ["Bấm <kbd>⬆ Import số đối tác</kbd> ⇒ chọn đối tác ⇒ chọn <b>ngày số liệu</b>.",
                      "Chọn file Excel đối tác gửi. Đối tác chỉ gửi bản scan thì bấm <kbd>Tải file mẫu</kbd>, điền vào rồi chọn file đó.",
                      "Chọn cột <b>mã hàng</b> và <b>số lượng cuối kỳ</b>; app nhớ cho lần sau.",
                      "Xem trước: số dòng, tổng số lượng, dòng lỗi. Còn dòng lỗi ⇒ nút Xác nhận bị khoá; sửa file hoặc nối mã rồi chọn lại.",
                      "Bấm <kbd>Xác nhận</kbd> ⇒ app tự chạy hết bước 4, không cần thao tác thêm."],
         "ghi_lai": ["Đối tác, mã hàng, số lượng, đến ngày, nguồn (import / API), người đưa vào, giờ nhận, file gốc.",
                     "Dòng lỗi gồm: mã không nhận ra, trùng mã, số lượng trống hoặc âm, mã của đối tác khác.",
                     "Mẫu Log: “Kế toán import số BH002 đến 31/12/2026: 18 mã, 78 cái”."],
         "man_hinh": [{"tieu_de": "Màn hình bước 3 — máy tính, danh sách báo cáo", "html": M_DS, "chu_thich": "Mỗi dòng là một đối tác trong một kỳ. Nút Import nằm ở thanh việc dưới đáy."},
                      {"tieu_de": "Hộp Import, ví dụ file có dòng lỗi — máy tính", "html": P_IMPORT, "chu_thich": "File BH002 lẫn một mã của BH004: app chỉ đúng dòng sai và khoá nút Xác nhận."},
                      {"tieu_de": "Màn hình bước 3 — điện thoại", "html": MB_IMPORT, "chu_thich": "File không còn lỗi thì nút Xác nhận mở."}]},
        {"so": 4, "ten": "App tự đối soát", "mo_ta": "lấy tồn 3T và xác, so từng mã, lưu, báo tin", "ai": "<b>Hệ thống tự làm</b>",
         "o_dau_ngan": "Chạy nền", "han": "ngay sau khi có số đối tác", "o_dau": "Chạy nền; kết quả hiện ở danh sách báo cáo", "khi_nao": "Ngay sau bước 3, hoặc đến lịch nếu đối tác dùng API",
         "trang_thai": "Đ4 · Khớp / Có lệch", "app_ghi": "Báo cáo kèm toàn bộ số gốc của ba bên, nhật ký lần chạy",
         "thao_tac": ["Lấy <b>tồn 3T mới nhất</b> từ app Tồn Kho &amp; Công nợ, cộng mọi kho, gồm cả kho KTV / CTV / Trạm.",
                      "Cùng lúc lấy <b>xác chưa trả</b> và <b>xác xử lý khác</b> trong app này, cả hai miền. Xác chưa trả gồm thùng đã duyệt mà đối tác chưa nhận tính đến ngày số liệu.",
                      "So từng mã, tính lệch chưa rõ, liệt kê riêng xác bị vênh đối tác (câu 3), ghi lý do gợi ý, xếp trạng thái báo cáo.",
                      "Lưu báo cáo, gửi thông báo cho Kế toán, Admin BH và người xem đã khai ở bước 1.",
                      "Lỗi mạng hoặc API ⇒ tự chạy lại; vẫn lỗi ⇒ trạng thái <b>Lỗi dữ liệu</b> và báo Admin hệ thống."],
         "ghi_lai": ["Số của ba bên, chi tiết từng kho và từng xác, tại đúng thời điểm chạy. Tồn đổi về sau thì báo cáo cũ <b>không đổi</b>.",
                     "Import lại trong cùng kỳ ⇒ lập <b>bản mới</b>, giữ bản cũ.",
                     "Mẫu Log: “Đối soát BH002 kỳ 01/2027, bản 1: Khớp, 3 xác chưa trả”."]},
        {"so": 5, "ten": "Xem báo cáo và tải Excel", "mo_ta": "xem mã nào lệch, vì sao", "ai": "<b>Kế toán · Admin BH</b> · Trả xác · View",
         "o_dau_ngan": "Chi tiết báo cáo", "han": "sau khi nhận thông báo", "o_dau": "Đối chiếu công nợ đối tác › bấm một dòng", "khi_nao": "Khi nhận thông báo có báo cáo",
         "trang_thai": "Đ5 · Có căn cứ xử lý lệch", "app_ghi": "Không ghi số; không ai sửa được số trên báo cáo",
         "thao_tac": ["Bấm thông báo hoặc bấm dòng trong danh sách ⇒ mở chi tiết.",
                      "Bảng mặc định chỉ hiện <b>mã còn lệch</b>; chọn <kbd>Mọi mã</kbd> để xem hết.",
                      "Bấm vào số tồn ⇒ xem từng kho; bấm vào số xác ⇒ xem từng xác.",
                      "Bấm <kbd>Tải Excel</kbd> ⇒ file theo mẫu đang dùng, 2 sheet TỔNG HỢP và Theo dõi xác.",
                      "Sai số đối tác ⇒ import lại (bước 3). Sai tồn 3T ⇒ sửa ở AMIS rồi chạy lại."],
         "ghi_lai": ["Không thêm dữ liệu.", "Tìm nguyên nhân lệch, trao đổi với đối tác, trình EO: người vẫn làm ngoài app như hiện nay, dùng báo cáo làm căn cứ."],
         "man_hinh": [{"tieu_de": "Màn hình bước 5 — máy tính, báo cáo Khớp", "html": M_CT, "chu_thich": "BH002: lệch 3 được giải thích hết bằng 3 xác chưa trả nên là Khớp. Hình đang chọn Mọi mã."},
                      {"tieu_de": "Màn hình bước 5 — máy tính, báo cáo Có lệch", "html": M_LECH, "chu_thich": "BH004 (minh hoạ): mã BH004-007 lệch 1 cái; cột Xác xử lý khác cho thấy có 1 xác thất lạc nên app gợi ý đúng lý do đó. Trạng thái vẫn là Có lệch tới khi đối tác trừ nợ."},
                      {"tieu_de": "Màn hình bước 5 — điện thoại", "html": MB_CT, "chu_thich": "Mỗi mã là một thẻ; mã lệch nằm trên."}]},
        {"so": 6, "ten": "Chuyển đối tác sang API", "mo_ta": "giai đoạn 2, bỏ luôn việc import", "ai": "<b>Admin hệ thống</b>",
         "ghi_chu_truoc": "Giai đoạn 2 — làm từng đối tác một, khi đối tác cấp được API:",
         "o_dau_ngan": "Cài đặt đối tác", "han": "khi đối tác cấp API", "o_dau": "<kbd>Cài đặt đối tác</kbd> › Cách lấy số", "khi_nao": "Khi đối tác cấp được API; không phải chờ đủ mọi đối tác",
         "trang_thai": "Đ6 · Báo cáo tự động 100%", "app_ghi": "Cách lấy số mới, từng lần kéo, nội dung gốc nhận được",
         "thao_tac": ["Mở <kbd>Cài đặt đối tác</kbd> ⇒ đổi <b>Cách lấy số</b> từ <kbd>Import</kbd> sang <kbd>API</kbd> ⇒ khai địa chỉ ⇒ <kbd>Lưu</kbd>.",
                      "Đến lịch, app tự kéo số, kiểm tra cùng quy tắc như import, rồi chạy bước 4.",
                      "API lỗi ⇒ Kế toán vẫn import được để không trễ kỳ."],
         "ghi_lai": ["Cùng một dạng số như import, chỉ khác cột nguồn ghi “API”.", "Kéo dở dang hoặc dữ liệu đổi giữa chừng ⇒ bỏ lần kéo đó, làm lại từ đầu."]},
    ],
    "muc_them": [
        {"tieu_de": "Vì sao hai bên lệch — theo đường đi của linh kiện", "html": tbl(["#", "Việc xảy ra", "Tồn 3T", "Sổ đối tác", "Đối tác nhiều hơn 3T"], [
            ["1", "Đối tác gửi hàng, 3T chưa nhập kho", "chưa đổi", "+1", "<b>1: hàng đang về</b>"], ["2", "3T nhập kho", "+1", "đã ghi", "0"],
            ["3", "3T xuất cho KTV giữ", "không đổi (sang kho KTV)", "không đổi", "0"], ["4", "KTV thay cho khách, chưa trả xác", "không đổi", "không đổi", "0"],
            ["5", "KTV trả xác, Admin BH xác nhận, Kế toán trừ tồn", "−1", "chưa đổi", "<b>1: xác chưa trả đối tác</b>"],
            ["6", "Đối tác nhận thùng xác, trừ nợ", "không đổi", "−1", "0"],
            ["7", "Xác lưu kho, tiêu huỷ, thất lạc, không có xác", "đã trừ", "chưa trừ", "<b>1: xác xử lý khác</b>, lặp lại mỗi kỳ tới khi đối tác trừ nợ"]])},
        {"tieu_de": "Trạng thái báo cáo và lý do gợi ý", "html": tbl(["Trạng thái / dấu hiệu", "Nghĩa"], [
            [ST["khop"], "Mọi mã có lệch chưa rõ bằng 0"], [ST["lech"], "Ít nhất một mã có lệch chưa rõ khác 0. Hai mã lệch ngược nhau, tổng bằng 0, <b>vẫn là Có lệch</b>"],
            [ST["chua"], "Hết khung ngày mà chưa nhận số. Vẫn hiện tồn 3T và xác; import muộn thì báo cáo tự cập nhật"], [ST["loi"], "API lỗi hoặc trả mã lạ; ghi rõ lỗi gì"],
            ["Lệch chưa rõ <b>âm</b>", "Có xác lưu kho / tiêu huỷ / thất lạc / không có xác (app ghi rõ số lượng); đối tác chưa trừ xác đã nhận; hoặc hàng đang về"],
            ["Lệch chưa rõ <b>dương</b>", "App đã ghi nhận xác nhưng AMIS chưa trừ tồn (câu 2); <b>hàng nhập kho sau ngày số liệu của đối tác</b>; hoặc đối tác giao hàng mà chưa ghi"]])},
        {"tieu_de": "Quy tắc bắt buộc", "html": '<div class="the"><ul>' + ''.join(f'<li>{x}</li>' for x in [
            "<b>Không bao giờ lấy số 3T điền thay số đối tác.</b> Chưa có số thì ghi “Chưa có số đối tác”, không báo khớp.",
            "Hàng và xác thuộc đối tác nào xem ở phần đầu mã hàng (BH002-034 ⇒ BH002; câu 3 cần chốt). Xác có đối tác trên CRM khác với đầu mã thì liệt kê ở mục “Xác vênh đối tác”. Mã có đuôi <b>-C</b> là dòng riêng.",
            "Mã chỉ có ở một bên vẫn hiện, bên kia tính 0. Mã không nhận ra thì liệt kê ra, app không tự đoán và không bỏ qua.",
            "Tồn 3T và số đối tác khác ngày ⇒ hiện cả hai ngày và cảnh báo, vẫn lập báo cáo. Tồn 3T cũ quá 3 ngày cũng cảnh báo.",
            "Xác lưu kho, tiêu huỷ, thất lạc, không có xác nằm ở cột <b>Xác xử lý khác</b>, không tính vào xác chưa trả. Mã lệch vì lý do này vẫn là Có lệch, kèm lý do.", "Số lượng lẻ làm tròn 2 chữ số khi so."]) + '</ul></div>'},
        {"tieu_de": "Đối tác cần trả gì qua API (giai đoạn 2)", "html": tbl(["Trường", "Ý nghĩa", "Mức cần"], [
            ["ma_hang", "Mã 3T (BH002-034) hoặc mã riêng của đối tác", "Bắt buộc"], ["so_luong", "Số linh kiện đối tác ghi nhận 3T đang giữ", "Bắt buộc"],
            ["den_ngay", "Số liệu tính đến ngày nào", "Bắt buộc"], ["ten_hang, dvt", "Tên hàng, đơn vị tính", "Nên có"]])
            + '<p class="phu">Chỉ đọc, qua HTTPS, có khoá riêng. Đối tác có API dạng khác thì viết phần chuyển đổi riêng. Không đăng nhập vào phần mềm của đối tác bằng mật khẩu.</p>'},
        {"tieu_de": "Yêu cầu gốc của chủ hệ thống (22/12/2026)", "html": '<div class="the"><ul>' + ''.join(f'<li>“{x}”</li>' for x in [
            "Nhiệm vụ của chức năng này là đối soát xem công nợ thực tế (kéo về từ app tồn kho của giám đốc) có khớp với danh sách đối tác báo không?",
            "ko cần chứng từ, chỉ cần số, chúng ta sẽ sử dụng số mới nhất theo thời gian định kỳ xuất báo cáo. chứ không cần kéo quá khứ về. khi kéo về sẽ lưu trên máy để tạo báo cáo.",
            "tôi muốn báo cáo này tự động 100% chỉ kéo dữ liệu từ các bên về",
            "phần đối tác này ban đầu sẽ để cho nhân viên import, nhưng sau này sẽ sẵn sàng để kéo api tự động về"])
            + '</ul><p class="phu">“Lưu trên máy” đang được hiểu là lưu trong app theo từng báo cáo, để mọi người có quyền cùng xem.</p></div>'},
        {"tieu_de": "Rủi ro và cách xử lý", "html": tbl(["Rủi ro", "Cách xử lý"], [
            ["Đối tác gửi muộn, hoặc quên import", "Nhắc hằng ngày trong khung; báo cáo ghi “Chưa có số đối tác”"], ["Nhập sai số", "Xem trước tổng số; lưu file gốc và người import để tra lại"],
            ["Đối tác đổi mẫu file", "Chọn lại cột lúc import, app nhớ cho lần sau"], ["Kế toán chưa nạp tồn mới", "Báo cáo ghi “tồn đến ngày…”, cũ quá 3 ngày thì cảnh báo"],
            ["Quên ghi ngày đối tác nhận thùng", "Xác bị tính là chưa trả nên có thể ra lệch <b>dương</b>; trước khi import, app liệt kê thùng đã duyệt chưa có ngày nhận"],
            ["AMIS trừ tồn chậm hơn lúc app ghi nhận xác", "Ra lệch <b>dương</b> kèm lý do gợi ý; hết khi AMIS trừ (câu 2)"],
            ["Mã hàng và đối tác trên CRM không khớp", "Liệt kê riêng ở mục “Xác vênh đối tác”, không tự sửa"]])},
    ],
    "phan_quyen": {"tieu_de": "Phân quyền", "cot": ["Vai", "Làm gì", "Import số đối tác", "Ghi ngày đối tác nhận xác", "Cài thế nào"], "dong": [
        ["<b>Kế toán</b>", "Import, xem, tải Excel", "✓", "—", "Theo vai trò có sẵn"], ["<b>Admin hệ thống</b>", "Cài đặt đối tác, import, xem, nhận báo lỗi", "✓", "✓", "Theo vai trò có sẵn"],
        ["<b>Admin BH</b>", "Xem, tải Excel (số cả hai miền)", "— (chờ chốt câu 4)", "✓ thùng thuộc miền mình", "Theo vai trò có sẵn"], ["Trả xác", "Xem đối tác mình được gán (số cả hai miền)", "—", "✓ đối tác được gán", "Theo đối tác đã gán"],
        ["View", "Xem", "—", "—", "Theo vai trò có sẵn"], ["KTV · Kho · Giám sát · đối tác", "Không thấy màn này", "—", "—", "—"]]},
    "anh_huong": [
        ("Không thay đổi", "Các bước gom thùng, Kế toán duyệt, trừ công nợ, tồn kho đang chạy. Luồng trả xác chỉ <b>thêm một mốc</b> sau khi Kế toán duyệt: ngày đối tác nhận. Không đụng công nợ tiền, không lấy chứng từ, không kéo số các tháng đã qua, không ghi ngược sang app khác. "
                           "Không có bước chốt hay trình duyệt trên app."),
        ("Hệ thống liên quan", "App 3T Tồn Kho &amp; Công nợ (chỉ đọc, khoảng 10 lượt gọi mỗi lần chạy, nhiều đối tác cùng ngày dùng chung một lần). Giai đoạn 2: API của đối tác."),
        ("Chi phí", "Chưa thấy khoản dịch vụ ngoài nào phải mua thêm cho giai đoạn 1. Giai đoạn 2 tuỳ đối tác có thu phí API hay không, chưa hỏi."),
        ("Thời gian", "Mong muốn giai đoạn 1 chạy thử kỳ 5–8/01/2027. Mốc này <b>rất gấp</b> vì BRD chưa chốt và số ngày làm chưa ước tính. Không kịp thì kỳ 01 vẫn làm tay, chạy thử kỳ 5–8/02/2027. Ước tính báo sau khi chốt phạm vi. Cần file số của 1–2 đối tác để chạy thử."),
        ("Cách kiểm", "<ol>" + "".join(f"<li>{x}</li>" for x in [
            "Import một file ⇒ có báo cáo và thông báo, người import không cần thao tác nào khác.",
            "Số BH002 tháng 7/2026 (78 · 75) có đủ 3 xác ⇒ Khớp; bỏ 1 xác ⇒ đúng mã đó lệch −1, trạng thái Có lệch.",
            "Thùng 3 xác Kế toán đã duyệt, đối tác chưa nhận hoặc nhận sau ngày số liệu ⇒ vẫn tính 3 xác chưa trả, Khớp. Nhận trước hoặc đúng ngày số liệu và đối tác đã trừ (75 · 75) ⇒ xác chưa trả bằng 0, Khớp.",
            "Một xác thất lạc ⇒ mã đó Có lệch −1, cột Xác xử lý khác ghi 1, lý do ghi đúng “thất lạc”.",
            "Xác có đầu mã BH002 nhưng ca trên CRM thuộc đối tác khác ⇒ hiện ở “Xác vênh đối tác”. Admin BH hai miền mở cùng báo cáo ⇒ thấy số giống nhau.",
            "Hai mã lệch ngược nhau, tổng bằng 0 ⇒ vẫn Có lệch. Không có số đối tác ⇒ không báo Khớp.",
            "File thiếu cột, có mã lạ hoặc mã của đối tác khác ⇒ không cho xác nhận, nêu đúng cột hoặc mã.",
            "Có tồn mới sau khi lập ⇒ báo cáo cũ không đổi. Import lại trong kỳ ⇒ có bản mới, bản cũ còn nguyên.",
            "Chuyển một đối tác sang API giả lập với cùng số liệu ⇒ báo cáo giống hệt bản import.",
            "Chạy song song với cách làm tay 1 kỳ, 2 đối tác ⇒ số giống nhau hoặc giải thích được chỗ khác."]) + "</ol>"),
    ],
    "xin_chot": [
        "<b>Khi nào coi là đã trả xác cho đối tác?</b> Ví dụ: đối tác báo 78, 3T còn 75, Kế toán đã duyệt thùng 3 xác nhưng đối tác chưa qua lấy."
        + ab("A · Khi đối tác nhận thùng (đề xuất)", "3 xác vẫn tính là chưa trả ⇒ 75 + 3 − 78 = 0 ⇒ <b>Khớp</b>.", XANH("Đúng thực tế, không báo lệch giả. Thêm một thao tác: ghi ngày đối tác nhận thùng (bước 2), kể cả khi đã có API đối tác."),
             "B · Khi Kế toán duyệt thùng", "3 xác tính là đã trả ⇒ 75 + 0 − 78 = −3 ⇒ <b>Có lệch</b> tới khi đối tác lấy và trừ nợ.", DO("Không thêm việc nhập, nhưng báo lệch dù hai bên không sai. Chọn B thì bỏ bước 2."))
        + "Em đề xuất <b>A</b>. Anh/chị chọn A hay B?",
        "<b>Xác đã ghi trên app nhưng AMIS chưa trừ tồn thì tính thế nào?</b> Trong app, xác vào “chờ gom” ngay khi Admin BH phân loại hoặc xác nhận tiêu hao, không chờ AMIS. Ví dụ: đối tác báo 10, tồn AMIS còn 10, app có 1 xác."
        + ab("A · Chờ Kế toán đánh dấu AMIS đã trừ", "Chưa đánh dấu thì chưa tính xác ⇒ 10 + 0 − 10 = 0 ⇒ Khớp.", "Kế toán phải đánh dấu từng xác, thêm việc tay hằng ngày.",
             "B · Tính ngay, ghi lý do gợi ý", "10 + 1 − 10 = +1 ⇒ Có lệch, lý do “AMIS chưa trừ tồn”; AMIS trừ xong, chạy lại là hết.", "Không thêm việc tay, lại nhắc được khoản AMIS trừ chậm.")
        + "Em đề xuất <b>B</b>. Anh/chị chọn A hay B? Cần Kế toán cho biết thêm: AMIS trừ tồn vào lúc nào, và đơn <b>Hỗ trợ sửa chữa 0 đồng</b> có trừ tồn không. Nếu đơn này không trừ tồn thì phải loại xác của nó khỏi công thức.",
        "<b>Xác thuộc đối tác nào: theo ca trên CRM hay theo đầu mã hàng?</b> Ví dụ: xác mã BH002-034 nhưng ca trên CRM ghi đối tác khác."
        + ab("A · Theo đối tác của ca trên CRM", "Xác tính cho đối tác kia ⇒ BH002 thiếu 1 xác, lệch −1; đối tác kia thừa 1.", "Giống màn Trả xác hiện nay, nhưng khác cách tính của tồn và số đối tác.",
             "B · Theo đầu mã hàng", "Xác tính cho BH002, cùng cách với tồn 3T và số đối tác. Xác vênh hiện ở danh sách riêng để kiểm tra.", "Ba số cùng một cách tính. Màn Trả xác giữ nguyên.")
        + "Em đề xuất <b>B</b>. Anh/chị chọn A hay B?",
        "<b>Ai được import số đối tác?</b>" + ab("A · Kế toán và Admin BH", "Admin BH import thay khi Kế toán bận.", "Hai người cùng làm một số, khó biết ai chịu trách nhiệm.",
             "B · Chỉ Kế toán", "Một đầu mối; Admin hệ thống import hộ khi cần.", "Kế toán đang làm đối chiếu này nên không đổi việc.") + "Em đề xuất <b>B</b>. Anh/chị chọn A hay B?",
        "<b>Làm đối tác nào trước?</b> Em đề xuất BH002 và BH004. Anh/chị đồng ý không?",
        "<b>Đối tác nào cấp được API, khi nào?</b> Cần Kinh doanh hỏi đối tác. Em đề xuất hỏi BH004 trước vì họ có phần mềm riêng. Câu này không chặn giai đoạn 1.",
    ],
    "ban_cu": ['<a href="doi-chieu-cong-no-doi-tac-v2.html">bản 2 (23/12/2026)</a>', "bản 1 (dạng chữ, 22/12/2026, file BRD-Doi-chieu-cong-no-linh-kien-doi-tac.md, xem lịch sử Git commit c84f094)"],
}
