"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useFormToast } from "@/hooks/use-form-toast";
import type { FormActionState } from "@/lib/action-state";
import type { Campana } from "@/lib/casaruiz/campanas";

const initial: FormActionState = { error: null };

export function CampanaForm({
  campana,
  action,
}: {
  campana?: Campana;
  action: (prevState: FormActionState, formData: FormData) => Promise<FormActionState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initial);
  useFormToast(state);

  return (
    <form action={formAction} className="card flex flex-col gap-5 p-6" encType="multipart/form-data">
      <label className="flex flex-col gap-1 text-sm font-medium">
        Nombre de la campaña
        <input name="nombre" defaultValue={campana?.nombre} required className="input" placeholder="Rebajas de fin de año" />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Fecha de inicio
          <input
            name="fecha_inicio"
            type="date"
            defaultValue={campana?.fecha_inicio}
            required
            className="input font-mono-data"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Fecha de fin
          <input name="fecha_fin" type="date" defaultValue={campana?.fecha_fin} required className="input font-mono-data" />
        </label>
      </div>

      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" name="activa" defaultChecked={campana?.activa ?? true} className="h-4 w-4" />
        Campaña activa
      </label>
      <p className="-mt-3 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
        Desactívala para apagarla antes de tiempo sin borrar sus fechas ni sus productos.
      </p>

      <label className="flex flex-col gap-1 text-sm font-medium">
        Banner {campana ? "(dejar vacío para conservar el actual)" : ""}
        <input name="imagen" type="file" accept="image/*" className="input" />
      </label>
      {campana?.imagen_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={campana.imagen_url} alt={campana.nombre} className="h-32 w-full rounded-md object-cover" />
      )}

      {state.error && (
        <p className="text-sm font-medium" style={{ color: "hsl(var(--destructive))" }}>
          {state.error}
        </p>
      )}

      <div className="flex gap-3">
        <button type="submit" className="btn btn-primary" disabled={isPending}>
          {isPending ? "Guardando…" : campana ? "Guardar cambios" : "Crear campaña"}
        </button>
        <Link href="/casa-ruiz-x7f2k9/admin/promociones" className="btn btn-outline">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
