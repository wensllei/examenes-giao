import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { emitirCertificado, folioCertificado, fechaVigenciaActual } from "./certificados";
import { enviarNotificacionAprobado } from "@/lib/email/enviar-aprobado";

/**
 * Calcula puntaje/aprobado de una sesión con lo que esté calificado hasta
 * ahora (las preguntas de texto_libre sin calificar aún no cuentan ni a
 * favor ni en contra — igual que fin.php en GIAO v8). No toca
 * completado/terminado_en: se usa tanto al cerrar el examen como después,
 * cada vez que el admin califica una respuesta abierta.
 */
export async function recalcularPuntaje(
  supabase: SupabaseClient<Database>,
  idSesion: number
) {
  const { data: sesion } = await supabase
    .from("exam_sesiones")
    .select("*, examenes(puntaje_min)")
    .eq("id_sesion", idSesion)
    .single();

  if (!sesion) return null;

  const { data: respuestas } = await supabase
    .from("exam_respuestas")
    .select("es_correcta")
    .eq("parent_sesion", idSesion);

  const calificadas = (respuestas ?? []).filter((r) => r.es_correcta !== null);
  const correctas = calificadas.filter((r) => r.es_correcta === true);

  const puntaje =
    calificadas.length > 0
      ? Number(((correctas.length / calificadas.length) * 100).toFixed(2))
      : null;

  const puntajeMin = sesion.examenes?.puntaje_min ?? 70;
  const aprobado = puntaje === null ? null : puntaje >= puntajeMin;

  const { data: actualizada } = await supabase
    .from("exam_sesiones")
    .update({ puntaje, aprobado })
    .eq("id_sesion", idSesion)
    .select("*")
    .single();

  return actualizada ?? sesion;
}

/**
 * Cierra una sesión de examen: calcula el puntaje y marca
 * completado/terminado_en. Si el examen tiene `auto_calificacion` activada
 * (solo posible cuando el pool no tiene texto_libre, así que el resultado
 * ya es definitivo) además emite el certificado y notifica al participante
 * de inmediato, sin esperar revisión manual en Resultados.
 *
 * Es seguro llamarla más de una vez: si ya estaba completada, no hace nada.
 */
export async function finalizarSesion(
  supabase: SupabaseClient<Database>,
  idSesion: number
) {
  const { data: yaExiste } = await supabase
    .from("exam_sesiones")
    .select("*")
    .eq("id_sesion", idSesion)
    .single();

  if (!yaExiste || yaExiste.completado) return yaExiste;

  const actualizada = await recalcularPuntaje(supabase, idSesion);
  if (!actualizada) return actualizada;

  const { data: cerrada } = await supabase
    .from("exam_sesiones")
    .update({ completado: true, terminado_en: new Date().toISOString() })
    .eq("id_sesion", idSesion)
    .eq("completado", false) // evita condición de carrera con doble finalización
    .select("*")
    .single();

  if (!cerrada) return actualizada;

  if (cerrada.aprobado) {
    await notificarAprobadoSiAplica(supabase, idSesion);
  }

  return cerrada;
}

/**
 * Emite certificado + envía el correo de aprobación, solo si el examen
 * tiene auto_calificacion activada. Se usa tanto al finalizar automático
 * (tiempo agotado / participante termina) como llamado explícitamente
 * desde el módulo de Resultados al aprobar manualmente.
 */
export async function notificarAprobadoSiAplica(
  supabase: SupabaseClient<Database>,
  idSesion: number
) {
  const { data: sesion } = await supabase
    .from("exam_sesiones")
    .select("*, examenes(auto_calificacion, titulo, parent_cert, certificaciones(nombre)), participantes(nombre)")
    .eq("id_sesion", idSesion)
    .single();

  if (!sesion || !sesion.aprobado || !sesion.examenes?.auto_calificacion) return;
  if (sesion.resultado_notificado) return;

  await aprobarYNotificar(supabase, idSesion);
}

/**
 * Emite (o reutiliza) el certificado y manda el correo de aprobación —
 * usado tanto por la auto-calificación como por el botón manual de
 * "Notificar aprobados" en Resultados. Marca resultado_notificado.
 */
export async function aprobarYNotificar(
  supabase: SupabaseClient<Database>,
  idSesion: number
) {
  const { data: sesion } = await supabase
    .from("exam_sesiones")
    .select(
      "*, examenes(titulo, parent_cert, certificaciones(nombre)), participantes(nombre)"
    )
    .eq("id_sesion", idSesion)
    .single();

  if (!sesion || !sesion.examenes || !sesion.participantes) return false;

  const certificado = await emitirCertificado(supabase, {
    idSesion,
    idCert: sesion.examenes.parent_cert,
  });

  if (!certificado) return false;

  const fechaVigencia = fechaVigenciaActual(certificado);
  if (!fechaVigencia) return false;

  try {
    await enviarNotificacionAprobado({
      to: sesion.email_cli,
      nombre: sesion.participantes.nombre,
      tituloExamen: sesion.examenes.titulo,
      certNombre: sesion.examenes.certificaciones?.nombre ?? null,
      folio: folioCertificado(certificado),
      fechaVigencia,
    });

    await supabase
      .from("exam_sesiones")
      .update({ resultado_notificado: true })
      .eq("id_sesion", idSesion);

    return true;
  } catch (err) {
    console.error("[aprobarYNotificar] envío de correo falló", err);
    return false;
  }
}

/** Segundos restantes según el reloj del servidor — la única autoridad real. */
export function segundosRestantes(
  iniciadoEn: string,
  tiempoTotalMin: number
): number {
  const transcurridos = (Date.now() - new Date(iniciadoEn).getTime()) / 1000;
  return Math.max(0, Math.round(tiempoTotalMin * 60 - transcurridos));
}
