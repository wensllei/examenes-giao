"use client";

import { createContext, useCallback, useContext, useState } from "react";

export type ToastTipo = "success" | "error";

type Toast = {
  id: number;
  tipo: ToastTipo;
  mensaje: string;
};

type ToastContextValue = {
  toasts: Toast[];
  showToast: (tipo: ToastTipo, mensaje: string) => void;
  dismissToast: (id: number) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

let nextId = 1;

/**
 * Proveedor global de notificaciones (toasts). Se monta una sola vez en el
 * layout raíz — cualquier componente cliente en cualquier parte del sistema
 * puede llamar useToast().showToast(...) para avisar éxito/error de una
 * acción, sin tener que pasar callbacks por props.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (tipo: ToastTipo, mensaje: string) => {
      const id = nextId++;
      setToasts((prev) => [...prev, { id, tipo, mensaje }]);
      setTimeout(() => dismissToast(id), 5000);
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ toasts, showToast, dismissToast }}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast debe usarse dentro de <ToastProvider>");
  }
  return ctx;
}
