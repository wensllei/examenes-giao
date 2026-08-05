import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Cierra una sesión de examen: calcula el puntaje con lo que ya está
 * calificado (igual que fin.php en GIAO v8 — las preguntas de texto_libre
 * sin calificar aún no cuentan ni a favor ni en contra) y marca
 * completado/terminado_en. Se llama tanto cuando el participante termina
 * voluntariamente como cuando el servidor detecta que el tiempo se agotó.
 *
 * Es seguro llamarla más de una vez: si ya estaba completada, no hace nada.
 */
export async function finalizarSesion(
  supabase: SupabaseClient<Database>,
  idSesion: number
) {
  const { data: sesion } = await supabase
    .from("exam_sesiones")
    .select("*, examenes(puntaje_min)")
    .eq("id_sesion", idSesion)
    .single();

  if (!sesion || sesion.completado) return sesion;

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
    .update({
      completado: true,
      terminado_en: new Date().toISOString(),
      puntaje,
      aprobado,
    })
    .eq("id_sesion", idSesion)
    .eq("completado", false) // evita condición de carrera con doble finalización
    .select("*")
    .single();

  return actualizada ?? sesion;
}

/** Segundos restantes según el reloj del servidor — la única autoridad real. */
export function segundosRestantes(
  iniciadoEn: string,
  tiempoTotalMin: number
): number {
  const transcurridos = (Date.now() - new Date(iniciadoEn).getTime()) / 1000;
  return Math.max(0, Math.round(tiempoTotalMin * 60 - transcurridos));
}
