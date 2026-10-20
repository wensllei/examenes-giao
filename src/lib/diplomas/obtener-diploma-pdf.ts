import type { createAdminClient } from "@/lib/supabase/admin";
import { generarDiplomaPdf, type CajaPdf, type CajaTexto, type FuenteId } from "./generar-diploma";
import { generarQrConCodigoPng, urlValidacion } from "@/lib/qr";

type FilaDiploma = {
  id_diploma: number;
  parent_curso: number;
  parent_curso_part: number;
  nombre_impreso: string;
  titulo_curso_impreso: string;
  codigo_validacion: string | null;
  emitido_en: string;
};

/**
 * Arma el PDF final de un diploma ya emitido — plantilla + datos guardados
 * (nombre/título impresos, código de validación si aplica). Se llama tanto
 * para la descarga/vista individual como para el ZIP masivo; nunca se
 * persiste el resultado.
 */
async function generarPdfDesdeFila(
  supabase: ReturnType<typeof createAdminClient>,
  diploma: FilaDiploma,
  opciones: { nombrarPorPosicion: boolean } = { nombrarPorPosicion: true }
): Promise<{ pdf: Uint8Array; nombreArchivo: string } | null> {
  const { data: curso } = await supabase
    .from("cursos")
    .select("*, plantillas_diploma(*)")
    .eq("id_curso", diploma.parent_curso)
    .single();

  if (!curso || !curso.plantillas_diploma) return null;
  const plantilla = curso.plantillas_diploma;

  const nombrePorPersona = `diploma-${diploma.nombre_impreso
    .replace(/[^a-z0-9]+/gi, "-")
    .toLowerCase()}.pdf`;

  // Nombre del archivo = posición del participante en la lista completa del
  // curso (orden de inserción = orden de las filas del Excel importado) —
  // para la descarga individual del admin y el ZIP masivo. El correo al
  // participante, en cambio, sigue usando su nombre (más claro para la
  // persona que lo recibe que un "3.pdf" sin contexto).
  let nombreArchivo = nombrePorPersona;
  if (opciones.nombrarPorPosicion) {
    const { data: ordenCurso } = await supabase
      .from("curso_participantes")
      .select("id_participante")
      .eq("parent_curso", diploma.parent_curso)
      .order("id_participante", { ascending: true });
    const posicion = (ordenCurso ?? []).findIndex((p) => p.id_participante === diploma.parent_curso_part);
    if (posicion >= 0) nombreArchivo = `${posicion + 1}.pdf`;
  }

  const resp = await fetch(plantilla.pdf_url);
  if (!resp.ok) return null;
  const plantillaBytes = new Uint8Array(await resp.arrayBuffer());

  const qrPngBuffer = diploma.codigo_validacion
    ? await generarQrConCodigoPng(urlValidacion(diploma.codigo_validacion), diploma.codigo_validacion)
    : null;

  const pdf = await generarDiplomaPdf({
    plantillaBytes,
    fuente: plantilla.fuente as FuenteId,
    fuenteCustomNombre: plantilla.fuente_custom_nombre,
    fuenteCustomUrl: plantilla.fuente_custom_url,
    cajaNombre: plantilla.caja_nombre as unknown as CajaPdf | null,
    cajaTitulo: plantilla.caja_titulo as unknown as CajaPdf | null,
    cajaFecha: plantilla.caja_fecha as unknown as CajaPdf | null,
    cajaQr: plantilla.caja_qr as unknown as CajaPdf | null,
    cajasTexto: plantilla.cajas_texto as unknown as CajaTexto[],
    nombre: diploma.nombre_impreso,
    tituloCurso: diploma.titulo_curso_impreso,
    fecha: new Date(diploma.emitido_en).toLocaleDateString("es-MX", {
      dateStyle: "long",
      timeZone: "America/Mexico_City",
    }),
    qrPngBuffer,
  });

  return { pdf, nombreArchivo };
}

/** Para el ZIP masivo — selección hecha por el admin con checkboxes
 * (ids internos de participante, nunca expuestos en una URL compartible). */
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
  return generarPdfDesdeFila(supabase, diploma);
}

