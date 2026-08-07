"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import type { Tables } from "@/lib/supabase/database.types";
import { useFormToast } from "@/hooks/use-form-toast";
import type { PreguntaFormState } from "./actions";

const initialState: PreguntaFormState = { error: null };

const TIPO_LABELS: Record<string, string> = {
  multiple: "Opción múltiple",
  verdadero_falso: "Verdadero / Falso",
  texto_libre: "Texto libre (calificación manual)",
};

export function PreguntaForm({
  bancoId,
  pregunta,
  action,
}: {
  bancoId: number;
  pregunta?: Tables<"banco_items">;
  action: (
    prevState: PreguntaFormState,
    formData: FormData
  ) => Promise<PreguntaFormState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  useFormToast(state);
  const [tipo, setTipo] = useState(pregunta?.tipo ?? "multiple");
  const isEdit = Boolean(pregunta);

  return (
    <form action={formAction} className="flex max-w-xl flex-col gap-4">
      <input type="hidden" name="parent_banco" value={bancoId} />
      {pregunta && <input type="hidden" name="id_item" value={pregunta.id_item} />}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="tipo" className="text-sm font-medium text-slate-700">
          Tipo de pregunta *
        </label>
        <select
          id="tipo"
          name="tipo"
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        >
          {Object.entries(TIPO_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="pregunta" className="text-sm font-medium text-slate-700">
          Enunciado *
        </label>
        <textarea
          id="pregunta"
          name="pregunta"
          rows={3}
          required
          defaultValue={pregunta?.pregunta}
          placeholder="¿Cuál de las siguientes opciones...?"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
      </div>

      {tipo === "multiple" && (
        <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Opciones (A y B obligatorias)
          </p>
          {(
            [
              ["a", pregunta?.opcion_a],
              ["b", pregunta?.opcion_b],
              ["c", pregunta?.opcion_c],
              ["d", pregunta?.opcion_d],
            ] as const
          ).map(([letra, valorActual]) => (
            <div key={letra} className="flex flex-col gap-1.5">
              <label
                htmlFor={`opcion_${letra}`}
                className="text-sm font-medium text-slate-700"
              >
                Opción {letra.toUpperCase()}
                {letra === "a" || letra === "b" ? " *" : ""}
              </label>
              <input
                id={`opcion_${letra}`}
                name={`opcion_${letra}`}
                type="text"
                required={letra === "a" || letra === "b"}
                defaultValue={valorActual ?? undefined}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
              />
            </div>
          ))}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="respuesta_correcta_multiple"
              className="text-sm font-medium text-slate-700"
            >
              Respuesta correcta *
            </label>
            <select
              id="respuesta_correcta_multiple"
              name="respuesta_correcta"
              required
              defaultValue={
                pregunta?.tipo === "multiple"
                  ? pregunta?.respuesta_correcta ?? ""
                  : ""
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
            >
              <option value="" disabled>
                Selecciona la opción correcta
              </option>
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="C">C</option>
              <option value="D">D</option>
            </select>
          </div>
        </div>
      )}

      {tipo === "verdadero_falso" && (
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="respuesta_correcta_vf"
            className="text-sm font-medium text-slate-700"
          >
            Respuesta correcta *
          </label>
          <select
            id="respuesta_correcta_vf"
            name="respuesta_correcta"
            required
            defaultValue={
              pregunta?.tipo === "verdadero_falso"
                ? pregunta?.respuesta_correcta ?? ""
                : ""
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          >
            <option value="" disabled>
              Selecciona
            </option>
            <option value="Verdadero">Verdadero</option>
            <option value="Falso">Falso</option>
          </select>
        </div>
      )}

      {tipo === "texto_libre" && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
          Esta pregunta se calificará manualmente después de que el
          participante responda.
        </p>
      )}

      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div className="mt-2 flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-[#0d1b42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Guardando…" : isEdit ? "Guardar cambios" : "Agregar pregunta"}
        </button>
        <Link
          href={`/admin/bancos/${bancoId}`}
          className="text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
