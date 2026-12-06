"""v1.210 (dot D): dung 3 tai lieu huong dan su dung theo giao dien moi (Apple / khung 3 cot) - moi tai lieu dung 6 muc 5W1H (luat chung),
anh chup tu app that (scripts/chup_huong_dan.py, du lieu thu local, email da che) co khung do danh so; chu thich "(1) (2)..." khop khung.
Ra: du an sua chua bao hanh/Huong-dan-v1.210/Huong-dan-<vai>_v1.210.html (tu chua anh, gui di duoc) + .pdf
Chay: python scripts/dung_huong_dan.py"""
import base64, html, pathlib
from playwright.sync_api import sync_playwright

GOC = pathlib.Path(__file__).resolve().parent.parent
DIR = GOC / "du an sua chua bao hanh" / "Huong-dan-v1.210"
ANH = DIR / "anh"
LOGO = GOC / "frontend" / "public" / "icon-192.png"
PB = "v1.210"

CSS = """
*{box-sizing:border-box}body{margin:0;background:#f5f5f7;color:#1d1d1f;font:15px/1.6 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Arial,sans-serif;letter-spacing:-.005em}
.wrap{max-width:980px;margin:0 auto;padding:24px 18px 60px}
.hero{background:#fff;border-radius:22px;box-shadow:0 1px 2px rgba(0,0,0,.04),0 6px 20px rgba(0,0,0,.05);padding:26px 28px;display:flex;gap:18px;align-items:center}
.hero img{width:64px;height:64px;border-radius:16px}.hero h1{margin:0;font-size:28px;letter-spacing:-.025em}.hero p{margin:4px 0 0;color:#6e6e73}
.tag{display:inline-block;background:#e3f5ea;color:#116a34;font-weight:650;font-size:12px;border-radius:99px;padding:2px 10px;margin-right:6px}
.muc{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 6px}.muc a{background:#fff;border-radius:99px;padding:6px 14px;text-decoration:none;color:#1d1d1f;font-weight:550;font-size:13.5px;box-shadow:0 1px 2px rgba(0,0,0,.06)}
.card{background:#fff;border-radius:20px;box-shadow:0 1px 2px rgba(0,0,0,.04),0 6px 20px rgba(0,0,0,.05);padding:20px 24px;margin:18px 0}
h2{font-size:12.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#116a34;margin:0 0 10px}
h3{font-size:18px;letter-spacing:-.02em;margin:22px 0 8px}
table.w{width:100%;border-collapse:separate;border-spacing:0;font-size:14px}table.w td{padding:9px 10px;border-bottom:1px solid #f0f0f3;vertical-align:top}
table.w td:first-child{width:150px;font-weight:650;white-space:nowrap}table.w tr:last-child td{border-bottom:0}
.buoc{counter-reset:b;list-style:none;padding:0;margin:8px 0}.buoc li{counter-increment:b;position:relative;padding:4px 0 4px 40px}
.buoc li::before{content:counter(b);position:absolute;left:0;top:4px;width:26px;height:26px;border-radius:50%;background:#15803f;color:#fff;font-weight:700;font-size:13px;display:grid;place-items:center}
.hinh{margin:12px 0 4px}.hinh img{display:block;width:100%;border-radius:14px;box-shadow:0 0 0 1px #e8e8ed}
.hinh.dt{display:flex;gap:14px;flex-wrap:wrap}.hinh.dt figure{margin:0;width:280px}.hinh figure{margin:0}
figcaption{font-size:12.5px;color:#6e6e73;margin-top:6px}
.chu{margin:8px 0 0;padding:0;list-style:none}.chu li{padding:3px 0 3px 34px;position:relative;font-size:14px}
.chu li b.n{position:absolute;left:0;top:3px;width:22px;height:22px;border-radius:50%;background:#e11d2e;color:#fff;font-size:12px;display:grid;place-items:center}
.note{background:#fff1dc;color:#7a3d00;border-radius:12px;padding:10px 14px;font-size:14px;margin:10px 0}
.note.xanh{background:#e8f1fc;color:#004f9e}.note.do{background:#ffe7e5;color:#a8000f}
.foot{color:#86868b;font-size:12.5px;text-align:center;margin-top:30px}
@media print{body{background:#fff}.card,.hero{box-shadow:none;border:1px solid #e8e8ed;break-inside:avoid-page}.muc{display:none}.hinh{break-inside:avoid}}
"""


