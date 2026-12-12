"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import type { Producto } from "@/lib/casaruiz/productos";
import { etiquetaUnidadVenta } from "@/lib/casaruiz/productos";
import type { Campana } from "@/lib/casaruiz/campanas";
import { useOrden } from "./orden-context";
import { useToast } from "@/components/toast/toast-context";

type CampanaConProductos = { campana: Campana; productos: Producto[] };

export function Catalogo({ productos, campanas }: { productos: Producto[]; campanas: CampanaConProductos[] }) {
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState("todas");
  const [clasificacion, setClasificacion] = useState("todas");
  const [vista, setVista] = useState<"cuadros" | "lista">("cuadros");

  const categorias = useMemo(
    () => Array.from(new Set(productos.map((p) => p.categoria))).sort(),
    [productos]
  );
  const clasificaciones = useMemo(() => {
    const base = categoria === "todas" ? productos : productos.filter((p) => p.categoria === categoria);
    return Array.from(new Set(base.map((p) => p.clasificacion))).sort();
  }, [productos, categoria]);

  const idsEnPromocion = useMemo(() => {
    const set = new Set<number>();
    for (const { productos: prods } of campanas) {
      for (const p of prods) set.add(p.id_producto);
    }
    return set;
  }, [campanas]);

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
      {/* El banner de campaña (si hay alguna activa) va primero, antes que
       * el Hero — si no hay campaña, el Hero queda igual que antes, siendo
       * lo primero que se ve después del navbar. Con varias campañas, se
       * muestra una a la vez (carrusel con puntos), nunca apiladas. */}
      <CarruselCampanas campanas={campanas} />

      {/* Hero — con el buscador, justo antes de que empiece el catálogo. */}
      <section
        className="border-b"
        style={{ borderColor: "hsl(var(--border))", background: "linear-gradient(180deg, hsl(var(--primary) / 0.08), transparent)" }}
      >
        <div className="mx-auto max-w-6xl px-4 py-14 text-center sm:px-6">
          <p className="badge badge-accent">Venta de productos mexicanos y latinoamericanos</p>
          <h1 className="font-display mt-4 text-4xl font-bold sm:text-5xl">
            Productos 100% mexicanos, venta al mayoreo y menudeo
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

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold">Catálogo</h2>
          <div className="flex items-center gap-1 rounded-md border p-1" style={{ borderColor: "hsl(var(--border))" }}>
            <button
              type="button"
              onClick={() => setVista("cuadros")}
              className="flex h-8 w-8 items-center justify-center rounded"
              style={vista === "cuadros" ? { background: "hsl(var(--primary) / 0.12)", color: "hsl(var(--primary))" } : { color: "hsl(var(--muted-foreground))" }}
              aria-label="Ver en cuadros"
              aria-pressed={vista === "cuadros"}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="3" y="3" width="8" height="8" rx="1.5" />
                <rect x="13" y="3" width="8" height="8" rx="1.5" />
                <rect x="3" y="13" width="8" height="8" rx="1.5" />
                <rect x="13" y="13" width="8" height="8" rx="1.5" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setVista("lista")}
              className="flex h-8 w-8 items-center justify-center rounded"
              style={vista === "lista" ? { background: "hsl(var(--primary) / 0.12)", color: "hsl(var(--primary))" } : { color: "hsl(var(--muted-foreground))" }}
              aria-label="Ver en lista"
              aria-pressed={vista === "lista"}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        <div className="mb-6 flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 sm:max-w-md sm:grid-cols-2">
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
        </div>

        {filtrados.length === 0 ? (
          <p className="rounded-md border border-dashed p-8 text-center text-sm" style={{ borderColor: "hsl(var(--border))", color: "hsl(var(--muted-foreground))" }}>
            No encontramos productos con esos filtros.
          </p>
        ) : vista === "cuadros" ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {filtrados.map((p) => (
              <TarjetaProducto key={p.id_producto} producto={p} enPromocion={idsEnPromocion.has(p.id_producto)} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filtrados.map((p) => (
              <FilaProductoLista key={p.id_producto} producto={p} enPromocion={idsEnPromocion.has(p.id_producto)} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function TarjetaProducto({ producto, enPromocion }: { producto: Producto; enPromocion: boolean }) {
  const { agregar } = useOrden();
  const { showToast } = useToast();
  const portada = producto.imagenes[0] ?? null;

  function handleAgregar() {
    agregar({
      idProducto: producto.id_producto,
      sku: producto.sku,
      nombre: producto.nombre,
      unidadVenta: producto.unidad_venta,
      imagenUrl: portada,
    });
    // No se abre la orden automáticamente: así se puede seguir agregando
    // varios productos seguidos sin que el panel se interponga cada vez —
    // solo se actualiza el badge de cantidad y se confirma con un toast.
    showToast("success", `${producto.nombre} agregado a tu orden.`);
  }

  return (
    <div className="card flex flex-col overflow-hidden">
      <div className="relative aspect-square w-full overflow-hidden" style={{ background: "hsl(var(--muted))" }}>
        {portada ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={portada}
            alt={producto.nombre}
            className="h-full w-full object-cover"
            style={{ transform: `scale(${producto.imagen_zoom})` }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
            Sin imagen
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        {/* Siempre se reserva el espacio del badge (visible u oculto) para
         * que una tarjeta en promoción no quede más alta que sus vecinas
         * en la misma fila del grid. */}
        <span className={`badge badge-accent self-start ${enPromocion ? "" : "invisible"}`} aria-hidden={!enPromocion}>
          Promoción
        </span>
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
          <span className="badge" style={{ color: "hsl(var(--muted-foreground))" }}>
            Se vende por {etiquetaUnidadVenta(producto.unidad_venta).toLowerCase()}
          </span>
          <button
            type="button"
            className="btn btn-primary h-7 w-7 p-0 text-base leading-none"
            onClick={handleAgregar}
            aria-label={`Agregar ${producto.nombre} a tu orden`}
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
}

/** Fila horizontal para la vista de lista — mismo contenido que la tarjeta
 * de cuadros, acomodado en una sola línea en vez de un cuadro. */
function FilaProductoLista({ producto, enPromocion }: { producto: Producto; enPromocion: boolean }) {
  const { agregar } = useOrden();
  const { showToast } = useToast();
  const portada = producto.imagenes[0] ?? null;

  function handleAgregar() {
    agregar({
      idProducto: producto.id_producto,
      sku: producto.sku,
      nombre: producto.nombre,
      unidadVenta: producto.unidad_venta,
      imagenUrl: portada,
    });
    showToast("success", `${producto.nombre} agregado a tu orden.`);
  }

  return (
    <div className="card flex items-center gap-4 p-3">
      <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md" style={{ background: "hsl(var(--muted))" }}>
        {portada ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={portada}
            alt={producto.nombre}
            className="h-full w-full object-cover"
            style={{ transform: `scale(${producto.imagen_zoom})` }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[10px]" style={{ color: "hsl(var(--muted-foreground))" }}>
            Sin imagen
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {enPromocion && <span className="badge badge-accent">Promoción</span>}
          <h3 className="truncate text-sm font-semibold leading-tight">{producto.nombre}</h3>
        </div>
        <p className="font-mono-data text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          {producto.sku} · {producto.categoria} · {producto.clasificacion}
        </p>
      </div>

      <span className="hidden text-xs sm:inline" style={{ color: "hsl(var(--muted-foreground))" }}>
        Se vende por {etiquetaUnidadVenta(producto.unidad_venta).toLowerCase()}
      </span>

      <button
        type="button"
        className="btn btn-primary h-8 w-8 flex-shrink-0 p-0 text-base leading-none"
        onClick={handleAgregar}
        aria-label={`Agregar ${producto.nombre} a tu orden`}
      >
        +
      </button>
    </div>
  );
}

/** Tarjeta chica para las secciones de campaña — más columnas por fila,
 * menos texto (el badge "Promoción" ya está en el encabezado de la
 * sección, no hace falta repetirlo por tarjeta). */
function TarjetaProductoCompacta({ producto }: { producto: Producto }) {
  const { agregar } = useOrden();
  const { showToast } = useToast();
  const portada = producto.imagenes[0] ?? null;

  function handleAgregar() {
    agregar({
      idProducto: producto.id_producto,
      sku: producto.sku,
      nombre: producto.nombre,
      unidadVenta: producto.unidad_venta,
      imagenUrl: portada,
    });
    showToast("success", `${producto.nombre} agregado a tu orden.`);
  }

  return (
    <div className="card flex flex-col overflow-hidden">
      <div className="relative aspect-square w-full overflow-hidden" style={{ background: "hsl(var(--muted))" }}>
        {portada ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={portada}
            alt={producto.nombre}
            className="h-full w-full object-cover"
            style={{ transform: `scale(${producto.imagen_zoom})` }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[10px]" style={{ color: "hsl(var(--muted-foreground))" }}>
            Sin imagen
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-0.5 p-2">
        <h3 className="text-xs font-semibold leading-tight" style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
          {producto.nombre}
        </h3>
        <div className="mt-auto flex items-center justify-between pt-1">
          <span className="font-mono-data text-[10px]" style={{ color: "hsl(var(--muted-foreground))" }}>
            {producto.sku}
          </span>
          <button
            type="button"
            className="btn btn-primary h-6 w-6 p-0 text-sm leading-none"
            onClick={handleAgregar}
            aria-label={`Agregar ${producto.nombre} a tu orden`}
          >
            +
          </button>
        </div>
      </div>
    </div>
  );
}

const AVANCE_AUTOMATICO_MS = 6000;

/** Varias campañas activas se muestran una a la vez, nunca apiladas — los
 * puntos y flechas sobre el banner cambian cuál se ve, igual que un
 * carrusel de hero de Mercado Libre. Avanza sola cada
 * AVANCE_AUTOMATICO_MS; un `setTimeout` (no `setInterval`) reprogramado en
 * cada cambio de índice hace que un clic manual también reinicie la
 * cuenta, en vez de competir con el avance automático. */
function CarruselCampanas({ campanas }: { campanas: CampanaConProductos[] }) {
  const [indice, setIndice] = useState(0);

  useEffect(() => {
    if (campanas.length <= 1) return;
    const id = setTimeout(() => {
      setIndice((i) => (i + 1) % campanas.length);
    }, AVANCE_AUTOMATICO_MS);
    return () => clearTimeout(id);
  }, [indice, campanas.length]);

  if (campanas.length === 0) return null;
  const actual = campanas[Math.min(indice, campanas.length - 1)];

  return (
    <SeccionCampana
      // La key fuerza a React a montar la sección de nuevo en cada cambio
      // de campaña — así la animación de aparición (en casaruiz.css) se
      // reproduce cada vez, no solo la primera.
      key={actual.campana.id_campana}
      campana={actual.campana}
      productos={actual.productos}
      indicadores={
        campanas.length > 1 ? { total: campanas.length, actual: indice, onCambiar: setIndice } : undefined
      }
    />
  );
}

/** Una campaña: banner de fondo a todo lo ancho con degradado hacia abajo
 * (para que no corte en seco contra el fondo de la página), carrusel de
 * sus productos, y un botón "Ver todos" que abre una ventana con el grid
 * completo. */
function SeccionCampana({
  campana,
  productos,
  indicadores,
}: {
  campana: Campana;
  productos: Producto[];
  indicadores?: { total: number; actual: number; onCambiar: (i: number) => void };
}) {
  const [modalAbierto, setModalAbierto] = useState(false);

  return (
    <section className="campana-animada relative mb-4">
      {campana.imagen_url && (
        <div className="relative aspect-[4/1] w-full overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={campana.imagen_url} alt={campana.nombre} className="h-full w-full object-cover object-top" />
          <div
            className="absolute inset-x-0 bottom-0 h-16 sm:h-24"
            style={{ background: "linear-gradient(to bottom, transparent, hsl(var(--background)) 90%)" }}
          />
          {indicadores && (
            <>
              <button
                type="button"
                onClick={() => indicadores.onCambiar((indicadores.actual - 1 + indicadores.total) % indicadores.total)}
                className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-lg shadow-md sm:left-4"
                style={{ background: "rgba(0,0,0,0.35)", color: "#fff" }}
                aria-label="Campaña anterior"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => indicadores.onCambiar((indicadores.actual + 1) % indicadores.total)}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-lg shadow-md sm:right-4"
                style={{ background: "rgba(0,0,0,0.35)", color: "#fff" }}
                aria-label="Siguiente campaña"
              >
                ›
              </button>
              <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 sm:bottom-5">
                {Array.from({ length: indicadores.total }).map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => indicadores.onCambiar(i)}
                    className="h-2 w-2 rounded-full transition-opacity"
                    style={{ background: "#fff", opacity: i === indicadores.actual ? 1 : 0.45 }}
                    aria-label={`Ver campaña ${i + 1} de ${indicadores.total}`}
                    aria-current={i === indicadores.actual}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-5 sm:px-6">
        <div className="mb-4 flex items-center gap-3">
          <h2 className="font-display text-2xl font-bold">{campana.nombre}</h2>
          <span className="badge badge-accent">Promoción</span>
        </div>

        <CarruselProductos productos={productos} onVerTodos={() => setModalAbierto(true)} />
      </div>

      {modalAbierto && (
        <ModalCampana campana={campana} productos={productos} onClose={() => setModalAbierto(false)} />
      )}
    </section>
  );
}

/** Fila horizontal con scroll — flechas izquierda/derecha que desplazan el
 * contenedor, y un último cuadro "Ver todos" al final. */
function CarruselProductos({ productos, onVerTodos }: { productos: Producto[]; onVerTodos: () => void }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  function desplazar(direccion: 1 | -1) {
    scrollRef.current?.scrollBy({ left: direccion * 300, behavior: "smooth" });
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => desplazar(-1)}
        className="btn btn-outline absolute left-0 top-1/2 z-10 h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full p-0 shadow-md"
        style={{ background: "hsl(var(--card))" }}
        aria-label="Ver productos anteriores"
      >
        ‹
      </button>

      <div
        ref={scrollRef}
        className="scrollbar-hidden flex gap-3 overflow-x-auto scroll-smooth pb-1"
        style={{ scrollSnapType: "x mandatory" }}
      >
        {productos.map((p) => (
          <div key={p.id_producto} className="w-32 flex-shrink-0 sm:w-40" style={{ scrollSnapAlign: "start" }}>
            <TarjetaProductoCompacta producto={p} />
          </div>
        ))}
        <div className="flex w-32 flex-shrink-0 sm:w-40" style={{ scrollSnapAlign: "start" }}>
          <button
            type="button"
            onClick={onVerTodos}
            className="card flex flex-1 flex-col items-center justify-center gap-2 p-3 text-center text-sm font-semibold"
            style={{ color: "hsl(var(--primary))" }}
          >
            <span className="text-2xl">→</span>
            Ver todos
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => desplazar(1)}
        className="btn btn-outline absolute right-0 top-1/2 z-10 h-9 w-9 -translate-y-1/2 translate-x-1/2 rounded-full p-0 shadow-md"
        style={{ background: "hsl(var(--card))" }}
        aria-label="Ver más productos"
      >
        ›
      </button>
    </div>
  );
}

/** Ventana con el grid completo de productos de una campaña — se abre con
 * "Ver todos" del carrusel. */
function ModalCampana({
  campana,
  productos,
  onClose,
}: {
  campana: Campana;
  productos: Producto[];
  onClose: () => void;
}) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/50" onClick={onClose} aria-hidden="true" />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="card flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label={campana.nombre}
        >
          <div className="flex items-center justify-between border-b p-4" style={{ borderColor: "hsl(var(--border))" }}>
            <h2 className="font-display text-lg font-bold">{campana.nombre}</h2>
            <button type="button" onClick={onClose} className="btn btn-ghost h-8 w-8 p-0 text-lg" aria-label="Cerrar">
              ×
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {productos.map((p) => (
                <TarjetaProducto key={p.id_producto} producto={p} enPromocion />
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
