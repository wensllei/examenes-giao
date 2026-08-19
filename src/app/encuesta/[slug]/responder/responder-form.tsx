"use client";

import { useActionState } from "react";
import type { Tables } from "@/lib/supabase/database.types";
import type { ResponderState } from "../actions";

const initialState: ResponderState = { error: null };

const ESCALA_LABELS: Record<number, string> = {
  5: "1 (muy malo) a 5 (excelente)",
  10: "0 (nada probable) a 10 (muy probable)",
};

export function ResponderForm({
  preguntas,
  action,
}: {
  preguntas: Tables<"encuesta_preguntas">[];
  action: (prevState: ResponderState, formData: FormData) => Promise<ResponderState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-6">
      {preguntas.map((p, i) => (
        <div key={p.id_pregunta} className="flex flex-col gap-2">
          <label className="text-sm font-medium text-slate-800">
            {i + 1}. {p.texto}
            {p.requerida && <span className="text-red-500"> *</span>}
          </label>

          {p.imagen_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={p.imagen_url}
              alt=""
              className="max-h-56 w-full rounded-lg border border-slate-200 object-contain"
            />
          )}

          {p.tipo === "texto_libre" && (
            <textarea
              name={`pregunta_${p.id_pregunta}`}
              rows={3}
              required={p.requerida}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
            />
          )}

          {p.tipo === "opcion_multiple" &&
            ((p.opciones as string[] | null) ?? []).map((op) => (
              <label key={op} className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="radio"
                  name={`pregunta_${p.id_pregunta}`}
                  value={op}
                  required={p.requerida}
                  className="h-4 w-4 border-slate-300"
                />
                {op}
              </label>
            ))}

          {p.tipo === "si_no" && (
            <div className="flex gap-4">
              {["si", "no"].map((op) => (
                <label key={op} className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="radio"
                    name={`pregunta_${p.id_pregunta}`}
                    value={op}
                    required={p.requerida}
                    className="h-4 w-4 border-slate-300"
                  />
                  {op === "si" ? "Sí" : "No"}
                </label>
              ))}
            </div>
          )}

          {p.tipo === "escala" && (
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: p.escala_max ?? 5 }, (_, n) => n + 1).map((n) => (
                  <label key={n} className="flex flex-col items-center gap-1 text-xs text-slate-600">
                    <input
                      type="radio"
                      name={`pregunta_${p.id_pregunta}`}
                      value={n}
                      required={p.requerida}
                      className="h-4 w-4 border-slate-300"
                    />
                    {n}
                  </label>
                ))}
              </div>
              <p className="text-xs text-slate-400">
                {ESCALA_LABELS[p.escala_max ?? 5]}
              </p>
            </div>
          )}

          {p.tipo === "imagen" && (
            <input
              type="file"
              name={`pregunta_${p.id_pregunta}`}
              accept="image/*"
              required={p.requerida}
              className="text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
            />
          )}
        </div>
      ))}

      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-lg bg-[#0d1b42] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Enviando…" : "Enviar respuestas"}
      </button>
    </form>
  );
}
