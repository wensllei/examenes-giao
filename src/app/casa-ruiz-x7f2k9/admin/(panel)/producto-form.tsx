"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useFormToast } from "@/hooks/use-form-toast";
import type { FormActionState } from "@/lib/action-state";
import type { Producto } from "@/lib/casaruiz/productos";
import { CATEGORIAS_CASARUIZ, CLASIFICACIONES_CASARUIZ, UNIDADES_VENTA } from "@/lib/casaruiz/productos";

const initial: FormActionState = { error: null };

export function ProductoForm({
  producto,
  action,
}: {
  producto?: Producto;
  action: (prevState: FormActionState, formData: FormData) => Promise<FormActionState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initial);
  useFormToast(state);

  const [categoria, setCategoria] = useState(producto?.categoria ?? CATEGORIAS_CASARUIZ[0]);
  const sugerencias = CLASIFICACIONES_CASARUIZ[categoria] ?? [];
  const [unidadVenta, setUnidadVenta] = useState(producto?.unidad_venta ?? "unidad");

  return (
    <form action={formAction} className="card flex flex-col gap-5 p-6" encType="multipart/form-data">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-medium">
          SKU
          <input name="sku" defaultValue={producto?.sku} required className="input font-mono-data" placeholder="CR-1001" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Código de barra
          <input
            name="codigo_barra"
            defaultValue={producto?.codigo_barra}
            required
            className="input font-mono-data"
            placeholder="7501112223301"
          />
        </label>
      </div>

      <label className="flex flex-col gap-1 text-sm font-medium">
        Nombre del producto
        <input name="nombre" defaultValue={producto?.nombre} required className="input" placeholder="Frijol Cranberry" />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Categoría
          <select
            name="categoria"
            className="input"
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
          >
            {CATEGORIAS_CASARUIZ.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Clasificación
          <input
            name="clasificacion"
            defaultValue={producto?.clasificacion}
            required
            className="input"
            placeholder="Leguminosas"
            list="clasificaciones-sugeridas"
          />
          <datalist id="clasificaciones-sugeridas">
            {sugerencias.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Precio (USD)
          <input
            name="precio"
            type="number"
            step="0.01"
            min="0"
            defaultValue={producto?.precio}
            required
            className="input font-mono-data"
            placeholder="3.99"
          />
        </label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium">
          <input type="checkbox" name="en_promocion" defaultChecked={producto?.en_promocion} className="h-4 w-4" />
          Activar promoción para este producto
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Se vende
          <select
            name="unidad_venta"
            className="input"
            value={unidadVenta}
            onChange={(e) => setUnidadVenta(e.target.value)}
          >
            {UNIDADES_VENTA.map((u) => (
              <option key={u.valor} value={u.valor}>
                {u.etiqueta}
              </option>
            ))}
          </select>
        </label>
        {unidadVenta === "unidad" && (
          <>
            <label className="flex flex-col gap-1 text-sm font-medium">
              Peso de la unidad
              <input
                name="peso"
                defaultValue={producto?.peso ?? ""}
                className="input"
                placeholder="355 g"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              Volumen de la unidad
              <input
                name="volumen"
                defaultValue={producto?.volumen ?? ""}
                className="input"
                placeholder="355 ml"
              />
            </label>
          </>
        )}
      </div>

      <label className="flex flex-col gap-1 text-sm font-medium">
        Imagen {producto ? "(dejar vacío para conservar la actual)" : ""}
        <input name="imagen" type="file" accept="image/*" className="input" />
      </label>
      {producto?.imagen_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={producto.imagen_url} alt={producto.nombre} className="h-24 w-24 rounded-md object-cover" />
      )}

      {state.error && (
        <p className="text-sm font-medium" style={{ color: "hsl(var(--destructive))" }}>
          {state.error}
        </p>
      )}

      <div className="flex gap-3">
        <button type="submit" className="btn btn-primary" disabled={isPending}>
          {isPending ? "Guardando…" : producto ? "Guardar cambios" : "Agregar producto"}
        </button>
        <Link href="/casa-ruiz-x7f2k9/admin" className="btn btn-outline">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
