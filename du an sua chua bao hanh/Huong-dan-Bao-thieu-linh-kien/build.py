# Dung file huong dan HTML 1 file (anh nhung base64) tu template ben duoi + thu muc anh/.
# Chay: python build.py  -> ../Huong-dan-Bao-thieu-linh-kien_30-11-2026.html
import base64, pathlib, re

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent / "Huong-dan-Bao-thieu-linh-kien_30-11-2026.html"

def img(name: str) -> str:
    b = (HERE / "anh" / name).read_bytes()
    return "data:image/jpeg;base64," + base64.b64encode(b).decode()

TPL = r"""<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hướng dẫn Admin BH — Báo thiếu linh kiện (v1.184)</title>
<style>
:root{
  --ocean-600:#0071e3;--ocean-100:#e8f1fc;--teal-600:#1d8a3c;--teal-500:#2fb350;--teal-100:#e2f6e7;
  --amber-700:#9c4f00;--amber-600:#c26400;--amber-500:#ff9500;--amber-100:#fff1dc;
  --coral-600:#d70015;--coral-100:#ffe7e5;--violet-700:#8240a8;--violet-100:#f5ebfc;
  --bg:#f5f5f7;--surface-100:#f5f5f7;--line:#e8e8ed;--rail:#e3e3e8;
  --ink-900:#1d1d1f;--ink-700:#3a3a3c;--ink-600:#515154;--ink-500:#6e6e73;--ink-400:#86868b;
  --shadow:0 1px 2px rgba(0,0,0,.04),0 6px 20px rgba(0,0,0,.05);
  --shadow-lg:0 2px 6px rgba(0,0,0,.05),0 18px 44px rgba(0,0,0,.10);
  --font:-apple-system,BlinkMacSystemFont,"SF Pro Text","Inter","Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;font:14.5px/1.55 var(--font);letter-spacing:-.005em;color:var(--ink-900);background:var(--bg);-webkit-font-smoothing:antialiased}
b,strong{font-weight:600}
.top{position:sticky;top:0;z-index:10;background:rgba(251,251,253,.8);-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px);border-bottom:1px solid rgba(0,0,0,.08)}
.top .in{max-width:1080px;margin:0 auto;padding:12px 24px;display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.top .logo{width:34px;height:34px;border-radius:9px;background:linear-gradient(135deg,#34c759,#1d8a3c);display:grid;place-items:center;color:#fff;font-size:18px;box-shadow:0 4px 12px rgba(29,138,60,.25)}
.top h1{font-size:16px;margin:0;font-weight:700;letter-spacing:-.02em}
.top .sub{font-size:12.5px;color:var(--ink-500)}
.top nav{margin-left:auto;display:flex;gap:4px;flex-wrap:wrap}
.top nav a{font-size:12.5px;font-weight:600;color:var(--ocean-600);text-decoration:none;padding:5px 11px;border-radius:980px}
.top nav a:hover{background:var(--ocean-100)}
main{max-width:1080px;margin:0 auto;padding:26px 24px 60px}
.hero h2{font-size:30px;line-height:1.15;margin:4px 0 8px;letter-spacing:-.028em}
.hero p{color:var(--ink-600);font-size:16px;margin:0 0 6px;max-width:780px}
.pill{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:3px 10px;font-size:12px;font-weight:600}
.pill.blue{background:var(--ocean-100);color:var(--ocean-600)}.pill.green{background:var(--teal-100);color:var(--teal-600)}
.pill.amber{background:var(--amber-100);color:var(--amber-700)}.pill.red{background:var(--coral-100);color:var(--coral-600)}
.pill.violet{background:var(--violet-100);color:var(--violet-700)}.pill.gray{background:rgba(0,0,0,.06);color:var(--ink-600)}
.card{background:#fff;border-radius:20px;padding:22px 24px;box-shadow:var(--shadow);margin:18px 0}
.card h3{font-size:19px;margin:0 0 4px;letter-spacing:-.02em}
.card .lead{color:var(--ink-500);margin:0 0 14px;font-size:13.5px}
.sec-title{font-size:24px;letter-spacing:-.022em;margin:38px 0 4px}
.sec-sub{color:var(--ink-500);margin:0 0 6px}
.big{display:flex;gap:16px;align-items:center;background:var(--teal-100);border-radius:16px;padding:16px 18px;color:#0f5a27;font-size:15.5px}
.big .ic{font-size:28px}
.btnlike{display:inline-block;background:#1d8a3c;color:#fff;border-radius:980px;padding:2px 11px;font-size:13px;font-weight:600;white-space:nowrap}
.btnlike.blue{background:var(--ocean-600)}
.w6{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.tile{background:var(--surface-100);border-radius:16px;padding:14px 16px}
.tile .k{font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--ink-400)}
.tile .q{font-weight:650;margin:2px 0 6px;font-size:15px}
.tile p{margin:0;color:var(--ink-700);font-size:13.5px}
/* Luong ngang */
.flow{display:flex;align-items:flex-start;gap:0;overflow-x:auto;padding:8px 2px 4px}
.st{flex:1 0 120px;text-align:center;position:relative;padding:0 4px}
.st:before{content:"";position:absolute;top:14px;left:-50%;width:100%;height:3px;background:var(--teal-500);z-index:0}
.st:first-child:before{display:none}
.st.next:before{background:var(--rail)}
.dot{position:relative;z-index:1;width:30px;height:30px;border-radius:50%;margin:0 auto 6px;display:grid;place-items:center;font-size:13px;font-weight:700;background:var(--teal-500);color:#fff}
.st.cur .dot{background:var(--amber-500);box-shadow:0 0 0 6px rgba(255,149,0,.18)}
.st.next .dot{background:#fff;color:var(--ink-400);box-shadow:inset 0 0 0 2px #d1d1d6}
.st .t{font-size:12.5px;font-weight:600;line-height:1.3}
.st .s{font-size:11.5px;color:var(--ink-500);line-height:1.3;margin-top:2px}
.split{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}
.branch{border-radius:14px;padding:12px 14px;font-size:13.5px}
.branch.ok{background:var(--teal-100);color:#0f5a27}.branch.wait{background:var(--amber-100);color:var(--amber-700)}
.branch .h{display:block;margin-bottom:4px;font-weight:700}
.steps{counter-reset:s;list-style:none;padding:0;margin:10px 0 0}
.steps li{counter-increment:s;position:relative;padding:4px 0 10px 40px}
.steps li:before{content:counter(s);position:absolute;left:0;top:2px;width:28px;height:28px;border-radius:50%;background:var(--ocean-600);color:#fff;font-weight:700;font-size:13px;display:grid;place-items:center}
figure{margin:14px 0 4px}
figure img{width:100%;border-radius:14px;box-shadow:0 0 0 1px var(--line),var(--shadow);display:block;cursor:zoom-in}
figcaption{font-size:12.5px;color:var(--ink-500);margin-top:8px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.note{background:var(--amber-100);color:var(--amber-700);border-radius:12px;padding:10px 14px;font-size:13.5px;margin:12px 0}
.info{background:var(--ocean-100);color:#0b4a8f;border-radius:12px;padding:10px 14px;font-size:13.5px;margin:12px 0}
.tbl{width:100%;border-collapse:separate;border-spacing:0;border-radius:14px;overflow:hidden;box-shadow:0 0 0 1px var(--line);font-size:13.5px}
.tbl th{background:#fafafc;text-align:left;font-size:12px;color:var(--ink-500);font-weight:600;padding:9px 12px}
.tbl td{padding:9px 12px;border-top:1px solid #f0f0f3;vertical-align:top}
.faq details{background:var(--surface-100);border-radius:14px;padding:12px 16px;margin:8px 0}
.faq summary{cursor:pointer;font-weight:600;list-style:none}
.faq summary::-webkit-details-marker{display:none}
.faq summary:before{content:"▸ ";color:var(--ocean-600)}
.faq details[open] summary:before{content:"▾ "}
.faq details p,.faq details ul{margin:8px 0 0;color:var(--ink-700);font-size:13.5px}
.lb{position:fixed;inset:0;background:rgba(0,0,0,.6);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);display:none;align-items:center;justify-content:center;z-index:50;padding:20px;cursor:zoom-out}
.lb img{max-width:100%;max-height:100%;border-radius:14px;box-shadow:var(--shadow-lg)}
.lb.on{display:flex}
footer{color:var(--ink-400);font-size:12px;text-align:center;margin-top:40px}
@media (max-width:860px){
  body{font-size:15px}
  .w6{grid-template-columns:1fr 1fr}.two,.split{grid-template-columns:1fr}
  .hero h2{font-size:25px}.top nav{display:none}main{padding:18px 14px 48px}.card{padding:18px 16px}
}
@media (max-width:520px){.w6{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
@media print{.top{position:static}.card{box-shadow:none;border:1px solid #ddd;break-inside:avoid}figure img{max-height:520px;object-fit:contain}}
</style>
</head>
<body>
<header class="top"><div class="in">
  <div class="logo">🔧</div>
  <div><h1>Báo thiếu linh kiện — hướng dẫn Admin bảo hành</h1><div class="sub">App Bảo hành đổi trả 3T · v1.184 · 30/11/2026</div></div>
  <nav><a href="#tomtat">Tóm tắt</a><a href="#5w1h">5W1H</a><a href="#luong">Luồng</a><a href="#a">Đơn chưa sửa</a><a href="#b">Đơn đang sửa</a><a href="#theodoi">Theo dõi</a><a href="#cu">Yêu cầu cũ</a><a href="#hoi">Hỏi đáp</a></nav>
</div></header>

<main>
<section class="hero" id="tomtat">
  <span class="pill blue">Dành cho Admin bảo hành</span> <span class="pill gray">Áp dụng từ 30/11/2026</span>
  <h2>Kho thiếu / cần linh kiện → bấm “Báo thiếu linh kiện”</h2>
  <p>Nút <b>“+ Báo thiếu hàng”</b> cũ đã bỏ. Từ nay mọi lần báo thiếu đều đi qua <b>app Đặt linh kiện</b>: app tự kiểm tồn kho,
  còn hàng thì xử lý ngay, thiếu thì Kho / Mua hàng đặt hàng và tiến độ tự cập nhật về đơn — không phải báo 2 nơi.</p>
</section>

<div class="card">
  <div class="big"><span class="ic">📦</span><div>
    Mở chi tiết đơn → tìm khối <b>📦 Thiếu linh kiện — đặt hàng</b> → bấm <span class="btnlike">+ Báo thiếu linh kiện</span><br>
    Nếu đơn đang ở bước <b>NV sửa chữa</b>: khối <b>🔩 Đề xuất linh kiện</b> → bấm <span class="btnlike">+ Báo thiếu LK hộ NV</span>
  </div></div>
</div>

<h2 class="sec-title" id="5w1h">5W1H — hiểu nhanh tính năng</h2>
<p class="sec-sub">6 câu trả lời để biết ai làm, làm lúc nào, ở đâu, làm gì, vì sao và làm thế nào.</p>
<div class="card"><div class="w6">
  <div class="tile"><div class="k">Who · Ai</div><div class="q">Admin bảo hành</div><p>Admin BH (và Admin hệ thống) bấm báo thiếu. Kho / Mua hàng / Kế toán xử lý bên app Đặt linh kiện. NV sửa chữa nhận linh kiện (với đơn đang sửa).</p></div>
  <div class="tile"><div class="k">When · Khi nào</div><div class="q">Khi kho thiếu / cần linh kiện</div><p>Ở mọi bước chưa kết thúc: chờ phân loại, cần xem lại, chờ KTV bổ sung, NV đang sửa, chờ Admin xác nhận, chờ gộp phiếu trả. Khoá khi Kế toán đã duyệt phiếu trả.</p></div>
  <div class="tile"><div class="k">Where · Ở đâu</div><div class="q">Chi tiết đơn vị DH-…-n</div><p>Đơn chưa / không qua NV sửa: khối “📦 Thiếu linh kiện — đặt hàng”. Đơn đang NV sửa: khối “🔩 Đề xuất linh kiện”. Theo dõi chung: Đơn BH › tab 📦 Thiếu hàng.</p></div>
  <div class="tile"><div class="k">What · Làm gì</div><div class="q">Gửi yêu cầu sang app Đặt LK</div><p>App kiểm tồn kho công ty của miền: còn đủ → không phải đặt; thiếu → Chờ hàng, Kho / Mua hàng đặt, hàng về tự cập nhật. Không tạo xuất kho trùng.</p></div>
  <div class="tile"><div class="k">Why · Vì sao</div><div class="q">Một đường duy nhất</div><p>Báo thiếu cũ chỉ là “phiếu báo”, không thành đơn xuất → hàng về rồi vẫn phải đặt lại, dễ quên, dễ báo trùng. Nay báo 1 lần là thành đơn, theo dõi tới khi nhận hàng.</p></div>
  <div class="tile"><div class="k">How · Làm thế nào</div><div class="q">3 bước</div><p>Bấm nút → chọn linh kiện + số lượng (ghi chú nếu cần) → bấm Gửi. Đọc thông báo kết quả; xem trạng thái ngay trong khối.</p></div>
</div></div>

<h2 class="sec-title" id="luong">Luồng xử lý sau khi bấm</h2>
<p class="sec-sub">Nhìn 1 giây biết việc đang tới đâu — mốc cam là chỗ thường phải chờ.</p>
<div class="card">
  <div class="flow">
    <div class="st"><div class="dot">1</div><div class="t">Admin BH báo thiếu</div><div class="s">chọn mã + SL</div></div>
    <div class="st"><div class="dot">2</div><div class="t">App Đặt LK kiểm tồn</div><div class="s">kho công ty cùng miền</div></div>
    <div class="st cur"><div class="dot">3</div><div class="t">Thiếu → Chờ hàng</div><div class="s">Kho tiếp nhận / Mua hàng đặt (mã EO, ngày dự kiến)</div></div>
    <div class="st next"><div class="dot">4</div><div class="t">Hàng về kho</div><div class="s">Kho xác nhận</div></div>
    <div class="st next"><div class="dot">5</div><div class="t">Xuất / dùng</div><div class="s">theo loại đơn (bên dưới)</div></div>
  </div>
  <div class="split">
    <div class="branch ok"><span class="h">Đơn KHÔNG ở bước NV sửa <span style="font-weight:500">(chờ phân loại, đổi mới, trả lại, chờ gộp phiếu trả…)</span></span>
      Kho còn đủ → không cần đặt, linh kiện xuất qua <b>phiếu trả</b> như thường. Thiếu → Kho / Mua hàng <b>đặt bù về kho</b>; không tạo đơn xuất kho (không trừ kho 2 lần).</div>
    <div class="branch wait"><span class="h">Đơn đang ở bước NV sửa</span>
      Tạo ngay <b>đơn cấp linh kiện</b> cho NV (Công nợ / Hỗ trợ 0đ / Mua hàng sửa chữa theo đơn). Đủ hàng → tự duyệt; thiếu → Chờ hàng; hàng về tự duyệt → Kế toán → Kho xuất → NV bấm “Đã nhận”.</div>
  </div>
  <div class="info">Đơn đang “đặt bù” mà sau đó chuyển sang NV sửa → yêu cầu đang chờ hàng <b>tự thành đơn cấp linh kiện cho NV</b>, giữ nguyên tiến độ Kho / Mua hàng (mỗi 15 phút).</div>
</div>

<h2 class="sec-title" id="a">Trường hợp A — Đơn chưa / không qua NV sửa</h2>
<p class="sec-sub">Ví dụ đơn đã sửa xong chờ gộp phiếu trả, đơn Đổi mới, đơn đang chờ phân loại.</p>
<div class="card">
  <ol class="steps">
    <li>Mở chi tiết đơn vị (bấm mã <b>DH-…-n</b> ở bất kỳ danh sách nào). Kéo xuống khối <b>📦 Thiếu linh kiện — đặt hàng</b>.</li>
    <li>Bấm <span class="btnlike">+ Báo thiếu linh kiện</span> (nút xanh lá góc phải khối).</li>
    <li>Gõ tên hoặc mã linh kiện để tìm (không cần dấu), chọn đúng mã, nhập <b>Số lượng</b>. Cần nhiều mã → <b>+ Thêm linh kiện</b>.</li>
    <li>Bấm <span class="btnlike blue">Gửi báo thiếu</span> và đọc thông báo kết quả (xem bảng “Thông báo sau khi gửi”).</li>
  </ol>
  <div class="two">
    <figure><img src="__IMG1__" alt="Khối Thiếu linh kiện — đặt hàng"><figcaption>Hình 1 — Khối “📦 Thiếu linh kiện — đặt hàng” và nút “+ Báo thiếu linh kiện” (đơn DH-002497-1, chờ gộp phiếu trả).</figcaption></figure>
    <figure><img src="__IMG2__" alt="Form báo thiếu linh kiện"><figcaption>Hình 2 — Form “Báo thiếu linh kiện”: gõ tìm linh kiện (mã hay dùng có nhãn 🔥 Top), nhập số lượng, bấm “Gửi báo thiếu”.</figcaption></figure>
  </div>
  <table class="tbl" style="margin-top:14px">
    <tr><th style="width:38%">Thông báo sau khi gửi</th><th>Nghĩa là</th></tr>
    <tr><td><span class="pill green">Kho còn đủ, không cần đặt</span></td><td>Kho công ty cùng miền đang đủ hàng. Không tạo yêu cầu — làm phiếu trả / xuất như thường.</td></tr>
    <tr><td><span class="pill amber">Kho thiếu — đã đặt bù: … (THB-…)</span></td><td>Đã mở yêu cầu chờ hàng cho Kho / Mua hàng. Dòng mới hiện trong khối với trạng thái và ngày dự kiến.</td></tr>
    <tr><td><span class="pill gray">Đã có yêu cầu đang mở</span></td><td>Mã này đã báo rồi và chưa xong — không tạo trùng.</td></tr>
    <tr><td><span class="pill red">Chưa gửi được sang app Đặt linh kiện</span></td><td>Lỗi kết nối tạm thời. Hệ thống tự gửi lại mỗi 15 phút, không cần bấm lại.</td></tr>
  </table>
</div>

<h2 class="sec-title" id="b">Trường hợp B — Đơn đang ở bước NV sửa chữa</h2>
<p class="sec-sub">Trạng thái “Chờ NV chẩn đoán”. Admin BH báo thiếu thay NV; NV vẫn tự bấm “+ Đề xuất linh kiện” trên máy của mình.</p>
<div class="card">
  <ol class="steps">
    <li>Mở chi tiết đơn vị → khối <b>🔩 Đề xuất linh kiện</b> → bấm <span class="btnlike">+ Báo thiếu LK hộ NV</span>.</li>
    <li>Chọn linh kiện + số lượng (form “Đề xuất cấp linh kiện” ghi rõ loại đơn sẽ tạo: Công nợ / Hỗ trợ sửa chữa 0 đồng / Mua hàng sửa chữa) → bấm <b>Gửi đề xuất</b>.</li>
    <li>Mỗi dòng thành 1 đơn bên app Đặt linh kiện (mã DDH-…). Trạng thái hiện ngay trên dòng: “Chờ hàng — Mua hàng đã đặt (dự kiến 07/12)”, “NV đã nhận hàng”…</li>
  </ol>
  <figure><img src="__IMG3__" alt="Khối đề xuất linh kiện ở bước NV sửa"><figcaption>Hình 3 — Đơn DH-006253-1 (case SC2611090581): nút “+ Báo thiếu LK hộ NV”, 4 đơn đặt với trạng thái thật — 3 mã “Chờ hàng — Mua hàng đã đặt (dự kiến 07/12)”, 1 mã “NV đã nhận hàng”.</figcaption></figure>
  <figure><img src="__IMG4__" alt="Form đề xuất cấp linh kiện"><figcaption>Hình 4 — Form tạo đơn cấp linh kiện hộ NV: loại đơn (ở đây HỖ TRỢ SỬA CHỮA 0 ĐỒNG) tự theo Hãng / Đối tác / bảo hành của đơn.</figcaption></figure>
  <div class="note">Đơn chưa giao NV sửa chữa thì chưa tạo được đơn cấp hộ NV — giao NV trước, hoặc báo thiếu khi đơn còn ở bước khác (Trường hợp A, hệ thống tự chuyển khi giao NV).</div>
</div>

<h2 class="sec-title" id="theodoi">Theo dõi tiến độ</h2>
<div class="card">
  <table class="tbl">
    <tr><th style="width:40%">Trạng thái hiện trên dòng</th><th>Đang chờ ai</th></tr>
    <tr><td><span class="pill amber">Chờ hàng — chờ Kho tiếp nhận</span></td><td>Kho kiểm hàng, nhận việc hoặc chuyển Mua hàng.</td></tr>
    <tr><td><span class="pill amber">Chờ hàng — Mua hàng đã đặt (dự kiến dd/mm)</span></td><td>Hàng đang về theo đơn mua (mã EO). Ngày dự kiến tự cập nhật theo EO Mua hàng.</td></tr>
    <tr><td><span class="pill blue">Đã duyệt — chờ vào phiếu xuất / chờ gửi Kế toán</span></td><td>Hàng đã đủ, đơn vào phiếu xuất, chờ Kế toán chốt.</td></tr>
    <tr><td><span class="pill blue">Kho đang xuất hàng · Đang giao — chờ NV xác nhận</span></td><td>Kho gửi cho NV; NV bấm “✔ Đã nhận” khi cầm hàng.</td></tr>
    <tr><td><span class="pill green">NV đã nhận hàng · Hàng đã về</span></td><td>Xong phần linh kiện. Đơn công nợ / hỗ trợ 0đ: Admin BH “Xác nhận tiêu hao” khi sửa xong.</td></tr>
    <tr><td><span class="pill amber">Kho thiếu hàng</span> (đơn Mua hàng sửa chữa)</td><td>Đơn có thu tiền: NV chuyển tiền vào phiếu trước, hàng về thì xuất.</td></tr>
    <tr><td><span class="pill red">Bị từ chối · Không mua được · Đã hủy</span></td><td>Đọc lý do trên dòng / nhật ký; cần thì báo thiếu lại hoặc đổi hướng xử lý.</td></tr>
  </table>
</div>

<h2 class="sec-title" id="cu">Yêu cầu thiếu hàng cũ — hệ thống tự chuyển</h2>
<p class="sec-sub">Không phải làm gì thêm với các báo thiếu tạo trước 30/11/2026.</p>
<div class="card">
  <ul style="margin:0 0 6px;padding-left:20px;color:var(--ink-700)">
    <li>Đơn đang ở bước NV sửa: mỗi 15 phút, yêu cầu cũ còn mở <b>tự thành đơn cấp linh kiện</b>, giữ tiến độ Kho / Mua hàng, mã EO, ngày dự kiến. Dòng cũ ghi “Đã rút lại — đã chuyển thành đơn đặt DDH-…”.</li>
    <li>Đơn chưa tới bước NV sửa: yêu cầu cũ để nguyên, tự chuyển khi đơn được giao NV.</li>
    <li>Muốn chuyển ngay: Đơn BH › tab <b>📦 Thiếu hàng</b> › nút <b>“⇢ Chuyển thành đơn đặt”</b>.</li>
  </ul>
  <div class="two">
    <figure><img src="__IMG5__" alt="Lịch sử thiếu hàng cũ"><figcaption>Hình 5 — Khối “📦 Thiếu hàng” (lịch sử): 3 yêu cầu cũ đã chuyển thành đơn đặt DDH-009555/57/58, 1 yêu cầu “Hàng đã về”.</figcaption></figure>
    <figure><img src="__IMG6__" alt="Tab Thiếu hàng"><figcaption>Hình 6 — Đơn BH › tab 📦 Thiếu hàng: nhóm “Đang chờ hàng” là yêu cầu cũ của đơn chưa tới bước NV sửa; nút “⇢ Chuyển thành đơn đặt” ở góc phải.</figcaption></figure>
  </div>
</div>

<h2 class="sec-title" id="hoi">Hỏi đáp & báo lỗi thường gặp</h2>
<div class="card faq">
  <details open><summary>Tôi không thấy nút “+ Báo thiếu linh kiện”?</summary>
    <ul><li>Tải lại app (kéo xuống / F5) để lấy bản mới — góc dưới menu phải là <b>v1.184</b> trở lên.</li>
    <li>Đơn đang ở bước NV sửa: nút nằm ở khối “🔩 Đề xuất linh kiện”, tên <b>“+ Báo thiếu LK hộ NV”</b>.</li>
    <li>Đơn đã huỷ / từ chối / chuyển kho, hoặc phiếu trả đã được Kế toán duyệt → không còn báo thiếu được.</li>
    <li>Tài khoản không có vai trò Admin BH → không thấy nút.</li></ul></details>
  <details><summary>Có bị báo thiếu 2 lần không?</summary><p>Không. Cùng mã đang có yêu cầu mở thì hệ thống báo “Đã có yêu cầu đang mở”; yêu cầu cũ chuyển thành đơn đặt thì yêu cầu cũ đóng ngay, Mua hàng không phải đặt lại (giữ mã EO).</p></details>
  <details><summary>Báo thiếu rồi nhưng thông báo “Kho còn đủ”?</summary><p>Kho công ty cùng miền đang có đủ số lượng. Không cần đặt — đơn chưa sửa thì xuất qua phiếu trả; đơn đang sửa thì đơn cấp linh kiện được tự duyệt luôn.</p></details>
  <details><summary>Báo lỗi “NV sửa chữa chưa có tài khoản / chưa có Mã MISA trên app Đặt linh kiện”?</summary><p>Tài khoản NV bên app Đặt linh kiện chưa đủ thông tin. Báo Admin app Đặt linh kiện bổ sung, sau đó bấm lại. Yêu cầu cũ đang tự chuyển sẽ tự thử lại sau 2 giờ.</p></details>
  <details><summary>Báo nhầm mã / số lượng thì sao?</summary><p>Đơn đang sửa: bấm “Huỷ” (hoặc sửa) trên dòng khi Kế toán chưa xử lý; Kho / Mua hàng đang làm thì gửi yêu cầu huỷ chờ họ đồng ý. Yêu cầu đặt bù: dùng “Rút lại” trên dòng khi còn mở.</p></details>
</div>

<footer>App Bảo hành đổi trả 3T · Hướng dẫn “Báo thiếu linh kiện” · ảnh chụp từ app thật ngày 30/11/2026 (v1.183–v1.184)</footer>
</main>
<div class="lb" id="lb"><img alt=""></div>
<script>
const lb=document.getElementById('lb');
document.querySelectorAll('figure img').forEach(i=>i.addEventListener('click',()=>{lb.querySelector('img').src=i.src;lb.classList.add('on')}));
lb.addEventListener('click',()=>lb.classList.remove('on'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')lb.classList.remove('on')});
</script>
</body>
</html>
"""

files = {
    "__IMG1__": "01-khoi-thieu-lk-dat-hang.jpg",
    "__IMG2__": "02-form-bao-thieu.jpg",
    "__IMG3__": "03-buoc-nv-sua-bao-thieu-ho-nv.jpg",
    "__IMG4__": "04-form-de-xuat-ho-nv.jpg",
    "__IMG5__": "05-lich-su-thieu-hang-cu.jpg",
    "__IMG6__": "06-tab-thieu-hang.jpg",
}
html = TPL
for k, v in files.items():
    html = html.replace(k, img(v))
assert not re.search(r"__IMG\d__", html)
OUT.write_text(html, encoding="utf-8")
print(OUT, len(html))
