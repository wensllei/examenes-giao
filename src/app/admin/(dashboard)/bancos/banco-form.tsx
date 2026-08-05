"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { Tables } from "@/lib/supabase/database.types";
import type { BancoFormState } from "./actions";

const initialState: BancoFormState = { error: null };

export function BancoForm({
  banco,
  certificaciones,
  action,
}: {
  banco?: Tables<"bancos_preguntas">;
  certificaciones: Pick<Tables<"certificaciones">, "id_cert" | "nombre">[];
  action: (prevState: BancoFormState, formData: FormData) => Promise<BancoFormState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  const isEdit = Boolean(banco);

  return (
    <form action={formAction} className="flex max-w-lg flex-col gap-4">
      {banco && <input type="hidden" name="id_banco" value={banco.id_banco} />}

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="parent_cert"
          className="text-sm font-medium text-slate-700"
        >
          Certificación *
        </label>
        <select
          id="parent_cert"
          name="parent_cert"
          required
          defaultValue={banco?.parent_cert ?? ""}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        >
          <option value="" disabled>
            Selecciona una certificación
          </option>
          {certificaciones.map((c) => (
            <option key={c.id_cert} value={c.id_cert}>
              {c.nombre}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="nombre" className="text-sm font-medium text-slate-700">
          Nombre *
        </label>
        <input
          id="nombre"
          name="nombre"
          type="text"
          required
          defaultValue={banco?.nombre}
          placeholder="Banco general — Auditor Interno ISO 37001"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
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
          defaultValue={banco?.descripcion ?? ""}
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
          {isPending ? "Guardando…" : isEdit ? "Guardar cambios" : "Crear banco"}
        </button>
        <Link
          href="/admin/bancos"
          className="text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
