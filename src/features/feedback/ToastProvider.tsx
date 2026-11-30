import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ToastContext,
  type ToastContextValue,
  type ToastInput,
  type ToastTone,
} from "./ToastContext";

type ActiveToast = {
  id: number;
  message: string;
  tone: ToastTone;
};

const toneStyles: Record<ToastTone, string> = {
  success: "border-brand-300 text-brand-900",
  error: "border-red-300 text-red-800",
  info: "border-slate-300 text-slate-800",
};

export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ActiveToast | null>(null);

  const notify = useCallback(({ message, tone = "info" }: ToastInput) => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  const dismiss = useCallback(() => setToast(null), []);

  // Mensagens de erro ficam até serem fechadas; as demais somem sozinhas.
  useEffect(() => {
    if (!toast || toast.tone === "error") return;

    const timer = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const value = useMemo<ToastContextValue>(
    () => ({ notify, dismiss }),
    [notify, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      {toast && (
        <div
          key={toast.id}
          role={toast.tone === "error" ? "alert" : "status"}
          className={`fixed bottom-5 left-1/2 z-[90] w-[min(92vw,26rem)] -translate-x-1/2 rounded-xl border bg-white p-4 shadow-xl ${
            toneStyles[toast.tone]
          }`}
        >
          <div className="flex items-start gap-3">
            <p className="flex-1 text-sm font-medium">{toast.message}</p>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Fechar mensagem"
              className="-mr-1 -mt-1 rounded px-2 py-1 text-lg leading-none font-semibold hover:bg-slate-100"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}
