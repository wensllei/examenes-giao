"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "next/link";
import { useToast } from "@/components/toast/toast-context";
import { importarProductosExcel, type ImportState } from "./actions";

const initialState: ImportState = { error: null, result: null };

export function ImportFormProductos() {
  const [state, formAction, isPending] = useActionState(importarProductosExcel, initialState);
  const { showToast } = useToast();
  const ultimo = useRef(state);

  useEffect(() => {
    if (state !== ultimo.current) {
      if (state.error) {
        showToast("error", state.error);
      } else if (state.result) {
        const { guardados, fallidos } = state.result;
        showToast(
          fallidos.length === 0 ? "success" : "error",
          `${guardados} producto${guardados === 1 ? "" : "s"} guardado${guardados === 1 ? "" : "s"}` +
            (fallidos.length > 0 ? `, ${fallidos.length} con error.` : ".")
        );
      }
    }
    ultimo.current = state;
  }, [state, showToast]);

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <form action={formAction} className="card flex flex-col gap-4 p-6">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Archivo Excel (.xlsx)
          <input
            name="file"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            required
            className="input"
          />
        </label>
        <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          Columnas: SKU, Código de barra, Nombre, Categoría, Clasificación, Precio, Unidad de venta
          (caja/unidad/kg/lb, default caja), Peso y Volumen (solo si la unidad es &quot;unidad&quot;).
          Las fotos no se importan — se agregan por producto desde su propio formulario. Si el SKU
          ya existe, ese producto se actualiza con los demás datos de la fila (sin tocar sus fotos
          ni su promoción).
        </p>

        {state.error && (
          <p className="text-sm font-medium" style={{ color: "hsl(var(--destructive))" }}>
            {state.error}
          </p>
        )}

        <div className="flex gap-3">
          <button type="submit" className="btn btn-primary" disabled={isPending}>
            {isPending ? "Importando…" : "Importar productos"}
          </button>
          <Link href="/casa-ruiz-x7f2k9/admin" className="btn btn-outline">
            Volver
          </Link>
        </div>
      </form>

      {state.result && (
        <div className="card p-4">
          <p className="text-sm font-medium">
            {state.result.guardados} producto{state.result.guardados === 1 ? "" : "s"} guardado
            {state.result.guardados === 1 ? "" : "s"} correctamente.
          </p>

          {state.result.fallidos.length > 0 && (
            <div className="mt-3">
              <p className="mb-2 text-sm font-medium" style={{ color: "hsl(var(--destructive))" }}>
                {state.result.fallidos.length} fila{state.result.fallidos.length === 1 ? "" : "s"} con
                error:
              </p>
              <ul
                className="max-h-64 space-y-1 overflow-y-auto rounded-md p-3 text-xs"
                style={{ background: "hsl(var(--destructive) / 0.08)", color: "hsl(var(--destructive))" }}
              >
                {state.result.fallidos.map((f) => (
                  <li key={f.fila}>
                    <span className="font-semibold">Fila {f.fila}:</span> {f.motivo}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {state.result.guardados > 0 && (
            <Link
              href="/casa-ruiz-x7f2k9/admin"
              className="mt-4 inline-block text-sm font-medium hover:underline"
              style={{ color: "hsl(var(--primary))" }}
            >
              Ver productos →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
