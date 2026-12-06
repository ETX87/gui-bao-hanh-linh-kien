"""v1.208 (V3 - danh gia giao dien 06/12/2026): nut thao tac TREN DONG / TREN MUC (Btn size="sm" variant primary|success) -> variant "tint"
(nen xanh nhat, chu xanh dam). Skill giao-dien-apple: "chi 1 nut chinh xanh moi vung" - khoi xanh dac chi con o thanh viec day + chan popup.
Chay: python scripts/nut_dong_tint.py"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent / "frontend" / "src" / "screens"
# Btn co size="sm" (o bat ky vi tri trong the) va variant primary/success
RE_BTN = re.compile(r"<Btn\b[^>]*?>", re.S)
dem = 0
for f in ROOT.rglob("*.tsx"):
    s = f.read_text(encoding="utf8")
    o = s

    def sua(m):
        global dem
        t = m.group(0)
        if 'size="sm"' in t and re.search(r'variant="(primary|success)"', t):
            dem += 1
            return re.sub(r'variant="(primary|success)"', 'variant="tint"', t)
        return t

    s = RE_BTN.sub(sua, s)
    # nut tren dong cua bang Admin BH (khong co size="sm") - Phan loai / Xac nhan SL
    if f.name == "AdminUnifiedTable.tsx":
        n = s.count('<Btn variant="primary" onClick={() => onOpen')
        s = s.replace('<Btn variant="primary" onClick={() => onOpen', '<Btn variant="tint" onClick={() => onOpen')
        dem += n
    # the viec KTV (dien thoai): nut CTA tung the -> tint (nut chinh "📦 Gui hang" nam o thanh viec day)
    if f.name == "KtvHome.tsx":
        n = s.count('<Btn variant="primary" size="touch" className="mt-2 w-full"')
        s = s.replace('<Btn variant="primary" size="touch" className="mt-2 w-full"', '<Btn variant="tint" size="touch" className="mt-2 w-full"')
        dem += n
    if s != o:
        f.write_text(s, encoding="utf8")
print("doi:", dem)
