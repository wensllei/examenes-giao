"use client";

import { useState } from "react";
import Link from "next/link";
import { useCarrito } from "../carrito-context";
import { formatoPrecio } from "@/lib/casaruiz/productos";

type EstadoCheckout = "carrito" | "pago" | "confirmado";

export default function CarritoPage() {
  const { items, cambiarCantidad, quitar, vaciar, totalPrecio } = useCarrito();
  const [estado, setEstado] = useState<EstadoCheckout>("carrito");
  const [procesando, setProcesando] = useState(false);
  const [folio, setFolio] = useState("");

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

  if (estado === "confirmado") {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
        <div className="card mx-auto flex flex-col items-center gap-4 p-10">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-full"
            style={{ background: "hsl(var(--primary) / 0.15)", color: "hsl(var(--primary))" }}
          >
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M20 6 9 17l-5-5" />
            </svg>
          </div>
          <h1 className="font-display text-2xl font-bold">¡Pedido confirmado!</h1>
          <p style={{ color: "hsl(var(--muted-foreground))" }}>
            Tu folio de confirmación es <span className="font-mono-data font-bold">{folio}</span>.
            Nos pondremos en contacto por WhatsApp para coordinar la entrega.
          </p>
          <Link href="/casa-ruiz-x7f2k9" className="btn btn-primary mt-2">
            Seguir comprando
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-2xl font-bold">Tu carrito está vacío</h1>
        <p className="mt-2" style={{ color: "hsl(var(--muted-foreground))" }}>
          Agrega productos desde el catálogo para armar tu pedido.
        </p>
        <Link href="/casa-ruiz-x7f2k9" className="btn btn-primary mt-6">
          Ir al catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-display mb-6 text-2xl font-bold">
        {estado === "carrito" ? "Tu carrito" : "Pago simulado"}
      </h1>

      {estado === "carrito" ? (
        <div className="grid gap-8 md:grid-cols-[1fr_320px]">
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

          <div className="card h-fit p-5">
            <div className="flex items-center justify-between text-sm">
              <span style={{ color: "hsl(var(--muted-foreground))" }}>Subtotal</span>
              <span className="font-mono-data font-bold">{formatoPrecio(totalPrecio)}</span>
            </div>
            <p className="mt-1 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
              Envío a coordinar por WhatsApp.
            </p>
            <button type="button" className="btn btn-primary mt-4 w-full" onClick={() => setEstado("pago")}>
              Continuar al pago
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-8 md:grid-cols-[1fr_320px]">
          <form onSubmit={confirmarPago} className="card flex flex-col gap-4 p-5">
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
            <div className="mt-2 flex gap-3">
              <button type="button" className="btn btn-outline" onClick={() => setEstado("carrito")}>
                Volver
              </button>
              <button type="submit" className="btn btn-primary flex-1" disabled={procesando}>
                {procesando ? "Procesando…" : `Pagar ${formatoPrecio(totalPrecio)}`}
              </button>
            </div>
          </form>

          <div className="card h-fit p-5">
            <p className="mb-2 text-sm font-semibold">Resumen</p>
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
            <div className="mt-3 flex items-center justify-between border-t pt-3 text-sm font-bold" style={{ borderColor: "hsl(var(--border))" }}>
              <span>Total</span>
              <span className="font-mono-data">{formatoPrecio(totalPrecio)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
