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

DS = bang(["Kỳ", "Đối tác", "Giai đoạn", "Kết quả", "Số đối tác (đến ngày)", "Tồn 3T (đến ngày)", "Xác trả sau ngày SL", "Xác treo", "Lệch chưa rõ", "Hạn"], [
    ["01/2027", "<b>BH002</b>", '<span class="st dang">Chờ chốt số</span>', ST["khop"], "78 (31/12)", "75 (05/01)", "3", "0", "<b>0</b>", "12/01"],
    ["01/2027", "<b>BH004</b>", '<span class="st dang">Đang trao đổi</span>', ST["lech"], "120 (31/12)", "116 (06/01)", "2", "1", '<b style="color:#d70015">−1</b>', "14/01"],
    ["01/2027", "<b>BH00x</b>", '<span class="st dang">Đã gửi email</span>', ST["chua"], "—", "64 (05/01)", "1", "1", "—", "08/01"]], (4, 5, 6, 7, 8))

M_DS = may('<div class="hdr"><h2>Đối chiếu công nợ đối tác <span class="lu" style="font-size:10px;font-weight:400">3 / 3 dòng</span></h2>'
           '<div><span class="chip">Kỳ 01/2027 ▾</span><span class="chip">Đối tác ▾</span><span class="chip">Giai đoạn ▾</span><span class="chip">Kết quả ▾</span><span class="btn">Xác treo 2</span><span class="btn">⏱ Lịch chạy</span><span class="btn">Excel</span></div></div>'
           + DS + '<div class="bar"><span>Còn 1 đối tác chưa trả số, hạn 08/01</span><span class="bt">⬆ Import số đối tác</span></div>')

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

def luong(moc):
    return ('<div style="overflow-x:auto"><div class="tl" style="min-width:480px">'
            + ''.join(f'<div class="s {k}"><i>{"✓" if k == "ok" else i + 1}</i><b>{t}</b>{g}</div>' for i, (t, g, k) in enumerate(moc)) + '</div></div>')


L_002 = luong([("Xuất báo cáo", "05/01 08:00", "ok"), ("Gửi email", "05/01 08:05", "ok"), ("Có số đối tác", "05/01 09:12", "ok"), ("Đối soát", "+1 phút", "ok"),
               ("Trao đổi", "không cần", "ok"), ("Chốt số", "đang chờ", "now"), ("Trình EO", "", "")])
L_004 = luong([("Xuất báo cáo", "06/01 08:00", "ok"), ("Gửi email", "06/01 08:05", "ok"), ("Có số đối tác", "07/01 09:12", "ok"), ("Đối soát", "+1 phút", "ok"),
               ("Trao đổi", "đang chờ", "now"), ("Chốt số", "", ""), ("Trình EO", "", "")])


def chi_tiet(tieu_de, dong, tt):
    return may(f'<div class="hdr"><h2>‹ {tieu_de} {tt}</h2><div><span class="chip">Bản 1 ▾</span><span class="chip">Mọi mã ▾</span><span class="btn">▾ Xem chi tiết</span><span class="btn p">Tải Excel</span></div></div>'
               + (L_002 if "BH002" in tieu_de else L_004) + bang(["Mã hàng", "Số đối tác (A)", "Tồn 3T (B)", "Chênh lệch (B − A)", "Xác trả sau ngày SL (X)", "Xác treo (T)", "Lệch chưa rõ", "Xác xử lý khác", "Lý do gợi ý"], dong, (1, 2, 3, 4, 5, 6, 7)))


M_CT = chi_tiet("BH002 · kỳ 01/2027", [
    ["BH002-034", "12", "11", "−1", "1", "0", "0", "0", "Khớp · 1 xác trả sau 31/12"],
    ["BH002-041", "9", "8", "−1", "1", "0", "0", "0", "Khớp · 1 xác trả sau 31/12"],
    ["BH002-017", "6", "5", "−1", "1", "0", "0", "0", "Khớp · 1 xác trả sau 31/12"],
    ["… 15 mã khác", "51", "51", "0", "0", "0", "0", "0", "Khớp"],
    ["<b>Tổng 18 mã</b>", "<b>78</b>", "<b>75</b>", "<b>−3</b>", "<b>3</b>", "<b>0</b>", "<b>0</b>", "<b>0</b>", ""]], ST["khop"])

M_LECH = chi_tiet("BH004 · kỳ 01/2027", [
    ["BH004-021", "5", "4", "−1", "0", "0", '<b style="color:#d70015">−1</b>', "1", "1 xác thất lạc đã trừ tồn"],
    ["BH004-007", "10", "8", "−2", "1", "1", "0", "0", "1 xác trả sau 31/12 · 1 xác treo"],
    ["BH004-012", "7", "6", "−1", "1", "0", "0", "0", "Khớp · 1 xác trả sau 31/12"],
    ["… các mã khác", "98", "98", "0", "0", "0", "0", "0", "Khớp"],
    ["<b>Tổng</b>", "<b>120</b>", "<b>116</b>", "<b>−4</b>", "<b>2</b>", "<b>1</b>", '<b style="color:#d70015">−1</b>', "<b>1</b>", ""]], ST["lech"])

MB_CT = ('<div class="mb"><div class="top"><span>‹ BH004 · 01/2027</span>' + ST["lech"] + '</div><div class="bd">'
         '<div class="dg"><span>Đối tác / Tồn 3T<br><small>31/12 / 06/01</small></span><b>120 / 116</b></div>'
         '<div class="dg"><span>Trả sau 31/12 / Xác treo</span><b>2 / 1</b></div><div class="dg"><span><b>Lệch chưa rõ</b></span><b style="color:#d70015">−1</b></div>'
         '<div class="dg"><span><b>BH004-021</b><br><small>đối tác 5 · 3T 4 · thất lạc 1</small></span><span class="st qua">−1</span></div>'
         '<div class="dg"><span><b>BH004-007</b><br><small>đối tác 10 · 3T 8 · trả sau 1 · treo 1</small></span><span class="st da">0</span></div>'
         '<div style="padding:10px 0;text-align:right"><span class="btn p">Tải Excel</span></div></div>'
         '<div class="ft"><span>Tổng quan</span><span class="on">Báo cáo</span><span>Thêm</span></div></div>')

M_DT = may('<div class="hdr"><h2>Đối tác đối chiếu <span class="lu" style="font-size:10px;font-weight:400">3 / 3 đối tác · kéo từ app Phí &amp; Giá 05/01 07:00</span></h2>'
           '<div><span class="chip">Khớp mã ▾</span><span class="btn">↻ Kéo lại</span></div></div>'
           + bang(["Mã đối tác", "Tên đối tác", "Email nhận", "Mã trong AMIS", "Khớp mã", "Cần sửa"], [
               ["<b>BH002</b>", "Đối tác B2", "congno@b2.example", "BH002 · 17 mã hàng", '<span class="st da">Đã khớp</span>', "—"],
               ["<b>BH004</b>", "Đối tác B4", "ketoan@b4.example", "BH004 · 23 mã hàng", '<span class="st da">Đã khớp</span>', "—"],
               ["<b>BH00x</b>", "Đối tác Bx", "—", "không thấy", '<span class="st qua">Chưa khớp</span>', "Sửa mã ở AMIS; điền email nhận"]])
           + '<div class="bar"><span>1 đối tác chưa khớp, chưa được chạy lịch</span><span class="bt">Gửi yêu cầu sửa</span></div>')

P_LICH = ('<div class="fs"><div class="pop" style="max-width:600px;margin:0 auto"><div class="ph"><b>⏱ Lịch chạy đối chiếu</b><span>×</span></div><div class="pb" style="padding:12px 14px">'
          '<div style="margin:5px 0">Lịch chung: <span class="seg"><span class="on">Bật</span><span>Tắt</span></span> Lặp: <span class="chip">Hằng tháng ▾</span></div>'
          '<div style="margin:5px 0">Xuất báo cáo và gửi email: <span class="chip">ngày 5</span> <span class="chip">08:00</span></div>'
          '<div style="margin:5px 0">Hạn đối tác trả số: <span class="chip">ngày 8</span> Hạn chốt số: <span class="chip">ngày 12</span> Hạn trình EO: <span class="chip">ngày 15</span></div>'
          '<div style="margin:5px 0">Nhắc: <span class="chip">mỗi ngày 08:30 tới khi có số</span> Trùng Chủ nhật: <span class="chip">chuyển sang thứ Hai ▾</span></div>'
          + bang(["Đối tác có lịch riêng", "Xuất + gửi", "Hạn trả số", "Hạn chốt", "Lần chạy tới"], [["<b>BH004</b>", "ngày 6 · 08:00", "ngày 10", "ngày 14", "06/01/2027 08:00"]])
          + '</div><div class="pf"><span>Lần chạy tới: 05/01/2027 08:00 · 2 đối tác đã khớp mã</span><span><span class="btn">Chạy thử (không gửi mail)</span> <span class="btn p">Lưu lịch</span></span></div></div></div>')

P_MAIL = ('<div class="fs"><div class="pop" style="max-width:620px;margin:0 auto"><div class="ph"><b>Email đã gửi · BH002 · kỳ 01/2027</b><span>×</span></div><div class="pb" style="padding:12px 14px">'
          '<div style="margin:4px 0">Đến: congno@b2.example · CC: baohanh@b2.example · Trả lời về: hộp thư Kế toán</div>'
          '<div style="margin:4px 0"><b>3T: Đối chiếu công nợ linh kiện kỳ 01/2027 · BH002</b></div>'
          '<div style="margin:8px 0">Kính gửi Quý đối tác, 3T gửi danh sách mã linh kiện cần đối chiếu kỳ 01/2027. Đề nghị Quý đối tác điền số đang ghi nhận tính đến 31/12/2026 theo từng mã vào file đính kèm và gửi lại trước ngày <b>08/01/2027</b>.</div>'
          '<div style="margin:4px 0"><span class="chip">📄 Doi-chieu_BH002_01-2027.xlsx</span></div></div>'
          '<div class="pf"><span><span class="st da">Đã gửi 05/01 08:05</span></span><span class="btn">Gửi lại</span></div></div></div>')

P_TD = ('<div class="fs"><div class="pop" style="max-width:640px;margin:0 auto"><div class="ph"><b>Trao đổi · BH004 · kỳ 01/2027</b><span>×</span></div><div class="pb" style="padding:12px 14px">'
        + bang(["Lúc", "Ai", "Mã hàng", "Nội dung", "Tệp"], [
            ["06/01 08:05", "Hệ thống", "—", "Gửi báo cáo cho đối tác", "xlsx"],
            ["07/01 09:12", "Kế toán", "—", "Up số đối tác: 120 cái", "xlsx"],
            ["07/01 10:30", "Kế toán", "BH004-021", "Gọi đối tác: 3T làm mất 1 xác, đề nghị trừ nợ", "—"],
            ["08/01 14:00", "Đối tác (Kế toán ghi)", "BH004-021", "Đồng ý trừ 1 cái ở kỳ sau", "ảnh mail"]])
        + '</div><div class="pf"><span>Hẹn phản hồi: <span class="chip">10/01/2027</span></span><span class="btn p">+ Ghi trao đổi</span></div></div></div>')

P_CHOT = ('<div class="fs"><div class="pop" style="max-width:640px;margin:0 auto"><div class="ph"><b>Chốt số · BH004 · kỳ 01/2027</b><span>×</span></div><div class="pb" style="padding:12px 14px">'
          '<div style="margin:5px 0"><span class="seg"><span class="on">1 · Giữ nguyên số, hai bên thống nhất</span><span>2 · Có sai sót, đề nghị chạy lại</span></span></div>'
          '<div style="margin:5px 0">Số đối tác 120 · Tồn 3T 116 · Trả sau 31/12: 2 · Xác treo: 1 · Lệch chưa rõ <b style="color:#d70015">−1</b></div>'
          + bang(["Mã còn lệch", "Lệch", "Giải trình (bắt buộc)", "Hướng xử lý"], [["BH004-021", "−1", "1 xác thất lạc tại kho 3T", "Đối tác trừ sổ trong kỳ 02/2027"]], (1,))
          + '<div style="margin:8px 0">Đưa sang kỳ sau: <b>1 xác treo</b> (BH004-007) · <b>1 chờ điều chỉnh sổ</b> (BH004-021)</div>'
          '<div style="margin:8px 0">Biên bản có chữ ký hai bên: <span class="chip">📄 BB_BH004_01-2027.pdf</span> <span class="btn">⬇ Tải biên bản điền sẵn</span></div>'
          '</div><div class="pf"><span>Chốt xong khoá số, chuyển sang trình EO</span><span class="btn p">✔ Chốt số</span></div></div></div>')

