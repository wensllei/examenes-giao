"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FilaProducto } from "./fila-producto";
import type { Producto } from "@/lib/casaruiz/productos";

export function ProductosTabla({
  productos,
  categorias,
  clasificaciones,
  pagina,
  totalPaginas,
  busqueda,
  categoriaActual,
  clasificacionActual,
}: {
  productos: Producto[];
  categorias: string[];
  clasificaciones: string[];
  pagina: number;
  totalPaginas: number;
  busqueda: string;
  categoriaActual: string;
  clasificacionActual: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [valorBusqueda, setValorBusqueda] = useState(busqueda);

  function navegar(cambios: Record<string, string>, reiniciarPagina = true) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [clave, valor] of Object.entries(cambios)) {
      if (!valor || valor === "todas") params.delete(clave);
      else params.set(clave, valor);
    }
    if (reiniciarPagina) params.delete("pagina");
    router.push(`${pathname}?${params.toString()}`);
  }

  // Debounce: navega 400ms después de dejar de teclear, no en cada tecla.
  useEffect(() => {
    if (valorBusqueda === busqueda) return;
    const id = setTimeout(() => navegar({ q: valorBusqueda }), 400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valorBusqueda]);

  function irAPagina(nueva: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (nueva <= 1) params.delete("pagina");
    else params.set("pagina", String(nueva));
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div>
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_auto]">
        <input
          type="search"
          className="input"
          placeholder="Buscar por nombre o SKU…"
          value={valorBusqueda}
          onChange={(e) => setValorBusqueda(e.target.value)}
          aria-label="Buscar producto"
        />
        <select
          className="input sm:w-48"
          value={categoriaActual}
          onChange={(e) => navegar({ categoria: e.target.value, clasificacion: "" })}
          aria-label="Filtrar por categoría"
        >
          <option value="todas">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          className="input sm:w-48"
          value={clasificacionActual}
          onChange={(e) => navegar({ clasificacion: e.target.value })}
          aria-label="Filtrar por clasificación"
        >
          <option value="todas">Todas las clasificaciones</option>
          {clasificaciones.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="border-b text-left" style={{ borderColor: "hsl(var(--border))" }}>
              <th className="px-4 py-3 font-semibold">Producto</th>
              <th className="px-4 py-3 font-semibold">SKU</th>
              <th className="px-4 py-3 font-semibold">Categoría</th>
              <th className="px-4 py-3 font-semibold">Precio</th>
              <th className="px-4 py-3 font-semibold">Estado</th>
              <th className="px-4 py-3 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {productos.map((p) => (
              <FilaProducto key={p.id_producto} producto={p} />
            ))}
            {productos.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center" style={{ color: "hsl(var(--muted-foreground))" }}>
                  No encontramos productos con esos filtros.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPaginas > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            className="btn btn-outline"
            disabled={pagina <= 1}
            onClick={() => irAPagina(pagina - 1)}
          >
            ← Anterior
          </button>
          <span className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
            Página {pagina} de {totalPaginas}
          </span>
          <button
            type="button"
            className="btn btn-outline"
            disabled={pagina >= totalPaginas}
            onClick={() => irAPagina(pagina + 1)}
          >
            Siguiente →
          </button>
        </div>
      )}
    </div>
  );
}