def b64(p):
    return "data:image/png;base64," + base64.b64encode(p.read_bytes()).decode()


def hinh(ds, dt=False):
    """ds: [(ten_anh, chu_thich, [chu thich khung...])]"""
    out = [f'<div class="hinh{" dt" if dt else ""}">']
    for ten, cap, _ in ds:
        out.append(f'<figure><img src="{b64(ANH / (ten + ".png"))}" alt="{html.escape(cap)}"><figcaption>{html.escape(cap)}</figcaption></figure>')
    out.append("</div>")
    for ten, cap, khung in ds:
        if khung:
            out.append('<ul class="chu">' + "".join(f'<li><b class="n">{i + 1}</b>{k}</li>' for i, k in enumerate(khung)) + "</ul>")
    return "\n".join(out)


def tai_lieu(ten_file, tieu_de, phu, w5h, phan):
    muc = "".join(f'<a href="#p{i}">{html.escape(t)}</a>' for i, (t, _) in enumerate(phan))
    w = "".join(f"<tr><td>{k}</td><td>{v}</td></tr>" for k, v in w5h)
    body = "".join(f'<div class="card" id="p{i}"><h2>{html.escape(t)}</h2>{noi}</div>' for i, (t, noi) in enumerate(phan))
    doc = f"""<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(tieu_de)} · {PB}</title><style>{CSS}</style></head><body><div class="wrap">
<div class="hero"><img src="{b64(LOGO)}" alt=""><div><h1>{html.escape(tieu_de)}</h1><p>{phu}</p>
<p><span class="tag">App Bảo hành đổi trả 3T</span><span class="tag">Giao diện {PB}</span></p></div></div>
<div class="muc"><a href="#w5h">5W1H</a>{muc}</div>
<div class="card" id="w5h"><h2>Tóm tắt 5W1H</h2><table class="w">{w}</table></div>
{body}
<p class="foot">Ảnh chụp từ app chạy thử (dữ liệu thử, email đã che). Khung đỏ đánh số trên ảnh = chú thích cùng số bên dưới ảnh.</p>
</div></body></html>"""
    (DIR / f"{ten_file}.html").write_text(doc, encoding="utf8")
    return DIR / f"{ten_file}.html"


