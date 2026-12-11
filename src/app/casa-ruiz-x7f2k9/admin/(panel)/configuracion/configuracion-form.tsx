"use client";

import { useActionState } from "react";
import { useFormToast } from "@/hooks/use-form-toast";
import type { FormActionState } from "@/lib/action-state";
import type { ConfigCasaRuiz } from "@/lib/casaruiz/config";
import { UNIDADES_VENTA } from "@/lib/casaruiz/productos";

const initial: FormActionState = { error: null };

export function ConfiguracionForm({
  config,
  action,
}: {
  config: ConfigCasaRuiz;
  action: (prevState: FormActionState, formData: FormData) => Promise<FormActionState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initial);
  useFormToast(state);

  return (
    <form action={formAction} className="flex flex-col gap-6">
      <section className="card p-6">
        <h2 className="font-display mb-1 text-lg font-bold">Unidades de venta activas</h2>
        <p className="mb-4 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
          Solo las unidades marcadas aquí se podrán elegir al crear o editar un producto. No cambia
          productos ya guardados con una unidad que desmarques.
        </p>
        <div className="flex flex-col gap-2">
          {UNIDADES_VENTA.map((u) => (
            <label key={u.valor} className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                name="unidades_activas"
                value={u.valor}
                defaultChecked={config.unidades_activas.includes(u.valor)}
                className="h-4 w-4"
              />
              {u.etiqueta}
            </label>
          ))}
        </div>
      </section>

      <section className="card p-6">
        <h2 className="font-display mb-1 text-lg font-bold">Completar pedidos</h2>
        <p className="mb-4 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
          Marcar un pedido como completado siempre pide confirmación. Puedes exigir además:
        </p>
        <div className="flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              name="completar_requiere_password"
              defaultChecked={config.completar_requiere_password}
              className="h-4 w-4"
            />
            Contraseña del administrador
          </label>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              name="completar_requiere_guia"
              defaultChecked={config.completar_requiere_guia}
              className="h-4 w-4"
            />
            Número de guía de despacho
          </label>
        </div>
      </section>

      {state.error && (
        <p className="text-sm font-medium" style={{ color: "hsl(var(--destructive))" }}>
          {state.error}
        </p>
      )}

      <button type="submit" className="btn btn-primary self-start" disabled={isPending}>
        {isPending ? "Guardando…" : "Guardar configuración"}
      </button>
    </form>
  );
}
