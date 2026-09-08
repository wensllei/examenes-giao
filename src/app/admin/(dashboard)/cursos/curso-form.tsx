"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useFormToast } from "@/hooks/use-form-toast";
import type { Tables } from "@/lib/supabase/database.types";
import type { CursoFormState } from "./actions";

const initialState: CursoFormState = { error: null };

export function CursoForm({
  curso,
  plantillas,
  action,
}: {
  curso?: Tables<"cursos">;
  plantillas: Pick<Tables<"plantillas_diploma">, "id_plantilla" | "nombre">[];
  action: (prevState: CursoFormState, formData: FormData) => Promise<CursoFormState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  useFormToast(state);
  const isEdit = Boolean(curso);

  return (
    <form action={formAction} className="flex max-w-xl flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="titulo" className="text-sm font-medium text-slate-700">
          Título *
        </label>
        <input
          id="titulo"
          name="titulo"
          type="text"
          required
          defaultValue={curso?.titulo}
          placeholder="Curso de Redacción de Informes Ejecutivos"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="descripcion" className="text-sm font-medium text-slate-700">
          Descripción (opcional)
        </label>
        <textarea
          id="descripcion"
          name="descripcion"
          rows={3}
          defaultValue={curso?.descripcion ?? ""}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="parent_plantilla" className="text-sm font-medium text-slate-700">
          Plantilla de diploma
        </label>
        <select
          id="parent_plantilla"
          name="parent_plantilla"
          defaultValue={curso?.parent_plantilla ?? ""}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        >
          <option value="">Sin plantilla (elegir después)</option>
          {plantillas.map((p) => (
            <option key={p.id_plantilla} value={p.id_plantilla}>
              {p.nombre}
            </option>
          ))}
        </select>
        <p className="text-xs text-slate-400">
          ¿No existe la que necesitas?{" "}
          <Link href="/admin/cursos/plantillas" className="font-medium text-[#0d1b42] underline">
            Sube una nueva
          </Link>
          .
        </p>
      </div>

      <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
        <input
          type="checkbox"
          name="validado_por_inaciep"
          defaultChecked={curso?.validado_por_inaciep ?? false}
          className="mt-0.5 h-4 w-4 rounded border-slate-300"
        />
        <span>
          Validado por INACIEP
          <br />
          <span className="text-xs text-slate-400">
            Cada diploma lleva un código de validación único con QR impreso,
            y aparece en la búsqueda pública de /validar. Si no marcas esto,
            los diplomas se generan sin QR ni validación pública.
          </span>
        </span>
      </label>

      {state.error && <p className="text-sm text-red-700">{state.error}</p>}

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-[#0d1b42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear curso"}
        </button>
        <Link
          href="/admin/cursos"
          className="text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
