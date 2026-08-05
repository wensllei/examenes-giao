"use server";

import { redirect } from "next/navigation";
import { getExamSessionId } from "@/lib/exam/session-cookie";
import { createAdminClient } from "@/lib/supabase/admin";
import { finalizarSesion } from "@/lib/exam/finalizar";
import { cargarSesionActiva } from "@/lib/exam/cargar-sesion-activa";

export async function finalizarPorTiempo() {
  const idSesion = await getExamSessionId();
  if (!idSesion) redirect("/examen/login");

  const supabase = createAdminClient();
  await finalizarSesion(supabase, idSesion);
  redirect("/examen/fin");
}

/** El participante decide terminar antes de que se le acabe el tiempo. */
export async function terminarExamenManual() {
  const idSesion = await getExamSessionId();
  if (!idSesion) redirect("/examen/login");

  const supabase = createAdminClient();
  await finalizarSesion(supabase, idSesion);
  redirect("/examen/fin");
}

export async function guardarRespuesta(formData: FormData) {
  const { supabase, sesion } = await cargarSesionActiva();

  const idItem = Number(formData.get("id_item"));
  const respuesta = String(formData.get("respuesta") ?? "").trim();
  const currentIndex = Number(formData.get("current_index") ?? 0);

  const preguntasIds = (sesion.preguntas_json as number[] | null) ?? [];

  if (!idItem || !preguntasIds.includes(idItem)) {
    redirect("/examen/pregunta");
  }

  const { data: item } = await supabase
    .from("banco_items")
    .select("tipo, respuesta_correcta")
    .eq("id_item", idItem)
    .single();

  let esCorrecta: boolean | null = null;
  if (item && (item.tipo === "multiple" || item.tipo === "verdadero_falso")) {
    esCorrecta =
      respuesta.toLowerCase() === (item.respuesta_correcta ?? "").toLowerCase();
  }

  if (respuesta) {
    await supabase.from("exam_respuestas").upsert(
      {
        parent_sesion: sesion.id_sesion,
        parent_pregunta: idItem,
        respuesta,
        es_correcta: esCorrecta,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "parent_sesion,parent_pregunta" }
    );
  }

  const { data: respuestas } = await supabase
    .from("exam_respuestas")
    .select("parent_pregunta")
    .eq("parent_sesion", sesion.id_sesion);

  const respondidas = new Set((respuestas ?? []).map((r) => r.parent_pregunta));

  // Salta a la siguiente pregunta sin responder (buscando hacia adelante,
  // dando la vuelta al llegar al final), igual que en GIAO v8.
  let siguiente = currentIndex;
  for (let i = 1; i <= preguntasIds.length; i++) {
    const idx = (currentIndex + i) % preguntasIds.length;
    if (!respondidas.has(preguntasIds[idx])) {
      siguiente = idx;
      break;
    }
  }

  redirect(`/examen/pregunta?q=${siguiente}`);
}

/**
 * Salta la pregunta actual sin exigir respuesta ni guardar nada — para
 * cuando el participante quiere responderla más tarde. Simplemente avanza
 * a la siguiente en orden (con vuelta al final), a diferencia de
 * guardarRespuesta() que salta a la siguiente SIN RESPONDER.
 */
export async function saltarPregunta(formData: FormData) {
  const { sesion } = await cargarSesionActiva();

  const currentIndex = Number(formData.get("current_index") ?? 0);
  const preguntasIds = (sesion.preguntas_json as number[] | null) ?? [];
  const siguiente = (currentIndex + 1) % Math.max(preguntasIds.length, 1);

  redirect(`/examen/pregunta?q=${siguiente}`);
}
