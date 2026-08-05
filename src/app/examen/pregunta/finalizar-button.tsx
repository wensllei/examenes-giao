"use client";

import { terminarExamenManual } from "./actions";

export function FinalizarButton() {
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
        className="text-xs font-medium text-slate-400 hover:text-red-600"
      >
        Terminar examen
      </button>
    </form>
  );
}
