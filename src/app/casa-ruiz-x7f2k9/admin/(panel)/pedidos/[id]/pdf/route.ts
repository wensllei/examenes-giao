import { idAdminActual } from "@/lib/casaruiz/admin-session";
import { createAdminClient } from "@/lib/supabase/admin";
import { folioPedido, type ItemPedido } from "@/lib/casaruiz/pedidos";
import { generarPdfPedido } from "@/lib/casaruiz/pedido-pdf";

/** PDF de un pedido — lista para preparar (default) o cotización con
 * precios actuales si `?precios=1`. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await idAdminActual())) {
    return new Response("No autorizado.", { status: 401 });
  }

  const { id } = await params;
  const idPedido = Number(id);
  if (!Number.isInteger(idPedido)) {
    return new Response("Pedido inválido.", { status: 400 });
  }

  const conPrecios = new URL(request.url).searchParams.get("precios") === "1";

  const supabase = createAdminClient();
  const { data: pedido } = await supabase
    .from("casaruiz_pedidos")
    .select("*")
    .eq("id_pedido", idPedido)
    .maybeSingle();

  if (!pedido) {
    return new Response("Pedido no encontrado.", { status: 404 });
  }

  let precios: Map<number, number> | undefined;
  if (conPrecios) {
    const items = (pedido.items as ItemPedido[] | null) ?? [];
    const idsProducto = [...new Set(items.map((it) => it.idProducto))];
    const { data: productos } = await supabase
      .from("casaruiz_productos")
      .select("id_producto, precio")
      .in("id_producto", idsProducto);
    precios = new Map((productos ?? []).map((p) => [p.id_producto, p.precio]));
  }

  const pdf = await generarPdfPedido(pedido, precios);

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${folioPedido(idPedido)}${conPrecios ? "-cotizacion" : ""}.pdf"`,
    },
  });
}
