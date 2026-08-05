import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Emite el certificado para una sesión aprobada. Si el mismo participante
 * (por cualquiera de sus otros intentos) ya tiene un certificado para esta
 * certificación, NO se duplica el folio — se **renueva**: se actualizan
 * `fecha_emision`/`fecha_vigencia` sobre el certificado existente, mismo
 * número de serie. Si es la primera vez, se crea uno nuevo.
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

  let existente: Database["public"]["Tables"]["certificados"]["Row"] | null = null;

  if (sesion?.parent_part) {
    // ¿Este participante ya tiene un certificado para esta certificación,
    // emitido desde CUALQUIERA de sus intentos (incluido este)?
    const { data: sesionesParticipante } = await supabase
      .from("exam_sesiones")
      .select("id_sesion")
      .eq("parent_part", sesion.parent_part);

    const idsSesiones = (sesionesParticipante ?? []).map((s) => s.id_sesion);

    const { data } = await supabase
      .from("certificados")
      .select("*")
      .eq("parent_cert", params.idCert)
      .in("parent_sesion", idsSesiones)
      .maybeSingle();

    existente = data;
  } else {
    // Sin participante asociado (caso raro) — solo se puede comparar por
    // esta sesión exacta.
    const { data } = await supabase
      .from("certificados")
      .select("*")
      .eq("parent_cert", params.idCert)
      .eq("parent_sesion", params.idSesion)
      .maybeSingle();

    existente = data;
  }

  const fechaEmision = new Date();
  const fechaVigencia = new Date(fechaEmision);
  fechaVigencia.setFullYear(fechaVigencia.getFullYear() + 2);

  if (existente) {
    // Ya tiene folio (de esta sesión o de otro intento aprobado antes):
    // se renueva la vigencia, se conserva el número de serie/folio.
    const { data: renovado, error } = await supabase
      .from("certificados")
      .update({
        fecha_emision: fechaEmision.toISOString(),
        fecha_vigencia: fechaVigencia.toISOString(),
      })
      .eq("id_certificado", existente.id_certificado)
      .select("*")
      .single();

    if (error) {
      console.error("[emitirCertificado] renovación", error);
      return existente;
    }

    return renovado ?? existente;
  }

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
