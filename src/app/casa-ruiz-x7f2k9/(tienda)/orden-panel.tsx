"use client";

import { useEffect, useState } from "react";
import { useOrden, type ItemOrden } from "./orden-context";
import { palabraUnidadVenta } from "@/lib/casaruiz/productos";
import type { ItemPedido } from "@/lib/casaruiz/pedidos";
import { crearPedido } from "./pedido-actions";

const WHATSAPP_PEDIDOS = "18133656290";

type Paso = "orden" | "datos" | "confirmado";

type DatosCliente = { contacto: string; negocio: string; telefono: string; nota: string };

function construirMensajeWhatsapp(items: ItemOrden[], datos: DatosCliente) {
  const lineas = items.map(
    (it) => `• ${it.cantidad} ${palabraUnidadVenta(it.unidadVenta, it.cantidad)} · ${it.nombre} (${it.sku})`
  );

  const partes = [
    "Pedido Casa Ruiz",
    "",
    `Contacto: ${datos.contacto}`,
    `Negocio: ${datos.negocio}`,
    `Teléfono: ${datos.telefono}`,
  ];
  if (datos.nota.trim()) partes.push(`Nota: ${datos.nota.trim()}`);
  partes.push("", "Productos:", ...lineas);

  return partes.join("\n");
}

export function OrdenPanel() {
  const { items, cambiarCantidad, quitar, vaciar, abierto, cerrarOrden } = useOrden();
  const [paso, setPaso] = useState<Paso>("orden");
  const [enlaceWhatsapp, setEnlaceWhatsapp] = useState("");

  // Cerrar (por la X, el fondo o Escape) siempre vuelve a mostrar la orden
  // la próxima vez que se abra — el reinicio vive en el propio gesto de
  // cerrar, no sincronizado desde `abierto` en un efecto aparte.
  function cerrarYReiniciar() {
    cerrarOrden();
    setTimeout(() => setPaso("orden"), 300);
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") cerrarYReiniciar();
    }
    if (abierto) document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  function enviarPedido(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const datos: DatosCliente = {
      contacto: String(formData.get("contacto") ?? "").trim(),
      negocio: String(formData.get("negocio") ?? "").trim(),
      telefono: String(formData.get("telefono") ?? "").trim(),
      nota: String(formData.get("nota") ?? ""),
    };

    const mensaje = construirMensajeWhatsapp(items, datos);
    const href = `https://wa.me/${WHATSAPP_PEDIDOS}?text=${encodeURIComponent(mensaje)}`;
    setEnlaceWhatsapp(href);
    // Abrir en el mismo gesto del submit — así el navegador no lo trata
    // como popup bloqueado. Guardar el pedido en el historial del admin no
    // se espera (fire-and-forget): si se await-eara aquí, window.open ya no
    // estaría en el mismo gesto síncrono del clic y el navegador podría
    // bloquearlo como popup.
    window.open(href, "_blank", "noopener,noreferrer");

    const itemsPedido: ItemPedido[] = items.map((it) => ({
      idProducto: it.idProducto,
      sku: it.sku,
      nombre: it.nombre,
      unidadVenta: it.unidadVenta,
      cantidad: it.cantidad,
    }));
    crearPedido(datos, itemsPedido).catch((err) => console.error("[crearPedido]", err));

    setPaso("confirmado");
    vaciar();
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
        aria-label="Tu orden"
      >
        <div className="flex items-center justify-between border-b p-4" style={{ borderColor: "hsl(var(--border))" }}>
          <h2 className="font-display text-lg font-bold">
            {paso === "confirmado" ? "Pedido enviado" : paso === "datos" ? "Tus datos" : "Tu orden"}
          </h2>
          <button
            type="button"
            onClick={cerrarYReiniciar}
            className="btn btn-ghost h-8 w-8 p-0 text-lg"
            aria-label="Cerrar orden"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {paso === "confirmado" ? (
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
                Abrimos WhatsApp con tu pedido listo para enviar. Si no se abrió, usa el botón de abajo.
              </p>
              <a href={enlaceWhatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                Abrir WhatsApp
              </a>
              <button type="button" className="btn btn-primary" onClick={cerrarYReiniciar}>
                Hacer otro pedido
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="font-display text-lg font-bold">Tu orden está vacía</p>
              <p className="text-sm" style={{ color: "hsl(var(--muted-foreground))" }}>
                Agrega productos desde el catálogo para armar tu pedido.
              </p>
            </div>
          ) : paso === "orden" ? (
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
                      {it.sku} · {palabraUnidadVenta(it.unidadVenta, 1)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="btn btn-outline h-7 w-7 p-0 text-sm"
                      onClick={() => cambiarCantidad(it.idProducto, it.cantidad - 1)}
                      aria-label={`Quitar una ${palabraUnidadVenta(it.unidadVenta, 1)} de ${it.nombre}`}
                    >
                      −
                    </button>
                    <span className="font-mono-data w-6 text-center text-sm">{it.cantidad}</span>
                    <button
                      type="button"
                      className="btn btn-outline h-7 w-7 p-0 text-sm"
                      onClick={() => cambiarCantidad(it.idProducto, it.cantidad + 1)}
                      aria-label={`Agregar una ${palabraUnidadVenta(it.unidadVenta, 1)} de ${it.nombre}`}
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
            <form id="form-datos-orden" onSubmit={enviarPedido} className="flex flex-col gap-4">
              <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                Con estos datos armamos el mensaje de WhatsApp para tu pedido.
              </p>
              <label className="flex flex-col gap-1 text-sm font-medium">
                Nombre o Persona de Contacto
                <input name="contacto" required className="input" placeholder="Nombre completo" />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium">
                Nombre del Negocio
                <input name="negocio" required className="input" placeholder="Nombre de tu negocio" />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium">
                Número Telefónico
                <input name="telefono" required type="tel" className="input font-mono-data" placeholder="813 555 0000" />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium">
                Nota (opcional)
                <textarea name="nota" className="input" rows={2} placeholder="Horario de entrega, referencias, etc." />
              </label>

              <p className="mb-1 mt-2 text-sm font-semibold">Resumen</p>
              <ul className="flex flex-col gap-1 text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
                {items.map((it) => (
                  <li key={it.idProducto} className="flex justify-between">
                    <span>{it.nombre}</span>
                    <span className="font-mono-data">
                      {it.cantidad} {palabraUnidadVenta(it.unidadVenta, it.cantidad)}
                    </span>
                  </li>
                ))}
              </ul>
            </form>
          )}
        </div>

        {items.length > 0 && paso !== "confirmado" && (
          <div className="border-t p-4" style={{ borderColor: "hsl(var(--border))" }}>
            <div className="mb-3 flex items-center justify-between text-sm">
              <span style={{ color: "hsl(var(--muted-foreground))" }}>Productos en tu orden</span>
              <span className="font-mono-data text-lg font-bold">{items.length}</span>
            </div>
            {paso === "orden" ? (
              <button type="button" className="btn btn-primary w-full" onClick={() => setPaso("datos")}>
                Continuar
              </button>
            ) : (
              <div className="flex gap-3">
                <button type="button" className="btn btn-outline" onClick={() => setPaso("orden")}>
                  Volver
                </button>
                <button type="submit" form="form-datos-orden" className="btn btn-primary flex-1">
                  Enviar pedido por WhatsApp
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
