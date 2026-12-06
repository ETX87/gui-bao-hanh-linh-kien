import { createContext, useCallback, useContext, useRef, useState } from "react";

// Toast don gian - goc man hinh duoi-phai, tu bien mat sau 3.2s. Dung chung useToast() o moi noi can
// bao thanh cong/loi sau 1 thao tac (thay the alert()/toast tu che cua prototype).

type ToastTone = "ok" | "error" | "info";
interface ToastItem {
  id: number;
  text: string;
  tone: ToastTone;
}

const ToastContext = createContext<{ show: (text: string, tone?: ToastTone) => void }>({ show: () => {} });

export function useToast() {
  return useContext(ToastContext).show;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const show = useCallback((text: string, tone: ToastTone = "info") => {
    const id = nextId.current++;
    setItems((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 3200);
  }, []);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {/* v1.206 giao dien Apple: vien thuoc den mo giua day man hinh (tren thanh viec), cham mau theo ket qua */}
      <div className="ap-toasts" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`ap-toast ${t.tone}`}>
            <i />
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