# ---------------------------------------------------------------- KTV ----------------------------------------------------------------
KTV = tai_lieu(
    "Huong-dan-KTV_v1.210", "Hướng dẫn KTV / CTV / Trạm",
    "Gửi linh kiện / máy lỗi về Kho bảo hành, theo dõi đơn, nhận hàng trả — dùng trên điện thoại.",
    [
        ("Who · Ai", "KTV / CTV / Trạm (tài khoản có vai trò KTV hoặc Vệ tinh). Kho, Admin bảo hành nhìn thấy thùng / đơn bạn gửi."),
        ("When · Khi nào", "Có linh kiện / máy lỗi bảo hành cần gửi về Kho; khi Admin hỏi thêm thông tin (Cần bạn bổ sung); khi Kho gửi hàng trả về."),
        ("Where · Ở đâu", "App trên điện thoại (cài vào màn hình chính) hoặc máy tính. Các mục: <b>Việc của tôi · Gửi hàng · Đơn của tôi · Nhận hàng</b> (hàng nút ngay dưới thanh xanh) và nút <b>⊞</b> để chuyển mục."),
        ("What · Làm gì", "Tạo thùng → thêm đơn (mỗi linh kiện 1 đơn, gắn mã case) → xác nhận đã gửi xe; theo dõi đơn tới khi nhận lại hàng; bổ sung thông tin khi được hỏi."),
        ("Why · Tại sao", "Mỗi linh kiện có mã đơn riêng, Kho quét thùng là nhận, Admin xử lý và trả đúng người — không thất lạc, biết đơn đang ở bước nào, ai đang giữ."),
        ("How · Làm thế nào", "Làm theo các phần dưới. Nút chính luôn nằm ở <b>thanh dưới cùng</b> màn hình (nút xanh); nút phụ bấm <b>⋯</b>. Có chữ đỏ / nhắc quá hạn thì làm trước."),
    ],
    [
        ("1. Màn hình chính — Việc của tôi", hinh([
            ("ktv-01", "Việc của tôi", ["Hàng lối tắt: Việc của tôi · Gửi hàng · Đơn của tôi · Nhận hàng (số đỏ = việc đang chờ).",
                                         "Thẻ việc cần làm — ví dụ <b>Cần bạn bổ sung</b>: bấm nút đỏ <b>Bổ sung ngay</b>.",
                                         "Thanh dưới cùng: nút chính <b>📦 Gửi hàng</b>; nút <b>⋯</b> mở Đơn của tôi / Nhận hàng.",
                                         "Nút <b>⊞</b>: mở lưới chuyển mục."]),
            ("ktv-03", "Lưới chuyển mục (nút ⊞)", ["Bấm 1 ô để sang mục đó; số đỏ = việc đang chờ."]),
        ], dt=True) + hinh([("ktv-02", "Tài khoản (bấm vòng tròn chữ cái góc phải)", ["<b>Cài app vào màn hình chính</b> — dùng như ứng dụng.", "<b>Thông báo</b> — bản tổng hợp việc mỗi ngày.", "<b>Đăng xuất</b> (có hỏi lại)."])], dt=True)),
        ("2. Gửi hàng — tạo thùng, thêm đơn, gửi xe", """
<ol class="buoc"><li>Mục <b>Gửi hàng</b> → chọn <b>Thùng của tôi</b> (hoặc <b>Đơn Odoo mới</b>: tick các đơn rồi bấm <b>📦 Tạo thùng</b> ở thanh dưới).</li>
<li>Bấm <b>+ Tạo thùng mới</b> ở thanh dưới → thùng nháp mở ra.</li>
<li>Trong thùng bấm <b>+ Thêm</b>: nhập <b>mã case</b> → Kiểm tra → chọn linh kiện, số lượng, mô tả lỗi, ảnh.</li>
<li>Điền <b>Vận chuyển</b> (bấm Sửa): hình thức gửi, nhà xe, mã xe / tài xế, mã vận đơn.</li>
<li>Hàng đã giao cho xe → bấm <b>Xác nhận đã gửi xe</b>. Chưa gửi thì bấm <b>Lưu nháp, gửi sau</b>.</li></ol>
<div class="note">Chỉ bấm <b>Xác nhận đã gửi xe</b> khi hàng đã thật sự lên xe — Kho căn cứ vào đó để chờ nhận.</div>"""
         + hinh([("ktv-04", "Gửi hàng · Thùng của tôi", ["Chọn <b>Đơn Odoo mới</b> / <b>Thùng của tôi</b>.", "Thẻ thùng — bấm để mở; dòng cam = bước còn lại.", "Nút chính <b>+ Tạo thùng mới</b>."]),
                 ("ktv-05", "Chi tiết thùng nháp", ["Luồng bước của thùng: Tạo → <b>Gửi xe</b> (đang chờ, màu cam) → Kho nhận → Admin nhận.", "<b>Đơn trong thùng</b>: + Thêm đơn, lấy từ Odoo, tải PDF / QR.", "Chân màn: <b>Lưu nháp, gửi sau</b> · <b>Xác nhận đã gửi xe</b>."])], dt=True)
         + hinh([("ktv-06", "Thông tin vận chuyển (kéo xuống)", ["<b>Vận chuyển</b> — bấm Sửa để điền; app tự điền theo lần gửi trước, kiểm lại trước khi gửi.", "Nút gửi luôn ở chân màn."])], dt=True)),
        ("3. Đơn của tôi — theo dõi, bổ sung", """
<ol class="buoc"><li>Mục <b>Đơn của tôi</b>: tab <b>Đang xử lý / Đã xong / Huỷ - từ chối</b>.</li>
<li>Tìm đơn: bấm <b>🔍</b> trên thanh trên, gõ tên khách, serial, mã case, linh kiện (không dấu được).</li>
<li>Bấm vào thẻ đơn để xem chi tiết: luồng bước ngang cho biết đơn đang ở đâu, ai đang giữ, quá hạn bao lâu.</li>
<li>Đơn <b>Cần bạn bổ sung</b> luôn nằm trên cùng — bấm <b>Bổ sung ngay</b>, điền thông tin Admin hỏi.</li></ol>"""
         + hinh([("ktv-07", "Đơn của tôi", ["Nút <b>🔍</b> mở ô tìm.", "Tab trạng thái đơn.", "Thẻ đơn — dải 5 chặng Gửi đi → Kho nhận → Xử lý → Trả về → Đã nhận."]),
                 ("ktv-08", "Gõ để tìm", ["Ô tìm — lọc ngay danh sách; danh sách gợi ý mở <b>Lịch sử bảo hành</b> theo serial / case."])], dt=True)
         + hinh([("ktv-09", "Chi tiết đơn", ["Luồng bước: xanh = đã qua, cam / đỏ = đang chờ (đỏ = quá hạn).", "<b>▾ Xem chi tiết</b> — mở thêm thông tin, nhật ký.", "Mã đơn, trạng thái, thời gian chờ (SLA)."])], dt=True)),
        ("4. Nhận hàng trả & Lịch sử", """
<ol class="buoc"><li>Kho gửi trả → mục <b>Nhận hàng</b> có phiếu trả (TR-…): kiểm đủ món rồi bấm <b>Đã nhận hàng</b>; nhà xe báo đã giao mà chưa nhận được → <b>Không nhận được</b>.</li>
<li>Tra mọi lần bảo hành của 1 sản phẩm: mục <b>Lịch sử</b> (trong lưới ⊞ hoặc gợi ý ô tìm), nhập serial / mã case → <b>Tra cứu</b>.</li></ol>"""
         + hinh([("ktv-10", "Nhận hàng (chưa có hàng trả về)", []), ("ktv-11", "Lịch sử bảo hành theo serial / case", ["Nhập serial sản phẩm hoặc mã case rồi bấm Tra cứu."])], dt=True)),
    ],
)

