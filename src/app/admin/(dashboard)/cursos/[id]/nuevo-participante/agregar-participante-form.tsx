"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useFormToast } from "@/hooks/use-form-toast";
import { crearParticipanteCurso, type ParticipanteCursoFormState } from "../actions";

const initialState: ParticipanteCursoFormState = { error: null };

export function AgregarParticipanteCursoForm({ idCurso }: { idCurso: number }) {
  const [state, formAction, isPending] = useActionState(
    crearParticipanteCurso.bind(null, idCurso),
    initialState
  );
  useFormToast(state);

  return (
    <form action={formAction} className="flex max-w-lg flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="nombre" className="text-sm font-medium text-slate-700">
          Nombre completo *
        </label>
        <input
          id="nombre"
          name="nombre"
          type="text"
          required
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-medium text-slate-700">
          Correo *
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="notas" className="text-sm font-medium text-slate-700">
          Notas (opcional)
        </label>
        <textarea
          id="notas"
          name="notas"
          rows={2}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
      </div>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-[#0d1b42] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#16295e] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Agregando…" : "Agregar participante"}
        </button>
        <Link
          href={`/admin/cursos/${idCurso}`}
          className="text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
