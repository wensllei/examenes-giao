import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/lib/supabase/database.types";

export type CertificadoConEventos = {
  certificado: Tables<"certificados">;
  eventos: Tables<"certificado_eventos">[];
};

/**
 * Emite (primera vez) o recertifica (si el participante ya tiene folio en
 * esta certificación) el certificado de una sesión aprobada.
 *
 * - `certificados` es el folio maestro: UNO por participante+certificación,
 *   `numero_serie` no cambia nunca una vez asignado.
 * - `certificado_eventos` es la cronología: una fila por cada emisión o
 *   recertificación. El año y el sufijo "-R{año}" del folio salen del
 *   evento MÁS RECIENTE, no de la tabla maestra.
 *
 * Idempotente: si ya existe un evento para esta misma sesión (ej. se llamó
 * dos veces por auto-notificación + aprobación manual), no duplica nada.
 */
export async function emitirCertificado(
  supabase: SupabaseClient<Database>,
  params: { idSesion: number; idCert: number }
): Promise<CertificadoConEventos | null> {
  const { data: sesion } = await supabase
    .from("exam_sesiones")
    .select("parent_part, tipo_estudiante")
    .eq("id_sesion", params.idSesion)
    .single();

  if (!sesion?.parent_part) {
    console.error("[emitirCertificado] la sesión no tiene participante asociado");
    return null;
  }

  const { data: certificacion } = await supabase
    .from("certificaciones")
    .select("prefijo, serie_inicial, sede")
    .eq("id_cert", params.idCert)
    .single();

  if (!certificacion) return null;

  const { data: existente } = await supabase
    .from("certificados")
    .select("*")
    .eq("parent_cert", params.idCert)
    .eq("parent_participante", sesion.parent_part)
    .maybeSingle();

  const ahora = new Date();
  const anio = ahora.getFullYear();
  const fechaVigencia = new Date(ahora);
  fechaVigencia.setFullYear(fechaVigencia.getFullYear() + 2);

  let certificado = existente;

  if (!certificado) {
    // Primera emisión: numero_serie correlativo por certificación.
    const { data: ultimo } = await supabase
      .from("certificados")
      .select("numero_serie")
      .eq("parent_cert", params.idCert)
      .order("numero_serie", { ascending: false })
      .limit(1)
      .maybeSingle();

    const numeroSerie = ultimo ? ultimo.numero_serie + 1 : certificacion.serie_inicial;

    const { data: nuevo, error } = await supabase
      .from("certificados")
      .insert({
        parent_cert: params.idCert,
        parent_participante: sesion.parent_part,
        prefijo: certificacion.prefijo,
        numero_serie: numeroSerie,
        tipo_estudiante: sesion.tipo_estudiante,
        sede: certificacion.sede,
      })
      .select("*")
      .single();

    if (error || !nuevo) {
      console.error("[emitirCertificado] insert certificados", error);
      return null;
    }
    certificado = nuevo;
  } else {
    // Ya tenía folio: refresca el tipo/sede por si cambiaron.
    await supabase
      .from("certificados")
      .update({ tipo_estudiante: sesion.tipo_estudiante, sede: certificacion.sede })
      .eq("id_certificado", certificado.id_certificado);
  }

  const { data: eventoExistente } = await supabase
    .from("certificado_eventos")
    .select("*")
    .eq("parent_certificado", certificado.id_certificado)
    .eq("parent_sesion", params.idSesion)
    .maybeSingle();

  if (!eventoExistente) {
    const { count: totalEventosPrevios } = await supabase
      .from("certificado_eventos")
      .select("id_evento", { count: "exact", head: true })
      .eq("parent_certificado", certificado.id_certificado);

    const { error: errorEvento } = await supabase.from("certificado_eventos").insert({
      parent_certificado: certificado.id_certificado,
      parent_sesion: params.idSesion,
      tipo_evento: totalEventosPrevios && totalEventosPrevios > 0 ? "recertificacion" : "certificacion",
      anio,
      fecha_emision: ahora.toISOString(),
      fecha_vigencia: fechaVigencia.toISOString(),
    });

    if (errorEvento) {
      console.error("[emitirCertificado] insert certificado_eventos", errorEvento);
    }
  }

  const { data: eventos } = await supabase
    .from("certificado_eventos")
    .select("*")
    .eq("parent_certificado", certificado.id_certificado)
    .order("fecha_emision", { ascending: true });

  return { certificado, eventos: eventos ?? [] };
}

export async function obtenerCertificadoDeSesion(
  supabase: SupabaseClient<Database>,
  idSesion: number
): Promise<CertificadoConEventos | null> {
  const { data: evento } = await supabase
    .from("certificado_eventos")
    .select("parent_certificado")
    .eq("parent_sesion", idSesion)
    .limit(1)
    .maybeSingle();

  if (!evento) return null;

  const { data: certificado } = await supabase
    .from("certificados")
    .select("*")
    .eq("id_certificado", evento.parent_certificado)
    .single();

  if (!certificado) return null;

  const { data: eventos } = await supabase
    .from("certificado_eventos")
    .select("*")
    .eq("parent_certificado", certificado.id_certificado)
    .order("fecha_emision", { ascending: true });

  return { certificado, eventos: eventos ?? [] };
}

/** Formato: prefijo/tipo_estudiante-año/numero_serieSede, +"-R{año}" si ya se recertificó. */
export function folioCertificado({ certificado, eventos }: CertificadoConEventos): string {
  const ultimo = eventos[eventos.length - 1];
  const anio = ultimo?.anio ?? new Date().getFullYear();
  const numero = String(certificado.numero_serie).padStart(3, "0");
  const base = `${certificado.prefijo}/${certificado.tipo_estudiante}-${anio}/${numero}${certificado.sede}`;
  return eventos.length > 1 ? `${base}-R${anio}` : base;
}

/** Vigencia del evento más reciente (emisión original o última recertificación). */
export function fechaVigenciaActual({ eventos }: CertificadoConEventos): string | null {
  return eventos[eventos.length - 1]?.fecha_vigencia ?? null;
}

/** "C2021, R2023, R2026" — historial legible para mostrar en el admin. */
export function cronologiaTexto({ eventos }: CertificadoConEventos): string {
  return eventos
    .map((e) => `${e.tipo_evento === "certificacion" ? "C" : "R"}${e.anio}`)
    .join(", ");
}
