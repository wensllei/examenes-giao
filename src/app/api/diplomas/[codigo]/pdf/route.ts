import { createAdminClient } from "@/lib/supabase/admin";
import { generarPdfDeDiplomaPorCodigo } from "@/lib/diplomas/obtener-diploma-pdf";

/**
 * Descarga PÚBLICA de un diploma — deliberadamente SIN requireAdmin(): es
 * el enlace que recibe el propio participante en su correo, no un admin
 * autenticado. Seguro porque `codigo` es un UUID no adivinable (mismo
 * criterio que /validar/[codigo] para certificados) — nadie puede
 * enumerar diplomas de otras personas a partir de este endpoint.
 *
 * Siempre con disposición "attachment": al hacer clic en el botón del
 * correo, el navegador descarga el PDF directo en vez de abrir una página.
 *
 * `nombrarPorPosicion: false` a propósito: esta es la descarga que recibe
 * el propio participante, y le sirve más ver "diploma-juan-perez.pdf" que
 * un "3.pdf" sin contexto (esa numeración es para uso interno del admin).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ codigo: string }> }
) {
  const { codigo } = await params;

  const supabase = createAdminClient();
  let resultado;
  try {
    resultado = await generarPdfDeDiplomaPorCodigo(supabase, codigo, { nombrarPorPosicion: false });
  } catch (err) {
    console.error("[diplomas/pdf público]", err);
    const mensaje = err instanceof Error ? err.message : "No se pudo generar el PDF.";
    return new Response(mensaje, { status: 500 });
  }

  if (!resultado) {
    return new Response("Diploma no encontrado.", { status: 404 });
  }

  return new Response(new Uint8Array(resultado.pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${resultado.nombreArchivo}"`,
    },
  });
}
