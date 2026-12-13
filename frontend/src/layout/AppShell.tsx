import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRoute } from "../router/Router";
import { normalizeVi } from "../lib/normalizeVi";
import { useBuoc } from "../lib/buoc";
import { useWorkload } from "../hooks/useWorkload";
import { useUserNames } from "../hooks/useUserNames";
import { useToast } from "../ui/Toast";
import { APP_VERSION } from "../lib/version";
import type { AppUser } from "../lib/types";
import { routesForUser, countOf, totalOf, countBreakdown, isPureKtv, nhomMenu, type RouteItem } from "./routes";
import { BuocNav } from "./BuocNav";
import { HO_TRO, KtvMenu, showKtvMenu } from "./KtvMenu";
import { TestModeBanner, TestModeModal, useTestMode } from "./TestMode";
import { useThongBaoBell } from "./ThongBaoBell";
import { InstallAppButton } from "./InstallAppButton";
import { BatLaiThongBao } from "../components/BatLaiThongBao";
import { KhungCtx, TamTruot, baoTbDoi, useCot2, useNhanh, useOTimTren, type CauHinhTren } from "../gd/ThanhTren";
import { DsTimNhanh } from "./TimNhanh";

/**
 * v1.206 KHUNG 3 COT (giao dien Apple - skill giao-dien-apple + khung-giao-dien-3t, markup + CSS gd/demo.css doi mau xanh la thuong hieu):
 *  div.gd#gd-goc > div.app > .mbar (dien thoai) + nav.nav (cot 1: icon + nhan ngan, mau xanh la icon app) + aside.side (cot 2: tab cua man dang mo,
 *  KTV gui don, Buoc dang dung) + main.main > header.top (tieu de, o cong cu bang chinh #tb-tren, ↻, o tim nhanh, ≡ BO LOC) + div.scroll
 *  Dien thoai (< 980px): .mbar xanh la + luoi icon kieu iOS (⊞), cot 2 thanh hang vien thuoc, thanh tren dinh, tam truot tu duoi len.
 * Giu nguyen moi chuc nang cua Shell / Sidebar / TopBar / BottomNav cu: menu theo quyen + so viec + giai thich so (tooltip), menu KTV (?ktv=),
 * Buoc dang dung, chuong thong bao, cai app, Che do test (Admin he thong) + banner, dang xuat, phien ban.
 */

const ROLE_LABELS: Array<{ flag: keyof AppUser; label: string }> = [
  { flag: "la_ktv_dvbh", label: "KTV / CTV / Trạm" },
  { flag: "la_ve_tinh", label: "Vệ tinh" },
  { flag: "la_kho", label: "Kho" },
  { flag: "la_admin_bh", label: "Admin bảo hành" },
  { flag: "la_nv_sua_chua", label: "NV sửa chữa" },
  { flag: "la_ql_nv", label: "QL NV sửa chữa" },
  { flag: "la_ke_toan", label: "Kế toán" },
  { flag: "la_giam_sat", label: "Giám sát" },
  { flag: "la_view", label: "View" },
  { flag: "la_tra_xac", label: "Trả xác" },
  { flag: "la_qtri", label: "Admin hệ thống" },
];

async function logout() {
  await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
  location.reload();
}

const chuDau = (n: string) => n.split(" ").filter(Boolean).slice(-2).map((x) => x[0]).join("").toUpperCase() || "?";
const so = (v: number) => (v > 999 ? "999+" : String(v));

