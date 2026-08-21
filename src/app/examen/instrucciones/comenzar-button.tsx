"use client";

import { useActionState } from "react";
import { comenzarExamen, type ComenzarState } from "./actions";

const initialState: ComenzarState = { error: null };

/**
 * Antes de la fecha de inicio se muestra el mismo botón pero en rojo/
 * deshabilitado (con la fecha exacta debajo) en vez de solo un texto — así
 * el participante ve claramente que TODAVÍA no puede entrar, no que el
 * botón desapareció por error.
 */
export function ComenzarButton({
  disponible = true,
  fechaTexto,
}: {
  disponible?: boolean;
  /** Ya formateado, ej. "21/08/2026 hora: 09:00:00" — se muestra solo si !disponible. */
  fechaTexto?: string;
}) {
  const [state, formAction, isPending] = useActionState(comenzarExamen, initialState);

  if (!disponible) {
    return (
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          disabled
          className="cursor-not-allowed rounded-lg bg-red-600 px-6 py-3 text-sm font-semibold text-white opacity-70"
        >
          Comenzar examen
        </button>
        {fechaTexto && (
          <p className="text-center text-xs text-slate-500">
            Disponible a partir del {fechaTexto}
          </p>
        )}
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col items-center gap-3">
      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={isPending}
        className="rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Preparando examen…" : "Comenzar examen"}
      </button>
    </form>
  );
}
