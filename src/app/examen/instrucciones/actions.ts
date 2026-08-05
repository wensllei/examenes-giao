"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getExamSessionId } from "@/lib/exam/session-cookie";

function mezclar<T>(arr: T[]): T[] {
  const copia = [...arr];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export type ComenzarState = { error: string | null };

export async function comenzarExamen(
  _prevState: ComenzarState
): Promise<ComenzarState> {
  const idSesion = await getExamSessionId();
  if (!idSesion) redirect("/examen/login");

  const supabase = createAdminClient();
  const { data: sesion } = await supabase
    .from("exam_sesiones")
    .select("*")
    .eq("id_sesion", idSesion)
    .single();

  if (!sesion) redirect("/examen/login");
  if (sesion.completado) redirect("/examen/fin");
  if (sesion.iniciado_en) redirect("/examen/pregunta");

  const { data: examen } = await supabase
    .from("examenes")
    .select("*")
    .eq("id_exam", sesion.parent_exam)
    .single();

  if (!examen) return { error: "No se encontró el examen." };

  const ahora = new Date();
  if (ahora < new Date(examen.fecha_inicio) || ahora > new Date(examen.fecha_fin)) {
    return { error: "Este examen no está disponible en este momento." };
  }

  // Pool: preguntas activas asignadas al examen (exam_items -> banco_items activo).
  const { data: pool } = await supabase
    .from("exam_items")
    .select("parent_item, banco_items!inner(activo)")
    .eq("parent_exam", examen.id_exam)
    .eq("banco_items.activo", true);

  const idsDisponibles = (pool ?? []).map((p) => p.parent_item);

  if (idsDisponibles.length === 0) {
    return {
      error: "Este examen todavía no tiene preguntas asignadas. Contacta al equipo de INACIEP.",
    };
  }

  // "secuencial": mismo orden para todos los participantes (por id_item).
  // "aleatorio" (default): sorteo independiente para cada quien, igual que GIAO v8.
  const ordenadas =
    examen.orden_preguntas === "secuencial"
      ? [...idsDisponibles].sort((a, b) => a - b)
      : mezclar(idsDisponibles);

  const seleccionadas = ordenadas.slice(0, examen.num_preguntas);

  await supabase
    .from("exam_sesiones")
    .update({
      preguntas_json: seleccionadas,
      iniciado_en: new Date().toISOString(),
      pregunta_actual: 0,
    })
    .eq("id_sesion", idSesion);

  redirect("/examen/pregunta");
}
