"use client";

import { useEffect, useState } from "react";
import { useCarrito } from "./carrito-context";
import { formatoPrecio } from "@/lib/casaruiz/productos";

type EstadoCheckout = "carrito" | "pago" | "confirmado";

export function CarritoPanel() {
  const { items, cambiarCantidad, quitar, vaciar, totalPrecio, abierto, cerrarCarrito } = useCarrito();
  const [estado, setEstado] = useState<EstadoCheckout>("carrito");
  const [procesando, setProcesando] = useState(false);
  const [folio, setFolio] = useState("");

  // Cerrar (por la X, el fondo o Escape) siempre vuelve a mostrar el
  // carrito la próxima vez que se abra — el reinicio vive en el propio
  // gesto de cerrar, no sincronizado desde `abierto` en un efecto aparte.
  function cerrarYReiniciar() {
    cerrarCarrito();
    setTimeout(() => setEstado("carrito"), 300);
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") cerrarYReiniciar();
    }
    if (abierto) document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  function confirmarPago(e: React.FormEvent) {
    e.preventDefault();
    setProcesando(true);
    // Pasarela simulada — no procesa ningún cargo real.
    setTimeout(() => {
      const nuevoFolio = `CR-${Date.now().toString(36).toUpperCase()}`;
      setFolio(nuevoFolio);
      setEstado("confirmado");
      setProcesando(false);
      vaciar();
    }, 1200);
  }

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity ${abierto ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={cerrarYReiniciar}
        aria-hidden="true"
      />
      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col shadow-2xl transition-transform duration-300 ${abierto ? "translate-x-0" : "translate-x-full"}`}
        style={{ background: "hsl(var(--card))", color: "hsl(var(--card-foreground))" }}
        role="dialog"
        aria-modal="true"
        aria-label="Carrito de pedido"
      >
        <div className="flex items-center justify-between border-b p-4" style={{ borderColor: "hsl(var(--border))" }}>
          <h2 className="font-display text-lg font-bold">
            {estado === "confirmado" ? "Pedido confirmado" : estado === "pago" ? "Pago simulado" : "Tu carrito"}
          </h2>
          <button
            type="button"
            onClick={cerrarYReiniciar}
            className="btn btn-ghost h-8 w-8 p-0 text-lg"
            aria-label="Cerrar carrito"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {estado === "confirmado" ? (
            <div className="flex flex-col items-center gap-4 py-10 text-center">
              <div
                className="flex h-14 w-14 items-center justify-center rounded-full"
                style={{ background: "hsl(var(--primary) / 0.15)", color: "hsl(var(--primary))" }}
              >
                <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </div>
              <p style={{ color: "hsl(var(--muted-foreground))" }}>
                Tu folio de confirmación es <span className="font-mono-data font-bold">{folio}</span>.
                Nos pondremos en contacto por WhatsApp para coordinar la entrega.
              </p>
              <button type="button" className="btn btn-primary" onClick={cerrarYReiniciar}>
                Seguir comprando
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="font-display text-lg font-bold">Tu carrito está vacío</p>
              <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                Agrega productos desde el catálogo para armar tu pedido.
              </p>
            </div>
          ) : estado === "carrito" ? (
            <ul className="flex flex-col gap-3">
              {items.map((it) => (
                <li key={it.idProducto} className="card flex items-center gap-3 p-3">
                  <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-md" style={{ background: "hsl(var(--muted))" }}>
                    {it.imagenUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={it.imagenUrl} alt={it.nombre} className="h-full w-full object-cover" />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{it.nombre}</p>
                    <p className="font-mono-data text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                      {it.sku} · {formatoPrecio(it.precio)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="btn btn-outline h-7 w-7 p-0 text-sm"
                      onClick={() => cambiarCantidad(it.idProducto, it.cantidad - 1)}
                      aria-label={`Quitar una unidad de ${it.nombre}`}
                    >
                      −
                    </button>
                    <span className="font-mono-data w-6 text-center text-sm">{it.cantidad}</span>
                    <button
                      type="button"
                      className="btn btn-outline h-7 w-7 p-0 text-sm"
                      onClick={() => cambiarCantidad(it.idProducto, it.cantidad + 1)}
                      aria-label={`Agregar una unidad de ${it.nombre}`}
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    className="text-xs font-semibold"
                    style={{ color: "hsl(var(--destructive))" }}
                    onClick={() => quitar(it.idProducto)}
                  >
                    Quitar
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <form id="form-pago-carrito" onSubmit={confirmarPago} className="flex flex-col gap-4">
              <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                Esta es una simulación de pago — no se procesa ningún cargo real.
              </p>
              <label className="flex flex-col gap-1 text-sm font-medium">
                Nombre en la tarjeta
                <input required className="input" placeholder="Como aparece en la tarjeta" />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium">
                Número de tarjeta
                <input required className="input font-mono-data" placeholder="4242 4242 4242 4242" maxLength={19} />
              </label>
              <div className="grid grid-cols-2 gap-4">
                <label className="flex flex-col gap-1 text-sm font-medium">
                  Vencimiento
                  <input required className="input font-mono-data" placeholder="MM/AA" maxLength={5} />
                </label>
                <label className="flex flex-col gap-1 text-sm font-medium">
                  CVV
                  <input required className="input font-mono-data" placeholder="123" maxLength={4} />
                </label>
              </div>

              <p className="mb-1 mt-2 text-sm font-semibold">Resumen</p>
              <ul className="flex flex-col gap-1 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                {items.map((it) => (
                  <li key={it.idProducto} className="flex justify-between">
                    <span>
                      {it.cantidad}× {it.nombre}
                    </span>
                    <span className="font-mono-data">{formatoPrecio(it.precio * it.cantidad)}</span>
                  </li>
                ))}
              </ul>
            </form>
          )}
        </div>

        {items.length > 0 && estado !== "confirmado" && (
          <div className="border-t p-4" style={{ borderColor: "hsl(var(--border))" }}>
            <div className="mb-3 flex items-center justify-between text-sm">
              <span style={{ color: "hsl(var(--muted-foreground))" }}>Total</span>
              <span className="font-mono-data text-lg font-bold">{formatoPrecio(totalPrecio)}</span>
            </div>
            {estado === "carrito" ? (
              <button type="button" className="btn btn-primary w-full" onClick={() => setEstado("pago")}>
                Continuar al pago
              </button>
            ) : (
              <div className="flex gap-3">
                <button type="button" className="btn btn-outline" onClick={() => setEstado("carrito")}>
                  Volver
                </button>
                <button type="submit" form="form-pago-carrito" className="btn btn-primary flex-1" disabled={procesando}>
                  {procesando ? "Procesando…" : `Pagar ${formatoPrecio(totalPrecio)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
