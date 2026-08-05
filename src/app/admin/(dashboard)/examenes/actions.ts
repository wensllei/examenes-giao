"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

export type ExamenFormState = { error: string | null };

type ExamenInput = {
  parent_cert: number;
  titulo: string;
  fecha_inicio: string;
  fecha_fin: string;
  num_preguntas: number;
  tiempo_total_min: number;
  puntaje_min: number;
  intentos_max: number;
  msg_inicio: string | null;
  msg_fin: string | null;
  cert_descripcion: string | null;
  auto_calificacion: boolean;
  orden_preguntas: "aleatorio" | "secuencial";
};

function toIso(datetimeLocal: string): string | null {
  if (!datetimeLocal) return null;
  const d = new Date(datetimeLocal);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function parseExamenInput(formData: FormData): ExamenInput | { error: string } {
  const parent_cert = Number(formData.get("parent_cert"));
  const titulo = String(formData.get("titulo") ?? "").trim();
  const fecha_inicio = toIso(String(formData.get("fecha_inicio") ?? ""));
  const fecha_fin = toIso(String(formData.get("fecha_fin") ?? ""));
  const num_preguntas = Number(formData.get("num_preguntas"));
  const tiempo_total_min = Number(formData.get("tiempo_total_min"));
  const puntaje_min = Number(formData.get("puntaje_min"));
  const intentos_max = Number(formData.get("intentos_max"));
  const msg_inicio = String(formData.get("msg_inicio") ?? "").trim();
  const msg_fin = String(formData.get("msg_fin") ?? "").trim();
  const cert_descripcion = String(formData.get("cert_descripcion") ?? "").trim();
  const auto_calificacion = formData.get("auto_calificacion") === "on";
  const orden_preguntas =
    String(formData.get("orden_preguntas") ?? "aleatorio") === "secuencial"
      ? "secuencial"
      : "aleatorio";

  if (!parent_cert || Number.isNaN(parent_cert)) {
    return { error: "Selecciona una certificación." };
  }
  if (!titulo) return { error: "El título es obligatorio." };
  if (!fecha_inicio || !fecha_fin) {
    return { error: "Las fechas de inicio y fin son obligatorias." };
  }
  if (new Date(fecha_fin) <= new Date(fecha_inicio)) {
    return { error: "La fecha de fin debe ser posterior a la de inicio." };
  }
  if (!Number.isInteger(num_preguntas) || num_preguntas < 1) {
    return { error: "El número de preguntas debe ser un entero mayor a 0." };
  }
  if (!Number.isInteger(tiempo_total_min) || tiempo_total_min < 1) {
    return { error: "El tiempo total debe ser un entero mayor a 0 (minutos)." };
  }
  if (Number.isNaN(puntaje_min) || puntaje_min < 0 || puntaje_min > 100) {
    return { error: "El puntaje mínimo debe estar entre 0 y 100." };
  }
  if (!Number.isInteger(intentos_max) || intentos_max < 1) {
    return { error: "Los intentos máximos deben ser un entero mayor a 0." };
  }

  return {
    parent_cert,
    titulo,
    fecha_inicio,
    fecha_fin,
    num_preguntas,
    tiempo_total_min,
    puntaje_min,
    intentos_max,
    msg_inicio: msg_inicio || null,
    msg_fin: msg_fin || null,
    cert_descripcion: cert_descripcion || null,
    auto_calificacion,
    orden_preguntas,
  };
}

/**
 * La calificación automática solo tiene sentido si TODO el pool es
 * autocalificable (multiple/verdadero_falso) — con texto_libre de por medio
 * siempre hace falta que un catedrático califique antes de poder aprobar.
 */
async function poolTieneTextoLibre(
  supabase: ReturnType<typeof createAdminClient>,
  idExam: number
): Promise<boolean> {
  const { count } = await supabase
    .from("exam_items")
    .select("banco_items!inner(tipo)", { count: "exact", head: true })
    .eq("parent_exam", idExam)
    .eq("banco_items.tipo", "texto_libre");

  return (count ?? 0) > 0;
}

export async function createExamen(
  _prevState: ExamenFormState,
  formData: FormData
): Promise<ExamenFormState> {
  await requireAdmin();

  const parsed = parseExamenInput(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("examenes")
    .insert(parsed)
    .select("id_exam")
    .single();

  if (error) {
    console.error("[createExamen]", error);
    return { error: "No se pudo crear el examen." };
  }

  revalidatePath("/admin/examenes");
  redirect(`/admin/examenes/${data.id_exam}/editar`);
}

export async function updateExamen(
  _prevState: ExamenFormState,
  formData: FormData
): Promise<ExamenFormState> {
  await requireAdmin();

  const id_exam = Number(formData.get("id_exam"));
  if (!id_exam || Number.isNaN(id_exam)) return { error: "Examen inválido." };

  const parsed = parseExamenInput(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = createAdminClient();

  if (parsed.auto_calificacion && (await poolTieneTextoLibre(supabase, id_exam))) {
    return {
      error:
        "No puedes activar calificación automática: el pool de este examen tiene preguntas de texto libre, que requieren revisión manual.",
    };
  }

  const { error } = await supabase
    .from("examenes")
    .update(parsed)
    .eq("id_exam", id_exam);

  if (error) {
    console.error("[updateExamen]", error);
    return { error: "No se pudo actualizar el examen." };
  }

  revalidatePath("/admin/examenes");
  revalidatePath(`/admin/examenes/${id_exam}/editar`);
  redirect("/admin/examenes");
}

export async function toggleActivoExamen(id_exam: number, nuevoValor: boolean) {
  await requireAdmin();

  const supabase = createAdminClient();
  await supabase.from("examenes").update({ activo: nuevoValor }).eq("id_exam", id_exam);

  revalidatePath("/admin/examenes");
}

export async function toggleModoPrueba(id_exam: number, activar: boolean) {
  await requireAdmin();

  const supabase = createAdminClient();
  await supabase
    .from("examenes")
    .update({
      modo_prueba: activar,
      token_prueba: activar ? randomBytes(32).toString("hex") : null,
    })
    .eq("id_exam", id_exam);

  revalidatePath("/admin/examenes");
  revalidatePath(`/admin/examenes/${id_exam}/editar`);
}

export async function regenerarTokenPrueba(id_exam: number) {
  await requireAdmin();

  const supabase = createAdminClient();
  await supabase
    .from("examenes")
    .update({ token_prueba: randomBytes(32).toString("hex") })
    .eq("id_exam", id_exam);

  revalidatePath(`/admin/examenes/${id_exam}/editar`);
}
