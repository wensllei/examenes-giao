"use client";

import { terminarExamenManual } from "./actions";

export function FinalizarButton({ destacado = false }: { destacado?: boolean }) {
  return (
    <form
      action={terminarExamenManual}
      onSubmit={(e) => {
        if (
          !window.confirm(
            "¿Seguro que quieres terminar el examen ahora? No podrás volver a responder las preguntas que dejes en blanco."
          )
        ) {
          e.preventDefault();
        }
      }}
    >
      <button
        type="submit"
        className={
          destacado
            ? "rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            : "rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-50 hover:text-red-600"
        }
      >
        Terminar examen
      </button>
    </form>
  );
}
