import type { createAdminClient } from "@/lib/supabase/admin";
import { generarDiplomaPdf, type CajaPdf, type FuenteId } from "./generar-diploma";
import { generarQrConCodigoPng, urlValidacion } from "@/lib/qr";

/**
 * Arma el PDF final de un diploma ya emitido (fila en `diplomas`) —
 * plantilla + datos guardados (nombre/título impresos, código de
 * validación si aplica). Se llama tanto para la descarga individual como
 * para el ZIP masivo; nunca se persiste el resultado.
 */
export async function generarPdfDeDiploma(
  supabase: ReturnType<typeof createAdminClient>,
  idCursoPart: number
): Promise<{ pdf: Uint8Array; nombreArchivo: string } | null> {
  const { data: diploma } = await supabase
    .from("diplomas")
    .select("*")
    .eq("parent_curso_part", idCursoPart)
    .maybeSingle();

  if (!diploma) return null;

  const { data: curso } = await supabase
    .from("cursos")
    .select("*, plantillas_diploma(*)")
    .eq("id_curso", diploma.parent_curso)
    .single();

  if (!curso || !curso.plantillas_diploma) return null;
  const plantilla = curso.plantillas_diploma;

  const resp = await fetch(plantilla.pdf_url);
  if (!resp.ok) return null;
  const plantillaBytes = new Uint8Array(await resp.arrayBuffer());

  const qrPngBuffer = diploma.codigo_validacion
    ? await generarQrConCodigoPng(urlValidacion(diploma.codigo_validacion), diploma.codigo_validacion)
    : null;

  const pdf = await generarDiplomaPdf({
    plantillaBytes,
    fuente: plantilla.fuente as FuenteId,
    cajaNombre: plantilla.caja_nombre as unknown as CajaPdf,
    cajaTitulo: plantilla.caja_titulo as unknown as CajaPdf | null,
    cajaFecha: plantilla.caja_fecha as unknown as CajaPdf | null,
    cajaQr: plantilla.caja_qr as unknown as CajaPdf | null,
    nombre: diploma.nombre_impreso,
    tituloCurso: diploma.titulo_curso_impreso,
    fecha: new Date(diploma.emitido_en).toLocaleDateString("es-MX", {
      dateStyle: "long",
      timeZone: "America/Mexico_City",
    }),
    qrPngBuffer,
  });

  const nombreArchivo = `diploma-${diploma.nombre_impreso
    .replace(/[^a-z0-9]+/gi, "-")
    .toLowerCase()}.pdf`;

  return { pdf, nombreArchivo };
}
