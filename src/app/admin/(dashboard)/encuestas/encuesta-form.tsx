"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { Tables } from "@/lib/supabase/database.types";
import { useFormToast } from "@/hooks/use-form-toast";
import { RichTextField } from "@/components/rich-text/rich-text-field";
import type { EncuestaFormState } from "./actions";
import { isoAFechaYHoraMexico, opcionesHoraCada30Min } from "@/lib/fecha-mexico";

const initialState: EncuestaFormState = { error: null };
const OPCIONES_HORA = opcionesHoraCada30Min();

export function EncuestaForm({
  encuesta,
  action,
}: {
  encuesta?: Tables<"encuestas">;
  action: (prevState: EncuestaFormState, formData: FormData) => Promise<EncuestaFormState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  useFormToast(state);
  const isEdit = Boolean(encuesta);
  const fechaInicioInicial = isoAFechaYHoraMexico(encuesta?.fecha_inicio);
  const fechaFinInicial = isoAFechaYHoraMexico(encuesta?.fecha_fin);

  return (
    <form action={formAction} className="flex max-w-2xl flex-col gap-4">
      {encuesta && (
        <input type="hidden" name="id_encuesta" value={encuesta.id_encuesta} />
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="titulo" className="text-sm font-medium text-slate-700">
          Título *
        </label>
        <input
          id="titulo"
          name="titulo"
          type="text"
          required
          defaultValue={encuesta?.titulo}
          placeholder="Encuesta de satisfacción — Atención al cliente"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="fecha_inicio_fecha"
            className="text-sm font-medium text-slate-700"
          >
            Disponible desde (opcional)
          </label>
          <div className="flex gap-2">
            <input
              id="fecha_inicio_fecha"
              name="fecha_inicio_fecha"
              type="date"
              defaultValue={fechaInicioInicial.fecha}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
            />
            <select
              id="fecha_inicio_hora"
              name="fecha_inicio_hora"
              defaultValue={fechaInicioInicial.hora || "00:00"}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
            >
              {OPCIONES_HORA.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="fecha_fin_fecha"
            className="text-sm font-medium text-slate-700"
          >
            Disponible hasta (opcional)
          </label>
          <div className="flex gap-2">
            <input
              id="fecha_fin_fecha"
              name="fecha_fin_fecha"
              type="date"
              defaultValue={fechaFinInicial.fecha}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
            />
            <select
              id="fecha_fin_hora"
              name="fecha_fin_hora"
              defaultValue={fechaFinInicial.hora || "23:30"}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
            >
              {OPCIONES_HORA.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      <p className="-mt-2 text-xs text-slate-400">
        Hora de Ciudad de México. Si dejas ambas fechas vacías, la encuesta
        queda abierta indefinidamente (mientras esté activa y tenga
        preguntas).
      </p>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="descripcion"
          className="text-sm font-medium text-slate-700"
        >
          Descripción (se muestra antes de empezar)
        </label>
        <RichTextField name="descripcion" defaultValue={encuesta?.descripcion} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="mensaje_fin"
          className="text-sm font-medium text-slate-700"
        >
          Mensaje de agradecimiento (al terminar)
        </label>
        <RichTextField name="mensaje_fin" defaultValue={encuesta?.mensaje_fin} />
      </div>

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
          {isPending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear encuesta"}
        </button>
        <Link
          href="/admin/encuestas"
          className="text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