P_LAI = ('<div class="fs"><div class="pop" style="max-width:660px;margin:0 auto"><div class="ph"><b>Đề nghị chạy lại · BH002 · kỳ 01/2027</b><span>×</span></div><div class="pb" style="padding:12px 14px">'
         '<div style="margin:5px 0">Sai ở đâu: <span class="chip on">Số đối tác import sai</span> <span class="chip">Tồn 3T sai</span> <span class="chip">Thùng / xác ghi sai</span> <span class="chip">Đối tác gửi lại số</span></div>'
         '<div style="margin:5px 0">Cách chạy: <span class="seg"><span>Chạy lại từ nguồn đã sửa</span><span class="on">Sửa tay đúng các dòng dưới</span></span></div>'
         + bang(["Mã hàng", "Số bị sai", "Đang ghi", "Đề nghị sửa thành", "Bằng chứng"], [["BH002-034", "Số đối tác", "21", "12", "📄 file gốc, dòng 7"]], (2, 3))
         + '<div style="margin:8px 0">Giải trình (bắt buộc): <i>Gõ ngược số 12 thành 21 khi điền file mẫu từ bản scan.</i></div>'
         '<div style="margin:8px 0">Lệch chưa rõ dự kiến: <b style="color:#d70015">−9</b> ⇒ <b>0</b></div>'
         '</div><div class="pf"><span>Số chưa đổi cho tới khi EO được duyệt</span><span class="btn p">Soạn EO chạy lại</span></div></div></div>')

M_TREO = may('<div class="hdr"><h2>Xác treo <span class="lu" style="font-size:10px;font-weight:400">4 / 4 dòng</span></h2>'
             '<div><span class="chip">Đối tác ▾</span><span class="chip">Loại ▾</span><span class="chip">Trạng thái ▾</span><span class="btn">Excel</span></div></div>'
             + bang(["Mã treo", "Mã hàng", "Mã ca · thùng", "Loại", "Dấu", "Treo từ kỳ", "Số kỳ", "Đang ở đâu · ai giữ", "Hẹn", "Trạng thái"], [
                 ["<b>TR-0007</b>", "BH004-007", "SC2612050011", "Đã trừ tồn, đối tác chưa nhận", "+1", "01/2027", "1", "Trên xe giao · NV kho", "15/01", '<span class="st dang">Đang treo</span>'],
                 ["<b>TR-0008</b>", "BH004-021", "SC2612090034", "Đã thống nhất, chờ điều chỉnh sổ", "+1", "01/2027", "1", "Đối tác trừ sổ", "05/02", '<span class="st toi">Chờ điều chỉnh</span>'],
                 ["<b>TR-0003</b>", "BH00x-041", "SC2611020008", "Đang tìm xác", "+1", "11/2026", "3", "Kho miền Bắc", "quá hẹn", '<span class="st qua">Quá 2 kỳ</span>'],
                 ["<b>TR-0002</b>", "BH00x-017", "SC2611180021", "Đối tác đã nhận, 3T chưa duyệt trả", "−1", "12/2026", "1", "TX-000090", "—", '<span class="st da">Đã đóng 01/2027</span>']], (4, 6))
             + '<div class="bar"><span>1 xác quá 2 kỳ, phải kết luận trong kỳ này</span><span class="bt">Kết luận xác treo</span></div>')

MB_TREO = ('<div class="mb"><div class="top"><span>‹ TR-0007</span><span class="st dang">Đang treo · kỳ 1</span></div><div class="bd">'
           '<div class="dg"><span>Mã hàng · mã ca<br><small>BH004-007 · SC2612050011</small></span><b>+1</b></div>'
           '<div class="dg"><span>Loại</span><b>Đã trừ tồn, đối tác chưa nhận</b></div><div class="dg"><span>Đang ở đâu</span><b>Trên xe giao</b></div>'
           '<div class="dg"><span>Người giữ · hẹn</span><b>NV kho · 15/01</b></div>'
           '<div style="padding:10px 0;text-align:right"><span class="btn">Cập nhật vị trí</span> <span class="btn p">Kết luận</span></div></div>'
           '<div class="ft"><span>Tổng quan</span><span class="on">Báo cáo</span><span>Thêm</span></div></div>')

P_KQ = ('<div class="fs"><div class="pop" style="max-width:640px;margin:0 auto"><div class="ph"><b>Email kết quả · BH004 · kỳ 01/2027</b><span>×</span></div><div class="pb" style="padding:12px 14px">'
        '<div style="margin:4px 0">Đến: ketoan@b4.example · CC: baohanh@b4.example · Trả lời về: hộp thư Kế toán</div>'
        '<div style="margin:4px 0"><b>3T: Kết quả đối chiếu công nợ linh kiện kỳ 01/2027 · BH004 · còn 1 mã lệch</b></div>'
        '<div style="margin:8px 0">Kính gửi Quý đối tác, 3T đã đối chiếu số của Quý đối tác (120 cái, đến 31/12/2026) với tồn 3T (116 cái, đến 06/01/2027). '
        'Đã xác định: 2 xác trả sau 31/12, 1 xác đang giao. <b>Còn 1 mã lệch: BH004-021, 1 cái.</b> Đề nghị Quý đối tác kiểm tra và phản hồi trước ngày <b>14/01/2027</b>.</div>'
        '<div style="margin:4px 0"><span class="chip">📄 Ket-qua_BH004_01-2027.xlsx</span></div></div>'
        '<div class="pf"><span><span class="st dang">Tự gửi lúc 09:43</span> còn 30 phút để kiểm</span><span class="btn">Giữ lại, ghi lý do</span></div></div></div>')

P_EO = ('<div class="fs"><div class="pop" style="max-width:700px;margin:0 auto"><div class="ph"><b>Trình EO · BH004 · kỳ 01/2027</b><span>×</span></div><div class="pb" style="padding:12px 14px">'
        '<small>Tiêu đề</small><div style="font-weight:700;margin:2px 0 8px">[Đối chiếu công nợ LK] Tờ trình chốt số kỳ 01/2027 · BH004 · còn 1 mã lệch, 1 xác treo</div>'
        '<small>Category</small><div style="margin:2px 0 8px"><span class="chip">Nhóm việc: Kế toán, công nợ</span> <span class="chip">Loại: Tờ trình chốt số</span> <span class="chip">Đối tác: BH004</span> <span class="chip">Kỳ: 01/2027</span></div>'
        '<small>Nội dung</small><div style="border:1px solid #e5e5ea;border-radius:10px;padding:8px 10px;margin:2px 0 8px;line-height:1.55">'
        'Kính gửi: Ban Giám đốc. Người đề nghị: Kế toán.<br><b>1. Mục đích:</b> chốt số linh kiện 3T đang giữ của BH004 kỳ 01/2027.<br>'
        '<b>2. Kết quả:</b> đối tác 120 (31/12) · tồn 3T 116 (06/01) · xác trả sau ngày số liệu 2 · xác treo 1 · lệch chưa rõ −1.<br>'
        '<b>3. Giải trình mã lệch:</b> BH004-021 lệch −1, 1 xác thất lạc tại kho 3T; đối tác đồng ý trừ sổ kỳ 02/2027.<br>'
        '<b>4. Xác treo sang kỳ sau:</b> TR-0007, BH004-007, 1 cái, trên xe giao, hẹn 15/01.<br>'
        '<b>5. Số lần chạy lại:</b> 0.<br><b>6. Đề nghị:</b> duyệt chốt số và hướng xử lý trên.</div>'
        '<small>Tệp đính kèm (5)</small><div style="margin:2px 0 8px"><span class="chip">📊 Bảng đối chiếu.xlsx</span> <span class="chip">📕 Biên bản đã ký.pdf</span> <span class="chip">📊 Danh sách xác treo.xlsx</span> <span class="chip">📕 Lịch sử trao đổi.pdf</span> <span class="chip">📕 Nhật ký thay đổi.pdf</span></div>'
        '<div style="margin:5px 0"><span class="btn">Chép tiêu đề</span> <span class="btn">Chép nội dung</span> <span class="btn">⬇ Tải cả bộ tệp</span></div>'
        '<div style="margin:5px 0">Mã EO: <span class="chip">EO-…</span> Kết quả duyệt: <span class="chip">📎 ảnh hoặc PDF EO đã duyệt</span></div>'
        '</div><div class="pf"><span>Quản lý kế toán thẩm định ⇒ Giám đốc phê duyệt</span><span class="btn p">Lưu mã EO</span></div></div></div>')

MB_TD = ('<div class="mb"><div class="top"><span>‹ BH004 · 01/2027</span><span class="st dang">Đang trao đổi</span></div><div class="bd">'
         '<div class="dg"><span>Lệch chưa rõ</span><b style="color:#d70015">−1</b></div>'
         '<div class="dg"><span><b>07/01 10:30</b> · Kế toán<br><small>BH004-021: đề nghị trừ 1 xác thất lạc</small></span></div>'
         '<div class="dg"><span><b>08/01 14:00</b> · Đối tác<br><small>Đồng ý trừ ở kỳ sau · 1 tệp</small></span></div>'
         '<div style="padding:10px 0;text-align:right"><span class="btn">+ Ghi trao đổi</span> <span class="btn p">Chốt số</span></div></div>'
         '<div class="ft"><span>Tổng quan</span><span class="on">Báo cáo</span><span>Thêm</span></div></div>')

M_THUNG = ('<div class="mk">' + RAIL.replace('it on', 'it').replace('<div class="it">Trả xác', '<div class="it on">Trả xác')
           + '<div class="menu2"><h4>Trả xác</h4><div class="mo-ta">Gom &amp; trả xác đối tác</div><div class="m sub">Xác chờ gom</div><div class="m sub">Thùng nháp</div>'
             '<div class="m sub">Chờ KT duyệt</div><div class="m sub on">Đã duyệt</div></div><div class="main">'
             '<div class="hdr"><h2>Thùng đã duyệt <span class="lu" style="font-size:10px;font-weight:400">3 / 3 thùng</span></h2>'
             '<div><span class="chip">Đối tác ▾</span><span class="chip">Đã trả đối tác ▾</span></div></div>'
           + bang(["☐", "Thùng", "Đối tác", "Số xác", "Kế toán duyệt", "Đã trả đối tác"], [
               ["☑", "<b>TX-000101</b>", "BH002", "3", "28/12/2026", '<span class="st dang">Chờ duyệt trả</span>'],
               ["☐", "<b>TX-000102</b>", "BH004", "2", "29/12/2026", '<span class="st da">03/01/2027</span>'],
               ["☐", "<b>TX-000098</b>", "BH002", "5", "10/12/2026", '<span class="st da">12/12/2026</span>']], (3,))
           + '<div class="bar"><span>Đã chọn 1 thùng · 3 xác · Ngày trả: <span class="chip">02/01/2027</span></span><span class="bt">✔ Duyệt trả xác thành công</span></div></div></div>')

MB_THUNG = ('<div class="mb"><div class="top"><span>‹ TX-000101</span><span class="st dang">Chờ duyệt trả</span></div><div class="bd">'
            '<div class="dg"><span>Đối tác</span><b>BH002</b></div><div class="dg"><span>Số xác</span><b>3</b></div>'
            '<div class="dg"><span>Kế toán duyệt</span><b>28/12/2026</b></div><div class="dg"><span>Ngày trả đối tác</span><span class="chip">02/01/2027</span></div>'
            '<div style="padding:10px 0;text-align:right"><span class="btn p">✔ Duyệt trả thành công</span></div></div>'
            '<div class="ft"><span>Tổng quan</span><span class="on">Trả xác</span><span>Thêm</span></div></div>')


