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
  unidadesActivas,
  action,
}: {
  producto?: Producto;
  unidadesActivas: string[];
  action: (prevState: FormActionState, formData: FormData) => Promise<FormActionState>;
}) {
  const [state, formAction, isPending] = useActionState(action, initial);
  useFormToast(state);

  const [categoria, setCategoria] = useState(producto?.categoria ?? CATEGORIAS_CASARUIZ[0]);
  const sugerencias = CLASIFICACIONES_CASARUIZ[categoria] ?? [];
  const [unidadVenta, setUnidadVenta] = useState(producto?.unidad_venta ?? "caja");
  const [imagenesExistentes, setImagenesExistentes] = useState(producto?.imagenes ?? []);
  const [zoom, setZoom] = useState(producto?.imagen_zoom ?? 1);
  const portada = imagenesExistentes[0] ?? null;

  // El <select> solo ofrece las unidades activas en Configuración — salvo
  // que el producto ya tenga una unidad que haya quedado desactivada
  // después: esa se mantiene seleccionable para no perder el valor actual
  // al editar sin querer tocar este campo.
  const opcionesUnidad = UNIDADES_VENTA.filter(
    (u) => unidadesActivas.includes(u.valor) || u.valor === producto?.unidad_venta
  );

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
      {producto && (
        <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          La promoción se activa/desactiva desde el botón en la tabla de productos, no desde este
          formulario.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Se vende
          <select
            name="unidad_venta"
            className="input"
            value={unidadVenta}
            onChange={(e) => setUnidadVenta(e.target.value)}
          >
            {opcionesUnidad.map((u) => (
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

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Fotos</p>
        {imagenesExistentes.length > 0 && (
          <div className="flex flex-wrap gap-3">
            {imagenesExistentes.map((url) => (
              <div key={url} className="relative h-20 w-20">
                <input type="hidden" name="imagenes_existentes" value={url} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={producto?.nombre ?? "Foto del producto"} className="h-full w-full rounded-md object-cover" />
                <button
                  type="button"
                  onClick={() => setImagenesExistentes((prev) => prev.filter((u) => u !== url))}
                  className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold"
                  style={{ background: "hsl(var(--destructive))", color: "hsl(var(--destructive-foreground))" }}
                  aria-label="Quitar esta foto"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
        <input name="imagenes" type="file" accept="image/*" multiple className="input" />
        <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          Puedes seleccionar varias a la vez — se agregan a las de arriba, no las reemplazan.
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-6">
        <div className="flex flex-1 flex-col gap-2">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Acercamiento de la foto de portada
            <input
              name="imagen_zoom"
              type="range"
              min="1"
              max="3"
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full"
            />
          </label>
          <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
            Para fotos con mucho espacio en blanco alrededor del producto (ej. tomadas de lejos) —
            acércala aquí sin cambiar el tamaño de la tarjeta en el catálogo. {zoom.toFixed(2)}×
          </p>
        </div>
        {portada && (
          <div className="flex flex-col items-center gap-1">
            <div className="relative h-24 w-24 overflow-hidden rounded-md" style={{ background: "hsl(var(--muted))" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={portada}
                alt="Vista previa de la portada"
                className="h-full w-full object-cover"
                style={{ transform: `scale(${zoom})` }}
              />
            </div>
            <span className="text-[11px]" style={{ color: "hsl(var(--muted-foreground))" }}>
              Vista previa
            </span>
          </div>
        )}
      </div>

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
