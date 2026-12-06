"""v1.210 (dot D): chup anh huong dan su dung bang giao dien moi (Apple / khung 3 cot) tu app chay LOCAL (D1 local, du lieu thu).

Chay: (npm run dev:worker + npm run dev:frontend dang chay, LOCAL_DEV_BYPASS_AUTH=true trong .dev.vars)
  python scripts/chup_huong_dan.py [ktv|admin|xac ...]
Anh ra: du an sua chua bao hanh/Huong-dan-v1.210/anh/<bo>-<so>.png
- Khung do danh so ve bang lop phu (div co dinh) theo vi tri phan tu that -> loi huong dan "(1) (2)..." khop anh.
- An banner "Che do test" (co email) truoc khi chup; vai tro KTV xem bang Che do test (view-as role ktv) cua Admin he thong.
"""
import pathlib, sys, json
from playwright.sync_api import sync_playwright

GOC = pathlib.Path(__file__).resolve().parent.parent
APP = "http://localhost:5175"
ANH = GOC / "du an sua chua bao hanh" / "Huong-dan-v1.210" / "anh"
ANH.mkdir(parents=True, exist_ok=True)

DANH_DAU = r"""(ds) => {
  document.querySelectorAll('.hd-mk').forEach(e => e.remove());
  const tim = (q) => {
    if (q.startsWith('css:')) return [...document.querySelectorAll(q.slice(4))].find(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; });
    if (q.startsWith('txt:')) { const t = q.slice(4); return [...document.querySelectorAll('button,a,span,b,h3,h5,p,div,label,input,th')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top < innerHeight && (e.textContent || e.placeholder || '').trim().includes(t); }).sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height)[0]; }
    return null;
  };
  const ket = [];
  ds.forEach((q, i) => {
    const e = tim(q); if (!e) { ket.push('KHONG THAY ' + q); return; }
    const r = e.getBoundingClientRect(); const p = 4;
    const k = document.createElement('div'); k.className = 'hd-mk';
    Object.assign(k.style, { position: 'fixed', left: (r.left - p) + 'px', top: (r.top - p) + 'px', width: (r.width + 2 * p) + 'px', height: (r.height + 2 * p) + 'px',
      border: '3px solid #e11d2e', borderRadius: '12px', zIndex: 99999, pointerEvents: 'none', boxShadow: '0 0 0 3px rgba(225,29,46,.18)' });
    const n = document.createElement('div'); n.textContent = String(i + 1);
    const lx = Math.max(-14, 2 - (r.left - p)), ty = Math.max(-14, 2 - (r.top - p));
    Object.assign(n.style, { position: 'absolute', left: lx + 'px', top: ty + 'px', width: '26px', height: '26px', borderRadius: '50%', background: '#e11d2e', color: '#fff',
      font: '700 14px/26px -apple-system,Segoe UI,sans-serif', textAlign: 'center', boxShadow: '0 2px 6px rgba(0,0,0,.25)' });
    k.appendChild(n); document.body.appendChild(k); ket.push('ok');
  });
  return ket;
}"""
AN_BANNER = "() => { const s = document.createElement('style'); s.textContent = '.gd .main>.sticky{display:none!important}'; document.head.appendChild(s); }"


