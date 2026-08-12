import { createAdminClient } from "@/lib/supabase/admin";

// GIF transparente 1x1 — el contenido más chico posible que cualquier
// cliente de correo interpreta como imagen válida.
const PIXEL = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBTAA7",
  "base64"
);

/**
 * Pixel de seguimiento embebido en el correo de credenciales (ver
 * credencialesHtml). Público a propósito — lo carga el cliente de correo del
 * participante, no un admin autenticado. No es una fuente 100% confiable de
 * "se leyó" (depende de que el cliente cargue imágenes; algunos antivirus/
 * escáneres de correo la disparan antes de que la persona lo abra), pero es
 * la mejor señal posible sin migrar a un proveedor transaccional con
 * webhooks reales de entrega/apertura.
 *
 * Nunca debe fallar de forma visible — si el id no existe o la escritura
 * falla, igual se sirve el pixel (el correo no debe verse roto).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ idSesion: string }> }
) {
  const { idSesion } = await params;
  const id = Number(idSesion);

  if (!Number.isNaN(id)) {
    try {
      const supabase = createAdminClient();
      const { data: sesion } = await supabase
        .from("exam_sesiones")
        .select("email_visto_en, email_visto_count")
        .eq("id_sesion", id)
        .single();

      if (sesion) {
        await supabase
          .from("exam_sesiones")
          .update({
            email_visto_en: sesion.email_visto_en ?? new Date().toISOString(),
            email_visto_count: (sesion.email_visto_count ?? 0) + 1,
          })
          .eq("id_sesion", id);
      }
    } catch (err) {
      console.error("[pixel de seguimiento]", err);
    }
  }

  return new Response(PIXEL, {
    headers: {
      "Content-Type": "image/gif",
      "Content-Length": String(PIXEL.length),
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    },
  });
}
