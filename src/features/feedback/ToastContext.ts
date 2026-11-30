import { createContext } from "react";

export type ToastTone = "success" | "error" | "info";

export type ToastInput = {
  message: string;
  tone?: ToastTone;
};

export type ToastContextValue = {
  notify: (toast: ToastInput) => void;
  dismiss: () => void;
};

export const ToastContext = createContext<ToastContextValue | null>(null);
