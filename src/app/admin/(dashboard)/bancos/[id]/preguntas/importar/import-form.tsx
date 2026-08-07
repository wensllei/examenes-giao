"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { useToast } from "@/components/toast/toast-context";
import { importarPreguntas, type ImportState } from "./actions";

const initialState: ImportState = { error: null, result: null };

export function ImportForm({ bancoId }: { bancoId: number }) {
  const [state, formAction, isPending] = useActionState(
    importarPreguntas,
    initialState
  );
  const { showToast } = useToast();
  const ultimo = useRef(state);

  useEffect(() => {
    if (state !== ultimo.current) {
      if (state.error) {
        showToast("error", state.error);
      } else if (state.result) {
        const { insertadas, fallidas } = state.result;
        showToast(
          fallidas.length === 0 ? "success" : "error",
          `${insertadas} pregunta${insertadas === 1 ? "" : "s"} importada${insertadas === 1 ? "" : "s"}` +
            (fallidas.length > 0 ? `, ${fallidas.length} con error.` : ".")
        );
      }
    }
    ultimo.current = state;
  }, [state, showToast]);

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="parent_banco" value={bancoId} />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="file" className="text-sm font-medium text-slate-700">
            Archivo Excel (.xlsx) *
          </label>
          <input
            id="file"
            name="file"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            required
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
          />
          <p className="text-xs text-slate-400">
            ¿No tienes el formato?{" "}
            <a
              href={`/admin/bancos/${bancoId}/preguntas/plantilla`}
              className="font-medium text-[#0d1b42] underline"
            >
              Descarga la plantilla
            </a>
            .
          </p>
        </div>

        {state.error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.error}
          </p>
        )}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-[#0d1b42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Importando…" : "Importar preguntas"}
          </button>
          <Link
            href={`/admin/bancos/${bancoId}`}
            className="text-sm font-medium text-slate-500 hover:text-slate-700"
          >
            Volver al banco
          </Link>
        </div>
      </form>

      {state.result && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-medium text-slate-900">
            {state.result.insertadas} pregunta
            {state.result.insertadas === 1 ? "" : "s"} importada
            {state.result.insertadas === 1 ? "" : "s"} correctamente.
          </p>

          {state.result.fallidas.length > 0 && (
            <div className="mt-3">
              <p className="mb-2 text-sm font-medium text-red-700">
                {state.result.fallidas.length} fila
                {state.result.fallidas.length === 1 ? "" : "s"} con error
                (no se importaron, corrígelas en el Excel y vuelve a subir
                solo esas filas):
              </p>
              <ul className="max-h-64 space-y-1 overflow-y-auto rounded-lg bg-red-50 p-3 text-xs text-red-700">
                {state.result.fallidas.map((f) => (
                  <li key={f.fila}>
                    <span className="font-semibold">Fila {f.fila}:</span>{" "}
                    {f.motivo}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {state.result.insertadas > 0 && (
            <Link
              href={`/admin/bancos/${bancoId}`}
              className="mt-4 inline-block text-sm font-medium text-[#0d1b42] hover:underline"
            >
              Ver banco de preguntas →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