def tbl(cot, dong):
    return ('<div class="bang"><table><tr>' + ''.join(f'<th>{c}</th>' for c in cot) + '</tr>'
            + ''.join('<tr>' + ''.join(f'<td>{x}</td>' for x in d) + '</tr>' for d in dong) + '</table></div>')


BRD = {
    "ten": "Đối chiếu công nợ linh kiện đối tác",
    "ban": 7, "ngay": "26/12/2026", "lan": "đầy đủ", "ma_may": "TDH-007 · 3TNV-2601268", "thay": "Thay bản 6 (24/12)", "trang_thai": "Sửa theo góp ý Giám đốc · chờ duyệt",
    "phu": "App Bảo hành đổi trả 3T › Báo cáo › Đối chiếu công nợ đối tác (màn mới). Làn đầy đủ vì đụng công nợ linh kiện với đối tác và kết nối hệ khác. "
           "Số trong màn hình là số minh hoạ; riêng tổng của BH002 (78 · 75 · 3) lấy từ file đối chiếu tháng 7/2026. "
           "<b>Bản 7 sửa theo góp ý của Giám đốc:</b> (bước 6) đối soát xong tự gửi mail kết quả theo email cài đặt; (bước 8) chốt số tách hai trường hợp, muốn chạy lại phải có EO duyệt, mọi thay đổi lưu vết; "
           "thêm danh sách <b>Xác treo</b> theo sang kỳ sau, không tính lệch lần nữa; (bước 9) làm rõ tiêu đề, category, nội dung, tệp của từng loại EO. Số thứ tự bước giữ như bản 6.",
    "hien_trang": [
        "Mỗi tháng Kế toán <b>tải tồn AMIS, chép tay</b> vào file mẫu cùng số đối tác, rồi hỏi thêm số xác chưa trả.",
        "Khi đối tác không gửi số, cách cũ <b>lấy số của chính 3T điền thay</b>. Hai bên cùng một nguồn nên gần như luôn “khớp”, không phát hiện được lệch.",
        "Công thức cuối kỳ trong tài liệu cũ (Đầu + Xuất − Nhập) <b>bị ngược</b>: áp vào số BH002 ra 130, trong khi số đúng là 78.",
        "Đã thử cách tính mới trên số BH002 tháng 7/2026: đối tác 78, 3T 75, lệch 3, đúng bằng số xác đối tác chưa qua lấy, đủ cả 18 mã. Tài liệu quy trình cũng ghi AMIS trừ tồn <b>từ lúc KTV trả xác</b> (Sổ chi tiết vật tư, TK 1542), sớm hơn luật chốt nay là trừ ở bước cuối. Kế toán cần đổi cách làm; trong lúc chuyển đổi, các xác này nằm ở danh sách treo.",
        "Gửi báo cáo, trao đổi với đối tác, biên bản và EO đang nằm rải ngoài app, nên khó biết kỳ nào đã chốt, đang chờ ai.",
        "Tồn 3T đã lấy được tự động: gọi thử app Tồn Kho &amp; Công nợ ngày 22/12/2026, BH002 có 17 dòng, 74 cái, khớp báo cáo AMIS.",
    ],
    "khung_chung": "<b>Luồng mỗi kỳ:</b> đến ngày app xuất báo cáo ⇒ gửi email cho đối tác ⇒ up số đối tác ⇒ app đối soát, <b>tự gửi mail kết quả</b> ⇒ trao đổi ⇒ chốt số có biên bản ⇒ trình EO ⇒ EO duyệt thì khoá kỳ, <b>xác treo chuyển sang kỳ sau</b>.<br><br><b>Cách tính, theo từng đối tác và từng mã hàng:</b><br>Chênh lệch = Tồn 3T − Số đối tác báo (số âm nghĩa là đối tác ghi nhiều hơn).<br>"
                   "<b>Lệch chưa rõ = Tồn 3T + Xác trả sau ngày số liệu + Xác treo − Số đối tác báo.</b> Bằng 0 là khớp. Xác treo mang dấu + khi đối tác đang ghi nhiều hơn, dấu − khi 3T đang ghi nhiều hơn.<br><b>Lúc trừ tồn:</b> khi Admin duyệt đã trả xác thành công cho đối tác, bước cuối của luồng trả xác. Cùng lúc đó đối tác nhận xác và trừ sổ, nên <b>cùng ngày thì hai bên bằng nhau</b>.<br><b>Xác trả sau ngày số liệu</b> = xác đã trả thành công sau ngày số liệu của đối tác, tính tới ngày tồn 3T. 3T đã trừ mà số đối tác gửi chưa kịp trừ, nên cộng lại. Hai số cùng ngày thì phần này bằng 0; số đối tác mới hơn tồn 3T thì trừ ngược lại.<br><b>Xác chưa trả xong</b> (chờ gom, thùng nháp, chờ Kế toán duyệt, đã duyệt mà đối tác chưa nhận): vẫn nằm trong tồn cả hai bên, <b>không cộng</b>.<br><b>Xác treo</b> = xác “lênh đênh”: hai sổ ghi nhận khác lúc nhưng đã chỉ đích danh được mã ca (xem mục Danh sách xác treo). Một xác chỉ nằm ở một chỗ, đã treo thì không tính ở “trả sau ngày số liệu”.<br><b>Xác xử lý khác</b> (lưu kho, tiêu huỷ, thất lạc, không có xác) đứng cột riêng, không cộng vào công thức, dùng làm lý do gợi ý.<br><br><b>Không chia miền:</b> báo cáo cộng mọi kho và mọi xác cả hai miền, kể cả khi người xem chỉ phụ trách một miền, vì đối tác chỉ gửi một số chung.<br><br>"
                   "<b>Không ai tự ý sửa số:</b> số đối tác đã xác nhận và báo cáo đã lập chỉ đổi được khi có EO duyệt chạy lại. Mọi thay đổi ghi trước, sau, ai, lúc nào, lý do, mã EO.<br><br>"
                   "<b>Hai giai đoạn:</b> giai đoạn 1, Kế toán import file số đối tác, còn gửi email, đối soát và gửi kết quả app tự làm. Giai đoạn 2, app tự kéo số qua API của đối tác, bỏ hẳn việc import. Duyệt trả xác thành công (bước 3), trao đổi, chốt số và trình EO vẫn do người làm ở cả hai giai đoạn. "
                   "Hai cách đưa số vào cùng một chỗ, nên chuyển đối tác sang API chỉ là đổi cài đặt.<br><br>"
                   "<b>Màn hình:</b> bảng kiểu Excel (lọc, sắp xếp trên tiêu đề cột, bộ lọc chọn nhiều), chia trang 50 / 100 / 200 dòng; điện thoại hiện dạng thẻ, cuộn tự tải thêm.",
    "cot_buoc": ["#", "Bước", "Ai", "Ở đâu", "Khi nào", "Trạng thái khi xong"],
    "buoc": [
        {"so": 1, "ten": "Kéo đối tác và khớp mã", "mo_ta": "lấy từ app Phí &amp; Giá, không khai tay", "ai": "<b>Hệ thống tự làm</b> · Admin hệ thống theo dõi",
         "o_dau_ngan": "Đối tác đối chiếu", "han": "mỗi ngày, và trước mỗi lần chạy lịch", "o_dau": "Đối chiếu công nợ đối tác › <kbd>Đối tác</kbd>",
         "khi_nao": "Tự kéo mỗi ngày 07:00 và ngay trước khi chạy lịch; bấm <kbd>↻ Kéo lại</kbd> khi vừa sửa xong", "trang_thai": "Đ1 · Đã khớp mã",
         "app_ghi": "Danh sách đối tác, kết quả khớp, yêu cầu sửa",
         "thao_tac": ["App đọc API bảng giá của <b>app Phí &amp; Giá (gia88)</b>, đúng nguồn app Linh kiện đang dùng ⇒ lấy <b>nhãn hàng</b> làm danh sách mã đối tác (ví dụ BH004). Không thêm mã bằng tay.",
                      "App so với <b>đầu mã hàng trong AMIS</b> (BH002-034 ⇒ BH002). AMIS phải theo mã của Phí &amp; Giá.",
                      "<b>Cài email đối tác:</b> bấm vào đối tác ⇒ điền email nhận chính, email CC (nhiều địa chỉ), hộp thư 3T nhận trả lời ⇒ <kbd>Gửi thử</kbd> về hộp thư nội bộ ⇒ <kbd>Lưu</kbd>. Hai email tự động ở bước 4 và 6 đều gửi theo cài đặt này.",
                      "Chưa khớp hoặc thiếu email ⇒ app nêu sai gì, sửa ở đâu; bấm <kbd>Gửi yêu cầu sửa</kbd> ⇒ báo Kế toán (AMIS) hoặc người phụ trách Phí &amp; Giá.",
                      "Sửa tại app gốc xong ⇒ <kbd>↻ Kéo lại</kbd>. Chưa khớp thì đối tác đó <b>chưa được chạy lịch, chưa gửi email</b>.",
                      "Chỉ một lần khi bắt đầu: ghi ngày trả cho các thùng đối tác đã nhận; nạp <b>danh sách treo đầu kỳ</b> từ sheet “Theo dõi xác” (mã hàng, mã sự vụ, số lượng), gồm các xác AMIS đã trừ mà đối tác chưa lấy."],
         "ghi_lai": ["Đổi email ⇒ ghi địa chỉ cũ, mới, người đổi, giờ đổi.", "Bản chụp danh sách mỗi lần kéo. App Phí &amp; Giá lỗi ⇒ dùng bản gần nhất và báo Admin hệ thống.",
                     "Khoá API cất trong kho bí mật, không hiện trên màn hình.",
                     "Mã có trong AMIS mà không có ở Phí &amp; Giá cũng hiện ở danh sách cần sửa.",
                     "Mẫu Log: “Kéo đối tác từ Phí &amp; Giá: 3 đối tác, 2 khớp, 1 cần sửa (BH00x)”."],
         "man_hinh": [{"tieu_de": "Màn hình bước 1 — máy tính", "html": M_DT, "chu_thich": "Đối tác chưa khớp được chỉ rõ phải sửa ở app nào. Tên và email là minh hoạ; trên điện thoại mỗi đối tác là một thẻ."}]},
        {"so": 2, "ten": "Thiết lập lịch", "mo_ta": "đặt một lần, hệ thống tự chạy hằng kỳ", "ai": "<b>Admin hệ thống</b>",
         "o_dau_ngan": "Nút ⏱ Lịch chạy", "han": "một lần, sửa khi cần", "o_dau": "Đối chiếu công nợ đối tác › <kbd>⏱ Lịch chạy</kbd>",
         "khi_nao": "Đặt trước kỳ đầu tiên; sửa lúc nào cũng được, áp dụng từ lần chạy tới", "trang_thai": "Đ2 · Lịch đang bật",
         "app_ghi": "Lịch, người sửa, giờ sửa, nhật ký từng lần chạy",
         "thao_tac": ["Bấm <kbd>⏱ Lịch chạy</kbd> ⇒ bật lịch chung ⇒ chọn <b>ngày và giờ</b> xuất báo cáo, gửi email.",
                      "Đặt <b>hạn đối tác trả số</b>, <b>hạn chốt số</b>, <b>hạn trình EO</b> và cách nhắc.",
                      "Đối tác có ngày khác (BH004: ngày 6–10) ⇒ thêm <b>lịch riêng</b>, đè lên lịch chung.",
                      "Bấm <kbd>Chạy thử</kbd> ⇒ xem báo cáo và email sẽ gửi, <b>không gửi ra ngoài</b>. Đạt thì bấm <kbd>Lưu lịch</kbd>.",
                      "Màn hình luôn hiện <b>lần chạy tới</b>. Cần sớm hơn thì mở đối tác, bấm <kbd>Chạy ngay</kbd>."],
         "ghi_lai": ["App kiểm lịch 15 phút một lần (dùng lịch nền đang có), nên chạy trễ tối đa khoảng 15 phút.",
                     "Mỗi đối tác mỗi kỳ chỉ tự chạy <b>một lần</b>. Lỡ giờ do sự cố ⇒ lượt sau chạy bù.",
                     "Tháng không có ngày đã chọn (30, 31) ⇒ chạy ngày cuối tháng.",
                     "Mẫu Log: “Admin hệ thống đặt lịch chung: ngày 5 lúc 08:00, hạn trả số ngày 8”."],
         "man_hinh": [{"tieu_de": "Màn hình bước 2 — máy tính", "html": P_LICH, "chu_thich": "Lịch chung và lịch riêng BH004. Ngày chốt 12, trình EO 15 là số đề xuất (câu 2 cần chốt). Trên điện thoại hiện thành tấm trượt."}]},
        {"so": 3, "ten": "Duyệt trả xác thành công", "mo_ta": "bước cuối của luồng trả xác, lúc này mới trừ tồn", "ai": "<b>Admin BH</b> · Admin hệ thống",
         "o_dau_ngan": "Trả xác › Đã duyệt", "han": "ngay khi đối tác lấy thùng", "o_dau": "Trả xác › tab <kbd>Đã duyệt</kbd> › <kbd>✔ Duyệt trả xác thành công</kbd>",
         "khi_nao": "Khi đối tác lấy thùng xác; muộn nhất trước ngày chạy lịch", "trang_thai": "Đ3 · Đã trả xác, chờ trừ tồn",
         "app_ghi": "Ngày trả, người duyệt, giờ duyệt",
         "thao_tac": ["Mở <kbd>Trả xác</kbd> › tab <kbd>Đã duyệt</kbd>, lọc <b>Đã trả đối tác: Chưa</b>.",
                      "Tick một hoặc nhiều thùng đối tác đã lấy ⇒ chọn <b>ngày trả</b> theo biên bản bàn giao.",
                      "Bấm <kbd>✔ Duyệt trả xác thành công</kbd> ⇒ app báo Kế toán <b>trừ tồn trên AMIS</b> theo danh sách mã của thùng. Ngày trả sau hôm nay hoặc trước ngày Kế toán duyệt thùng ⇒ app báo lỗi, không ghi.",
                      "Duyệt nhầm ⇒ mở thùng, sửa hoặc xoá ngày trả, app báo lại Kế toán; báo cáo đã lập không đổi, muốn cập nhật thì chạy lại."],
         "ghi_lai": ["Ngày trả nằm trên thùng, áp cho mọi xác trong thùng. Kế toán vẫn duyệt thùng như hiện nay; duyệt thùng <b>chưa</b> trừ tồn.",
                     "App không tự ghi vào AMIS. Trả <b>sau</b> ngày số liệu của đối tác ⇒ kỳ đó được cộng bù.",
                     "Mẫu Log: “Admin BH duyệt trả thành công thùng TX-000101 cho BH002 ngày 02/01/2027: 3 xác”."],
         "man_hinh": [{"tieu_de": "Màn hình bước 3 — máy tính", "html": M_THUNG, "chu_thich": "TX-000101 trả ngày 02/01, sau ngày số liệu 31/12, nên kỳ 01/2027 cộng bù 3 xác."},
                      {"tieu_de": "Màn hình bước 3 — điện thoại", "html": MB_THUNG, "chu_thich": "Mở một thùng Kế toán đã duyệt để duyệt trả thành công."}]},
        {"so": 4, "ten": "Tự gửi email xin số đối tác", "mo_ta": "đến ngày là chạy, không cần bấm", "ai": "<b>Hệ thống tự làm</b>",
         "o_dau_ngan": "Chạy nền theo lịch", "han": "ngày 5, 08:00 (BH004: ngày 6)", "o_dau": "Chạy nền; xem ở chi tiết kỳ › <kbd>Email đã gửi</kbd>",
         "khi_nao": "Theo lịch ở bước 2, với đối tác đã khớp mã và có email", "trang_thai": "Đ4 · Đã gửi, chờ số đối tác", "app_ghi": "Báo cáo bản gửi, nội dung email, giờ gửi, kết quả gửi",
         "thao_tac": ["Lấy <b>tồn 3T mới nhất</b>, kèm danh sách xác đã trả và chưa trả ⇒ lưu bản số 3T của kỳ, <b>chỉ dùng trong nội bộ</b>.",
                      "Tạo file Excel danh sách mã, <b>cột số lượng để trống cho đối tác điền</b>, không kèm số của 3T (câu 1). Thêm sheet <b>xác đang treo</b> theo từng mã sự vụ, đối tác đánh dấu <b>đã trừ sổ hay chưa</b>.",
                      "Gửi email tới địa chỉ đã cài ở bước 1, ghi rõ hạn trả số; báo Kế toán là đã gửi.",
                      "Chưa có số khi đến hạn ⇒ nhắc Kế toán mỗi ngày; quá hạn ⇒ kỳ chuyển đỏ, báo thêm Admin hệ thống.",
                      "Tồn 3T lỗi hoặc cũ quá 3 ngày ⇒ <b>không gửi</b>, báo Kế toán nạp tồn rồi bấm <kbd>Chạy ngay</kbd>."],
         "ghi_lai": ["Cách gửi giống app Mua doanh thu: Gmail, một hộp thư công ty do Admin hệ thống kết nối một lần, quyền <b>chỉ gửi</b>; thư xếp hàng chờ, không gửi trùng.",
                     "Có chế độ thử: ghi đủ như thật nhưng không thư nào ra ngoài.",
                     "Bản đã gửi được giữ nguyên để làm bằng chứng. Gửi lỗi ⇒ thử lại tối đa 3 lần, vẫn lỗi thì hiện nút <kbd>Gửi lại</kbd>.",
                     "Email chỉ gửi tới địa chỉ đã lưu ở bước 1. “Đã gửi” nghĩa là hộp thư 3T đã gửi đi, không chắc đối tác đã đọc.",
                     "Mẫu Log: “Tự gửi yêu cầu số BH002 kỳ 01/2027 tới congno@b2.example lúc 05/01 08:05”."],
         "man_hinh": [{"tieu_de": "Màn hình bước 4 — máy tính", "html": P_MAIL, "chu_thich": "Email đã gửi, xem lại được. Địa chỉ là minh hoạ; trên điện thoại hiện thành tấm trượt."}]},
        {"so": 5, "ten": "Up dữ liệu đối tác", "mo_ta": "việc tay mỗi kỳ của giai đoạn 1", "ai": "<b>Kế toán</b> · Admin hệ thống",
         "o_dau_ngan": "Nút Import số đối tác", "han": "trước hạn trả số: ngày 8 (BH004: ngày 10)", "o_dau": "Báo cáo › Đối chiếu công nợ đối tác › <kbd>⬆ Import số đối tác</kbd>",
         "khi_nao": "Khi đối tác gửi lại số, hạn ngày 8 (BH004: ngày 10); app nhắc mỗi ngày tới khi có số. Quá hạn vẫn import được", "trang_thai": "Đ5 · Đã có số đối tác",
         "app_ghi": "Số từng mã, ngày số liệu, file gốc, người import, giờ nhận",
         "thao_tac": ["Bấm <kbd>⬆ Import số đối tác</kbd> ⇒ chọn đối tác ⇒ chọn <b>ngày số liệu</b>.",
                      "Chọn file Excel đối tác gửi lại (file trong email hoặc mẫu riêng của họ). Đối tác không dùng mã <b>BH…</b> ⇒ nối mã của họ với mã 3T ngay lúc import, app nhớ cho lần sau. Đối tác chỉ gửi bản scan thì bấm <kbd>Tải file mẫu</kbd>, điền vào rồi chọn file đó.",
                      "Chọn cột <b>mã hàng</b> và <b>số lượng cuối kỳ</b>; app nhớ cho lần sau.",
                      "Xem trước: số dòng, tổng số lượng, dòng lỗi. Còn dòng lỗi ⇒ nút Xác nhận bị khoá; sửa file hoặc nối mã rồi chọn lại.",
                      "Bấm <kbd>Xác nhận</kbd> ⇒ app tự chạy hết bước 6, không cần thao tác thêm. <b>Trước khi xác nhận</b> chọn lại file thoải mái; <b>sau khi xác nhận</b> muốn đổi số phải theo bước 8, trường hợp 2."],
         "ghi_lai": ["Đối tác, mã hàng, số lượng, đến ngày, nguồn (import / API), người đưa vào, giờ nhận, file gốc.",
                     "Dòng lỗi gồm: mã không nhận ra, trùng mã, số lượng trống hoặc âm, mã của đối tác khác.",
                     "Mẫu Log: “Kế toán import số BH002 đến 31/12/2026: 18 mã, 78 cái”."],
         "man_hinh": [{"tieu_de": "Màn hình bước 5 — máy tính, danh sách báo cáo", "html": M_DS, "chu_thich": "Mỗi dòng là một đối tác trong một kỳ. Nút Import nằm ở thanh việc dưới đáy."},
                      {"tieu_de": "Hộp Import, ví dụ file có dòng lỗi — máy tính", "html": P_IMPORT, "chu_thich": "File BH002 lẫn một mã của BH004: app chỉ đúng dòng sai và khoá nút Xác nhận."},
                      {"tieu_de": "Màn hình bước 5 — điện thoại", "html": MB_IMPORT, "chu_thich": "File không còn lỗi thì nút Xác nhận mở."}]},
        {"so": 6, "ten": "Tự đối soát và gửi mail kết quả", "mo_ta": "so từng mã, tách xác treo, tự gửi cho đối tác theo email cài đặt", "ai": "<b>Hệ thống tự làm</b>",
         "o_dau_ngan": "Chạy nền", "han": "ngay sau khi có số đối tác", "o_dau": "Chạy nền; kết quả hiện ở danh sách báo cáo", "khi_nao": "Ngay sau bước 5",
         "trang_thai": "Đ6 · Đã có kết quả, đã gửi đối tác", "app_ghi": "Báo cáo kèm số gốc, danh sách treo, nội dung email, giờ và kết quả gửi",
         "thao_tac": ["Lấy lại <b>tồn 3T mới nhất</b> từ app Tồn Kho &amp; Công nợ, cộng mọi kho, gồm cả kho KTV / CTV / Trạm; ghi rõ mã nào đã đổi so với bản gửi ở bước 4.",
                      "Cùng lúc lấy <b>xác trả sau ngày số liệu</b> và <b>xác xử lý khác</b> trong app này, cả hai miền. Chỉ tính thùng trả thành công sau ngày số liệu của đối tác và không muộn hơn <b>ngày của tồn 3T</b>.",
                      "<b>Đóng xác treo trước, tính lệch sau:</b> xác nào có bằng chứng hai sổ đã ghi đủ thì đóng; xác còn lại mới đưa vào tính.", "So từng mã, tính lệch chưa rõ, ghi lý do gợi ý, xếp trạng thái. Mã lệch có xác lênh đênh ⇒ <b>đề xuất đưa vào danh sách treo</b>, chỉ đích danh mã ca.",
                      "Lưu báo cáo, báo Kế toán, Admin BH và người có quyền xem.",
                      "<b>Tự gửi email kết quả cho đối tác</b> theo email cài đặt, sau 30 phút. Trong 30 phút đó Kế toán thấy bất thường thì bấm <kbd>Giữ lại</kbd> và ghi lý do; không bấm gì thì thư tự đi. Đặt 0 phút là gửi ngay.",
                      "Lỗi mạng hoặc API, chưa ra được báo cáo ⇒ app tự thử lại, không cần EO; vẫn lỗi ⇒ trạng thái <b>Lỗi dữ liệu</b>, không gửi email, báo Admin hệ thống."],
         "ghi_lai": ["Số của ba bên, chi tiết từng kho và từng xác, tại đúng thời điểm chạy. Tồn đổi về sau thì báo cáo cũ <b>không đổi</b>.",
                     "Nội dung email theo kết quả: <b>Khớp</b> ⇒ xin xác nhận, kèm biên bản điền sẵn; <b>Có lệch</b> ⇒ nêu từng mã lệch, xin phản hồi trước hạn chốt số.", "Chạy lại theo EO ⇒ lập <b>bản mới</b>, giữ bản cũ, gửi email kết quả mới ghi rõ “thay bản trước”.",
                     "Mẫu Log: “Đối soát BH002 kỳ 01/2027, bản 1: Khớp, 3 xác trả sau 31/12”; “Tự gửi kết quả BH002 bản 1 tới congno@b2.example lúc 09:43”."],
         "man_hinh": [{"tieu_de": "Email kết quả tự gửi — máy tính", "html": P_KQ, "chu_thich": "BH004 còn 1 mã lệch. Thư tự gửi sau 30 phút, Kế toán giữ lại được. Địa chỉ là minh hoạ; trên điện thoại hiện thành tấm trượt."}]},
        {"so": 7, "ten": "Xem báo cáo và theo dõi trao đổi", "mo_ta": "mã nào lệch, vì sao, đã nói gì với đối tác", "ai": "<b>Kế toán</b> ghi trao đổi · Admin BH · Trả xác · View xem",
         "o_dau_ngan": "Chi tiết kỳ", "han": "trước hạn chốt số", "o_dau": "Đối chiếu công nợ đối tác › bấm một dòng", "khi_nao": "Khi nhận thông báo có báo cáo",
         "trang_thai": "Đ7 · Đã trao đổi xong", "app_ghi": "Từng lần trao đổi: lúc, ai, mã hàng, nội dung, tệp, ngày hẹn",
         "thao_tac": ["Bấm thông báo hoặc bấm dòng trong danh sách ⇒ mở chi tiết.",
                      "Bảng mặc định chỉ hiện <b>mã còn lệch</b>; chọn <kbd>Mọi mã</kbd> để xem hết.",
                      "Mã còn lệch ⇒ trao đổi với đối tác, bấm <kbd>+ Ghi trao đổi</kbd>: chọn mã, nội dung, tệp (ảnh mail, tin nhắn), <b>ngày hẹn phản hồi</b>. Đến hẹn app nhắc.",
                      "Bấm vào số tồn ⇒ xem từng kho; bấm vào số xác ⇒ xem từng xác.",
                      "Bấm <kbd>Tải Excel</kbd> ⇒ file theo mẫu đang dùng, 2 sheet TỔNG HỢP và Theo dõi xác.",
                      "Mã lệch do xác lênh đênh ⇒ mở đề xuất của app, kiểm mã ca, ghi <b>đang ở đâu, ai giữ, ngày hẹn</b> ⇒ <kbd>Đưa vào treo</kbd>. Không chỉ được mã ca thì không treo được, vẫn là lệch chưa rõ.", "Phát hiện sai số đối tác hoặc sai tồn ⇒ không tự sửa, làm theo bước 8, trường hợp 2."],
         "ghi_lai": ["Dòng thời gian gồm cả việc hệ thống làm (gửi mail, đối soát) và việc người ghi; không xoá được, ghi nhầm thì thêm dòng đính chính.", "App chỉ gửi email, <b>không tự đọc thư trả lời</b>; Kế toán ghi lại phản hồi và đính kèm.", "Đưa vào treo không đổi số gốc của hai bên, chỉ chuyển phần lệch sang cột Xác treo."],
         "man_hinh": [{"tieu_de": "Màn hình bước 7 — máy tính, báo cáo Khớp", "html": M_CT, "chu_thich": "BH002: lệch 3 được giải thích hết bằng 3 xác trả ngày 02/01, sau ngày số liệu 31/12, nên là Khớp. Hình đang chọn Mọi mã."},
                      {"tieu_de": "Màn hình bước 7 — máy tính, báo cáo Có lệch", "html": M_LECH, "chu_thich": "BH004 (minh hoạ): BH004-021 lệch 1 cái do xác đã kết luận thất lạc, phải giải trình ở bước 8. BH004-007 có 1 xác đang trên xe giao nên nằm ở cột Xác treo, không còn tính là lệch."},
                      {"tieu_de": "Theo dõi trao đổi — máy tính", "html": P_TD, "chu_thich": "Mỗi lần trao đổi một dòng, gắn mã hàng và tệp làm bằng chứng."},
                      {"tieu_de": "Màn hình bước 7 — điện thoại, bảng mã", "html": MB_CT, "chu_thich": "Mỗi mã là một thẻ; mã lệch nằm trên."},
                      {"tieu_de": "Màn hình bước 7 — điện thoại, trao đổi", "html": MB_TD, "chu_thich": "Ghi trao đổi và chốt số ngay trên điện thoại."}]},
        {"so": 8, "ten": "Chốt số", "mo_ta": "hai trường hợp: giữ nguyên số, hoặc chạy lại khi có EO duyệt", "ai": "<b>Kế toán</b> · Admin hệ thống xác nhận EO chạy lại",
         "o_dau_ngan": "Chi tiết kỳ › Chốt số", "han": "hạn chốt số: ngày 12 (BH004: ngày 14)", "o_dau": "Chi tiết kỳ › <kbd>✔ Chốt số</kbd>",
         "khi_nao": "Sau khi trao đổi xong với đối tác", "trang_thai": "Đ8 · Đã chốt số, chờ trình EO", "app_ghi": "Trường hợp, giải trình, số trước và sau, biên bản, mã EO, người, giờ",
         "thao_tac": ["Bấm <kbd>✔ Chốt số</kbd> ⇒ chọn một trong hai trường hợp.",
                      "<b>Trường hợp 1 · Giữ nguyên số, hai bên thống nhất.</b> Mỗi mã còn lệch phải có <b>giải trình</b> và <b>hướng xử lý</b>: 3T điều chỉnh AMIS, hoặc đối tác điều chỉnh sổ. Thiếu một mã là nút Chốt bị khoá.",
                      "Tải lên <b>biên bản có chữ ký hai bên</b> ⇒ <kbd>✔ Chốt số</kbd> ⇒ số khoá lại, sang bước 9. Phần lệch đã thống nhất chuyển sang danh sách theo dõi, loại <b>chờ điều chỉnh sổ</b>, kỳ sau không tính lệch lần nữa.",
                      "<b>Trường hợp 2 · Có sai sót nhập liệu, đề nghị chạy lại.</b> Chọn sai ở đâu, ghi giải trình, đính kèm bằng chứng, nêu từng dòng <b>đang ghi ⇒ đề nghị sửa thành</b> ⇒ <kbd>Soạn EO chạy lại</kbd>. Số <b>chưa đổi gì</b>.",
                      "Trình EO loại 2 (bước 9). <b>EO duyệt mới được chạy</b>: Admin hệ thống mở EO đối chiếu ⇒ <kbd>Xác nhận EO đã duyệt</kbd> ⇒ Kế toán bấm <kbd>Chạy lại theo EO</kbd>. EO từ chối ⇒ giữ nguyên số, ý kiến lưu vào kỳ.",
                      "Hai cách chạy, chọn khi trình EO: <b>chạy lại từ nguồn đã sửa</b> (import file đúng, hoặc AMIS đã sửa), hoặc <b>sửa tay</b> đúng các dòng, đúng số ghi trong EO. Xong thì về bước 6 với bản mới, gửi lại kết quả cho đối tác."],
         "ghi_lai": ["<b>Lưu vết từng thay đổi:</b> mã hàng, số trước, số sau, lý do, bằng chứng, người đề nghị, người xác nhận, giờ, mã EO. Nhật ký chỉ ghi thêm, không ai sửa hay xoá được, kể cả Admin hệ thống.",
                     "Một EO chỉ dùng cho <b>một lần chạy lại</b>, đúng kỳ, đúng đối tác. Dòng ngoài EO thì app không cho sửa.",
                     "Người đề nghị và người xác nhận EO phải là hai người khác nhau. Mỗi kỳ chỉ có một EO chạy lại đang chờ.",
                     "Dòng sửa tay có dấu ✎ và mã EO; số gốc vẫn xem được. Nếu tồn AMIS sai mà chỉ sửa tay ở đây, app nhắc sửa AMIS, vì kỳ sau sẽ lệch lại.",
                     "Mẫu Log: “Chạy lại BH002 kỳ 01/2027 theo EO-…: BH002-034 số đối tác 21 ⇒ 12, bản 1 ⇒ bản 2”."],
         "man_hinh": [{"tieu_de": "Trường hợp 1, giữ nguyên số — máy tính", "html": P_CHOT, "chu_thich": "Mã lệch phải có giải trình và hướng xử lý. Dòng dưới cho biết cái gì được mang sang kỳ sau."},
                      {"tieu_de": "Trường hợp 2, đề nghị chạy lại — máy tính", "html": P_LAI, "chu_thich": "Nêu rõ số đang ghi và số đề nghị. Số chỉ đổi sau khi EO được duyệt. Đây là ví dụ riêng, không phải số BH002 ở bước 7. Trên điện thoại cả hai hộp là tấm trượt."}]},
        {"so": 9, "ten": "Trình EO", "mo_ta": "app soạn đủ tiêu đề, category, nội dung, tệp; duyệt xong mới khoá kỳ", "ai": "<b>Kế toán</b> trình · Quản lý kế toán thẩm định · Giám đốc phê duyệt",
         "o_dau_ngan": "Chi tiết kỳ › Trình EO", "han": "hạn trình EO: ngày 15", "o_dau": "Chi tiết kỳ › <kbd>Trình EO</kbd>", "khi_nao": "Sau khi chốt số; riêng EO chạy lại thì trình ngay khi phát hiện sai",
         "trang_thai": "Đ9 · EO đã duyệt, kỳ đã khoá", "app_ghi": "Loại EO, mã EO, tiêu đề, category, nội dung, tệp, kết quả, ý kiến",
         "thao_tac": ["Bấm <kbd>Trình EO</kbd> ⇒ app chọn đúng loại và điền sẵn <b>tiêu đề, category, nội dung, tệp đính kèm</b> theo bảng “Ba loại EO” bên dưới.",
                      "Kế toán xem lại, bổ sung phần đề nghị nếu cần. Số trong nội dung do app điền, <b>không sửa được</b>.",
                      "Tạo EO trên eOffice bằng các nút <kbd>Chép</kbd> và <kbd>⬇ Tải cả bộ tệp</kbd> ⇒ dán <b>mã EO</b> vào app ⇒ <kbd>Lưu mã EO</kbd>.",
                      "EO có kết quả ⇒ tải ảnh hoặc PDF kết quả ⇒ Admin hệ thống đối chiếu, bấm <kbd>Xác nhận EO đã duyệt</kbd> ⇒ kỳ khoá. Có API eOffice thì hai việc này tự động (câu 3).",
                      "EO bị từ chối ⇒ kỳ quay về bước 8 kèm ý kiến của người duyệt."],
         "ghi_lai": ["Mọi EO của kỳ, kể cả EO bị từ chối, và bản nội dung đúng lúc trình.",
                     "Chưa duyệt thì kỳ chưa khoá, app nhắc tới khi xong.",
                     "Kỳ đã khoá xem lại đủ: hai email, số đối tác, trao đổi, biên bản, danh sách treo, nhật ký thay đổi, EO.",
                     "Mẫu Log: “EO-… duyệt chốt số BH004 kỳ 01/2027, khoá kỳ, chuyển 1 xác treo và 1 dòng chờ điều chỉnh sang 02/2027”."],
         "man_hinh": [{"tieu_de": "Màn hình bước 9 — máy tính", "html": P_EO, "chu_thich": "EO loại 1 của BH004, đủ bốn phần: tiêu đề, category, nội dung, tệp đính kèm."}]},
        {"so": 10, "ten": "Chuyển đối tác sang API", "mo_ta": "giai đoạn 2, bỏ luôn việc import", "ai": "<b>Admin hệ thống</b>",
         "ghi_chu_truoc": "Giai đoạn 2 — làm từng đối tác một, khi đối tác cấp được API:",
         "o_dau_ngan": "Đối tác › Cách lấy số", "han": "khi đối tác cấp API", "o_dau": "<kbd>Đối tác</kbd> › bấm một đối tác › Cách lấy số", "khi_nao": "Khi đối tác cấp được API; không phải chờ đủ mọi đối tác",
         "trang_thai": "Đ10 · Báo cáo tự động 100%", "app_ghi": "Cách lấy số mới, từng lần kéo, nội dung gốc nhận được",
         "thao_tac": ["Mở <kbd>Đối tác</kbd> ⇒ bấm đối tác ⇒ đổi <b>Cách lấy số</b> từ <kbd>Import</kbd> sang <kbd>API</kbd> ⇒ khai địa chỉ ⇒ <kbd>Lưu</kbd>.",
                      "Đến lịch, app tự kéo số, kiểm tra cùng quy tắc như import, rồi chạy bước 6. Email báo cáo vẫn gửi như thường.",
                      "API lỗi ⇒ Kế toán vẫn import được để không trễ kỳ."],
         "ghi_lai": ["Cùng một dạng số như import, chỉ khác cột nguồn ghi “API”.", "Kéo dở dang hoặc dữ liệu đổi giữa chừng ⇒ bỏ lần kéo đó, làm lại từ đầu."]},
    ],
    "muc_them": [
        {"tieu_de": "Danh sách xác treo — xử lý xác “lênh đênh”", "html": '<div class="the chot"><b>Xác lênh đênh</b> là xác có thật, biết mã ca, nhưng <b>một bên đã ghi còn bên kia chưa ghi</b>. App tách nó khỏi lệch, theo tới khi hai sổ cùng ghi đủ.</div>'
            + tbl(["Trường hợp", "Vì sao lệch", "Dấu", "Đưa vào treo?", "Khi nào đóng"], [
                ["1. Đã trừ tồn AMIS, xác chưa tới tay đối tác (còn ở kho 3T hoặc đang giao)", "3T trừ rồi, đối tác chưa trừ", "+", "<b>Có</b>", "Đối tác nhận xác và số của họ đã trừ"],
                ["2. Đối tác đã nhận xác, 3T đã trừ, đối tác chưa trừ sổ", "3T trừ rồi, đối tác chưa trừ", "+", "<b>Có</b>", "Đối tác xác nhận đã trừ sổ theo mã sự vụ"],
                ["3. Đã trừ tồn AMIS, chưa thấy xác, đang tìm", "3T trừ rồi, đối tác chưa trừ", "+", "<b>Có</b>, phải có người tìm và ngày hẹn", "Tìm thấy và trả xong; hoặc kết luận thất lạc"],
                ["4. Đối tác đã nhận và trừ sổ, 3T chưa duyệt trả hoặc AMIS chưa trừ", "Đối tác trừ rồi, 3T chưa trừ", "−", "<b>Có</b>", "Admin duyệt trả thành công và AMIS trừ tồn"],
                ["5. Hàng mới đối tác đã gửi, 3T chưa nhập kho", "Đối tác cộng rồi, 3T chưa cộng", "+", "<b>Có</b>, loại “hàng đang về”, theo số phiếu giao", "3T nhập kho"],
                ["6. Lệch đã thống nhất ở bước 8, chờ một bên điều chỉnh sổ", "Số chưa kịp sửa", "+ / −", "<b>Có</b>, loại riêng “chờ điều chỉnh sổ”, theo mã ca hoặc dòng biên bản", "Bên đó xác nhận đã điều chỉnh sổ, kèm số kỳ sau khớp"],
                ["7. Trả xác sau ngày số liệu của đối tác", "Chỉ khác ngày", "+", "Không, app tự tính ở cột riêng", "Kỳ sau tự hết; đối tác vẫn chưa trừ thì thành trường hợp 2"],
                ["8. Đã kết luận thất lạc, tiêu huỷ, lưu kho", "Xác không trả được nữa", "—", "<b>Không.</b> Phải giải trình và thống nhất ở bước 8", "—"],
                ["9. Không chỉ ra được mã ca hay phiếu giao", "Chưa rõ", "—", "<b>Không.</b> Vẫn là lệch chưa rõ", "—"]])
            + M_TREO + '<figcaption>Màn hình Xác treo — máy tính. Dữ liệu minh hoạ.</figcaption>' + MB_TREO + '<figcaption>Một xác treo trên điện thoại, dùng cho người đi giao hoặc đi tìm xác.</figcaption>'},
        {"tieu_de": "Xác treo sang kỳ sau: không bị tính lệch lần nữa", "html": '<p class="phu">Ví dụ mã BH004-007. Kỳ 01 có 1 xác đang giao, được treo. Công thức: tồn 3T + trả sau ngày số liệu + treo − đối tác.</p>'
            + tbl(["Kỳ", "Đối tác", "Tồn 3T", "Trả sau ngày SL", "Treo", "Lệch chưa rõ", "App làm gì"], [
                ["01/2027", "10", "8", "1", "+1 (mới)", "8 + 1 + 1 − 10 = <b>0</b>", "Không tính là lệch, ghi vào danh sách treo"],
                ["02/2027, xác vẫn chưa tới", "9", "8", "0", "+1 (kỳ trước)", "8 + 0 + 1 − 9 = <b>0</b>", "Vẫn treo, kỳ thứ 2; nhắc người giữ"],
                ["02/2027, có thêm 1 cái lệch khác", "9", "7", "0", "+1 (kỳ trước)", "7 + 0 + 1 − 9 = <b>−1</b>", "Chỉ báo <b>1 cái lệch mới</b>, không báo lại cái cũ"],
                ["03/2027, đối tác đã trừ xác treo, nhưng phát sinh 1 cái lệch khác", "8", "7", "0", "đóng trước", "7 + 0 + 0 − 8 = <b>−1</b>", "Báo đúng 1 cái lệch mới. Nếu chưa đóng treo thì 7 + 1 − 8 = 0, <b>lệch bị che mất</b>"],
                ["03/2027, đối tác đã nhận và trừ", "8", "8", "0", "đóng trước", "8 + 0 + 0 − 8 = <b>0</b>", "Hai sổ đã bằng nhau, đóng xác treo, ghi kỳ đóng"]])
            + '<div class="the"><ul>' + ''.join(f'<li>{x}</li>' for x in [
                "<b>Mỗi xác chỉ treo một lần.</b> Khoá theo mã xác, nên không thể vừa treo vừa tính ở cột khác.",
                "<b>Đóng theo bằng chứng của từng xác, không suy từ con số tổng:</b> đối tác đánh dấu đã trừ sổ theo mã sự vụ (sheet gửi ở bước 4), hoặc Admin đã duyệt trả và AMIS đã trừ (trường hợp 4). Đóng xong mới tính lệch, nên treo không che được lệch mới.",
                "<b>Có dấu hiệu mâu thuẫn thì hỏi:</b> số cho thấy xác treo đã xong mà chưa có bằng chứng, hoặc ngược lại ⇒ app gắn “cần kiểm”, chưa kết luận Khớp.",
                "<b>BH004:</b> app của đối tác xuất được danh sách nợ xác theo từng ca ⇒ import kèm để đóng treo theo ca. Cần một file thật để thử ghép mã.",
                "Một mã có nhiều xác treo mà số chỉ giảm một phần ⇒ app hỏi Kế toán xác nào đã xong, không tự chọn hộ.",
                "<b>Treo không phải chỗ để giấu lệch.</b> Mỗi xác phải có mã ca, nơi đang ở, người giữ, ngày hẹn. Quá <b>2 kỳ</b> ⇒ chuyển đỏ và phải kết luận ngay trong kỳ: trả được, hoặc thất lạc rồi giải trình ở bước 8 (câu 2).",
                "Danh sách treo nằm trong EO chốt số mỗi kỳ, nên Giám đốc thấy đủ xác nào còn treo, treo mấy kỳ.",
                "Thêm, cập nhật, đóng xác treo đều lưu vết. Xác treo của kỳ đã khoá không xoá được."]) + '</ul></div>'},
        {"tieu_de": "Ba loại EO — tiêu đề · category · nội dung · tệp đính kèm", "html": tbl(["Loại · khi nào", "Tiêu đề", "Category", "Nội dung (app soạn sẵn)", "Tệp đính kèm", "Duyệt xong"], [
                ["<b>1. Chốt số kỳ</b><br>mỗi đối tác, mỗi kỳ, sau bước 8", "[Đối chiếu công nợ LK] Tờ trình chốt số kỳ MM/YYYY · BH00x · [khớp / còn n mã lệch, n xác treo]", "Nhóm việc: Kế toán, công nợ<br>Loại: Tờ trình chốt số<br>Đối tác · Kỳ",
                 "Kính gửi, người đề nghị · 1. Mục đích · 2. Kết quả: số đối tác, tồn 3T, trả sau ngày số liệu, xác treo, lệch · 3. Giải trình từng mã lệch và hướng xử lý · 4. Xác treo sang kỳ sau, treo mấy kỳ, ai giữ · 5. Đã chạy lại mấy lần, theo EO nào · 6. Đề nghị duyệt",
                 "① Bảng đối chiếu.xlsx ② Biên bản hai bên ký.pdf ③ Danh sách xác treo.xlsx ④ Lịch sử trao đổi.pdf ⑤ Nhật ký thay đổi.pdf", "Khoá kỳ, chuyển xác treo sang kỳ sau"],
                ["<b>2. Chạy lại số</b><br>khi có sai sót nhập liệu", "[Đối chiếu công nợ LK] Đề nghị chạy lại số kỳ MM/YYYY · BH00x · sai [số đối tác / tồn 3T / xác]", "Nhóm việc: Kế toán, công nợ<br>Loại: Đề nghị chạy lại, sửa số<br>Đối tác · Kỳ",
                 "Kính gửi, người đề nghị · 1. Sai ở đâu, phát hiện lúc nào · 2. Nguyên nhân · 3. Bảng từng dòng: đang ghi ⇒ đề nghị sửa thành · 4. Lệch trước và dự kiến sau · 5. Cách chạy: từ nguồn hoặc sửa tay · 6. Cách tránh lặp lại · 7. Đề nghị duyệt",
                 "① Giải trình và bằng chứng (bắt buộc) ② Bảng số trước, sau.xlsx ③ Bảng đối chiếu bản đang có.xlsx", "Mở đúng một lần chạy lại, chỉ các dòng trong EO"],
                ["<b>3. Mở lại kỳ đã khoá</b><br>phát hiện sai sau khi EO chốt đã duyệt", "[Đối chiếu công nợ LK] Đề nghị mở lại kỳ MM/YYYY · BH00x", "Nhóm việc: Kế toán, công nợ<br>Loại: Đề nghị mở lại kỳ<br>Đối tác · Kỳ",
                 "Như loại 2, thêm: mã EO chốt số cũ · đã thống nhất lại với đối tác chưa · ảnh hưởng tới xác treo và kỳ sau", "Như loại 2, thêm ④ EO chốt số cũ.pdf ⑤ Xác nhận của đối tác", "Mở lại kỳ, làm lại từ bước 6; chỉ mở được kỳ gần nhất. Kỳ cũ hơn thì điều chỉnh ở kỳ đang chạy"]])
            + '<p class="phu">Cả ba loại đi luồng: Kế toán trình ⇒ Quản lý kế toán thẩm định ⇒ Giám đốc phê duyệt. “Nhóm việc: Kế toán, công nợ” lấy theo thẻ TDH-007; <b>tên các loại là đề xuất</b>, cần đối chiếu với danh mục thật trên eOffice trước khi làm (câu 4).</p>'},
        {"tieu_de": "Vì sao hai bên lệch — theo đường đi của linh kiện", "html": tbl(["#", "Việc xảy ra", "Tồn 3T", "Sổ đối tác", "Đối tác nhiều hơn 3T"], [
            ["1", "Đối tác gửi hàng, 3T chưa nhập kho", "chưa đổi", "+1", "<b>1: hàng đang về</b>"], ["2", "3T nhập kho", "+1", "đã ghi", "0"],
            ["3", "3T xuất cho KTV giữ", "không đổi (sang kho KTV)", "không đổi", "0"], ["4", "KTV thay cho khách, chưa trả xác", "không đổi", "không đổi", "0"],
            ["5", "KTV trả xác về 3T; xác chờ gom, trong thùng, chờ hoặc đã được Kế toán duyệt", "chưa đổi", "không đổi", "0"],
            ["6", "Admin duyệt trả xác thành công cho đối tác; AMIS trừ tồn, đối tác trừ sổ", "−1", "−1", "0"],
            ["7", "Trả xác sau ngày số liệu đối tác gửi", "−1", "số đã gửi chưa trừ", "<b>1: xác trả sau ngày số liệu</b>, app cộng bù"],
            ["8", "Xác lưu kho, tiêu huỷ, thất lạc, không có xác", "không đổi; chỉ giảm khi Kế toán trừ tay", "chưa trừ", "0; thành <b>1: xác xử lý khác</b> nếu AMIS đã trừ tay"]])},
        {"tieu_de": "Trạng thái báo cáo và lý do gợi ý", "html": tbl(["Trạng thái / dấu hiệu", "Nghĩa"], [
            [ST["khop"], "Mọi mã có lệch chưa rõ bằng 0. Còn xác treo thì ghi thêm “Khớp, còn treo n”"], [ST["lech"], "Ít nhất một mã có lệch chưa rõ khác 0. Hai mã lệch ngược nhau, tổng bằng 0, <b>vẫn là Có lệch</b>"],
            [ST["chua"], "Chưa nhận số của đối tác. Vẫn hiện tồn 3T và xác; có số thì app lập báo cáo ngay"], [ST["loi"], "API lỗi hoặc trả mã lạ; ghi rõ lỗi gì"],
            ["Lệch chưa rõ <b>âm</b>", "Xác lưu kho / tiêu huỷ / thất lạc / không có xác mà AMIS đã trừ tay (app ghi rõ số lượng); <b>AMIS đã trừ tồn khi chưa trả xong</b> (app nêu thùng chưa trả có mã đó); đối tác chưa trừ xác đã nhận; hoặc hàng đang về"],
            ["Lệch chưa rõ <b>dương</b>", "Đã trả xác thành công nhưng AMIS chưa trừ tồn; <b>hàng nhập kho sau ngày số liệu của đối tác</b>; hoặc đối tác giao hàng mà chưa ghi"]])},
        {"tieu_de": "Quy tắc bắt buộc", "html": '<div class="the"><ul>' + ''.join(f'<li>{x}</li>' for x in [
            "<b>Không bao giờ lấy số 3T điền thay số đối tác.</b> Chưa có số thì ghi “Chưa có số đối tác”, không báo khớp.",
            "Hàng và xác thuộc đối tác nào xem ở phần đầu mã hàng (BH002-034 ⇒ BH002). Xác có đối tác trên CRM khác với đầu mã thì liệt kê ở mục “Xác vênh đối tác”. Mã có đuôi <b>-C</b> là dòng riêng.",
            "Mã chỉ có ở một bên vẫn hiện, bên kia tính 0. Mã không nhận ra thì liệt kê ra, app không tự đoán và không bỏ qua.",
            "Tồn 3T và số đối tác khác ngày ⇒ hiện cả hai ngày và cảnh báo, vẫn lập báo cáo. Tồn 3T cũ quá 3 ngày cũng cảnh báo.",
            "<b>Không tự ý sửa dữ liệu.</b> Đổi số đã xác nhận phải có EO duyệt; app chặn ở máy chủ, không chỉ ẩn nút.", "Không khai tay đối tác. Mã theo Phí &amp; Giá, AMIS phải theo; sai mã thì sửa ở app gốc.",
            "Chưa có giải trình và biên bản thì không chốt; chưa chốt thì không trình EO chốt số; EO chưa duyệt thì chưa khoá kỳ.",
            "Xác lưu kho, tiêu huỷ, thất lạc, không có xác nằm ở cột <b>Xác xử lý khác</b>, không cộng vào công thức. Mã lệch vì lý do này vẫn là Có lệch, phải giải trình ở bước 8.", "Số lượng lẻ làm tròn 2 chữ số khi so."]) + '</ul></div>'},
        {"tieu_de": "Đối tác cần trả gì qua API (giai đoạn 2)", "html": tbl(["Trường", "Ý nghĩa", "Mức cần"], [
            ["ma_hang", "Mã 3T (BH002-034) hoặc mã riêng của đối tác", "Bắt buộc"], ["so_luong", "Số linh kiện đối tác ghi nhận 3T đang giữ", "Bắt buộc"],
            ["den_ngay", "Số liệu tính đến ngày nào", "Bắt buộc"], ["ten_hang, dvt", "Tên hàng, đơn vị tính", "Nên có"]])
            + '<p class="phu">Chỉ đọc, qua HTTPS, có khoá riêng. Đối tác có API dạng khác thì viết phần chuyển đổi riêng. Không đăng nhập vào phần mềm của đối tác bằng mật khẩu.</p>'},
        {"tieu_de": "Góp ý của Giám đốc khi trả về (nhận 26/12/2026)", "html": '<div class="the"><p>“Bước 6: Hệ thống tự động gửi mail cho đối tác theo email cài đặt. Bước 8: Chốt số, có 2 trường hợp xảy ra: Số giữ nguyên và 2 bên thống nhất clear, phải ghi giải trình. Chạy lại số và dữ liệu do có sai sót trong nhập liệu, trình EO và EO duyệt mới được chạy (có thể chạy tay, sửa thay), các việc này đều phải lưu vết. Không được tự ý sửa dữ liệu. Phải phân định được các trường hợp lệch số do “xác đang lênh đênh” và cho vào danh sách treo để kỳ sau theo sát và không bị tính vào nữa. Bước 9: Trình EO làm rõ nội dung tiêu đề, các category, body, file đính kèm.”</p></div>'},
        {"tieu_de": "Yêu cầu gốc của chủ hệ thống (22 và 24/12/2026)", "html": '<div class="the"><ul>' + ''.join(f'<li>“{x}”</li>' for x in [
            "Nhiệm vụ của chức năng này là đối soát xem công nợ thực tế (kéo về từ app tồn kho của giám đốc) có khớp với danh sách đối tác báo không?",
            "ko cần chứng từ, chỉ cần số, chúng ta sẽ sử dụng số mới nhất theo thời gian định kỳ xuất báo cáo. chứ không cần kéo quá khứ về. khi kéo về sẽ lưu trên máy để tạo báo cáo.",
            "tôi muốn báo cáo này tự động 100% chỉ kéo dữ liệu từ các bên về",
            "phần đối tác này ban đầu sẽ để cho nhân viên import, nhưng sau này sẽ sẵn sàng để kéo api tự động về",
            "1/Thiết lập lịch cho hệ thống luôn, chưa thấy logic lịch ở đây 2/Ko cài đối tác mà kéo Đối tác từ app Phí &amp; Giá về và khớp từ đó. Dữ liệu Amis phải ăn theo --&gt; nếu chưa yêu cầu sửa 3/Đến ngày, hệ thống tự xuất ra báo cáo đối chiếu, tự gửi ttin email cho đối tác --&gt; Úp dữ liệu đối tác --&gt; Có phần theo dõi trao đổi --&gt; Chốt số (có BB làm bằng chứng) --&gt; Trình EO lưu lại"])
            + '</ul><p class="phu">“Lưu trên máy” đang được hiểu là lưu trong app theo từng báo cáo, để mọi người có quyền cùng xem.</p></div>'},
        {"tieu_de": "Rủi ro và cách xử lý", "html": tbl(["Rủi ro", "Cách xử lý"], [
            ["Đối tác chép lại số 3T trong email, thành “khớp giả”", "Email xin số không kèm số 3T; email kết quả chỉ gửi sau khi đã có số đối tác. App vẫn cảnh báo khi số đối tác trùng hệt số trong file 3T gửi"],
            ["API gia88 không có email đối tác", "Cài email ở bước 1; thiếu email thì không gửi và nằm ở danh sách cần sửa"], ["Treo quá nhiều, che mất lệch thật", "Bắt buộc có mã ca, người giữ, ngày hẹn; quá 2 kỳ phải kết luận; danh sách treo nằm trong EO"], ["Dán mã EO khi chưa duyệt", "Admin hệ thống mở EO đối chiếu, kèm ảnh kết quả; người đề nghị không tự xác nhận được"], ["Gửi kết quả sai cho đối tác", "Chờ 30 phút để kiểm, có nút Giữ lại; bản sửa ghi rõ “thay bản trước”"],
            ["Mã trong AMIS có mà bảng giá gia88 chưa có nhãn hàng", "Hiện ở danh sách cần sửa, yêu cầu bổ sung nhãn hàng ở Phí &amp; Giá"],
            ["Gửi nhầm số ra ngoài", "Kỳ đầu chạy thử, gửi về hộp thư nội bộ; tồn lỗi hoặc cũ thì không gửi"],
            ["Đối tác gửi muộn, hoặc quên import", "Nhắc hằng ngày tới khi có số; báo cáo ghi “Chưa có số đối tác”"], ["Nhập sai số", "Xem trước tổng số; lưu file gốc và người import để tra lại"],
            ["Đối tác đổi mẫu file", "Chọn lại cột lúc import, app nhớ cho lần sau"], ["Kế toán chưa nạp tồn mới", "Báo cáo ghi “tồn đến ngày…”, cũ quá 3 ngày thì cảnh báo"],
            ["Đã trả xác mà quên duyệt thành công", "Tồn 3T chưa trừ nên ra lệch <b>dương</b>; trước ngày chạy lịch, app nhắc Admin BH các thùng chưa duyệt trả"],
            ["AMIS trừ tồn sớm, như số BH002 tháng 7/2026", "Ra lệch <b>âm</b>, app gợi ý đúng lý do; Kế toán cần thống nhất chỉ trừ khi có thông báo ở bước 3"],
            ["AMIS trừ tồn chậm hơn lúc duyệt trả thành công", "Ra lệch <b>dương</b> kèm lý do gợi ý; hết khi AMIS trừ"],
            ["Mã hàng và đối tác trên CRM không khớp", "Liệt kê riêng ở mục “Xác vênh đối tác”, không tự sửa"]])},
    ],
    "phan_quyen": {"tieu_de": "Phân quyền", "cot": ["Vai", "Xem", "Import · trao đổi · treo · chốt · trình EO", "Đề nghị và chạy lại theo EO", "Xác nhận EO đã duyệt", "Duyệt trả xác thành công", "Lịch · email đối tác"], "dong": [
        ["<b>Kế toán</b>", "✓ cả hai miền", "✓", "✓ sau khi EO duyệt", "—", "—", "—"], ["<b>Admin hệ thống</b>", "✓ cả hai miền", "✓ làm hộ khi cần", "✓ sau khi EO duyệt", "✓ trừ EO do chính mình đề nghị", "✓", "✓"],
        ["<b>Admin BH</b>", "✓ cả hai miền", "Chỉ cập nhật vị trí xác treo", "—", "—", "✓ thùng thuộc miền mình", "—"], ["Trả xác", "✓ đối tác được gán, số cả hai miền", "Chỉ cập nhật vị trí xác treo", "—", "—", "—", "—"],
        ["View", "✓ cả hai miền", "—", "—", "—", "—", "—"], ["Quản lý kế toán · Giám đốc", "✓ nếu có quyền xem", "—", "Thẩm định, phê duyệt trên eOffice", "—", "—", "—"], ["KTV · Kho · Giám sát · đối tác", "Không thấy màn này", "—", "—", "—", "—", "—"]]},
    "anh_huong": [
        ("Không thay đổi", "Các bước gom thùng, Kế toán duyệt, trừ công nợ, tồn kho đang chạy. Luồng trả xác chỉ <b>thêm một bước cuối</b> sau khi Kế toán duyệt thùng: Admin duyệt trả thành công. Không đụng công nợ tiền, không lấy chứng từ, không kéo số các tháng đã qua, không ghi ngược sang app khác. "
                           "Chốt số chỉ khoá báo cáo của kỳ. Việc duyệt EO vẫn ở eOffice."),
        ("Hệ thống liên quan", "App 3T Tồn Kho &amp; Công nợ (chỉ đọc, khoảng 10 lượt gọi mỗi lần chạy, nhiều đối tác cùng ngày dùng chung một lần). <b>App Phí &amp; Giá</b> (gia88, chỉ đọc bảng giá để lấy mã đối tác; cần khoá API cho app này). <b>Gmail</b>: chép hệ thống gửi mail của app Mua doanh thu; phải làm thêm phần đính kèm file Excel vì bản đang chạy chỉ gửi nội dung thư. <b>eOffice</b>: chưa thấy API tạo EO, nên trước mắt Kế toán tạo EO, Admin hệ thống xác nhận kết quả. Giai đoạn 2: API của đối tác."),
        ("Chi phí", "Chưa thấy khoản dịch vụ ngoài nào phải mua thêm cho giai đoạn 1. Giai đoạn 2 tuỳ đối tác có thu phí API hay không, chưa hỏi."),
        ("Thời gian", "Mong muốn ban đầu là chạy thử kỳ 5–8/01/2027. Phạm vi nay rộng hơn và còn chờ mã MAY, email đối tác, kết nối hộp thư, nên em đề xuất <b>chạy thử kỳ 5–8/02/2027</b>; kỳ 01 vẫn làm tay. Thẻ TDH-007 đang ghi hạn 09/01, cần xem lại hạn này khi duyệt. Số ngày làm báo sau khi có đủ ba thứ đó. Cần file số của BH002 và BH004 để chạy thử."),
        ("Cách kiểm", "<ol>" + "".join(f"<li>{x}</li>" for x in [
            "Đặt lịch 08:00 ⇒ trong khoảng 15 phút có báo cáo và email, đúng một lần cho mỗi đối tác mỗi kỳ. Tắt lịch ⇒ không gửi gì. Lịch riêng BH004 chạy đúng ngày riêng.",
            "Đối tác mới ở Phí &amp; Giá ⇒ tự hiện sau lần kéo. Mã AMIS chưa khớp ⇒ nằm ở cần sửa, không gửi email; sửa xong kéo lại ⇒ khớp.",
            "Tồn 3T lỗi ⇒ không gửi email. Chạy thử ⇒ không có thư nào ra ngoài.",
            "Đối soát xong ⇒ sau 30 phút email kết quả tự tới đúng địa chỉ đã cài, gồm CC. Bấm Giữ lại ⇒ không gửi, có lý do trong nhật ký.",
            "Chốt trường hợp 1 mà thiếu giải trình một mã, hoặc thiếu biên bản ⇒ không chốt được.",
            "Đổi số đã xác nhận khi chưa có EO duyệt ⇒ bị chặn, kể cả gọi thẳng máy chủ. EO duyệt ⇒ chỉ sửa được đúng dòng trong EO, đúng một lần; nhật ký có số trước, số sau, mã EO.",
            "Người đề nghị tự xác nhận EO của mình ⇒ bị chặn. EO từ chối ⇒ số giữ nguyên.",
            "Xác treo kỳ 01, kỳ 02 vẫn chưa xong ⇒ không báo lệch lại. Thêm 1 cái lệch khác cùng mã ⇒ chỉ báo 1. Kỳ 03 đối tác đánh dấu đã trừ ⇒ đóng, không sinh lệch ngược. Đối tác đã trừ xác treo mà cùng mã phát sinh lệch khác ⇒ vẫn báo đúng 1 cái, không bị treo che.",
            "Đưa vào treo mà không có mã ca, người giữ hoặc ngày hẹn ⇒ bị chặn. Treo quá 2 kỳ mà chưa kết luận ⇒ không chốt được kỳ đó.",
            "Ba loại EO ⇒ đủ tiêu đề, category, nội dung, tệp; số trong EO bằng số trên báo cáo. EO chưa duyệt ⇒ kỳ chưa khoá.",
            "Import một file ⇒ có báo cáo và thông báo, người import không cần thao tác nào khác.",
            "Đối tác 78 (31/12), tồn 3T 75 (05/01), 3 xác trả thành công ngày 02/01 ⇒ cộng bù 3, Khớp. Bỏ 1 xác ⇒ đúng mã đó lệch −1, Có lệch.",
            "Hai số cùng ngày, xác đã trả và hai bên đã trừ (75 · 75) ⇒ Khớp, không cộng bù.",
            "Xác chờ gom, trong thùng, hoặc Kế toán đã duyệt mà chưa trả ⇒ không làm đổi kết quả.",
            "AMIS trừ tồn khi thùng chưa trả xong (như BH002 tháng 7/2026) ⇒ Có lệch âm, lý do ghi đúng “AMIS trừ trước khi trả xong”, app đề xuất đưa 3 xác đó vào treo; đưa vào xong ⇒ Khớp, còn treo 3.",
            "Duyệt trả thành công ⇒ Kế toán nhận thông báo trừ tồn, đúng mã và số lượng của thùng.",
            "Một xác thất lạc mà AMIS đã trừ tồn ⇒ mã đó Có lệch −1, cột Xác xử lý khác ghi 1, lý do ghi đúng “thất lạc”.",
            "Xác có đầu mã BH002 nhưng ca trên CRM thuộc đối tác khác ⇒ hiện ở “Xác vênh đối tác”. Admin BH hai miền mở cùng báo cáo ⇒ thấy số giống nhau.",
            "Hai mã lệch ngược nhau, tổng bằng 0 ⇒ vẫn Có lệch. Không có số đối tác ⇒ không báo Khớp.",
            "File thiếu cột, có mã lạ hoặc mã của đối tác khác ⇒ không cho xác nhận, nêu đúng cột hoặc mã.",
            "Có tồn mới sau khi lập ⇒ báo cáo cũ không đổi. Chạy lại theo EO ⇒ có bản mới, bản cũ còn nguyên.",
            "Chuyển một đối tác sang API giả lập với cùng số liệu ⇒ báo cáo giống hệt bản import.",
            "Chạy song song với cách làm tay 1 kỳ, 2 đối tác ⇒ số giống nhau hoặc giải thích được chỗ khác."]) + "</ol>"),
    ],
    "da_chot": {"ngay": "24–26/12/2026", "y": [
        "<b>Giám đốc · bước 6:</b> hệ thống tự gửi mail cho đối tác theo <b>email cài đặt</b>.",
        "<b>Giám đốc · bước 8:</b> hai trường hợp. Giữ nguyên số và hai bên thống nhất thì <b>phải giải trình</b>; chạy lại do sai nhập liệu thì <b>EO duyệt mới được chạy</b>, được chạy tay. Lưu vết tất cả, không tự ý sửa dữ liệu.",
        "<b>Giám đốc · xác lênh đênh:</b> tách riêng, đưa vào <b>danh sách treo</b>, kỳ sau theo sát và không tính lệch lần nữa.",
        "<b>Giám đốc · bước 9:</b> EO phải rõ tiêu đề, category, nội dung, tệp đính kèm.",
        "<b>Khi nào coi là đã trả xác:</b> khi <b>Admin duyệt đã trả thành công cho đối tác</b>, bước cuối của luồng; không phải khi Kế toán duyệt thùng.",
        "<b>Lúc trừ tồn:</b> cũng ở bước cuối đó. Xác chưa trả xong vẫn nằm trong tồn nên <b>không cộng</b> vào công thức. Câu này <b>thay</b> ý “tính ngay” chốt trước đó cùng ngày.",
        "<b>Xác thuộc đối tác nào:</b> theo <b>đầu mã hàng</b>; xác vênh với đối tác trên CRM thì liệt kê riêng.",
        "<b>Ai được import số đối tác:</b> <b>chỉ Kế toán</b>; Admin hệ thống làm hộ khi cần.",
        "<b>Làm trước:</b> BH002 và BH004.",
        "<b>API đối tác:</b> hỏi <b>BH004</b> trước; không chặn giai đoạn 1.",
        "<b>Bổ sung cùng ngày:</b> có lịch tự chạy; đối tác kéo từ app Phí &amp; Giá, AMIS phải theo; luồng xuất báo cáo ⇒ email ⇒ up số ⇒ trao đổi ⇒ chốt số có biên bản ⇒ trình EO. Phần này <b>thay</b> phạm vi cũ, vốn để trao đổi, chốt và trình EO ngoài app.",
        "<b>Nguồn đối tác:</b> app Phí &amp; Giá là <b>gia88</b>, đang dùng cho app Linh kiện.",
        "<b>Gửi mail:</b> áp dụng như hệ thống mail tự động của <b>app Mua doanh thu</b>."]},
    "xin_chot": [
        "<b>Email xin số ở bước 4 có kèm số của 3T không?</b>"
        + ab("A · Kèm luôn số 3T", "Đối tác thấy tồn 3T là 75, điền số của họ bên cạnh.", "Đối tác dễ chép lại số 3T cho xong, thành “khớp giả”.",
             "B · Chỉ gửi danh sách mã, cột số để trống", "Có số đối tác rồi, bước 6 tự gửi kết quả đầy đủ.", "Số của đối tác là số độc lập. Bản này đang viết theo B.") + "Em đề xuất <b>B</b>. Anh/chị chọn A hay B?",
        "<b>Xác được treo tối đa mấy kỳ?</b>" + ab("A · Không giới hạn", "Xác treo từ tháng 1, tới tháng 6 vẫn treo.", "Không ai chịu trách nhiệm, che mất xác thất lạc.",
             "B · Tối đa 2 kỳ rồi phải kết luận", "Treo kỳ 01 và 02; tới kỳ 03 phải trả được hoặc kết luận thất lạc, có giải trình.", "Có hạn rõ, Giám đốc thấy trong EO.") + "Em đề xuất <b>B</b>. Anh/chị chọn A hay B?",
        "<b>Biết EO đã duyệt bằng cách nào?</b>" + ab("A · Chờ eOffice có API", "App tự tạo EO và tự nhận kết quả.", "Chưa thấy tài liệu API này; phải chờ đội eOffice.",
             "B · Người trình dán mã EO, Admin hệ thống đối chiếu rồi xác nhận", "Hai người khác nhau, kèm ảnh kết quả duyệt.", "Làm được ngay; có API thì chuyển sang tự động.") + "Em đề xuất <b>B</b>. Anh/chị chọn A hay B?",
        "<b>Category trên eOffice:</b> xin anh/chị gửi danh mục category thật, hoặc ảnh màn hình tạo EO, và luồng duyệt thật (đang ghi: Quản lý kế toán thẩm định ⇒ Giám đốc phê duyệt), để thay ba tên đang đề xuất: Tờ trình chốt số · Đề nghị chạy lại, sửa số · Đề nghị mở lại kỳ.",
        "<b>Lịch mặc định?</b> Em đề xuất: gửi email xin số ngày 5 lúc 08:00, hạn trả số ngày 8, chốt ngày 12, trình EO ngày 15; BH004 lần lượt là 6, 10, 14, 15; trùng Chủ nhật thì chuyển sang thứ Hai. Anh/chị đồng ý không?",
    ],
    "ban_cu": ['<a href="doi-chieu-cong-no-doi-tac-v6.html">bản 6 (24/12/2026)</a>', '<a href="doi-chieu-cong-no-doi-tac-v5.html">bản 5 (24/12/2026)</a>', '<a href="doi-chieu-cong-no-doi-tac-v4.html">bản 4 (24/12/2026)</a>', '<a href="doi-chieu-cong-no-doi-tac-v3.html">bản 3 (24/12/2026)</a>', '<a href="doi-chieu-cong-no-doi-tac-v2.html">bản 2 (23/12/2026)</a>', "bản 1 (dạng chữ, 22/12/2026, file BRD-Doi-chieu-cong-no-linh-kien-doi-tac.md, xem lịch sử Git commit c84f094)"],
}