/** Para la descarga/vista individual — por `codigo_diploma` (UUID), no por
 * el id secuencial del participante. `nombrarPorPosicion` en false lo usa
 * la descarga pública del correo (quiere el nombre de la persona, no "N.pdf"). */
export async function generarPdfDeDiplomaPorCodigo(
  supabase: ReturnType<typeof createAdminClient>,
  codigoDiploma: string,
  opciones: { nombrarPorPosicion: boolean } = { nombrarPorPosicion: true }
): Promise<{ pdf: Uint8Array; nombreArchivo: string } | null> {
  const { data: diploma } = await supabase
    .from("diplomas")
    .select("*")
    .eq("codigo_diploma", codigoDiploma)
    .maybeSingle();

  if (!diploma) return null;
  return generarPdfDesdeFila(supabase, diploma, opciones);
}

const CODIGO_PREVIA_EJEMPLO = "00000000-0000-4000-8000-000000000000";

/**
 * Vista previa EN VIVO de un participante real — a diferencia de
 * generarPdfDe*, no requiere (ni crea) una fila en `diplomas`: lee
 * directamente `curso_participantes` + `cursos`, así el admin puede ver
 * exactamente cómo va a salir el diploma de cualquier persona de la lista
 * antes de generar los 300. Si el participante ya tiene un diploma emitido
 * se reutiliza su código de validación real (mismo QR que saldrá impreso);
 * si no, se usa un código de ejemplo fijo solo para previsualizar el QR —
 * nunca se guarda nada.
 */
export async function generarPdfPreviaParticipante(
  supabase: ReturnType<typeof createAdminClient>,
  idCurso: number,
  idParticipante: number
): Promise<{ pdf: Uint8Array; nombreArchivo: string } | null> {
  const { data: curso } = await supabase
    .from("cursos")
    .select("*, plantillas_diploma(*)")
    .eq("id_curso", idCurso)
    .single();

  if (!curso || !curso.plantillas_diploma) return null;
  const plantilla = curso.plantillas_diploma;

  const { data: participante } = await supabase
    .from("curso_participantes")
    .select("*")
    .eq("id_participante", idParticipante)
    .eq("parent_curso", idCurso)
    .maybeSingle();

  if (!participante) return null;

  const resp = await fetch(plantilla.pdf_url);
  if (!resp.ok) return null;
  const plantillaBytes = new Uint8Array(await resp.arrayBuffer());

  let codigoQr: string | null = null;
  let fecha = new Date();
  if (curso.validado_por_inaciep) {
    const { data: diplomaExistente } = await supabase
      .from("diplomas")
      .select("codigo_validacion, emitido_en")
      .eq("parent_curso_part", idParticipante)
      .maybeSingle();
    codigoQr = diplomaExistente?.codigo_validacion ?? CODIGO_PREVIA_EJEMPLO;
    if (diplomaExistente?.emitido_en) fecha = new Date(diplomaExistente.emitido_en);
  }

  const qrPngBuffer = codigoQr ? await generarQrConCodigoPng(urlValidacion(codigoQr), codigoQr) : null;

  const pdf = await generarDiplomaPdf({
    plantillaBytes,
    fuente: plantilla.fuente as FuenteId,
    fuenteCustomNombre: plantilla.fuente_custom_nombre,
    fuenteCustomUrl: plantilla.fuente_custom_url,
    cajaNombre: plantilla.caja_nombre as unknown as CajaPdf | null,
    cajaTitulo: plantilla.caja_titulo as unknown as CajaPdf | null,
    cajaFecha: plantilla.caja_fecha as unknown as CajaPdf | null,
    cajaQr: plantilla.caja_qr as unknown as CajaPdf | null,
    cajasTexto: plantilla.cajas_texto as unknown as CajaTexto[],
    nombre: participante.nombre,
    tituloCurso: curso.titulo,
    fecha: fecha.toLocaleDateString("es-MX", { dateStyle: "long", timeZone: "America/Mexico_City" }),
    qrPngBuffer,
  });

  const nombreArchivo = `vista-previa-${participante.nombre
    .replace(/[^a-z0-9]+/gi, "-")
    .toLowerCase()}.pdf`;

  return { pdf, nombreArchivo };
}
