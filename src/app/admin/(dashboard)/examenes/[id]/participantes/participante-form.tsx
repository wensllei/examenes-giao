"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { Tables } from "@/lib/supabase/database.types";
import { useFormToast } from "@/hooks/use-form-toast";
import type { ParticipanteFormState } from "./actions";

const initialState: ParticipanteFormState = { error: null };

export function ParticipanteForm({
  examId,
  participante,
  action,
}: {
  examId: number;
  participante?: Tables<"participantes">;
  action: (
    prevState: ParticipanteFormState,
    formData: FormData
  ) => Promise<ParticipanteFormState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  useFormToast(state);
  const isEdit = Boolean(participante);

  return (
    <form action={formAction} className="flex max-w-lg flex-col gap-4">
      <input type="hidden" name="parent_exam" value={examId} />
      {participante && (
        <input
          type="hidden"
          name="id_participante"
          value={participante.id_participante}
        />
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="nombre" className="text-sm font-medium text-slate-700">
            Nombre *
          </label>
          <input
            id="nombre"
            name="nombre"
            type="text"
            required
            defaultValue={participante?.nombre}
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
            defaultValue={participante?.email}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="tipo_estudiante"
            className="text-sm font-medium text-slate-700"
          >
            Tipo
          </label>
          <select
            id="tipo_estudiante"
            name="tipo_estudiante"
            defaultValue={participante?.tipo_estudiante ?? "S"}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          >
            <option value="S">Suficiencia (examen directo)</option>
            <option value="R">Regular (viene de un curso)</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="monto" className="text-sm font-medium text-slate-700">
            Monto pagado
          </label>
          <input
            id="monto"
            name="monto"
            type="number"
            min={0}
            step="0.01"
            defaultValue={participante?.monto ?? ""}
            placeholder="0.00"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="forma_pago" className="text-sm font-medium text-slate-700">
            Forma de pago
          </label>
          <select
            id="forma_pago"
            name="forma_pago"
            defaultValue={participante?.forma_pago ?? ""}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          >
            <option value="">— Sin especificar —</option>
            <option value="transferencia">Transferencia</option>
            <option value="cortesia">Cortesía</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="stat_pag" className="text-sm font-medium text-slate-700">
            Estado de pago
          </label>
          <select
            id="stat_pag"
            name="stat_pag"
            defaultValue={participante?.stat_pag ?? "pagado"}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          >
            <option value="pagado">Pagado</option>
            <option value="pendiente">Pendiente</option>
            <option value="cortesia">Cortesía</option>
            <option value="fallido">Fallido</option>
          </select>
        </div>
      </div>

      {!isEdit && (
        <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          <input
            type="checkbox"
            name="notificar"
            defaultChecked
            className="mt-0.5 h-4 w-4 rounded border-slate-300"
          />
          <span>
            Notificar por correo al crear (si queda Pagado o Cortesía)
            <br />
            <span className="text-xs text-slate-400">
              Desmárcalo si quieres cargarlo ahora y notificarle después,
              individual o desde &quot;Notificar a todos&quot;.
            </span>
          </span>
        </label>
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="fecha_pago" className="text-sm font-medium text-slate-700">
          Fecha de pago
        </label>
        <input
          id="fecha_pago"
          name="fecha_pago"
          type="date"
          defaultValue={participante?.fecha_pago?.slice(0, 10) ?? ""}
          className="w-48 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="notas" className="text-sm font-medium text-slate-700">
          Notas
        </label>
        <textarea
          id="notas"
          name="notas"
          rows={2}
          defaultValue={participante?.notas ?? ""}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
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
          {isPending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear participante"}
        </button>
        <Link
          href={`/admin/examenes/${examId}/participantes`}
          className="text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
