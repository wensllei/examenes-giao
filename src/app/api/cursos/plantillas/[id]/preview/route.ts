import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { generarDiplomaPdf, type CajaPdf, type CajaTexto, type FuenteId } from "@/lib/diplomas/generar-diploma";
import { generarQrConCodigoPng, urlValidacion } from "@/lib/qr";

/** PDF de muestra (texto de relleno) para revisar el resultado de las
 * cajas configuradas en el picker antes de usar la plantilla en un curso real. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await requireAdmin();
  const { id } = await params;
  const idPlantilla = Number(id);

  const supabase = createAdminClient();
  const { data: plantilla } = await supabase
    .from("plantillas_diploma")
    .select("*")
    .eq("id_plantilla", idPlantilla)
    .single();

  if (!plantilla) {
    return new Response("Plantilla no encontrada.", { status: 404 });
  }

  const resp = await fetch(plantilla.pdf_url);
  if (!resp.ok) {
    return new Response("No se pudo leer el PDF de la plantilla.", { status: 500 });
  }
  const plantillaBytes = new Uint8Array(await resp.arrayBuffer());

  const codigoEjemplo = "00000000-0000-4000-8000-000000000000";
  const qrPngBuffer = plantilla.caja_qr
    ? await generarQrConCodigoPng(urlValidacion(codigoEjemplo), codigoEjemplo, 400)
    : null;

  let pdfBytes: Uint8Array;
  try {
    pdfBytes = await generarDiplomaPdf({
      plantillaBytes,
      fuente: plantilla.fuente as FuenteId,
      fuenteCustomNombre: plantilla.fuente_custom_nombre,
      fuenteCustomUrl: plantilla.fuente_custom_url,
      cajaNombre: plantilla.caja_nombre as unknown as CajaPdf,
      cajaTitulo: plantilla.caja_titulo as unknown as CajaPdf | null,
      cajaFecha: plantilla.caja_fecha as unknown as CajaPdf | null,
      cajaQr: plantilla.caja_qr as unknown as CajaPdf | null,
      cajasTexto: plantilla.cajas_texto as unknown as CajaTexto[],
      nombre: "Nombre de Ejemplo Completo",
      tituloCurso: "Título del curso de ejemplo",
      fecha: new Date().toLocaleDateString("es-MX", {
        dateStyle: "long",
        timeZone: "America/Mexico_City",
      }),
      qrPngBuffer,
    });
  } catch (err) {
    console.error("[preview plantilla]", err);
    const mensaje = err instanceof Error ? err.message : "No se pudo generar el PDF.";
    return new Response(mensaje, { status: 500 });
  }

  return new Response(new Uint8Array(pdfBytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="vista-previa-${plantilla.nombre}.pdf"`,
    },
  });
}
