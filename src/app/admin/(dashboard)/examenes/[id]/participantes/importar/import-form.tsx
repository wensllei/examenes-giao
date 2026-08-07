"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { useToast } from "@/components/toast/toast-context";
import { importarParticipantes, type ImportState } from "./actions";

const initialState: ImportState = { error: null, result: null };

export function ImportForm({ examId }: { examId: number }) {
  const [state, formAction, isPending] = useActionState(
    importarParticipantes,
    initialState
  );
  const { showToast } = useToast();
  const ultimo = useRef(state);

  useEffect(() => {
    if (state !== ultimo.current) {
      if (state.error) {
        showToast("error", state.error);
      } else if (state.result) {
        const { insertados, fallidos } = state.result;
        showToast(
          fallidos.length === 0 ? "success" : "error",
          `${insertados} participante${insertados === 1 ? "" : "s"} importado${insertados === 1 ? "" : "s"}` +
            (fallidos.length > 0 ? `, ${fallidos.length} con error.` : ".")
        );
      }
    }
    ultimo.current = state;
  }, [state, showToast]);

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="parent_exam" value={examId} />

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
              href={`/admin/examenes/${examId}/participantes/plantilla`}
              className="font-medium text-[#0d1b42] underline"
            >
              Descarga la plantilla
            </a>
            .
          </p>
        </div>

        <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          <input
            type="checkbox"
            name="notificar"
            defaultChecked
            className="mt-0.5 h-4 w-4 rounded border-slate-300"
          />
          <span>
            Notificar por correo a todos al importar
            <br />
            <span className="text-xs text-slate-400">
              Desmárcalo si prefieres revisar la lista antes de avisarles —
              podrás notificarlos después con &quot;Notificar a todos&quot;.
            </span>
          </span>
        </label>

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
            {isPending ? "Importando…" : "Importar participantes"}
          </button>
          <Link
            href={`/admin/examenes/${examId}/participantes`}
            className="text-sm font-medium text-slate-500 hover:text-slate-700"
          >
            Volver
          </Link>
        </div>
      </form>

      {state.result && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-sm font-medium text-slate-900">
            {state.result.insertados} participante
            {state.result.insertados === 1 ? "" : "s"} importado
            {state.result.insertados === 1 ? "" : "s"} correctamente.
          </p>

          {state.result.fallidos.length > 0 && (
            <div className="mt-3">
              <p className="mb-2 text-sm font-medium text-red-700">
                {state.result.fallidos.length} fila
                {state.result.fallidos.length === 1 ? "" : "s"} con error:
              </p>
              <ul className="max-h-64 space-y-1 overflow-y-auto rounded-lg bg-red-50 p-3 text-xs text-red-700">
                {state.result.fallidos.map((f) => (
                  <li key={f.fila}>
                    <span className="font-semibold">Fila {f.fila}:</span>{" "}
                    {f.motivo}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {state.result.insertados > 0 && (
            <Link
              href={`/admin/examenes/${examId}/participantes`}
              className="mt-4 inline-block text-sm font-medium text-[#0d1b42] hover:underline"
            >
              Ver participantes →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
