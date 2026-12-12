/**
 * v0.177 THANH TREN + TAM TRUOT + THONG BAO NHANH dung chung cho khung moi (dot 1 "giong 100% demo").
 * Trang da chuyen goi useThanhTren({...}) de day tieu de / tab chu / o tim / bo loc len thanh tren cua khung (giong demo: tabs nam tren thanh tren).
 * Tim kiem: o tim tren thanh tren -> useTimKiem() tra chuoi dang go (BangDemo tu loc theo chuoi nay).
 */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export interface TabTren { k: string; l: ReactNode; c?: number | string | null; red?: boolean }
export interface CauHinhTren {
  tieuDe?: string; phu?: string;
  tabs?: TabTren[]; tab?: string; onTab?: (k: string) => void;
  /** nut quay lai (trang chi tiet) */
  back?: () => void;
  /** nut them giua tieu de va nut tai lai (vd ‹ › chuyen PO, ☰ Nhat ky) */
  truoc?: ReactNode;
  /** bam ≡ BO LOC -> mo tam truot bo loc cua trang; khong co = an nut */
  boLoc?: () => void;
  /** go o tim + Enter khi trang khong tu loc (mac dinh: tim PO o Don PO) */
  timEnter?: (q: string) => void;
  /** to dam muc menu nay (duong dan menu) thay cho duong dan that - trang thu / trang con khong co tren menu */
  dangO?: string;
  /** nut sau khoang trong (truoc ↻), vd "☰ Nhat ky" */
  sau?: ReactNode;
  /** trang chi tiet: man < 1600px tu thu cot 2 (demo autoC2) - roi trang thi tra lai nhu nguoi dung chon */
  thuC2?: boolean;
}

interface KhungCtx {
  datTren: (c: CauHinhTren | null) => void;
  q: string; datQ: (s: string) => void;
  datDock: (d: number) => void;
  toast: (s: string) => void;
}
export const KhungCtx = createContext<KhungCtx>({ datTren: () => {}, q: "", datQ: () => {}, datDock: () => {}, toast: () => {} });

/** trang dang ky thanh tren; deps = gia tri lam doi cau hinh (tab dang chon, so dem...) */
export function useThanhTren(cfg: CauHinhTren, deps: unknown[]) {
  const { datTren } = useContext(KhungCtx);
  const ref = useRef(cfg); ref.current = cfg;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { datTren({ ...ref.current }); }, deps);
  useEffect(() => () => datTren(null), [datTren]);
}
export const useTimKiem = () => useContext(KhungCtx).q;
export const useToast = () => useContext(KhungCtx).toast;

/** dem so ThanhViec dang hien -> .main.nodock khi khong co (scroll chua day 30px thay 110px nhu demo) */
export function useDangKyDock() {
  const { datDock } = useContext(KhungCtx);
  useEffect(() => { datDock(1); return () => datDock(-1); }, [datDock]);
}

/** goc portal = div.gd (de tam truot / popover ve ngoai .scroll ma van an CSS khung) */
export const gocGd = () => document.getElementById("gd-goc") ?? document.body;

/** TAM TRUOT (demo sheet(): phai tren may tinh, day tren dien thoai) - markup .rsheet + .scrim cua demo */
export function TamTruot({ tieuDe, onClose, children, chan, nutOk, onOk, okCls = "pri", huy = "Đóng", ft, rong, z }: {
  tieuDe: ReactNode; onClose: () => void; children: ReactNode;
  /** noi dung chan trai (truoc nut Dong) */ chan?: ReactNode;
  nutOk?: ReactNode; onOk?: () => void; okCls?: string; huy?: string;
  /** thay toan bo chan tam (nut tu dat) */ ft?: ReactNode;
  /** be ngang toi da (px) khi noi dung rong (mac dinh 560 nhu demo) */ rong?: number;
  /** lop (z-index) khi mo chong len tam khac */ z?: number;
}) {
  const [mo, setMo] = useState(false);
  useEffect(() => { const t = requestAnimationFrame(() => setMo(true)); return () => cancelAnimationFrame(t); }, []);
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return createPortal(<>
    <div className="scrim open" onClick={onClose} style={z ? { zIndex: z - 1 } : undefined} />
    <div className={`rsheet gd-p${mo ? " open" : ""}`} role="dialog" aria-label={typeof tieuDe === "string" ? tieuDe : undefined}
      style={{ ...(z ? { zIndex: z } : {}), ...(rong && rong > 560 ? { width: `min(${rong}px, calc(100vw - 24px))` } : {}) }}>
      <div className="hd" style={{ position: "relative" }}><b>{tieuDe}</b><button className="xb" onClick={onClose} aria-label="Đóng">×</button></div>
      <div className="bd">{children}</div>
      {ft !== undefined ? (ft ? <div className="ft">{ft}</div> : null) : <div className="ft">{chan}<button className="btn" onClick={onClose}>{huy}</button><span style={{ flex: 1 }} />
        {nutOk && <button className={`btn ${okCls}`} onClick={onOk}>{nutOk}</button>}</div>}
    </div>
  </>, gocGd());
}

