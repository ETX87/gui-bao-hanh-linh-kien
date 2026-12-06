// Doi mau thuong hieu VANG (demo EO Mua hang) -> XANH LA (icon app Bao hanh 3T) trong frontend/src/gd/demo.css.
// Chay lai moi khi chep demo.css moi tu skill khung-giao-dien-3t: node scripts/doi_mau_demo_css.mjs
import { readFileSync, writeFileSync } from "node:fs";
const f = new URL("../frontend/src/gd/demo.css", import.meta.url);
let s = readFileSync(f, "utf8");
const R = [
  ["--brand:#F5B400;--brand-h:#E5A500;--brand-dk:#8A5A00;--brand-soft:#FFF3C4;--brand-ink:#1F2430;--brand-ring:rgba(245,180,0,.45);",
    "--brand:#15803F;--brand-h:#116A34;--brand-dk:#116A34;--brand-soft:#E3F5EA;--brand-ink:#FFFFFF;--brand-ring:rgba(21,128,63,.32);"],
  ["linear-gradient(180deg,#FFD43B 0%,#FBC72A 55%,#F5B400 100%);border-right:1px solid rgba(120,100,20,.18)",
    "linear-gradient(180deg,#21B16D 0%,#17934F 55%,#13703A 100%);border-right:1px solid rgba(0,60,20,.25)"],
  ["box-shadow:0 3px 10px rgba(120,90,0,.28)", "box-shadow:0 3px 10px rgba(0,60,20,.35)"],
  ["border-radius:12px;color:#1F2430;text-decoration:none;font-size:10.5px", "border-radius:12px;color:#fff;text-decoration:none;font-size:10.5px"],
  [".gd .nav a svg{width:20px;height:20px;stroke:#1F2430", ".gd .nav a svg{width:20px;height:20px;stroke:#fff"],
  [".gd .nav a:hover{background:rgba(255,255,255,.35)}", ".gd .nav a:hover{background:rgba(255,255,255,.16)}"],
  [".gd .nav a.on{background:#fff;color:#1F2430;font-weight:700;box-shadow:0 1px 4px rgba(60,50,0,.16)}",
    ".gd .nav a.on{background:#fff;color:#116A34;font-weight:700;box-shadow:0 1px 4px rgba(0,40,10,.2)}"],
  ["box-shadow:0 0 0 2px #FBC72A}", "box-shadow:0 0 0 2px #17934F}"],
  ["background:linear-gradient(160deg,#ffd75e,#f5b800);color:#6b4b00", "background:linear-gradient(160deg,#ffffff,#d7f5e3);color:#116A34"],
  ["stroke:#86732A;", "stroke:var(--brand);"],
  [".gd .side .it.on{background:var(--brand-soft);color:#1F2430;font-weight:650}", ".gd .side .it.on{background:var(--brand-soft);color:var(--brand-dk);font-weight:650}"],
  [".gd .side .it.on svg{stroke:#1F2430}", ".gd .side .it.on svg{stroke:var(--brand-dk)}"],
  ["{background:#fff;color:#1F2430;border-radius:99px;padding:0 8px;font-weight:650;box-shadow:0 0 0 1px var(--brand-ring)}",
    "{background:#fff;color:var(--brand-dk);border-radius:99px;padding:0 8px;font-weight:650;box-shadow:0 0 0 1px var(--brand-ring)}"],
  [".gd .tabs button.on{color:var(--brand-ink);font-weight:700}", ".gd .tabs button.on{color:var(--brand-dk);font-weight:700}"],
  ["0 3px 10px rgba(214,150,0,.38)", "0 3px 10px rgba(21,128,63,.28)"],
  [".gd-p .tbl tbody tr.sel td{background:#FFF8DC}", ".gd-p .tbl tbody tr.sel td{background:#EAF7EF}"],
  [".gd .stepp.blue{background:var(--ink);color:#FFD43B}", ".gd .stepp.blue{background:var(--brand);color:#fff}"],
  [".gd .mgrid .ic{width:54px;height:54px;border-radius:15px;display:grid;place-items:center;background:linear-gradient(160deg,#FFF3B8,#FFE27A)}",
    ".gd .mgrid .ic{width:54px;height:54px;border-radius:15px;display:grid;place-items:center;background:linear-gradient(160deg,#E9F8EF,#C9EDD8)}"],
  [".gd .mgrid a.on .ic{background:linear-gradient(160deg,#FFD43B,#F5B400);box-shadow:0 3px 8px rgba(200,160,0,.35)}",
    ".gd .mgrid a.on .ic{background:linear-gradient(160deg,#21B16D,#15803F);box-shadow:0 3px 8px rgba(21,128,63,.35)}"],
  ["background:linear-gradient(90deg,#FFD43B,#F5B400);color:#1F2430}", "background:linear-gradient(90deg,#21B16D,#15803F);color:#fff}"],
  ["box-shadow:0 1px 4px rgba(120,90,0,.25)}", "box-shadow:0 1px 4px rgba(0,40,10,.3)}"],
  ["background:rgba(255,255,255,.55);display:grid;place-items:center;color:#1F2430;flex:none}", "background:rgba(255,255,255,.2);display:grid;place-items:center;color:#fff;flex:none}"],
  ["box-shadow:0 0 0 2px #FBC72A;color:#fff}", "box-shadow:0 0 0 2px #17934F;color:#fff}"],
  [".gd .side .it.on{background:var(--brand);color:#1F2430}", ".gd .side .it.on{background:var(--brand);color:#fff}"],
  ["{background:rgba(255,255,255,.7);color:#1F2430;box-shadow:none}", "{background:rgba(255,255,255,.25);color:#fff;box-shadow:none}"],
  // v1.208 (V1): demo dat font / mau cho moi nut / o nhap voi do uu tien (0,1,1) -> de len class Tailwind cua app (chu trang tren nut xanh thanh den,
  // co chu nut sai). Doi sang :where() (do uu tien 0) - markup demo khong doi, class Tailwind thang lai.
  [".gd button{font:inherit;cursor:pointer;color:inherit}", ":where(.gd) button{font:inherit;cursor:pointer;color:inherit}"],
  [".gd input,.gd select,.gd textarea{font:inherit}", ":where(.gd) :is(input,select,textarea){font:inherit}"],
];
let thieu = [];
for (const [a, b] of R) {
  if (!s.includes(a)) thieu.push(a.slice(0, 70));
  s = s.split(a).join(b);
}
s = s.replace("/* TU SINH", "/* DA DOI MAU VANG -> XANH LA bang scripts/doi_mau_demo_css.mjs (app Bao hanh 3T). TU SINH");
writeFileSync(f, s);
const conVang = (s.match(/#F5B400|#FFD43B|#FBC72A|#1F2430|#FFF8DC|#8A5A00/gi) || []);
console.log("Thieu:", thieu.length ? thieu : "khong", "| con mau vang:", conVang);
