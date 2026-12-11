"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import type { ItemPedido } from "@/lib/casaruiz/pedidos";

/** Guarda una copia del pedido en el momento en que el cliente da "Enviar
 * pedido por WhatsApp" — así el admin tiene registro aunque el cliente no
 * llegue a enviar el mensaje o el popup de WhatsApp se bloquee. No bloquea
 * ni puede tumbar el envío por WhatsApp: los errores solo se registran en
 * el servidor. */
export async function crearPedido(
  datos: { contacto: string; negocio: string; telefono: string; nota: string },
  items: ItemPedido[]
) {
  const supabase = createAdminClient();
  const { error } = await supabase.from("casaruiz_pedidos").insert({
    contacto: datos.contacto,
    negocio: datos.negocio,
    telefono: datos.telefono,
    nota: datos.nota.trim() || null,
    items,
  });

  if (error) {
    console.error("[crearPedido]", error);
  }
}
