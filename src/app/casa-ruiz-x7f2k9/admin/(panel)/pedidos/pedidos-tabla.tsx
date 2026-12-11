"use client";

import { useMemo, useState } from "react";
import { FilaPedido } from "./fila-pedido";
import type { Pedido } from "@/lib/casaruiz/pedidos";

export function PedidosTabla({
  pedidos,
  requierePassword,
  requiereGuia,
}: {
  pedidos: Pedido[];
  requierePassword: boolean;
  requiereGuia: boolean;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("todos");

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return pedidos.filter((p) => {
      if (estado !== "todos" && p.estado !== estado) return false;
      if (
        q &&
        !p.contacto.toLowerCase().includes(q) &&
        !p.negocio.toLowerCase().includes(q) &&
        !p.telefono.includes(q)
      )
        return false;
      return true;
    });
  }, [pedidos, busqueda, estado]);

  return (
    <div>
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
        <input
          type="search"
          className="input"
          placeholder="Buscar por contacto, negocio o teléfono…"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          aria-label="Buscar pedido"
        />
        <select
          className="input sm:w-48"
          value={estado}
          onChange={(e) => setEstado(e.target.value)}
          aria-label="Filtrar por estado"
        >
          <option value="todos">Todos los estados</option>
          <option value="pendiente">Pendiente</option>
          <option value="completado">Completado</option>
        </select>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="border-b text-left" style={{ borderColor: "hsl(var(--border))" }}>
              <th className="px-4 py-3 font-semibold">Orden</th>
              <th className="px-4 py-3 font-semibold">Cliente</th>
              <th className="px-4 py-3 font-semibold">Productos</th>
              <th className="px-4 py-3 font-semibold">Estado</th>
              <th className="px-4 py-3 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtrados.map((p) => (
              <FilaPedido
                key={p.id_pedido}
                pedido={p}
                requierePassword={requierePassword}
                requiereGuia={requiereGuia}
              />
            ))}
            {filtrados.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center" style={{ color: "hsl(var(--muted-foreground))" }}>
                  {pedidos.length === 0 ? "Aún no hay pedidos." : "No encontramos pedidos con esos filtros."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
