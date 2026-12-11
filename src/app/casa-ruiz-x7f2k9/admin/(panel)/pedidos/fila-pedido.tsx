"use client";

import { AccionBoton } from "@/components/accion-boton";
import { marcarPedidoPendiente } from "../../actions";
import { palabraUnidadVenta } from "@/lib/casaruiz/productos";
import { folioPedido, type Pedido, type ItemPedido } from "@/lib/casaruiz/pedidos";
import { CompletarPedidoBoton } from "./completar-pedido-boton";

export function FilaPedido({
  pedido,
  requierePassword,
  requiereGuia,
}: {
  pedido: Pedido;
  requierePassword: boolean;
  requiereGuia: boolean;
}) {
  const items = (pedido.items as ItemPedido[] | null) ?? [];
  const completado = pedido.estado === "completado";

  return (
    <tr className="border-b last:border-0 align-top" style={{ borderColor: "hsl(var(--border))" }}>
      <td className="whitespace-nowrap px-4 py-3">
        <p className="font-mono-data text-sm font-bold">{folioPedido(pedido.id_pedido)}</p>
        <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          {new Date(pedido.created_at).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" })}
        </p>
      </td>
      <td className="px-4 py-3">
        <p className="font-medium">{pedido.contacto}</p>
        <p className="text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          {pedido.negocio}
        </p>
        <p className="font-mono-data text-xs" style={{ color: "hsl(var(--muted-foreground))" }}>
          {pedido.telefono}
        </p>
      </td>
      <td className="px-4 py-3 text-xs">
        <ul className="flex flex-col gap-0.5">
          {items.map((it, i) => (
            <li key={i}>
              {it.cantidad} {palabraUnidadVenta(it.unidadVenta, it.cantidad)} · {it.nombre}
            </li>
          ))}
        </ul>
        {pedido.nota && (
          <p className="mt-1 italic" style={{ color: "hsl(var(--muted-foreground))" }}>
            {pedido.nota}
          </p>
        )}
        {pedido.guia_despacho && (
          <p className="font-mono-data mt-1" style={{ color: "hsl(var(--muted-foreground))" }}>
            Guía: {pedido.guia_despacho}
          </p>
        )}
      </td>
      <td className="px-4 py-3">
        <span className={`badge ${completado ? "badge-muted" : "badge-accent"}`}>
          {completado ? "Completado" : "Pendiente"}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-3">
            <a
              href={`/casa-ruiz-x7f2k9/admin/pedidos/${pedido.id_pedido}/pdf`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium hover:underline"
              style={{ color: "hsl(var(--primary))" }}
            >
              Imprimir PDF
            </a>
            <a
              href={`/casa-ruiz-x7f2k9/admin/pedidos/${pedido.id_pedido}/pdf?precios=1`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium hover:underline"
              style={{ color: "hsl(var(--muted-foreground))" }}
            >
              Cotización
            </a>
          </div>
          {completado ? (
            <AccionBoton
              action={marcarPedidoPendiente.bind(null, pedido.id_pedido)}
              label="Marcar como pendiente"
              pendingLabel="Guardando…"
              className="text-sm font-medium"
              silencioso
            />
          ) : (
            <CompletarPedidoBoton
              idPedido={pedido.id_pedido}
              requierePassword={requierePassword}
              requiereGuia={requiereGuia}
            />
          )}
        </div>
      </td>
    </tr>
  );
}
