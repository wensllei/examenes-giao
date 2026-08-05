import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Emite el certificado para una sesión aprobada, o reutiliza el que ya
 * exista si el mismo participante (por cualquiera de sus otros intentos)
 * ya tiene uno para esta certificación — evita folios duplicados para la
 * misma persona, igual que GIAO v8 ("Evita duplicar certificado si el
 * participante ya tiene uno para esa certificación").
 *
 * Numeración: correlativo por certificación, arrancando en `serie_inicial`
 * si todavía no hay ninguno emitido. Vigencia: 2 años desde la emisión.
 */
export async function emitirCertificado(
  supabase: SupabaseClient<Database>,
  params: { idSesion: number; idCert: number }
) {
  const { data: sesion } = await supabase
    .from("exam_sesiones")
    .select("parent_part")
    .eq("id_sesion", params.idSesion)
    .single();

  // ¿Ya existe un certificado para este participante en esta certificación
  // (emitido a partir de otro intento)? Si sí, no se duplica.
  if (sesion?.parent_part) {
    const { data: otrasSesiones } = await supabase
      .from("exam_sesiones")
      .select("id_sesion")
      .eq("parent_part", sesion.parent_part);

    const idsSesiones = (otrasSesiones ?? []).map((s) => s.id_sesion);

    const { data: existente } = await supabase
      .from("certificados")
      .select("*")
      .eq("parent_cert", params.idCert)
      .in("parent_sesion", idsSesiones)
      .maybeSingle();

    if (existente) return existente;
  }

  // ¿Ya existe específicamente para esta sesión? (idempotencia si se llama
  // dos veces, ej. auto-notificación + aprobación manual del admin.)
  const { data: existentePorSesion } = await supabase
    .from("certificados")
    .select("*")
    .eq("parent_cert", params.idCert)
    .eq("parent_sesion", params.idSesion)
    .maybeSingle();

  if (existentePorSesion) return existentePorSesion;

  const { data: certificacion } = await supabase
    .from("certificaciones")
    .select("prefijo, serie_inicial")
    .eq("id_cert", params.idCert)
    .single();

  if (!certificacion) return null;

  const { data: ultimo } = await supabase
    .from("certificados")
    .select("numero_serie")
    .eq("parent_cert", params.idCert)
    .order("numero_serie", { ascending: false })
    .limit(1)
    .maybeSingle();

  const numeroSerie = ultimo
    ? ultimo.numero_serie + 1
    : certificacion.serie_inicial;

  const fechaEmision = new Date();
  const fechaVigencia = new Date(fechaEmision);
  fechaVigencia.setFullYear(fechaVigencia.getFullYear() + 2);

  const { data: nuevo, error } = await supabase
    .from("certificados")
    .insert({
      parent_cert: params.idCert,
      parent_sesion: params.idSesion,
      prefijo: certificacion.prefijo,
      numero_serie: numeroSerie,
      fecha_emision: fechaEmision.toISOString(),
      fecha_vigencia: fechaVigencia.toISOString(),
    })
    .select("*")
    .single();

  if (error) {
    console.error("[emitirCertificado]", error);
    return null;
  }

  return nuevo;
}

export function folioCertificado(certificado: {
  prefijo: string;
  numero_serie: number;
}) {
  return `${certificado.prefijo}-${String(certificado.numero_serie).padStart(5, "0")}`;
}
