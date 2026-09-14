"use client";

import { useMemo, useState } from "react";
import type { Producto } from "@/lib/casaruiz/productos";
import { formatoPrecio, sufijoUnidadVenta } from "@/lib/casaruiz/productos";
import { useCarrito } from "./carrito-context";
import { useToast } from "@/components/toast/toast-context";

export function Catalogo({ productos }: { productos: Producto[] }) {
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

  const enPromocion = useMemo(() => productos.filter((p) => p.en_promocion), [productos]);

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
      {/* Hero */}
      <section
        className="border-b"
        style={{ borderColor: "hsl(var(--border))", background: "linear-gradient(180deg, hsl(var(--primary) / 0.08), transparent)" }}
      >
        <div className="mx-auto max-w-6xl px-4 py-14 text-center sm:px-6">
          <p className="badge badge-accent">Venta de productos mexicanos y latinoamericanos</p>
          <h1 className="font-display mt-4 text-4xl font-bold sm:text-5xl">
            El sabor de casa, a un pedido de distancia
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base" style={{ color: "hsl(var(--muted-foreground))" }}>
            Frijoles, aguas minerales, chiles secos y más — todo lo que buscas para tu cocina
            mexicana y latinoamericana, listo para pedir.
          </p>

          <div className="mx-auto mt-8 flex max-w-xl flex-col gap-3 sm:flex-row">
            <input
              type="search"
              className="input"
              placeholder="Buscar por nombre o SKU…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              aria-label="Buscar producto"
            />
          </div>
        </div>
      </section>

      {enPromocion.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="mb-5 flex items-center gap-3">
            <h2 className="font-display text-2xl font-bold">En promoción</h2>
            <span className="badge badge-accent">Ofertas activas</span>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {enPromocion.map((p) => (
              <TarjetaProducto key={p.id_producto} producto={p} />
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h2 className="font-display mb-4 text-2xl font-bold">Catálogo</h2>
        <div className="mb-6 grid grid-cols-1 gap-3 sm:max-w-md sm:grid-cols-2">
          <select
            className="input"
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
            className="input"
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

        {filtrados.length === 0 ? (
          <p className="rounded-md border border-dashed p-8 text-center text-sm" style={{ borderColor: "hsl(var(--border))", color: "hsl(var(--muted-foreground))" }}>
            No encontramos productos con esos filtros.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {filtrados.map((p) => (
              <TarjetaProducto key={p.id_producto} producto={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function TarjetaProducto({ producto }: { producto: Producto }) {
  const { agregar } = useCarrito();
  const { showToast } = useToast();

  function handleAgregar() {
    agregar({
      idProducto: producto.id_producto,
      sku: producto.sku,
      nombre: producto.nombre,
      precio: producto.precio,
      imagenUrl: producto.imagen_url,
    });
    // No se abre el carrito automáticamente: así se puede seguir agregando
    // varios productos seguidos sin que el panel se interponga cada vez —
    // solo se actualiza el badge de cantidad y se confirma con un toast.
    showToast("success", `${producto.nombre} agregado al carrito.`);
  }

  return (
    <div className="card flex flex-col overflow-hidden">
      <div className="relative aspect-square w-full" style={{ background: "hsl(var(--muted))" }}>
        {producto.imagen_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={producto.imagen_url} alt={producto.nombre} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
            Sin imagen
          </div>
        )}
        {producto.en_promocion && <span className="badge badge-accent absolute left-2 top-2">Promoción</span>}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="font-mono-data text-[11px]" style={{ color: "hsl(var(--muted-foreground))" }}>
          {producto.sku}
        </p>
        <h3 className="text-sm font-semibold leading-tight">{producto.nombre}</h3>
        <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          {producto.categoria} · {producto.clasificacion}
        </p>
        {producto.unidad_venta === "unidad" && (producto.peso || producto.volumen) && (
          <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
            {[producto.peso, producto.volumen].filter(Boolean).join(" · ")}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="font-mono-data text-base font-bold" style={{ color: "hsl(var(--primary))" }}>
            {formatoPrecio(producto.precio)}{" "}
            <span className="text-xs font-normal" style={{ color: "hsl(var(--muted-foreground))" }}>
              {sufijoUnidadVenta(producto.unidad_venta)}
            </span>
          </span>
          <button type="button" className="btn btn-primary px-3 py-1.5 text-xs" onClick={handleAgregar}>
            Agregar
          </button>
        </div>
      </div>
    </div>
  );
}
