import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { generarPdfPreviaParticipante } from "@/lib/diplomas/obtener-diploma-pdf";

/** Vista previa EN VIVO del diploma de un participante real del curso —
 * no crea ni modifica ninguna fila en `diplomas`, solo arma el PDF con los
 * datos actuales para que el admin pueda revisar cómo se va a ver antes de
 * generar el lote completo. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; idParticipante: string }> }
) {
  await requireAdmin();
  const { id, idParticipante } = await params;
  const idCurso = Number(id);
  const idPart = Number(idParticipante);

  if (!Number.isInteger(idCurso) || !Number.isInteger(idPart)) {
    return new Response("Parámetros inválidos.", { status: 400 });
  }

  const supabase = createAdminClient();
  let resultado;
  try {
    resultado = await generarPdfPreviaParticipante(supabase, idCurso, idPart);
  } catch (err) {
    console.error("[preview participante]", err);
    const mensaje = err instanceof Error ? err.message : "No se pudo generar el PDF.";
    return new Response(mensaje, { status: 500 });
  }

  if (!resultado) {
    return new Response(
      "No se pudo generar la vista previa — revisa que el curso tenga una plantilla asignada.",
      { status: 404 }
    );
  }

  return new Response(new Uint8Array(resultado.pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${resultado.nombreArchivo}"`,
    },
  });
}