# ---------------------------------------------------------------- ADMIN BH ----------------------------------------------------------------
AD = tai_lieu(
    "Huong-dan-Admin-BH_v1.210", "Hướng dẫn Admin bảo hành",
    "Nhận thùng, xác nhận số lượng, phân loại, xác nhận hoàn tất, lập phiếu trả — trên máy tính.",
    [
        ("Who · Ai", "Admin bảo hành (và Admin hệ thống). Kho, NV sửa chữa, Kế toán, KTV nhận kết quả thao tác của bạn."),
        ("When · Khi nào", "Thùng Kho đã nhận chờ Admin; đơn chờ xác nhận số lượng / phân loại; NV sửa xong chờ xác nhận hoàn tất; đơn sẵn sàng gộp phiếu trả."),
        ("Where · Ở đâu", "Máy tính, khung 3 cột: <b>cột 1</b> 7 nhóm (Trang chủ · KTV · Thùng &amp; Đơn · Linh kiện · Trả về · Báo cáo · Quản trị) → <b>cột 2</b> mục + tab giai đoạn → <b>thanh trên</b> tìm / lọc / Excel → <b>thanh dưới</b> nút xử lý."),
        ("What · Làm gì", "Xử lý từng đơn hoặc <b>hàng loạt</b> (tick nhiều dòng): xác nhận SL, phân loại, xử lý nhanh, đổi linh kiện, xác nhận hoàn tất, tạo phiếu trả; tra cứu mọi giai đoạn."),
        ("Why · Tại sao", "Mỗi bước có SLA giờ làm việc; xử lý đúng và đủ để đơn không kẹt, linh kiện về đúng người, số liệu báo cáo đúng."),
        ("How · Làm thế nào", "Tìm / lọc ở <b>trên</b>, bấm nút ở <b>dưới</b>. Không tick = nút chỉ áp cho việc chung của màn; tick nhiều dòng = nút hàng loạt cho dòng đã tick. Bấm 1 dòng để mở chi tiết."),
    ],
    [
        ("1. Khung màn hình", hinh([("ad-01", "Trang chủ", ["<b>Cột 1</b>: 7 nhóm, số đỏ = việc đang chờ của nhóm.", "<b>Cột 2</b>: mục của nhóm; Trang chủ = danh sách <b>Việc cần làm</b>.", "<b>Ô tìm</b>: lọc bảng đang mở + tìm nhanh toàn hệ thống.", "<b>≡ BỘ LỌC</b>: bộ lọc chi tiết của bảng."])])),
        ("2. Đơn bảo hành — chờ phân loại", """
<ol class="buoc"><li>Cột 1 <b>Thùng &amp; Đơn</b> → cột 2 <b>Đơn bảo hành</b> → tab <b>Chờ phân loại</b>.</li>
<li>Đơn cha <b>Chờ xác nhận SL</b>: bấm <b>Xác nhận SL</b> trên dòng, hoặc <b>✔ Xác nhận SL hàng loạt</b> ở thanh dưới (SL điền sẵn = SL KTV khai, chỉ sửa đơn sai).</li>
<li>Đơn vị <b>Chờ phân loại</b>: bấm <b>Phân loại</b> trên dòng (hoặc <b>⚡</b> xử lý nhanh) → chọn loại bảo hành, đối trừ, hãng, đối tác, hướng xử lý → <b>Lưu phân loại</b>.</li>
<li>Nhiều đơn giống nhau: tick các dòng → thanh dưới đổi thành <b>Phân loại hàng loạt (n)</b>; nút <b>⚡ Xử lý nhanh hàng loạt</b>, <b>🔩 Đổi linh kiện</b> ở bên phải / trong ⋯.</li></ol>"""
         + hinh([("ad-02", "Chờ phân loại", ["Tab giai đoạn (B4/5…): số đỏ = đang chờ, ⏰ = quá SLA bước.", "Tiêu đề cột: bấm tên để sắp xếp, phễu để lọc (chọn nhiều giá trị).", "Nút xử lý trên từng dòng (nền xanh nhạt).", "Số dòng + <b>Tải Excel</b> (xuất mọi cột, đúng dòng đang lọc).", "Thanh dưới: việc của màn + nút chính."]),
                 ("ad-03", "Tick nhiều dòng → thanh dưới thành nút hàng loạt", ["Số dòng đã chọn.", "Nút chính hàng loạt (Phân loại hàng loạt).", "Nút phụ: Xử lý nhanh, Đổi linh kiện, Xác nhận SL… (thêm trong ⋯)."]),
                 ("ad-08", "Popup phân loại", ["Mã đơn vị đang phân loại; bước quá SLA phải chọn lý do chậm.", "Chân popup: Huỷ / <b>Lưu phân loại</b>."])])),
        ("3. Tìm, lọc, tra cứu", """
<ol class="buoc"><li>Gõ mã đơn / case / serial vào <b>ô tìm</b>: bảng đang mở lọc theo (chip “Ô tìm: …”), đồng thời hiện <b>tìm nhanh</b> — bấm 1 kết quả để mở chi tiết.</li>
<li>Lọc theo cột: bấm <b>phễu</b> trên tiêu đề cột → tick 1 hoặc nhiều giá trị → Áp dụng. Cột đang lọc tô cam, có chip “×” để bỏ.</li>
<li>Bộ lọc chi tiết: <b>≡ BỘ LỌC</b> → các ô lọc (chọn nhiều) → Xong.</li>
<li>Tra mọi đơn kể cả đã xong / huỷ: tab <b>Mọi giai đoạn</b>, <b>Đơn xong</b>, <b>Đơn huỷ / từ chối</b>.</li></ol>"""
         + hinh([("ad-06", "Ô tìm + tìm nhanh", ["Ô tìm trên thanh trên.", "Danh sách tìm nhanh: mở theo mã, đơn khớp, lịch sử serial / case.", "Chip “Ô tìm: …” — bảng đang lọc theo chữ đã gõ."]),
                 ("ad-04", "Lọc trên tiêu đề cột", ["Hộp lọc: sắp tăng / giảm, ô tìm hoặc danh sách tick chọn nhiều, Xoá lọc cột / Áp dụng."]),
                 ("ad-05", "≡ BỘ LỌC", ["Các ô lọc chi tiết (ô theo dữ liệu chọn được nhiều giá trị).", "<b>Xong</b> để đóng."])])),
        ("4. Chi tiết đơn & xác nhận hoàn tất", """
<ol class="buoc"><li>Tab <b>Chờ xác nhận hoàn tất</b>: bấm 1 dòng để mở chi tiết đơn NV đã sửa.</li>
<li>Xem luồng bước (bước đỏ = quá SLA), bấm <b>▾ Xem chi tiết</b> để xem khách hàng / case, người liên quan, ảnh, nhật ký &amp; trao đổi.</li>
<li>Bấm <b>Xác nhận hoàn tất / Yêu cầu làm lại</b> ở chân popup; nhiều đơn: tick ở bảng → <b>✔️ Xác nhận hoàn tất n đơn</b> ở thanh dưới.</li></ol>"""
         + hinh([("ad-07", "Chi tiết đơn", ["Luồng 11 bước: xanh = xong, đỏ nhấp nháy = đang chờ quá SLA, xám = chưa tới.", "<b>▾ Xem chi tiết</b> — các mục thông tin + nhật ký (máy nhớ lựa chọn).", "Nút thao tác chính ở chân popup."])])),
        ("5. Thùng chờ nhận, phiếu trả, báo cáo", """
<ol class="buoc"><li><b>Thùng hàng</b>: tab theo giai đoạn (nháp, đang gửi về Kho, Kho đã nhận — chờ Admin, từ chối…). Kho nhận thùng bằng nút trên dòng hoặc <b>📷 Quét mã thùng</b>.</li>
<li><b>Trả về › Phiếu trả</b>: tab Chờ tạo phiếu (tick đơn → <b>＋ Tạo phiếu trả</b> / <b>⚡ Tự động gộp</b>), Nháp, Chờ KT duyệt, Kho in, Đang gửi KTV…</li>
<li>Chi tiết phiếu trả: luồng 6 bước Tạo → Gửi KT → KT duyệt → Kho in → Kho gửi → KTV nhận; nhập mã chứng từ, gửi Kế toán duyệt ở chân popup.</li>
<li><b>Báo cáo</b>: chọn tháng / Gộp – Tách ở dải ngay dưới thanh trên, <b>ⓘ Giải thích</b> cách tính, <b>🔄 Tính lại</b> ở thanh dưới.</li></ol>"""
         + hinh([("ad-09", "Thùng · Đang gửi về Kho", ["Số thùng chờ nhận (thanh trên).", "Nút trên dòng: Xác nhận tiếp nhận, Báo sự cố, Chưa nhận được.", "Nút chính <b>📷 Quét mã thùng</b>."]),
                 ("ad-10", "Phiếu trả · Chờ KT duyệt", ["Mục của nhóm Trả về.", "Tab giai đoạn phiếu trả.", "Số phiếu (thanh trên).", "Dòng phiếu — bấm để mở."]),
                 ("ad-11", "Chi tiết phiếu trả", ["Luồng 6 bước (đỏ = gửi thất bại / KTV báo không nhận).", "Mã chứng từ: mã đơn hàng, MISA, vận đơn.", "Nút thao tác ở chân popup."]),
                 ("ad-12", "Báo cáo BO theo tháng", ["Gộp theo phòng ban / Tách theo nhân viên.", "Chọn tháng.", "<b>ⓘ Giải thích</b> cách tính.", "<b>🔄 Tính lại</b> ở thanh dưới."])])),
    ],
)

