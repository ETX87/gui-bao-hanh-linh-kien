"""v1.207 - Doi cac mau Tailwind kieu cu con sot trong man hinh sang kieu Apple (skill giao-dien-apple). Chi doi CHU class, khong doi logic.
Chay: python scripts/chuyen_mau_apple.py  (in so cho da doi theo tung mau)."""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent / "frontend" / "src"
FILES = [p for d in ("screens", "ui", "layout", "components") for p in (ROOT / d).rglob("*.tsx")]

# 1) tieu de the: 15px/14px dam -> 15.5px nua dam, khoang chu am (Apple: tieu de the 15.5 650 -.015em)
TIEU_DE = [
    ("text-[15px] lg:text-sm font-bold text-[var(--ink)]", "text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--ink)]"),
    ("text-[15px] font-bold text-[var(--ink)] lg:text-sm", "text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--ink)]"),
    ("text-base md:text-[15px] font-bold text-[var(--ink)]", "text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--ink)]"),
]
# 2) link: bo gach chan mac dinh (Apple: chu xanh 600, khong gach chan) - chi trong chuoi class co text-[var(--link)]
RE_CLASS = re.compile(r'className=(?:"([^"]*)"|\{`([^`]*)`\})')
BO_GACH = re.compile(r'(?<![\w:-])(?:hover:)?underline(?:-offset-\d+)?(?![\w-])')

dem = {"tieu_de": 0, "gach_chan": 0}
for f in FILES:
    s = f.read_text(encoding="utf8")
    o = s
    for a, b in TIEU_DE:
        n = s.count(a)
        if n:
            dem["tieu_de"] += n
            s = s.replace(a, b)

    def sua(m):
        cls = m.group(1) if m.group(1) is not None else m.group(2)
        if "text-[var(--link)]" not in cls or "underline" not in cls:
            return m.group(0)
        moi = BO_GACH.sub("", cls)
        moi = re.sub(r"[ ]{2,}", " ", moi).strip()
        if "font-" not in moi:
            moi += " font-semibold"
        dem["gach_chan"] += 1
        return f'className="{moi}"' if m.group(1) is not None else "className={`" + moi + "`}"

    s = RE_CLASS.sub(sua, s)
    if s != o:
        f.write_text(s, encoding="utf8")
print(dem)