export function AppShell({ user, children }: { user: AppUser; children: ReactNode }) {
  useBuoc();
  const { path, query, nav } = useRoute();
  const qs = query.toString();
  const { counts, refresh } = useWorkload();
  const toastApp = useToast();
  const { nameOf } = useUserNames();
  const test = useTestMode();
  const items = routesForUser(user);
  const grandTotal = totalOf(items, counts);
  const pure = isPureKtv(user);

  const [tren, setTren] = useState<CauHinhTren | null>(null);
  const coTabTren = !!tren?.tabs;
  useEffect(() => { baoTbDoi(); }, [coTabTren]);
  const [soDock, setSoDock] = useState(0);
  const datDock = useCallback((d: number) => setSoDock((x) => x + d), []);
  const toast = useCallback((s: string) => toastApp(s), [toastApp]);
  const [tam, setTam] = useState<null | "taikhoan" | "luoi" | "test">(null);
  const [timMo, setTimMo] = useState(false);
  const [qTim, setQTim] = useState("");
  const [tnMo, setTnMo] = useState(false);
  const [c2An, setC2An] = useState<boolean>(() => localStorage.getItem("c2-an") === "1");
  const [taiLuc, setTaiLuc] = useState(() => new Date());
  const oTim = useOTimTren();
  const tb = useThongBaoBell();
  const cot2 = useCot2();
  const nhanh = useNhanh();

  useEffect(() => {
    setTam(null);
    setTimMo(false);
    setTnMo(false);
  }, [path, qs]);
  // Tam "Chuyen muc" (luoi icon) chi co tren dien thoai - sang co may tinh thi dong (khong de lai lop phu).
  useEffect(() => {
    const mq = window.matchMedia("(min-width:980px)");
    const h = () => mq.matches && setTam((t) => (t === "luoi" ? null : t));
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  }, []);

  const tenHt = nameOf(user.email);
  const ten = tenHt && tenHt !== user.email ? tenHt : user.ten || user.email;
  const roles = ROLE_LABELS.filter((r) => user[r.flag]).map((r) => r.label);

  const dang = items.find((it) => it.hash === path) ?? items.find((it) => it.hash !== "/home" && path.startsWith(it.hash + "/"));
  const tieuDe = tren?.tieuDe ?? dang?.label ?? "Bảo hành đổi trả 3T";
  // v1.208 (V13): dien thoai - tieu de the DAU TIEN cua trang trung ten man (thanh ung dung + thanh dinh da hien ten) -> danh dau .td-trung (CSS an < 980px).
  // So sanh khong dau, bo emoji / so dem trong ngoac. Chi danh dau, khong doi noi dung.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const chuan = (x: string) => normalizeVi(x.replace(/\([^)]*\)/g, "").replace(/[^\p{L}\p{N} ]/gu, " ")).replace(/\s+/g, " ").trim();
      const td = chuan(tieuDe);
      const h = document.querySelector(".gd .scroll h3");
      if (h && td && chuan(h.textContent || "").startsWith(td)) h.classList.add("td-trung");
    }, 900);
    return () => window.clearTimeout(t);
  }, [path, qs, tieuDe]);
  const demMuc = (it: RouteItem) => (it.hash === "/home" ? grandTotal : countOf(it, counts));
  const tipMuc = (it: RouteItem) => {
    const n = demMuc(it);
    const ct = it.hash === "/home" ? "" : countBreakdown(it, counts);
    return `${it.label}${it.desc ? " — " + it.desc : ""}${n > 0 ? `\n${ct || n + " việc cần làm"}` : ""}`;
  };
  const di = (it: RouteItem) => {
    if (it.href) window.location.href = it.href;
    else nav(it.hash);
  };

  // v1.209 (danh gia giao dien V5/V6 - nguoi dung chon "Gom 7 nhóm"): cot 1 = 7 NHOM (so viec = tong hang doi cac muc con, khong cong trung;
  // Trang chu = tong moi viec); cot 2 = muc con cua nhom dang mo (Trang chu: danh sach "Viec can lam" co so) roi toi tab giai doan / KTV / Buoc.
  const nhoms = nhomMenu(items);
  const nhomDang = nhoms.find((g) => g.items.some((it) => it.hash === dang?.hash)) ?? nhoms[0];
  const demNhom = (g: (typeof nhoms)[number]) => (g.k === "home" ? grandTotal : totalOf(g.items, counts));
  const moNhom = (g: (typeof nhoms)[number]) => {
    if (g.items.some((it) => it.hash === dang?.hash)) return;
    di(g.items.find((it) => demMuc(it) > 0) ?? g.items[0]);
  };
  const viecCanLam = items.filter((it) => it.hash !== "/home" && countOf(it, counts) > 0);
  const mucCot2 = nhomDang?.k === "home" ? viecCanLam : nhomDang && nhomDang.items.length > 1 ? nhomDang.items : [];
  const coKtv = showKtvMenu(user) && HO_TRO.includes(path);
  const coBuoc = !pure;
  const coC2 = !!cot2 || coKtv || coBuoc || mucCot2.length > 0;
  const c2Tat = !coC2 || c2An;
  const doiC2 = () =>
    setC2An((v) => {
      localStorage.setItem("c2-an", v ? "0" : "1");
      return !v;
    });

  const taiLai = () => {
    refresh();
    window.dispatchEvent(new Event("gd-tai-lai"));
    setTaiLuc(new Date());
  };
  const qNgoai = oTim ? oTim.q : qTim;
  // v1.230 (loi "quang hungùg" khi go tieng Viet): o tim giu CHU DANG GO tai cho. Truoc day value = q cua bang chinh, ve cham 1 nhip sau moi phim
  // (setQ -> bang ve lai -> effect bao lai thanh tren) nen React ghi de o bang chu cu giua luc bo go Telex / VNI dang thay dau -> nat chu.
  // Chi nhan gia tri tu ngoai (Xoá lọc, doi man, xoa ô tìm tu chip...) khi khong dang go trong o (hoac gia tri rong).
  const oTimEl = useRef<HTMLInputElement>(null);
  const [qHien, setQHien] = useState(qNgoai);
  useEffect(() => {
    if (qNgoai === qHien) return;
    if (qNgoai === "" || document.activeElement !== oTimEl.current) setQHien(qNgoai);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qNgoai]);
  const datQ = (v: string) => {
    setQHien(v);
    setQTim(v);
    oTim?.setQ(v);
    setTnMo(true);
  };
  const boLoc = oTim?.boLoc ?? tren?.boLoc;
  const ctx = useMemo(() => ({ datTren: setTren, q: qHien, datQ, datDock, toast }), [qHien, datDock, toast]); // eslint-disable-line react-hooks/exhaustive-deps

  const mucNav = (it: RouteItem) => {
    const n = demMuc(it);
    return (
      <a key={it.hash} role="button" href={it.href} className={dang?.hash === it.hash ? "on" : ""} title={tipMuc(it)} onClick={(e) => { if (!it.href) { e.preventDefault(); di(it); } }}>
        <span className="em" aria-hidden>{it.icon}</span>
        <span className="nl">{it.short || it.label}</span>
        {n > 0 && <span className="bd">{so(n)}</span>}
      </a>
    );
  };

  return (
    <KhungCtx.Provider value={ctx}>
      <div className="gd" id="gd-goc">
        <div className={`app${c2Tat ? " c2off" : ""}${coC2 || pure ? "" : " c2none"}`}>
          {/* ---------- dien thoai: thanh ung dung xanh la ---------- */}
          <div className="mbar">
            <img className="logo" src="/icon-192.png" alt="Bảo hành đổi trả 3T" onClick={() => nav("/home")} />
            <b>{dang?.label ?? "Bảo hành 3T"}</b>
            <button className="ib" aria-label="Thông báo" onClick={tb.mo}>
              <span className="em-ib">🔔</span>
              {tb.chuaDoc > 0 && <span className="bd">{tb.chuaDoc > 99 ? "99+" : tb.chuaDoc}</span>}
            </button>
            <button className="ib" aria-label="Chuyển mục" onClick={() => setTam("luoi")}>
              <svg viewBox="0 0 24 24">
                <rect x="4" y="4" width="6" height="6" rx="1.5" />
                <rect x="14" y="4" width="6" height="6" rx="1.5" />
                <rect x="4" y="14" width="6" height="6" rx="1.5" />
                <rect x="14" y="14" width="6" height="6" rx="1.5" />
              </svg>
              {grandTotal > 0 && <span className="bd">{grandTotal > 99 ? "99+" : grandTotal}</span>}
            </button>
            <span className="av" role="button" onClick={() => setTam("taikhoan")}>
              {chuDau(ten)}
            </span>
          </div>

          {/* ---------- cot 1: thanh icon xanh la ---------- */}
          <nav className="nav" aria-label="Menu chính">
            <img className="logo" src="/icon-192.png" alt="Bảo hành đổi trả 3T" title={`Bảo hành đổi trả 3T · v${APP_VERSION}`} onClick={() => nav("/home")} />
            {nhoms.map((g) => {
              const n = demNhom(g);
              const laHome = g.k === "home" && g.items.length === 1;
              const icon = laHome ? g.items[0].icon : g.icon;
              const nhan = laHome ? g.items[0].short || g.items[0].label : g.items.length === 1 ? g.items[0].short || g.items[0].label : g.short;
              const tip = g.items.length === 1 ? tipMuc(g.items[0]) : `${g.label}\n${g.items.map((it) => `• ${it.label}${demMuc(it) ? ` (${demMuc(it)})` : ""}`).join("\n")}`;
              return (
                <a key={g.k} role="button" className={nhomDang?.k === g.k ? "on" : ""} title={tip} onClick={() => moNhom(g)}>
                  <span className="em" aria-hidden>{icon}</span>
                  <span className="nl">{nhan}</span>
                  {n > 0 && <span className="bd">{so(n)}</span>}
                </a>
              );
            })}
            <div className="sp" />
            <a role="button" title={tb.chuaDoc ? `${tb.chuaDoc} bản tổng hợp chưa đọc` : "Thông báo tổng hợp"} onClick={tb.mo}>
              <span className="em" aria-hidden>🔔</span>
              <span className="nl">Thông báo</span>
              {tb.chuaDoc > 0 && <span className="bd">{so(tb.chuaDoc)}</span>}
            </a>
            <a role="button" title={`${ten} · ${user.email}`} onClick={() => setTam("taikhoan")}>
              <span className="av">{chuDau(ten)}</span>
              <span className="nl">{ten.split(" ").slice(-1)[0]}</span>
            </a>
            <span className="ver" title={`Phiên bản hệ thống ${APP_VERSION}`}>v{APP_VERSION}</span>
          </nav>

          {/* ---------- cot 2: menu phu ---------- */}
          <aside className="side gd-p" aria-label={`Menu ${dang?.label ?? ""}`}>
            <div className="shd">
              <b title={dang?.desc}>{nhomDang && nhomDang.items.length > 1 ? nhomDang.label : dang?.label ?? "Menu"}</b>
              <button className="icb c2t" onClick={doiC2} title="Thu gọn cột (rộng chỗ cho bảng)">
                «
              </button>
            </div>
            {pure && (
              <div className="c2-ktv">
                {items.map((it) => {
                  const n = demMuc(it);
                  return (
                    <button key={it.hash} type="button" className={`it${dang?.hash === it.hash ? " on" : ""}`} onClick={() => di(it)} title={tipMuc(it)}>
                      <span className="l">{it.icon} {it.short || it.label}</span>
                      {n > 0 && <span className="n red">{n}</span>}
                    </button>
                  );
                })}
              </div>
            )}
            {mucCot2.length > 0 && (
              <div className={`c2-nhom${pure ? " c2-nhom-ktv" : ""}`}>
                <div className="grp">{nhomDang?.k === "home" ? "Việc cần làm" : "Mục"}</div>
                {mucCot2.map((it) => {
                  const n = demMuc(it);
                  const moNhanh = dang?.hash === it.hash && !!nhanh;
                  return (
                    <Fragment key={it.hash}>
                      <button type="button" className={`it${dang?.hash === it.hash ? " on" : ""}${moNhanh ? " co-nhanh" : ""}`} onClick={() => di(it)} title={tipMuc(it)}>
                        <span className="c2-em" aria-hidden>{it.icon}</span>
                        <span className="l">{it.label}</span>
                        {n > 0 && <span className="n red">{so(n)}</span>}
                      </button>
                      {moNhanh && nhanh}
                    </Fragment>
                  );
                })}
              </div>
            )}
            {mucCot2.length === 0 && nhanh}
            {cot2}
            {coKtv && <KtvMenu user={user} />}
            {coBuoc && <BuocNav user={user} />}
          </aside>

          {/* ---------- cot 3 ---------- */}
          <main className={`main${soDock > 0 ? "" : " nodock"}`}>
            <TestModeBanner />
            <header className={`top gd-p${timMo ? " searching" : ""}`}>
              {c2Tat && coC2 && (
                <button className="icb c2t" onClick={doiC2} title="Mở cột menu">
                  »
                </button>
              )}
              {tren?.back && (
                <button className="icb" onClick={tren.back} aria-label="Quay lại">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
              )}
              <div className="ttl" title={`${tieuDe}${tren?.phu ? " · " + tren.phu : ""}`}>
                {tieuDe}
                {tren?.phu && <small>{tren.phu}</small>}
              </div>
              {tren?.truoc}
              {tren?.tabs && (
                <div className="tabs">
                  {tren.tabs.map((t) => (
                    <button key={t.k} className={tren.tab === t.k ? "on" : ""} onClick={() => tren.onTab?.(t.k)}>
                      {t.l}
                      {t.c !== "" && t.c != null && <span className={`c${t.red ? " red" : ""}`}>{t.c}</span>}
                    </button>
                  ))}
                </div>
              )}
              <div className="sp" />
              {tren?.sau && <div className="tren-sau">{tren.sau}</div>}
              {/* v1.219 ("xử lý các giao diện bị tràn chiếm diện tích... gộp hết chung về các dòng hiện có"): o cong cu bang chinh (#tb-tren) + cong cu bao cao
                  (#tb-tren2) LUON nam trong thanh tren, ke ca man co tab chu - bo 2 dai hang 2 (v1.210 / v1.213). O co lai + cuon ngang ben trong khi hep. */}
              <div className="tb-tren" id="tb-tren" />
              <div className="tb-tren" id="tb-tren2" />
              <button className="rl" onClick={taiLai} title={`Tải lại dữ liệu đang xem + số việc trên menu (lần tải: ${taiLuc.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })})`}>
                ↻ <span className="gio">{taiLuc.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}</span>
              </button>
              <label className="srch">
                <svg viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-4-4" />
                </svg>
                <input
                  ref={oTimEl}
                  type="search"
                  placeholder={oTim?.ph || "Tìm mã đơn / thùng / phiếu trả / case / serial…"}
                  value={qHien}
                  onChange={(e) => datQ(e.target.value)}
                  onFocus={() => setTnMo(true)}
                  onBlur={() => setTimeout(() => setTnMo(false), 150)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setTnMo(false);
                    if (e.key === "Enter") tren?.timEnter?.(qHien.trim());
                  }}
                />
                {tnMo && qHien.trim().length >= 2 && <DsTimNhanh q={qHien.trim()} user={user} locBang={!!oTim} onXong={() => setTnMo(false)} />}
              </label>
              <button className="sbtn" aria-label="Tìm" onClick={() => setTimMo((v) => !v)}>
                <svg viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-4-4" />
                </svg>
              </button>
              <button className="fbtn" aria-label="Bộ lọc" onClick={() => (boLoc ? boLoc() : toast("Màn này lọc ngay trên tiêu đề cột của bảng"))}>
                ≡<span>BỘ LỌC</span>
              </button>
            </header>
            <div className="scroll gd-p">{children}</div>
          </main>
        </div>

        {/* ---------- tam: chuyen muc (dien thoai), tai khoan ---------- */}
        {tam === "luoi" && (
          <>
            <div className="scrim open" onClick={() => setTam(null)} />
            <div className="sheet open" role="dialog" aria-label="Chuyển mục">
              <div className="grab" />
              <h5>Chuyển mục</h5>
              <div className="mgrid">
                {items.map((it) => {
                  const n = demMuc(it);
                  return (
                    <a key={it.hash} role="button" href={it.href} className={dang?.hash === it.hash ? "on" : ""} onClick={(e) => { if (!it.href) { e.preventDefault(); di(it); setTam(null); } }}>
                      <span className="ic">{it.icon}</span>
                      {it.short || it.label}
                      {n > 0 && <span className="bd">{so(n)}</span>}
                    </a>
                  );
                })}
              </div>
            </div>
          </>
        )}
        {tam === "taikhoan" && (
          <TamTruot tieuDe="Tài khoản" onClose={() => setTam(null)} nutOk="Đăng xuất" okCls="warn" onOk={() => window.confirm("Đăng xuất khỏi ứng dụng?") && logout()}>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <span className="av" style={{ width: 46, height: 46, fontSize: 16 }}>
                {chuDau(ten)}
              </span>
              <div style={{ minWidth: 0 }}>
                <b style={{ fontSize: 16 }}>{ten}</b>
                <div className="muted">{roles.join(" · ") || "Chưa gán vai trò"}</div>
                <div className="muted" style={{ fontSize: 12.5 }}>
                  {user.email}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
              <button className="btn sm" onClick={() => { setTam(null); tb.mo(); }}>
                🔔 Thông báo{tb.chuaDoc ? ` (${tb.chuaDoc})` : ""}
              </button>
              <InstallAppButton nut={(mo) => <button className="btn sm" onClick={mo}>📲 Cài app vào màn hình chính</button>} />
              {test?.realIsAdmin && (
                <button className="btn sm" onClick={() => setTam("test")} title="Test theo vai trò hoặc xem như 1 người dùng thật">
                  🧪 Chế độ test
                </button>
              )}
            </div>
            <div className="muted" style={{ marginTop: 14, fontSize: 12.5 }}>
              Phiên bản v{APP_VERSION} — App Bảo hành đổi trả 3T
            </div>
          </TamTruot>
        )}
        {tam === "test" && <TestModeModal onClose={() => setTam(null)} />}
        {tb.panel}
        <BatLaiThongBao />
      </div>
    </KhungCtx.Provider>
  );
}
