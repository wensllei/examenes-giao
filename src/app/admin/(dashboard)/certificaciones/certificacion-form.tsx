"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { Tables } from "@/lib/supabase/database.types";
import { useFormToast } from "@/hooks/use-form-toast";
import type { CertFormState } from "./actions";

const initialState: CertFormState = { error: null };

export function CertificacionForm({
  certificacion,
  action,
}: {
  certificacion?: Tables<"certificaciones">;
  action: (prevState: CertFormState, formData: FormData) => Promise<CertFormState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  useFormToast(state);
  const isEdit = Boolean(certificacion);

  return (
    <form action={formAction} className="flex max-w-lg flex-col gap-4">
      {certificacion && (
        <input type="hidden" name="id_cert" value={certificacion.id_cert} />
      )}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="nombre" className="text-sm font-medium text-slate-700">
          Nombre *
        </label>
        <input
          id="nombre"
          name="nombre"
          type="text"
          required
          defaultValue={certificacion?.nombre}
          placeholder="Auditor Interno ISO 37001"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="prefijo" className="text-sm font-medium text-slate-700">
            Prefijo *
          </label>
          <input
            id="prefijo"
            name="prefijo"
            type="text"
            required
            defaultValue={certificacion?.prefijo}
            placeholder="AI37001"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          />
          <p className="text-xs text-slate-400">
            Usado en el folio del certificado. Único, se guarda en mayúsculas.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="sede" className="text-sm font-medium text-slate-700">
            Sede
          </label>
          <input
            id="sede"
            name="sede"
            type="text"
            defaultValue={certificacion?.sede ?? "MX"}
            placeholder="MX"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="serie_inicial"
          className="text-sm font-medium text-slate-700"
        >
          Serie inicial
        </label>
        <input
          id="serie_inicial"
          name="serie_inicial"
          type="number"
          min={1}
          defaultValue={certificacion?.serie_inicial ?? 1}
          className="w-32 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
        <p className="text-xs text-slate-400">
          Número de folio con el que arranca la numeración de certificados.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="descripcion"
          className="text-sm font-medium text-slate-700"
        >
          Descripción
        </label>
        <textarea
          id="descripcion"
          name="descripcion"
          rows={3}
          defaultValue={certificacion?.descripcion ?? ""}
          placeholder="Descripción pública de la certificación."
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
          {isPending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear certificación"}
        </button>
        <Link
          href="/admin/certificaciones"
          className="text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
