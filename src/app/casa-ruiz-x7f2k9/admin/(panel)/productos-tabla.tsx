"use client";

import { useMemo, useState } from "react";
import { FilaProducto } from "./fila-producto";
import type { Producto } from "@/lib/casaruiz/productos";

export function ProductosTabla({ productos }: { productos: Producto[] }) {
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState("todas");
  const [clasificacion, setClasificacion] = useState("todas");

  const categorias = useMemo(
    () => Array.from(new Set(productos.map((p) => p.categoria))).sort(),
    [productos]
  );
  const clasificaciones = useMemo(() => {
    const base = categoria === "todas" ? productos : productos.filter((p) => p.categoria === categoria);
    return Array.from(new Set(base.map((p) => p.clasificacion))).sort();
  }, [productos, categoria]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return productos.filter((p) => {
      if (categoria !== "todas" && p.categoria !== categoria) return false;
      if (clasificacion !== "todas" && p.clasificacion !== clasificacion) return false;
      if (q && !p.nombre.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [productos, busqueda, categoria, clasificacion]);

  return (
    <div>
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_auto]">
        <input
          type="search"
          className="input"
          placeholder="Buscar por nombre o SKU…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          aria-label="Buscar producto"
        />
        <select
          className="input sm:w-48"
          value={categoria}
          onChange={(e) => {
            setCategoria(e.target.value);
            setClasificacion("todas");
          }}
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
          value={clasificacion}
          onChange={(e) => setClasificacion(e.target.value)}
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
            {filtrados.map((p) => (
              <FilaProducto key={p.id_producto} producto={p} />
            ))}
            {filtrados.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center" style={{ color: "hsl(var(--muted-foreground))" }}>
                  {productos.length === 0 ? "Aún no hay productos." : "No encontramos productos con esos filtros."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
