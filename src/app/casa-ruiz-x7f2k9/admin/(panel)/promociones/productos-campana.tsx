"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/toast/toast-context";
import {
  agregarProductoCampana,
  buscarProductosParaCampana,
  quitarProductoCampana,
  type ProductoBusqueda,
} from "./actions";

type ProductoAsociado = { id_producto: number; nombre: string; sku: string; imagenes: string[] };

export function ProductosCampana({
  idCampana,
  productosIniciales,
}: {
  idCampana: number;
  productosIniciales: ProductoAsociado[];
}) {
  const { showToast } = useToast();
  const [asociados, setAsociados] = useState(productosIniciales);
  const [busqueda, setBusqueda] = useState("");
  const [resultados, setResultados] = useState<ProductoBusqueda[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [pendienteId, setPendienteId] = useState<number | null>(null);

  useEffect(() => {
    let cancelado = false;
    setBuscando(true);
    const id = setTimeout(async () => {
      const res = await buscarProductosParaCampana(busqueda, idCampana);
      if (!cancelado) {
        setResultados(res);
        setBuscando(false);
      }
    }, 300);
    return () => {
      cancelado = true;
      clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busqueda, asociados]);

  async function agregar(producto: ProductoBusqueda) {
    setPendienteId(producto.id_producto);
    const resultado = await agregarProductoCampana(idCampana, producto.id_producto);
    setPendienteId(null);
    if (resultado.success) {
      setAsociados((prev) => [...prev, producto]);
      setResultados((prev) => prev.filter((p) => p.id_producto !== producto.id_producto));
    }
    showToast(resultado.success ? "success" : "error", resultado.message ?? "");
  }

  async function quitar(idProducto: number) {
    setPendienteId(idProducto);
    const resultado = await quitarProductoCampana(idCampana, idProducto);
    setPendienteId(null);
    if (resultado.success) {
      setAsociados((prev) => prev.filter((p) => p.id_producto !== idProducto));
    }
    showToast(resultado.success ? "success" : "error", resultado.message ?? "");
  }

  return (
    <div className="card flex flex-col gap-5 p-6">
      <div>
        <h2 className="font-display mb-1 text-lg font-bold">Productos de la campaña</h2>
        <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
          {asociados.length} producto(s) asociado(s).
        </p>
      </div>

      {asociados.length > 0 && (
        <ul className="flex flex-col gap-2">
          {asociados.map((p) => (
            <li key={p.id_producto} className="flex items-center gap-3 rounded-md border p-2" style={{ borderColor: "hsl(var(--border))" }}>
              <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-md" style={{ background: "hsl(var(--muted))" }}>
                {p.imagenes[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imagenes[0]} alt={p.nombre} className="h-full w-full object-cover" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{p.nombre}</p>
                <p className="font-mono-data text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                  {p.sku}
                </p>
              </div>
              <button
                type="button"
                onClick={() => quitar(p.id_producto)}
                disabled={pendienteId === p.id_producto}
                className="text-sm font-medium"
                style={{ color: "hsl(var(--destructive))" }}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="border-t pt-4" style={{ borderColor: "hsl(var(--border))" }}>
        <input
          type="search"
          className="input"
          placeholder="Buscar producto por nombre o SKU para agregar…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          aria-label="Buscar producto para agregar a la campaña"
        />

        {buscando ? (
          <p className="mt-3 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
            Buscando…
          </p>
        ) : resultados.length > 0 ? (
          <ul className="mt-3 flex flex-col gap-2">
            {resultados.map((p) => (
              <li key={p.id_producto} className="flex items-center gap-3 rounded-md border p-2" style={{ borderColor: "hsl(var(--border))" }}>
                <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-md" style={{ background: "hsl(var(--muted))" }}>
                  {p.imagenes[0] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.imagenes[0]} alt={p.nombre} className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{p.nombre}</p>
                  <p className="font-mono-data text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                    {p.sku}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => agregar(p)}
                  disabled={pendienteId === p.id_producto}
                  className="btn btn-primary h-7 w-7 p-0 text-base leading-none"
                  aria-label={`Agregar ${p.nombre} a la campaña`}
                >
                  +
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
            {busqueda ? "No encontramos productos con esa búsqueda." : "Escribe para buscar productos."}
          </p>
        )}
      </div>
    </div>
  );
}
