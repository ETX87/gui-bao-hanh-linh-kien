import { useId } from "react";
import { useOTimBang } from "../gd/ThanhTren";
import { useTrongPopup } from "./Modal";

/**
 * v1.208 (V7 - danh gia giao dien 06/12/2026): o tim cua bang CHINH man tu viet (khong qua ExcelToolbar / FilterBar) -> dang ky lam o tim
 * thanh tren cua khung (skill khung-giao-dien-3t "tim / loc o TREN"). Tra ve true khi thanh tren dang giu o tim -> man an o tim tai cho.
 * Trong popup: khong dang ky (giu o tim tai cho).
 */
export function useTimTren(q: string, setQ: (s: string) => void, ph: string): boolean {
  const id = useId();
  const trongPopup = useTrongPopup();
  return useOTimBang(id, trongPopup ? null : { q, setQ, ph });
}
