"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import type { Tables } from "@/lib/supabase/database.types";
import { useFormToast } from "@/hooks/use-form-toast";
import type { PreguntaFormState } from "./actions";

const initialState: PreguntaFormState = { error: null };

const TIPO_LABELS: Record<string, string> = {
  texto_libre: "Texto libre",
  opcion_multiple: "Opción múltiple",
  escala: "Escala / calificación",
  si_no: "Sí / No",
  imagen: "El encuestado sube una imagen",
};

export function PreguntaForm({
  encuestaId,
  pregunta,
  action,
}: {
  encuestaId: number;
  pregunta?: Tables<"encuesta_preguntas">;
  action: (
    prevState: PreguntaFormState,
    formData: FormData
  ) => Promise<PreguntaFormState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  useFormToast(state);
  const [tipo, setTipo] = useState(pregunta?.tipo ?? "texto_libre");
  const isEdit = Boolean(pregunta);
  const opcionesActuales = Array.isArray(pregunta?.opciones)
    ? (pregunta.opciones as string[]).join("\n")
    : "";

  return (
    <form action={formAction} className="flex max-w-xl flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="texto" className="text-sm font-medium text-slate-700">
          Enunciado *
        </label>
        <textarea
          id="texto"
          name="texto"
          rows={2}
          required
          defaultValue={pregunta?.texto}
          placeholder="¿Qué tan satisfecho quedaste con el servicio?"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
      </div>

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

      {tipo === "opcion_multiple" && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="opciones" className="text-sm font-medium text-slate-700">
            Opciones (una por línea) *
          </label>
          <textarea
            id="opciones"
            name="opciones"
            rows={4}
            defaultValue={opcionesActuales}
            placeholder={"Muy satisfecho\nSatisfecho\nInsatisfecho"}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          />
        </div>
      )}

      {tipo === "escala" && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor="escala_max" className="text-sm font-medium text-slate-700">
            Escala
          </label>
          <select
            id="escala_max"
            name="escala_max"
            defaultValue={pregunta?.escala_max ?? 5}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          >
            <option value={5}>1 a 5</option>
            <option value={10}>1 a 10 (NPS)</option>
          </select>
        </div>
      )}

      {tipo === "imagen" && (
        <p className="rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-700">
          El encuestado verá un campo para subir una foto como su respuesta.
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="imagen" className="text-sm font-medium text-slate-700">
          Imagen de la pregunta (opcional)
        </label>
        {pregunta?.imagen_url && (
          <div className="mb-1 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pregunta.imagen_url}
              alt="Imagen actual de la pregunta"
              className="h-16 w-28 rounded-lg border border-slate-200 object-cover"
            />
            <label className="flex items-center gap-2 text-xs text-slate-500">
              <input
                type="checkbox"
                name="quitar_imagen"
                className="h-4 w-4 rounded border-slate-300"
              />
              Quitar imagen actual
            </label>
          </div>
        )}
        <input
          id="imagen"
          name="imagen"
          type="file"
          accept="image/*"
          className="text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
        />
        <p className="text-xs text-slate-400">
          Se muestra junto al enunciado — útil para preguntar sobre un
          producto, empaque, pantalla, etc.
        </p>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          name="requerida"
          defaultChecked={pregunta?.requerida ?? true}
          className="h-4 w-4 rounded border-slate-300"
        />
        Obligatoria (no se puede enviar la encuesta sin responderla)
      </label>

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
          href={`/admin/encuestas/${encuestaId}/preguntas`}
          className="text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
