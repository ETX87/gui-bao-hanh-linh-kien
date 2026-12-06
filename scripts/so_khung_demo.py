"""v1.210 (dot D - danh gia giao dien V20): so KHUNG giao dien app Bao hanh 3T voi demo goc cua skill (mau-full-eo-mua-hang.html).

Demo la app khac (EO Mua hang: du lieu khac, mau thuong hieu VANG) nen KHONG so diem anh ca trang. Cach so:
  1. Do kich thuoc + style tinh cua tung thanh phan khung co o CA HAI ben (cot 1, cot 2, thanh tren, o tim, BO LOC, thanh viec day, the, bang...)
     o 1440 / 1280 / 390px -> bang lech (bo qua thuoc tinh mau thuong hieu: vang <-> xanh la la co y).
  2. Anh ghep demo | app cung kho de nhin bang mat.
Chay (can dev server local: npm run dev:worker + dev:frontend, D1 local co LOCAL_DEV_BYPASS_AUTH):
  python scripts/so_khung_demo.py
Ket qua: du an sua chua bao hanh/So-sanh-demo/ (bao-cao.md + anh *.png)."""
import json, pathlib, sys
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

GOC = pathlib.Path(__file__).resolve().parent.parent
DEMO = pathlib.Path.home() / ".claude/skills/giao-dien-apple/references/mau-full-eo-mua-hang.html"
APP = "http://localhost:5175"
RA = GOC / "du an sua chua bao hanh" / "So-sanh-demo"
RA.mkdir(parents=True, exist_ok=True)

# man demo -> man app tuong ung (danh sach co bang + thanh viec)
CAP = [("lk-ton", "/don?tab=hoan_tat", "Danh sách + bảng + thanh việc"), ("po-ton", "/don?tab=tat_ca", "Danh sách tra cứu (không thanh việc)")]
KHO = [(1440, 900), (1280, 800), (390, 844)]
# selector co o ca hai ben; thuoc tinh mau thuong hieu (background cot 1, nut chinh...) bo qua khi so
SEL = {
    "Cột 1 (.nav)": (".gd .nav", "width,padding-top,gap"),
    "Logo": (".gd .nav .logo", "width,height,border-radius,margin-bottom"),
    "Mục cột 1": (".gd .nav > a", "width,padding-top,padding-bottom,border-radius,font-size,font-weight"),
    "Cột 2 (.side)": (".gd .side", "width,padding-top,padding-left,background-color"),
    "Tiêu đề cột 2": (".gd .shd b", "font-size,font-weight,letter-spacing"),
    "Nhãn nhóm cột 2": (".gd .side .grp", "font-size,font-weight,letter-spacing,text-transform,color"),
    "Mục cột 2": (".gd .side .it", "height,padding-top,padding-left,border-radius,font-size"),
    "Thanh trên (.top)": (".gd .top", "height,padding-top,padding-left,background-color,border-bottom-width"),
    "Tiêu đề thanh trên": (".gd .top .ttl", "font-size,font-weight,letter-spacing,color"),
    "Ô tìm": (".gd .srch input", "width,height,border-radius,font-size,background-color"),
    "Nút ≡ BỘ LỌC": (".gd .fbtn", "height,padding-left,border-radius,font-size,font-weight,letter-spacing"),
    "Vùng nội dung (.scroll)": (".gd .scroll", "padding-top,padding-left,padding-bottom"),
    "Khung bảng (.tw)": (".gd-p .tw", "border-radius,box-shadow"),
    "Tiêu đề cột bảng": (".gd-p .tbl th", "font-size,font-weight,letter-spacing,text-transform,padding-top,padding-left,color"),
    "Ô bảng": (".gd-p .tbl td", "font-size,padding-top,padding-left,border-bottom-width"),
    "Thanh việc (.dock)": (".gd .dock", "height,padding-top,padding-left,background-color,position,bottom"),
    "Viên bước (.stepp)": (".gd .dock .stepp", "font-size,font-weight,padding-left,border-radius"),
    "Nút chính thanh việc": (".gd .dock .btn.pri", "height,padding-left,border-radius,font-size,font-weight"),
    "Thanh ứng dụng (ĐT)": (".gd .mbar", "height,padding-left"),
    "Thẻ ĐT (.mcard)": (".gd-p .mcard", "border-radius,padding-top,padding-left,box-shadow"),
}
MAU_THUONG_HIEU = {"background-color"}  # chi so khi khong phai vung mang mau thuong hieu
JS = r"""(sel) => Object.fromEntries(Object.entries(sel).map(([ten,[s0,tt]]) => { const tim=(s)=>[...document.querySelectorAll(s)].find(x=>{const r=x.getBoundingClientRect();return r.width>0&&r.height>0});
  // demo goc dung class khong tien to (.nav, .top...) - kit them tien to .gd / .gd-p khi chep sang app
  const e=tim(s0)||tim(s0.replace(/\.gd-p |\.gd /g,'')); const s=s0;
  if(!e) return [ten,null]; const c=getComputedStyle(e), r=e.getBoundingClientRect();
  const o={}; for(const k of tt.split(',')){ o[k] = k==='width'?Math.round(r.width)+'px':k==='height'?Math.round(r.height)+'px':c.getPropertyValue(k) }; return [ten,o]; }))"""