class Chup:
    def __init__(self, p, w, h, dpr, vai=None):
        self.b = p.chromium.launch()
        self.ctx = self.b.new_context(viewport={"width": w, "height": h}, device_scale_factor=dpr, is_mobile=w < 980, has_touch=w < 980)
        self.pg = self.ctx.new_page()
        self.pg.goto(APP + "/api/auth/dev-login"); self.pg.wait_for_timeout(1200)
        self.pg.evaluate("async (r) => { await fetch('/api/auth/view-as', {method:'POST', headers:{'content-type':'application/json'}, credentials:'include', body: JSON.stringify({role: r})}); }", vai)
        self.loi = []

    def di(self, duong, ms=3200):
        self.pg.goto(APP + "/#" + duong); self.pg.wait_for_timeout(ms)
        self.pg.evaluate(AN_BANNER)
        self.esc(3)

    def esc(self, n=1):
        for _ in range(n):
            self.pg.keyboard.press("Escape"); self.pg.wait_for_timeout(250)

    def bam(self, q, ms=1200):
        js = """(q) => { const tim = q.startsWith('css:') ? [...document.querySelectorAll(q.slice(4))] : [...document.querySelectorAll('button,a,[role=button],tr,td,span,label,input')].filter(e => (e.textContent||'').trim().startsWith(q.slice(4)));
          const e = tim.find(x => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0; }); if (!e) return false; e.scrollIntoView({block:'center'}); e.click(); return true; }"""
        ok = self.pg.evaluate(js, q); self.pg.wait_for_timeout(ms)
        if not ok: self.loi.append("khong bam duoc " + q)
        return ok

    def go(self, q, chu):
        self.pg.locator(q).first.fill(chu); self.pg.wait_for_timeout(1500)

    def cho_xong(self, ms=9000):
        # doi popup / bang tai xong (het vong quay)
        for _ in range(ms // 300):
            if not self.pg.evaluate("() => !!document.querySelector('.animate-spin')"):
                break
            self.pg.wait_for_timeout(300)
        self.pg.wait_for_timeout(500)

    def anh(self, ten, dau=()):
        self.cho_xong()
        # bao mat (tai lieu co the cong khai): thay moi dia chi email bang email vi du, an nut "Che do test" (chi Admin he thong moi co)
        self.pg.evaluate(r"""() => { const re=/[\w.+-]+@[\w-]+(\.[\w-]+)+/g; const w=document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          let n; while((n=w.nextNode())) { const v=n.nodeValue.replace(re,'ten.nguoi@vidu.vn'); if(v!==n.nodeValue) n.nodeValue=v; }
          document.querySelectorAll('button').forEach(b=>{ if(b.textContent.includes('Chế độ test')) b.style.display='none'; }); }""")
        ket = self.pg.evaluate(DANH_DAU, list(dau))
        for k in ket:
            if k != "ok": self.loi.append(f"{ten}: {k}")
        self.pg.screenshot(path=str(ANH / f"{ten}.png"))
        self.pg.evaluate("() => document.querySelectorAll('.hd-mk').forEach(e => e.remove())")
        print("chup", ten)

    def dong(self):
        self.pg.evaluate("async () => { await fetch('/api/auth/view-as-user', {method:'POST', headers:{'content-type':'application/json'}, credentials:'include', body: JSON.stringify({email:null})}); }")
        self.b.close()
        return self.loi


def bo_ktv(p):
    c = Chup(p, 390, 844, 2, vai="ktv")
    c.di("/home")
    c.anh("ktv-01", ["css:.gd .side", "css:.gd-p .rounded-xl", "css:.gd .dock .btn.pri", "css:.gd .mbar .ib:nth-of-type(2)"])
    c.bam("css:.gd .mbar .av"); c.anh("ktv-02", ["txt:📲 Cài app", "txt:🔔 Thông báo", "txt:Đăng xuất"]); c.esc(2)
    c.bam("css:.gd .mbar .ib:nth-of-type(2)"); c.anh("ktv-03", ["css:.gd .mgrid"]); c.esc(2)
    c.di("/ktv/tao-phieu?tab=thung")
    c.anh("ktv-04", ["css:.gd-p [role=tablist]", "css:.gd-p .mcard", "css:.gd .dock .btn.pri"])
    c.bam("txt:BH-000001", 2500)
    c.anh("ktv-05", ["css:.ap-dlg ol", "txt:Đơn trong thùng", "css:.ap-dlg .ap-ft"])
    c.pg.evaluate("() => { const e=[...document.querySelectorAll('.ap-dlg p, .ap-dlg span')].find(x=>x.textContent.includes('Vận chuyển')); e && e.scrollIntoView({block:'center'}); }"); c.pg.wait_for_timeout(600)
    c.anh("ktv-06", ["txt:Vận chuyển", "css:.ap-dlg .ap-ft"]); c.esc(2)
    c.di("/ktv/tra-cuu")
    c.anh("ktv-07", ["css:.gd .top .sbtn", "css:.gd-p [role=tablist]", "txt:Nguyễn Văn Thử"])
    c.bam("css:.gd .top .sbtn"); c.go(".gd .srch input", "loc"); c.anh("ktv-08", ["css:.gd .srch input"]); c.go(".gd .srch input", "")
    c.di("/ktv/tra-cuu")
    c.bam("txt:Trần Thị Mẫu", 2500); c.anh("ktv-09", ["css:.ap-dlg .flow", "txt:▾ Xem chi tiết", "css:.ap-dlg .ap-hd"]); c.esc(2)
    c.di("/ktv/nhan-hang"); c.anh("ktv-10", [])
    c.di("/lich-su"); c.go("input[placeholder*='Serial']", "CASE-2026-0009"); c.bam("txt:🔍 Tra cứu", 2500); c.anh("ktv-11", ["css:input[placeholder*='Serial']"])
    return c.dong()


def bo_admin(p):
    c = Chup(p, 1440, 900, 1, vai=None)
    c.di("/home"); c.anh("ad-01", ["css:.gd .nav", "css:.gd .side", "css:.gd .top .srch", "css:.gd .top .fbtn"])
    c.di("/don?tab=xu_ly")
    c.anh("ad-02", ["css:.gd .side .c2-tabs", "css:.gd-p .tbl thead", "txt:Phân loại", "css:.gd .tb-tren", "css:.gd .dock"])
    c.pg.evaluate("() => { const cb=[...document.querySelectorAll('.scroll tbody input[type=checkbox]')].filter(x=>x.getBoundingClientRect().width>0).slice(0,2); cb.forEach(x=>x.click()); }"); c.pg.wait_for_timeout(800)
    c.anh("ad-03", ["css:.gd .dock .stepp", "css:.gd .dock .btn.pri", "css:.gd .dock .dact"])
    c.pg.evaluate("() => { const cb=[...document.querySelectorAll('.scroll tbody input[type=checkbox]:checked')]; cb.forEach(x=>x.click()); }"); c.pg.wait_for_timeout(500)
    c.di("/don?tab=tat_ca")
    c.bam("css:.gd-p .tbl thead .th .f"); c.anh("ad-04", ["css:.ap-pop"]); c.esc(1)
    c.di("/don?tab=xu_ly"); c.bam("css:.gd .top .fbtn", 1500); c.anh("ad-05", ["css:.gd .rsheet .fbar", "txt:Xong"]); c.esc(2)
    c.di("/don?tab=tat_ca")
    c.go(".gd .srch input", "DH-000009"); c.pg.wait_for_timeout(1500)
    c.anh("ad-06", ["css:.gd .srch input", "css:.gd .srch .tn-ds", "css:.gd-p .chip.qchip"]); c.go(".gd .srch input", "")
    c.di("/don?tab=hoan_tat")
    c.bam("css:.gd-p .tbl tbody tr", 3000)
    c.anh("ad-07", ["css:.ap-dlg .flow", "txt:▾ Xem chi tiết", "css:.ap-dlg .ap-ft"]); c.esc(2)
    c.di("/don?tab=xu_ly")
    c.pg.evaluate("() => { const b=[...document.querySelectorAll('.scroll tbody button')].find(x=>x.textContent.trim()==='Phân loại' && x.getBoundingClientRect().width>0); b && b.click(); }"); c.pg.wait_for_timeout(2500)
    c.anh("ad-08", ["css:.ap-dlg .ap-hd", "css:.ap-dlg .ap-ft"]); c.esc(2)
    c.di("/thung?tab=dang_gui"); c.anh("ad-09", ["css:.gd .tb-tren", "txt:Xác nhận tiếp nhận", "css:.gd .dock .btn.pri"])
    c.di("/phieu-tra?tab=cho_kt"); c.anh("ad-10", ["css:.gd .side .c2-nhom", "css:.gd .side .c2-tabs", "css:.gd .tb-tren", "css:.gd-p .tbl tbody tr"])
    c.di("/phieu-tra?tab=tat_ca"); c.bam("css:.gd-p .tbl tbody tr", 3000); c.anh("ad-11", ["css:.ap-dlg section", "txt:Mã chứng từ", "css:.ap-dlg .ap-ft"]); c.esc(2)
    c.di("/bao-cao-bo", 4000); c.anh("ad-12", ["css:#tb-tren2 .seg", "css:#tb-tren2 select", "txt:ⓘ Giải thích", "css:.gd .dock .btn.pri"])
    return c.dong()


def bo_xac(p):
    c = Chup(p, 1440, 900, 1, vai=None)
    c.di("/tra-xac?tab=kiem_soat"); c.anh("tx-01", ["css:.gd .side .c2-tabs", "css:.gd-p .kpi, .gd-p [class*=rounded-2xl]"])
    c.di("/tra-xac?tab=cho_gom")
    c.pg.evaluate("() => { const cb=[...document.querySelectorAll('.scroll tbody input[type=checkbox]')].filter(x=>x.getBoundingClientRect().width>0).slice(0,1); cb.forEach(x=>x.click()); }"); c.pg.wait_for_timeout(800)
    c.anh("tx-02", ["css:.scroll tbody input[type=checkbox]", "css:.gd .dock .btn.pri", "css:.gd .dock .dact"])
    c.pg.evaluate("() => { [...document.querySelectorAll('.scroll tbody input[type=checkbox]:checked')].forEach(x=>x.click()); }"); c.pg.wait_for_timeout(400)
    c.di("/tra-xac?tab=nhap"); c.anh("tx-03", ["css:.gd .tb-tren", "css:.gd-p .tbl tbody tr"])
    c.bam("css:.gd-p .tbl tbody tr", 3000); c.anh("tx-04", ["css:.ap-dlg ol, .ap-dlg .flow", "txt:▾ Xem chi tiết", "css:.ap-dlg .ap-ft"])
    c.bam("txt:▾ Xem chi tiết", 1200); c.pg.mouse.wheel(0, 700); c.pg.wait_for_timeout(600); c.anh("tx-05", ["txt:Ghi kiện"]); c.esc(2)
    c.di("/tra-xac?tab=cho_kt"); c.anh("tx-06", ["css:.gd-p .tbl tbody tr"])
    c.di("/tra-xac?tab=cho_gom"); c.bam("txt:⬆ Import BBBG", 1500); c.anh("tx-07", ["css:.ap-dlg .ap-hd", "css:.ap-dlg input[type=file]"]); c.esc(2)
    c.di("/tra-xac?tab=tat_ca"); c.anh("tx-08", ["css:.gd .tb-tren", "css:.gd-p .tbl thead"])
    return c.dong()


if __name__ == "__main__":
    chon = sys.argv[1:] or ["ktv", "admin", "xac"]
    loi = {}
    with sync_playwright() as p:
        for b in chon:
            loi[b] = {"ktv": bo_ktv, "admin": bo_admin, "xac": bo_xac}[b](p)
    print(json.dumps(loi, ensure_ascii=False, indent=1))
