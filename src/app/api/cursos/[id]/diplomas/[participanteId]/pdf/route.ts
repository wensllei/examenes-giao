import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { generarPdfDeDiploma } from "@/lib/diplomas/obtener-diploma-pdf";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; participanteId: string }> }
) {
  await requireAdmin();
  const { participanteId } = await params;
  const idParticipante = Number(participanteId);

  const supabase = createAdminClient();
  const resultado = await generarPdfDeDiploma(supabase, idParticipante);

  if (!resultado) {
    return new Response("Diploma no encontrado o todavía no generado.", { status: 404 });
  }

  return new Response(new Uint8Array(resultado.pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${resultado.nombreArchivo}"`,
    },
  });
}
