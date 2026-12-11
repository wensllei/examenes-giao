"use client";

import Link from "next/link";
import { AccionBoton } from "@/components/accion-boton";
import { formatoPrecio, sufijoUnidadVenta } from "@/lib/casaruiz/productos";
import { desactivarProducto, reactivarProducto, alternarPromocionProducto } from "../actions";
import type { Producto } from "@/lib/casaruiz/productos";

export function FilaProducto({ producto }: { producto: Producto }) {
  const portada = producto.imagenes[0] ?? null;

  return (
    <tr className="border-b last:border-0" style={{ borderColor: "hsl(var(--border))" }}>
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-md" style={{ background: "hsl(var(--muted))" }}>
            {portada ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={portada} alt={producto.nombre} className="h-full w-full object-cover" />
            ) : null}
            {producto.imagenes.length > 1 && (
              <span
                className="absolute bottom-0 right-0 rounded-tl-md px-1 text-[10px] font-bold"
                style={{ background: "hsl(var(--card) / 0.9)", color: "hsl(var(--muted-foreground))" }}
              >
                +{producto.imagenes.length - 1}
              </span>
            )}
          </div>
          <div>
            <p className="font-medium">{producto.nombre}</p>
            {producto.en_promocion && <span className="badge badge-accent mt-0.5">Promoción</span>}
          </div>
        </div>
      </td>
      <td className="font-mono-data px-4 py-3 text-xs">{producto.sku}</td>
      <td className="px-4 py-3 text-xs">
        {producto.categoria}
        <br />
        <span style={{ color: "hsl(var(--muted-foreground))" }}>{producto.clasificacion}</span>
      </td>
      <td className="font-mono-data px-4 py-3">
        {formatoPrecio(producto.precio)} <span style={{ color: "hsl(var(--muted-foreground))" }}>{sufijoUnidadVenta(producto.unidad_venta)}</span>
        {producto.unidad_venta === "unidad" && (producto.peso || producto.volumen) && (
          <>
            <br />
            <span className="text-[11px]" style={{ color: "hsl(var(--muted-foreground))" }}>
              {[producto.peso, producto.volumen].filter(Boolean).join(" · ")}
            </span>
          </>
        )}
      </td>
      <td className="px-4 py-3">
        <span className={`badge ${producto.activo ? "badge-muted" : "badge-destructive"}`}>
          {producto.activo ? "Activo" : "Desactivado"}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={`/casa-ruiz-x7f2k9/admin/productos/${producto.id_producto}/editar`}
            className="text-sm font-medium hover:underline"
            style={{ color: "hsl(var(--primary))" }}
          >
            Editar
          </Link>
          {producto.activo ? (
            <AccionBoton
              action={desactivarProducto.bind(null, producto.id_producto)}
              label="Desactivar"
              pendingLabel="Desactivando…"
              confirmMessage={`¿Desactivar "${producto.nombre}"? Dejará de mostrarse en el catálogo público.`}
              className="text-sm font-medium text-[hsl(var(--destructive))]"
              silencioso
            />
          ) : (
            <AccionBoton
              action={reactivarProducto.bind(null, producto.id_producto)}
              label="Reactivar"
              pendingLabel="Reactivando…"
              className="text-sm font-medium text-[hsl(var(--primary))]"
              silencioso
            />
          )}
          <AccionBoton
            action={alternarPromocionProducto.bind(null, producto.id_producto, !producto.en_promocion)}
            label={producto.en_promocion ? "Quitar promoción" : "Poner en promoción"}
            pendingLabel="Guardando…"
            className="text-sm font-medium"
            silencioso
          />
        </div>
      </td>
    </tr>
  );
}