def mo_demo(b, w, h, man):
    pg = b.new_page(viewport={"width": w, "height": h})
    pg.goto(DEMO.as_uri() + "#" + man)
    pg.wait_for_timeout(1200)
    # demo tu mo popup "Ban co loi can giai trinh" khi vao -> dong de anh ghep sach
    for nut in ["text=Để sau", ".xb"]:
        try:
            if pg.locator(nut).first.is_visible():
                pg.locator(nut).first.click(); pg.wait_for_timeout(400)
        except Exception:
            pass
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    return pg


def mo_app(ctx, w, h, duong):
    pg = ctx.new_page()
    pg.set_viewport_size({"width": w, "height": h})
    pg.goto(APP + "/#" + duong)
    pg.wait_for_timeout(3500)
    for _ in range(3):
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(250)
    return pg


def ghep(a_path, b_path, ra, nhan):
    a, b = Image.open(a_path).convert("RGB"), Image.open(b_path).convert("RGB")
    h = max(a.height, b.height)
    out = Image.new("RGB", (a.width + b.width + 24, h + 40), (245, 245, 247))
    out.paste(a, (0, 40)); out.paste(b, (a.width + 24, 40))
    d = ImageDraw.Draw(out)
    d.text((10, 12), f"DEMO skill (EO Mua hang) — {nhan}", fill=(29, 29, 31))
    d.text((a.width + 34, 12), "APP Bao hanh 3T (v1.210)", fill=(21, 128, 63))
    out.save(ra)


def chuan_hoa(v):
    return (v or "").replace(" ", "")


def main():
    dong = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context()
        lg = ctx.new_page(); lg.goto(APP + "/api/auth/dev-login"); lg.wait_for_timeout(1500); lg.close()
        for man, duong, mo_ta in CAP:
            for w, h in KHO:
                pd = mo_demo(b, w, h, man); pa = mo_app(ctx, w, h, duong)
                dd, da = pd.evaluate(JS, SEL), pa.evaluate(JS, SEL)
                fd, fa = RA / f"demo_{man}_{w}.png", RA / f"app_{man}_{w}.png"
                pd.screenshot(path=str(fd)); pa.screenshot(path=str(fa))
                ghep(fd, fa, RA / f"so-sanh_{man}_{w}.png", f"{mo_ta} · {w}px")
                fd.unlink(); fa.unlink()
                for ten, (s, tt) in SEL.items():
                    a, c = dd.get(ten), da.get(ten)
                    if a is None and c is None:
                        continue
                    if a is None or c is None:
                        dong.append((f"{man} {w}", ten, "—", "(không có ở demo)" if a is None else "(không có ở app)", "thiếu"))
                        continue
                    for k in tt.split(","):
                        va, vc = a.get(k, ""), c.get(k, "")
                        if chuan_hoa(va) == chuan_hoa(vc):
                            continue
                        loai = "màu thương hiệu (cố ý)" if k in MAU_THUONG_HIEU and ten.startswith(("Cột 1", "Nút")) else "lệch"
                        dong.append((f"{man} {w}", ten, k, f"{va} → {vc}", loai))
                pd.close(); pa.close()
        b.close()
    lech = [d for d in dong if d[4] == "lệch"]
    md = ["# So khung giao diện app với demo skill — " + str(len(lech)) + " chỗ lệch", "",
          "Demo = `giao-dien-apple/references/mau-full-eo-mua-hang.html`: `#lk-ton` ↔ app `#/don?tab=hoan_tat` (bảng + thanh việc), `#po-ton` ↔ `#/don?tab=tat_ca`. Ảnh ghép: `so-sanh_<màn>_<rộng>.png`.", "",
          "| Màn · rộng | Thành phần | Thuộc tính | Demo → App | Loại |", "|---|---|---|---|---|"]
    md += [f"| {w} | {t} | {k} | {v} | {l} |" for w, t, k, v, l in dong]
    (RA / "bao-cao.md").write_text("\n".join(md) + "\n", encoding="utf8")
    print(json.dumps({"lech": len(lech), "tong_dong": len(dong)}, ensure_ascii=False))
    for d in dong:
        print(" | ".join(map(str, d)))


if __name__ == "__main__":
    sys.exit(main())
