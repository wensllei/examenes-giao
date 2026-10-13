import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { generarPdfDeDiplomaPorCodigo } from "@/lib/diplomas/obtener-diploma-pdf";

/** Descarga o vista (según `?ver=1`) de un diploma individual — por su
 * `codigo_diploma` (UUID), no por el id secuencial del participante. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; codigo: string }> }
) {
  await requireAdmin();
  const { codigo } = await params;
  const ver = new URL(request.url).searchParams.get("ver") === "1";

  const supabase = createAdminClient();
  let resultado;
  try {
    resultado = await generarPdfDeDiplomaPorCodigo(supabase, codigo);
  } catch (err) {
    console.error("[diplomas/pdf]", err);
    const mensaje = err instanceof Error ? err.message : "No se pudo generar el PDF.";
    return new Response(mensaje, { status: 500 });
  }

  if (!resultado) {
    return new Response("Diploma no encontrado.", { status: 404 });
  }

  return new Response(new Uint8Array(resultado.pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${ver ? "inline" : "attachment"}; filename="${resultado.nombreArchivo}"`,
    },
  });
}
