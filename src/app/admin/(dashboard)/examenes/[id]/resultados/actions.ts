"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { recalcularPuntaje, aprobarYNotificar } from "@/lib/exam/finalizar";
import { emitirCertificado } from "@/lib/exam/certificados";
import type { ActionState } from "@/lib/action-state";

/**
 * Marca aprobado/desaprobado una sesión. NO envía correo — solo el botón
 * "Notificar aprobados" dispara el email (pedido explícito: marcar es
 * silencioso, notificar es un paso aparte y deliberado). Sí asigna el folio
 * de certificado de inmediato al aprobar, para que quede listo cuando se
 * decida notificar.
 *
 * Solo se puede aprobar/desaprobar una sesión que el participante YA
 * INICIÓ (iniciado_en no nulo) — sin importar si la terminó o no. Una
 * sesión "sin iniciar" (nunca presentó) no tiene nada que calificar.
 */
export async function marcarAprobado(
  idSesion: number,
  examId: number,
  aprobado: boolean,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: sesion } = await supabase
    .from("exam_sesiones")
    .select("parent_exam, iniciado_en")
    .eq("id_sesion", idSesion)
    .single();

  if (!sesion) {
    return { success: false, message: "No se encontró la sesión." };
  }

  if (!sesion.iniciado_en) {
    return {
      success: false,
      message: "El participante todavía no inició el examen.",
    };
  }

  await supabase.from("exam_sesiones").update({ aprobado }).eq("id_sesion", idSesion);

  if (aprobado) {
    const { data: examen } = await supabase
      .from("examenes")
      .select("parent_cert")
      .eq("id_exam", sesion.parent_exam)
      .single();

    if (examen) {
      await emitirCertificado(supabase, { idSesion, idCert: examen.parent_cert });
    }
  }

  revalidatePath(`/admin/examenes/${examId}/resultados`);

  return {
    success: true,
    message: aprobado ? "Marcado como aprobado." : "Marcado como no aprobado.",
  };
}

export async function marcarAprobadoMasivo(
  examId: number,
  aprobado: boolean,
  formData: FormData
) {
  await requireAdmin();

  const ids = formData
    .getAll("sesion_ids")
    .map((v) => Number(v))
    .filter((n) => !Number.isNaN(n));

  const dummyState: ActionState = { success: true, message: null };
  let ok = 0;
  for (const idSesion of ids) {
    const r = await marcarAprobado(idSesion, examId, aprobado, dummyState, formData);
    if (r.success) ok++;
  }

  return {
    success: ok === ids.length,
    message:
      ids.length === 0
        ? "No seleccionaste ningún participante."
        : `${ok} de ${ids.length} sesiones actualizadas.`,
  };
}

/**
 * Confirma la aprobación masiva DESPUÉS de que el admin revisó la vista
 * previa de folios/nombres en /resultados/revisar (los certificados se
 * imprimen físicamente — no se aprueba en lote sin revisar antes).
 */
export async function confirmarAprobacionMasiva(
  examId: number,
  idsSesion: number[],
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const dummyState: ActionState = { success: true, message: null };
  const dummyFormData = new FormData();
  let ok = 0;

  for (const idSesion of idsSesion) {
    const r = await marcarAprobado(idSesion, examId, true, dummyState, dummyFormData);
    if (r.success) ok++;
  }

  revalidatePath(`/admin/examenes/${examId}/resultados`);

  return {
    success: ok === idsSesion.length,
    message: `${ok} de ${idsSesion.length} certificados emitidos y aprobados.`,
  };
}

/**
 * Envía el correo de aprobación (con folio de certificado) a TODOS los
 * intentos de este examen marcados como aprobado que todavía no se les
 * haya notificado — sin importar si estaban seleccionados en la tabla.
 */
export async function notificarAprobados(
  examId: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: sesiones } = await supabase
    .from("exam_sesiones")
    .select("id_sesion")
    .eq("parent_exam", examId)
    .eq("aprobado", true)
    .eq("resultado_notificado", false);

  let enviados = 0;
  for (const s of sesiones ?? []) {
    const r = await aprobarYNotificar(supabase, s.id_sesion);
    if (r) enviados++;
  }

  revalidatePath(`/admin/examenes/${examId}/resultados`);

  if (!sesiones || sesiones.length === 0) {
    return { success: false, message: "No hay aprobados pendientes de notificar." };
  }

  return {
    success: enviados === sesiones.length,
    message: `${enviados} de ${sesiones.length} correos enviados.`,
  };
}

/** Calificación manual de una respuesta de texto libre (✓/✗). */
export async function calificarRespuesta(
  idRespuesta: number,
  idSesion: number,
  examId: number,
  esCorrecta: boolean,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  await supabase
    .from("exam_respuestas")
    .update({ es_correcta: esCorrecta, updated_at: new Date().toISOString() })
    .eq("id_respuesta", idRespuesta);

  await recalcularPuntaje(supabase, idSesion);

  revalidatePath(`/admin/examenes/${examId}/resultados/${idSesion}`);
  revalidatePath(`/admin/examenes/${examId}/resultados`);

  return {
    success: true,
    message: esCorrecta ? "Respuesta marcada correcta." : "Respuesta marcada incorrecta.",
  };
}

/** Atajo: marca correctas todas las respuestas de texto libre pendientes de esa sesión. */
export async function marcarTodasCorrectas(
  idSesion: number,
  examId: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("exam_respuestas")
    .update({ es_correcta: true, updated_at: new Date().toISOString() })
    .eq("parent_sesion", idSesion)
    .is("es_correcta", null)
    .select("id_respuesta");

  await recalcularPuntaje(supabase, idSesion);

  revalidatePath(`/admin/examenes/${examId}/resultados/${idSesion}`);
  revalidatePath(`/admin/examenes/${examId}/resultados`);

  if (error) {
    return { success: false, message: "No se pudo calificar las respuestas." };
  }

  return {
    success: true,
    message: `${data?.length ?? 0} respuesta(s) marcadas correctas.`,
  };
}
