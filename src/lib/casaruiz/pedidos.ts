import type { Tables } from "@/lib/supabase/database.types";

export type Pedido = Tables<"casaruiz_pedidos">;

/** Snapshot de un producto dentro de `casaruiz_pedidos.items` — no referencia
 * casaruiz_productos por fila, así el historial no cambia si el producto se
 * edita o desactiva después del pedido. */
export type ItemPedido = {
  idProducto: number;
  sku: string;
  nombre: string;
  unidadVenta: string;
  cantidad: number;
};

export const ESTADOS_PEDIDO = [
  { valor: "pendiente", etiqueta: "Pendiente" },
  { valor: "completado", etiqueta: "Completado" },
] as const;

export function etiquetaEstadoPedido(estado: string): string {
  return ESTADOS_PEDIDO.find((e) => e.valor === estado)?.etiqueta ?? estado;
}

/** Folio visible del pedido — "CR-000123", a partir de id_pedido. Es el
 * número de orden que ve el personal al reunir el pedido y que aparece en
 * el PDF (ver pedidos/[id]/pdf/route.ts). */
export function folioPedido(idPedido: number): string {
  return `CR-${String(idPedido).padStart(6, "0")}`;
}
