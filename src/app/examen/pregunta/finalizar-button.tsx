"use client";

import { useRef } from "react";
import { useConfirmDialog } from "@/components/confirm-dialog/confirm-dialog-context";
import { terminarExamenManual } from "./actions";

export function FinalizarButton({ destacado = false }: { destacado?: boolean }) {
  const { confirmar } = useConfirmDialog();
  const formRef = useRef<HTMLFormElement>(null);
  const confirmadoRef = useRef(false);

  async function manejarSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (confirmadoRef.current) {
      confirmadoRef.current = false;
      return;
    }
    e.preventDefault();
    const ok = await confirmar(
      "No podrás volver a responder las preguntas que dejes en blanco.",
      { titulo: "¿Seguro que quieres terminar el examen ahora?", peligroso: true }
    );
    if (ok) {
      confirmadoRef.current = true;
      formRef.current?.requestSubmit();
    }
  }

  return (
    <form ref={formRef} action={terminarExamenManual} onSubmit={manejarSubmit}>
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