# ---------------------------------------------------------------- TRA XAC ----------------------------------------------------------------
TX = tai_lieu(
    "Huong-dan-Tra-xac_v1.210", "Hướng dẫn Trả xác linh kiện",
    "Gom xác linh kiện vào thùng trả nhà máy / đối tác, nhập mã EO, gửi Kế toán duyệt, đối chiếu BBBG.",
    [
        ("Who · Ai", "Admin bảo hành, người được giao Trả xác (theo đối tác), Kế toán (duyệt thùng); View / Giám sát xem."),
        ("When · Khi nào", "Có xác <b>Trả đối tác</b> (đơn Đổi mới / trừ nợ, linh kiện thay khi sửa) chờ gom; thùng nháp cần mã EO; Kế toán duyệt / trả lại."),
        ("Where · Ở đâu", "Cột 1 nhóm <b>Trả về</b> → cột 2 <b>Trả xác linh kiện</b> → tab: Kiểm soát xác · Tất cả xác · Xác chờ gom · Thùng nháp · Chờ KT duyệt · Đã duyệt · Đã xử lý khác."),
        ("What · Làm gì", "Tick xác → tạo thùng (1 thùng 1 miền 1 đối tác) → nhập mã EO, ghi kiện → gửi Kế toán duyệt; ghi kết quả khác (tiêu huỷ, thất lạc, không có xác, trả ngoài); import BBBG."),
        ("Why · Tại sao", "Xác là tài sản phải trả đối tác — theo dõi tồn theo mốc tuổi, không sót xác, có biên bản bàn giao khớp từng mã case."),
        ("How · Làm thế nào", "Tick ở bảng → nút ở <b>thanh dưới</b> (Tạo thùng trả xác, Thêm vào thùng nháp, các kết quả khác trong ⋯). Mở thùng để nhập EO, ghi kiện, tải BBBG, gửi Kế toán."),
    ],
    [
        ("1. Kiểm soát xác", hinh([("tx-01", "Kiểm soát xác", ["Tab theo giai đoạn ở cột 2 (số đỏ = đang chờ).", "Xác chưa trả theo mốc tuổi (dưới 1 tháng … trên 3 tháng) và theo miền — bấm số để mở danh sách lọc sẵn."])])),
        ("2. Gom xác vào thùng", """
<ol class="buoc"><li>Tab <b>Xác chờ gom</b>: tick các xác cùng miền, cùng đối tác.</li>
<li>Thanh dưới: <b>＋ Tạo thùng trả xác (n)</b> — hoặc <b>Thêm vào thùng nháp…</b> nếu đã có thùng.</li>
<li>Xác không trả được: chọn kết quả trong ⋯ — 🔥 Đã tiêu huỷ, ❓ Thất lạc, ∅ Không có xác, Đã trả ngoài hệ thống.</li>
<li>Nhiều xác một lúc: <b>⬆ Import BBBG</b> (đối chiếu biên bản lập tay theo mã case + mã hàng) hoặc <b>⬆ Import kết quả</b>.</li></ol>"""
         + hinh([("tx-02", "Tick xác → thanh dưới", ["Ô tick chọn xác.", "Nút chính <b>＋ Tạo thùng trả xác</b>.", "Nút phụ (thêm trong ⋯)."]),
                 ("tx-07", "Import BBBG", ["Biên bản bàn giao lập tay: mỗi mã case = 1 xác, ghép theo mã hàng.", "Chọn file Excel BBBG; chỉ dòng “Khớp” vào thùng."])])),
        ("3. Thùng nháp → Kế toán duyệt", """
<ol class="buoc"><li>Tab <b>Thùng nháp</b>: bấm thùng để mở.</li>
<li>Nhập <b>Mã EO</b> (bắt buộc), kiểm đối tác, ghi chú; <b>▾ Xem chi tiết</b> để ghi <b>số kiện</b> từng xác, tải <b>BBBG</b>.</li>
<li>Bấm <b>Gửi Kế toán duyệt</b> ở chân popup. Kế toán duyệt (hoặc trả lại có lý do) ở tab <b>Chờ KT duyệt</b>.</li></ol>"""
         + hinh([("tx-03", "Thùng nháp", ["Số thùng + Tải Excel (thanh trên).", "Dòng thùng — bấm để mở."]),
                 ("tx-04", "Chi tiết thùng trả xác", ["Luồng: Tạo thùng → Gom xác → <b>Nhập mã EO</b> (đang chờ) → Gửi Kế toán → KT duyệt.", "<b>▾ Xem chi tiết</b> — tổng hợp linh kiện, xác trong thùng, nhật ký.", "Chân popup: <b>Gửi Kế toán duyệt</b> (cần mã EO + ít nhất 1 xác)."]),
                 ("tx-05", "Ghi kiện cho xác", ["Tick xác → gõ tên kiện (VD Thùng 3) → <b>Ghi kiện</b>."]),
                 ("tx-06", "Chờ KT duyệt", ["Thùng đang chờ Kế toán — mở để Duyệt / Trả lại."])])),
        ("4. Tất cả xác — đối chiếu tồn", hinh([("tx-08", "Tất cả xác", ["Số xác, Tải Excel, chế độ xem (Danh sách / Theo KTV / Theo linh kiện / Theo mã SC) trên thanh trên.", "Lọc / sắp xếp trên tiêu đề cột (chọn nhiều) để đối soát tồn kho xác."])])),
    ],
)

with sync_playwright() as p:
    b = p.chromium.launch()
    for f in (KTV, AD, TX):
        pg = b.new_page()
        pg.goto(f.as_uri()); pg.wait_for_timeout(800)
        pg.pdf(path=str(f.with_suffix(".pdf")), format="A4", print_background=True, margin={"top": "12mm", "bottom": "12mm", "left": "10mm", "right": "10mm"})
        print(f.name, f.stat().st_size // 1024, "KB ·", f.with_suffix(".pdf").name, f.with_suffix(".pdf").stat().st_size // 1024, "KB")
    b.close()
