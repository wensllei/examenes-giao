"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { Tables } from "@/lib/supabase/database.types";
import { useFormToast } from "@/hooks/use-form-toast";
import type { CertificadoFormState } from "../../actions";

const initialState: CertificadoFormState = { error: null };

export function CertificadoForm({
  certificado,
  certificaciones,
  volverHref,
  action,
}: {
  certificado: Tables<"certificados">;
  certificaciones: Pick<Tables<"certificaciones">, "id_cert" | "nombre">[];
  /** A dónde vuelve "Cancelar" — la lista desde la que se abrió esta edición. */
  volverHref: string;
  action: (prevState: CertificadoFormState, formData: FormData) => Promise<CertificadoFormState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initialState);
  useFormToast(state);

  return (
    <form action={formAction} className="flex max-w-xl flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="nombre" className="text-sm font-medium text-slate-700">
          Nombre *
        </label>
        <input
          id="nombre"
          name="nombre"
          type="text"
          required
          defaultValue={certificado.nombre}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-medium text-slate-700">
          Email *
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          defaultValue={certificado.email}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="parent_cert" className="text-sm font-medium text-slate-700">
          Certificación *
        </label>
        <select
          id="parent_cert"
          name="parent_cert"
          required
          defaultValue={certificado.parent_cert}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        >
          {certificaciones.map((c) => (
            <option key={c.id_cert} value={c.id_cert}>
              {c.nombre}
            </option>
          ))}
        </select>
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
            defaultValue={certificado.prefijo}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="numero_serie" className="text-sm font-medium text-slate-700">
            N.° de serie *
          </label>
          <input
            id="numero_serie"
            name="numero_serie"
            type="number"
            min={1}
            required
            defaultValue={certificado.numero_serie}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          />
          <p className="text-xs text-slate-400">
            Define el folio — cámbialo solo si sabes que no choca con otro.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="tipo_estudiante" className="text-sm font-medium text-slate-700">
            Tipo de estudiante *
          </label>
          <select
            id="tipo_estudiante"
            name="tipo_estudiante"
            required
            defaultValue={certificado.tipo_estudiante}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          >
            <option value="R">R</option>
            <option value="S">S</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="sede" className="text-sm font-medium text-slate-700">
            Sede *
          </label>
          <input
            id="sede"
            name="sede"
            type="text"
            required
            defaultValue={certificado.sede}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="parent_participante" className="text-sm font-medium text-slate-700">
          ID de participante ligado (opcional)
        </label>
        <input
          id="parent_participante"
          name="parent_participante"
          type="number"
          min={1}
          defaultValue={certificado.parent_participante ?? ""}
          placeholder="Vacío = certificado histórico sin cuenta en este sistema"
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-[#0d1b42] focus:ring-2 focus:ring-[#0d1b42]/20"
        />
        <p className="text-xs text-slate-400">
          Es el `id_participante` de la tabla de participantes — se usa para
          reconocer que un participante nuevo ya tenía este folio y así
          generar una recertificación en vez de un folio nuevo.
        </p>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          name="condicion"
          defaultChecked={certificado.condicion}
          className="h-4 w-4 rounded border-slate-300"
        />
        Activo (desmarcar = revocado/inactivo)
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
          {isPending ? "Guardando…" : "Guardar cambios"}
        </button>
        <Link
          href={volverHref}
          className="text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
