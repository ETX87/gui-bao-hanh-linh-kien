import { useEffect, useMemo, useState } from "react";
import { TamTruot } from "../gd/ThanhTren";
import type { Column } from "./Table";

// v1.233 (14/12/2026 - "Thêm chức năng ẩn, hiện các cột cần thiết, kéo di chuyển vị trí các cột để tiện thao tác cho người dùng. các setup lưu trên
// cache người dùng"): an / hien + doi thu tu cot cua bang, luu localStorage theo `khoa` (moi trinh duyet / may 1 cau hinh). Cot `ghim` (o tick, ID)
// luon dung dau, khong an / keo duoc. Cot moi them sau nay: chen sau cot dung truoc no trong thu tu mac dinh (khong day xuong cuoi).

interface Luu {
  thuTu: string[];
  an: string[];
}
const docLuu = (khoa: string): Luu => {
  try {
    const r = JSON.parse(localStorage.getItem(`cot_bang_v1:${khoa}`) || "null") as Partial<Luu> | null;
    return { thuTu: Array.isArray(r?.thuTu) ? r!.thuTu : [], an: Array.isArray(r?.an) ? r!.an : [] };
  } catch {
    return { thuTu: [], an: [] };
  }
};

export interface CotBang<T> {
  /** cot hien thi theo thu tu nguoi dung (ghim o dau) */
  cols: Column<T>[];
  /** moi cot khong ghim theo thu tu nguoi dung (ca cot dang an) */
  tatCa: Column<T>[];
  an: Set<string>;
  ghim: string[];
  doiAn: (key: string) => void;
  keo: (tu: string, den: string) => void;
  macDinh: () => void;
  daDoi: boolean;
}

export function useCotBang<T>(khoa: string, cols: Column<T>[], ghim: string[] = ["chon", "id"]): CotBang<T> {
  const [st, setSt] = useState<Luu>(() => docLuu(khoa));
  useEffect(() => setSt(docLuu(khoa)), [khoa]);
  const luu = (v: Luu) => {
    setSt(v);
    try {
      localStorage.setItem(`cot_bang_v1:${khoa}`, JSON.stringify(v));
    } catch {
      /* localStorage khong dung duoc (che do rieng tu / day) - chi giu trong phien */
    }
  };
  const khoaCot = cols.map((c) => c.key).join("|");
  const tatCa = useMemo(() => {
    const con = cols.filter((c) => !ghim.includes(c.key));
    const order = st.thuTu.filter((k) => con.some((c) => c.key === k));
    con.forEach((c, i) => {
      if (order.includes(c.key)) return;
      const truoc = con[i - 1]?.key;
      const at = truoc ? order.indexOf(truoc) : -1;
      if (at >= 0) order.splice(at + 1, 0, c.key);
      else if (i === 0) order.unshift(c.key);
      else order.push(c.key);
    });
    return order.map((k) => con.find((c) => c.key === k)!).filter(Boolean);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [khoaCot, st.thuTu.join("|")]);
  const an = useMemo(() => new Set(st.an), [st.an]);
  const ghimCols = cols.filter((c) => ghim.includes(c.key));
  return {
    cols: [...ghimCols, ...tatCa.filter((c) => !an.has(c.key))],
    tatCa,
    an,
    ghim,
    doiAn: (key) => luu({ thuTu: tatCa.map((c) => c.key), an: an.has(key) ? st.an.filter((k) => k !== key) : [...st.an, key] }),
    keo: (tu, den) => {
      if (tu === den) return;
      const ds = tatCa.map((c) => c.key);
      const a = ds.indexOf(tu);
      const b = ds.indexOf(den);
      if (a < 0 || b < 0) return;
      ds.splice(a, 1);
      ds.splice(b, 0, tu);
      luu({ thuTu: ds, an: st.an });
    },
    macDinh: () => luu({ thuTu: [], an: [] }),
    daDoi: st.thuTu.length > 0 || st.an.length > 0,
  };
}

/** Nut ⚙ (dat o o tieu de dau bang) mo tam "Cột hiển thị": tick an / hien, keo tha (hoac ↑ ↓) doi vi tri, Khôi phục mặc định. */
export function NutCotBang<T>({ cb }: { cb: CotBang<T> }) {
  const [mo, setMo] = useState(false);
  const [keoTu, setKeoTu] = useState<string | null>(null);
  const [tren, setTren] = useState<string | null>(null);
  const ds = cb.tatCa;
  const dich = (key: string, d: -1 | 1) => {
    const i = ds.findIndex((c) => c.key === key);
    const j = i + d;
    if (j >= 0 && j < ds.length) cb.keo(key, ds[j].key);
  };
  return (
    <>
      <button
        type="button"
        className={`cot-nut${cb.daDoi ? " on" : ""}`}
        onClick={(e) => {
          e.stopPropagation();
          setMo(true);
        }}
        title={`Ẩn / hiện cột, đổi vị trí cột${cb.an.size ? ` — đang ẩn ${cb.an.size} cột` : ""} (lưu trên trình duyệt này). Có thể kéo thả tiêu đề cột để đổi chỗ.`}
        aria-label="Cài đặt cột"
      >
        ⚙{cb.an.size ? <sup>{cb.an.size}</sup> : null}
      </button>
      {mo && (
        <TamTruot
          tieuDe="⚙ Cột hiển thị"
          onClose={() => setMo(false)}
          chan={
            <button type="button" className="btn sm" onClick={cb.macDinh} disabled={!cb.daDoi}>
              ↺ Khôi phục mặc định
            </button>
          }
        >
          <p className="mb-2 text-xs text-[var(--ink-soft)]">Tick để hiện / bỏ tick để ẩn. Kéo ⠿ (hoặc bấm ↑ ↓) để đổi vị trí. Cài đặt lưu trên trình duyệt này, dùng chung các tab Đơn bảo hành.</p>
          <ul className="cot-ds">
            {ds.map((c, i) => (
              <li
                key={c.key}
                draggable
                onDragStart={(e) => {
                  setKeoTu(c.key);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setTren(c.key);
                }}
                onDragLeave={() => setTren((t) => (t === c.key ? null : t))}
                onDrop={(e) => {
                  e.preventDefault();
                  if (keoTu) cb.keo(keoTu, c.key);
                  setKeoTu(null);
                  setTren(null);
                }}
                onDragEnd={() => {
                  setKeoTu(null);
                  setTren(null);
                }}
                className={`${tren === c.key && keoTu !== c.key ? "tren" : ""}${keoTu === c.key ? " keo" : ""}`}
              >
                <span className="tay" aria-hidden>
                  ⠿
                </span>
                <label>
                  <input type="checkbox" checked={!cb.an.has(c.key)} onChange={() => cb.doiAn(c.key)} /> {c.header || c.key}
                </label>
                <button type="button" onClick={() => dich(c.key, -1)} disabled={i === 0} aria-label={`Đưa cột ${c.header} lên`}>
                  ↑
                </button>
                <button type="button" onClick={() => dich(c.key, 1)} disabled={i === ds.length - 1} aria-label={`Đưa cột ${c.header} xuống`}>
                  ↓
                </button>
              </li>
            ))}
          </ul>
        </TamTruot>
      )}
    </>
  );
}
