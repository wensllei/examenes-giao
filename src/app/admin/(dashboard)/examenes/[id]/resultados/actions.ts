"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { recalcularPuntaje, aprobarYNotificar } from "@/lib/exam/finalizar";
import { emitirCertificado } from "@/lib/exam/certificados";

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
  aprobado: boolean
) {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: sesion } = await supabase
    .from("exam_sesiones")
    .select("parent_exam, iniciado_en")
    .eq("id_sesion", idSesion)
    .single();

  if (!sesion) return;

  if (!sesion.iniciado_en) {
    console.error(
      `[marcarAprobado] Bloqueado: la sesión ${idSesion} nunca se inició.`
    );
    return;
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

  for (const idSesion of ids) {
    await marcarAprobado(idSesion, examId, aprobado);
  }
}

/**
 * Envía el correo de aprobación (con folio de certificado) a TODOS los
 * intentos de este examen marcados como aprobado que todavía no se les
 * haya notificado — sin importar si estaban seleccionados en la tabla.
 */
export async function notificarAprobados(examId: number) {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: sesiones } = await supabase
    .from("exam_sesiones")
    .select("id_sesion")
    .eq("parent_exam", examId)
    .eq("aprobado", true)
    .eq("resultado_notificado", false);

  for (const s of sesiones ?? []) {
    await aprobarYNotificar(supabase, s.id_sesion);
  }

  revalidatePath(`/admin/examenes/${examId}/resultados`);
}

/** Calificación manual de una respuesta de texto libre (✓/✗). */
export async function calificarRespuesta(
  idRespuesta: number,
  idSesion: number,
  examId: number,
  esCorrecta: boolean
) {
  await requireAdmin();

  const supabase = createAdminClient();
  await supabase
    .from("exam_respuestas")
    .update({ es_correcta: esCorrecta, updated_at: new Date().toISOString() })
    .eq("id_respuesta", idRespuesta);

  await recalcularPuntaje(supabase, idSesion);

  revalidatePath(`/admin/examenes/${examId}/resultados/${idSesion}`);
  revalidatePath(`/admin/examenes/${examId}/resultados`);
}

/** Atajo: marca correctas todas las respuestas de texto libre pendientes de esa sesión. */
export async function marcarTodasCorrectas(idSesion: number, examId: number) {
  await requireAdmin();

  const supabase = createAdminClient();
  await supabase
    .from("exam_respuestas")
    .update({ es_correcta: true, updated_at: new Date().toISOString() })
    .eq("parent_sesion", idSesion)
    .is("es_correcta", null);

  await recalcularPuntaje(supabase, idSesion);

  revalidatePath(`/admin/examenes/${examId}/resultados/${idSesion}`);
  revalidatePath(`/admin/examenes/${examId}/resultados`);
}