/**
 * v0.195 (chu he thong 03/12 "cac cong cu tim kiem, filter dang hien o giua giao dien, day len header tren cung - cong cu tac dong / xac nhan o bottom,
 * cong cu tim kiem / loc o top banner"): O "tb-tren" tren thanh tren. Bang CHINH (bang dau tien dang ky) cua trang dua ten bang + so dong + ☆ Bo loc + Cot + Excel len do.
 * Chi may tinh (>= 980px); dien thoai giu tren bang.
 */
const tbChu: string[] = [];
const tbNghe = new Set<() => void>();
export function useMayTinh() {
  const mq = typeof window !== "undefined" ? window.matchMedia("(min-width:980px)") : null;
  const [ok, setOk] = useState(!!mq?.matches);
  useEffect(() => { if (!mq) return; const h = () => setOk(mq.matches); mq.addEventListener("change", h); return () => mq.removeEventListener("change", h); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return ok;
}
/** v1.213: o #tb-tren doi cho (thanh tren <-> dai thu 2 khi trang co tab chu) -> bao bang chinh ve lai de portal vao o moi */
export const baoTbDoi = () => tbNghe.forEach((g) => g());
export function useChiemTb(id: string, bat: boolean): HTMLElement | null {
  const [, ve] = useState(0);
  useEffect(() => {
    if (!bat) return;
    const ping = () => ve((x) => x + 1);
    tbChu.push(id); tbNghe.add(ping); tbNghe.forEach((g) => g());
    return () => { const i = tbChu.indexOf(id); if (i >= 0) tbChu.splice(i, 1); tbNghe.delete(ping); tbNghe.forEach((g) => g()); };
  }, [id, bat]);
  return bat && tbChu[0] === id ? document.getElementById("tb-tren") : null;
}


/**
 * App Bao hanh 3T (v1.206): O TIM thanh tren = o tim cua BANG CHINH trang dang mo (bang loc phia server qua useListFilters)
 * + tim nhanh toan he thong. Bang chinh (ExcelToolbar dau tien dang ky) giu o tim; trang khong co bang -> chi tim nhanh.
 * boLoc: nut ≡ BO LOC tren thanh tren mo bo loc nhanh cua bang chinh (neu co).
 */
export interface OTim { q: string; setQ: (s: string) => void; ph?: string; boLoc?: () => void }
const otChu: string[] = [];
const otCfg = new Map<string, OTim>();
const otNghe = new Set<() => void>();
const otPing = () => otNghe.forEach((g) => g());
export function useOTimBang(id: string, cfg: OTim | null) {
  const bat = !!cfg;
  // v1.208 (V2): nghe thay doi danh sach dang ky -> tu ve lai khi tro thanh / thoi la bang chinh (truoc: lan mo dau bang tinh "chua phai bang
  // chinh" truoc khi dang ky xong va khong duoc bao lai -> thanh loc nam giua trang).
  const [, ve] = useState(0);
  useEffect(() => {
    const g = () => ve((x) => x + 1);
    otNghe.add(g);
    return () => {
      otNghe.delete(g);
    };
  }, []);
  useEffect(() => {
    if (!bat) return;
    otChu.push(id); otPing();
    return () => { const i = otChu.indexOf(id); if (i >= 0) otChu.splice(i, 1); otCfg.delete(id); otPing(); };
  }, [id, bat]);
  useEffect(() => {
    if (!cfg) return;
    const cu = otCfg.get(id);
    if (cu && cu.q === cfg.q && cu.ph === cfg.ph && !!cu.boLoc === !!cfg.boLoc) { otCfg.set(id, cfg); return; }
    otCfg.set(id, cfg); otPing();
  });
  return bat && otChu[0] === id;
}
export function useOTimTren(): OTim | null {
  const [, ve] = useState(0);
  useEffect(() => { const g = () => ve((x) => x + 1); otNghe.add(g); return () => { otNghe.delete(g); }; }, []);
  return otChu.length ? otCfg.get(otChu[0]) ?? null : null;
}

/** Cot 2 (menu phu) - trang co tab (TabScreen) dua danh sach tab vao cot 2 cua khung. */
const c2Nghe = new Set<(n: ReactNode | null) => void>();
let c2Hien: ReactNode | null = null;
export function datCot2(n: ReactNode | null) { c2Hien = n; c2Nghe.forEach((g) => g(n)); }
export function useCot2(): ReactNode | null {
  const [n, setN] = useState<ReactNode | null>(c2Hien);
  useEffect(() => { c2Nghe.add(setN); setN(c2Hien); return () => { c2Nghe.delete(setN); }; }, []);
  return n;
}

/** v1.224 (12/12/2026 - "thêm danh sách nhánh"): muc NHANH ngay duoi muc dang mo cua cot 2 (vd "Đơn bảo hành" -> Đơn tôi đang xử lý,
 *  Mọi giai đoạn, Đơn xong...). TabScreen(tabNhanh) dat vao; AppShell ve thut le duoi muc dang chon. */
const nhNghe = new Set<(n: ReactNode | null) => void>();
let nhHien: ReactNode | null = null;
export function datNhanh(n: ReactNode | null) { nhHien = n; nhNghe.forEach((g) => g(n)); }
export function useNhanh(): ReactNode | null {
  const [n, setN] = useState<ReactNode | null>(nhHien);
  useEffect(() => { nhNghe.add(setN); setN(nhHien); return () => { nhNghe.delete(setN); }; }, []);
  return n;
}
