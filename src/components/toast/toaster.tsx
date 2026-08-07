"use client";

import { useToast } from "./toast-context";

/** Pila de notificaciones fija en la esquina inferior derecha. Verde = éxito, rojo = error. */
export function Toaster() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-sm shadow-lg ${
            t.tipo === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <span className="mt-0.5">{t.tipo === "success" ? "✓" : "✕"}</span>
          <span className="flex-1">{t.mensaje}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="text-xs opacity-60 hover:opacity-100"
            aria-label="Cerrar notificación"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
