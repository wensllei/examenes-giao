"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionState, FormActionState } from "@/lib/action-state";
import { datetimeLocalMexicoAUtcIso, combinarFechaYHora } from "@/lib/fecha-mexico";

export type ExamenFormState = FormActionState;

type ExamenInput = {
  parent_cert: number;
  parent_banco: number;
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
  cert_fecha_emision: string | null;
  cert_fecha_vigencia: string | null;
};

function parseExamenInput(formData: FormData): ExamenInput | { error: string } {
  const parent_cert = Number(formData.get("parent_cert"));
  const parent_banco = Number(formData.get("parent_banco"));
  const titulo = String(formData.get("titulo") ?? "").trim();
  // Fecha (calendario) y hora (select en saltos de 30min) llegan como dos
  // campos separados — se combinan antes de convertir a UTC.
  const fecha_inicio = datetimeLocalMexicoAUtcIso(
    combinarFechaYHora(
      String(formData.get("fecha_inicio_fecha") ?? ""),
      String(formData.get("fecha_inicio_hora") ?? "")
    )
  );
  const fecha_fin = datetimeLocalMexicoAUtcIso(
    combinarFechaYHora(
      String(formData.get("fecha_fin_fecha") ?? ""),
      String(formData.get("fecha_fin_hora") ?? "")
    )
  );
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
  const cert_fecha_emision = String(formData.get("cert_fecha_emision") ?? "").trim();
  const cert_fecha_vigencia = String(formData.get("cert_fecha_vigencia") ?? "").trim();

  if (!parent_cert || Number.isNaN(parent_cert)) {
    return { error: "Selecciona una certificación." };
  }
  if (!parent_banco || Number.isNaN(parent_banco)) {
    return { error: "Selecciona el banco de preguntas que usará este examen." };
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
  if (
    cert_fecha_emision &&
    cert_fecha_vigencia &&
    new Date(cert_fecha_vigencia) <= new Date(cert_fecha_emision)
  ) {
    return {
      error: "La fecha de vencimiento del certificado debe ser posterior a la de emisión.",
    };
  }

  return {
    parent_cert,
    parent_banco,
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
    cert_fecha_emision: cert_fecha_emision || null,
    cert_fecha_vigencia: cert_fecha_vigencia || null,
  };
}

/** Sube la imagen/pauta del curso a Storage y devuelve su URL pública. */
async function subirImagenExamen(
  supabase: ReturnType<typeof createAdminClient>,
  idExam: number,
  file: File
): Promise<string | null> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `examen-${idExam}-${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from("examenes-imagenes")
    .upload(path, file, { upsert: true, contentType: file.type || undefined });

  if (error) {
    console.error("[subirImagenExamen]", error);
    return null;
  }

  const { data } = supabase.storage.from("examenes-imagenes").getPublicUrl(path);
  return data.publicUrl;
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

/**
 * No tiene sentido crear un examen apuntando a un banco que todavía no
 * tiene ni una pregunta activa cargada — quedaría con el pool vacío sin que
 * nadie lo note hasta que un participante intente presentarlo.
 */
async function bancoTienePreguntas(
  supabase: ReturnType<typeof createAdminClient>,
  idBanco: number
): Promise<boolean> {
  const { count } = await supabase
    .from("banco_items")
    .select("id_item", { count: "exact", head: true })
    .eq("parent_banco", idBanco)
    .eq("activo", true);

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

  if (!(await bancoTienePreguntas(supabase, parsed.parent_banco))) {
    return {
      error:
        "Ese banco todavía no tiene preguntas activas. Cárgalas en Bancos de preguntas antes de crear el examen.",
    };
  }

  const { data, error } = await supabase
    .from("examenes")
    .insert(parsed)
    .select("id_exam")
    .single();

  if (error) {
    console.error("[createExamen]", error);
    return { error: "No se pudo crear el examen." };
  }

  const imagen = formData.get("imagen");
  if (imagen instanceof File && imagen.size > 0) {
    const imagen_url = await subirImagenExamen(supabase, data.id_exam, imagen);
    if (imagen_url) {
      await supabase.from("examenes").update({ imagen_url }).eq("id_exam", data.id_exam);
    }
  }

  revalidatePath("/admin/examenes");
  // Directo a asignar preguntas — es el paso obligatorio que sigue a crear
  // el examen, no un "opcional para después".
  return {
    error: null,
    success: true,
    message: "Examen creado. Ahora asigna las preguntas del pool.",
    redirectTo: `/admin/examenes/${data.id_exam}/preguntas`,
  };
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

  const { data: examenActual } = await supabase
    .from("examenes")
    .select("parent_banco")
    .eq("id_exam", id_exam)
    .single();

  const cambioDeBanco = examenActual && examenActual.parent_banco !== parsed.parent_banco;

  const quitarImagen = formData.get("quitar_imagen") === "on";
  const imagen = formData.get("imagen");
  let imagen_url: string | null | undefined;

  if (imagen instanceof File && imagen.size > 0) {
    imagen_url = await subirImagenExamen(supabase, id_exam, imagen);
  } else if (quitarImagen) {
    imagen_url = null;
  }

  const { error } = await supabase
    .from("examenes")
    .update(imagen_url !== undefined ? { ...parsed, imagen_url } : parsed)
    .eq("id_exam", id_exam);

  if (error) {
    console.error("[updateExamen]", error);
    return { error: "No se pudo actualizar el examen." };
  }

  // Cambiar de banco invalida el pool anterior — sus preguntas pertenecen
  // al banco viejo. Se limpia para forzar reasignación desde el banco nuevo,
  // en vez de dejar exam_items apuntando a preguntas que ya no aplican.
  if (cambioDeBanco) {
    await supabase.from("exam_items").delete().eq("parent_exam", id_exam);
  }

  revalidatePath("/admin/examenes");
  revalidatePath(`/admin/examenes/${id_exam}/editar`);

  if (cambioDeBanco) {
    return {
      error: null,
      success: true,
      message: "Cambios guardados. Cambiaste el banco — asigna las preguntas del nuevo pool.",
      redirectTo: `/admin/examenes/${id_exam}/preguntas`,
    };
  }

  return {
    error: null,
    success: true,
    message: "Cambios guardados.",
    redirectTo: "/admin/examenes",
  };
}

export async function toggleActivoExamen(
  id_exam: number,
  nuevoValor: boolean,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("examenes")
    .update({ activo: nuevoValor })
    .eq("id_exam", id_exam);

  revalidatePath("/admin/examenes");

  if (error) {
    console.error("[toggleActivoExamen]", error);
    return { success: false, message: "No se pudo cambiar el estado." };
  }

  return {
    success: true,
    message: nuevoValor ? "Examen activado." : "Examen desactivado.",
  };
}

export async function toggleModoPrueba(
  id_exam: number,
  activar: boolean,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("examenes")
    .update({
      modo_prueba: activar,
      token_prueba: activar ? randomBytes(32).toString("hex") : null,
    })
    .eq("id_exam", id_exam);

  revalidatePath("/admin/examenes");
  revalidatePath(`/admin/examenes/${id_exam}/editar`);

  if (error) {
    console.error("[toggleModoPrueba]", error);
    return { success: false, message: "No se pudo cambiar el modo prueba." };
  }

  return {
    success: true,
    message: activar ? "Modo prueba activado." : "Modo prueba desactivado.",
  };
}

export async function regenerarTokenPrueba(
  id_exam: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("examenes")
    .update({ token_prueba: randomBytes(32).toString("hex") })
    .eq("id_exam", id_exam);

  revalidatePath(`/admin/examenes/${id_exam}/editar`);

  if (error) {
    console.error("[regenerarTokenPrueba]", error);
    return { success: false, message: "No se pudo regenerar el token." };
  }

  return { success: true, message: "Token regenerado." };
}

/**
 * Elimina un examen — bloqueado si algún participante ya inició (o
 * completó) un intento de verdad. Las FK en cascada borrarían
 * participantes/sesiones/respuestas reales sin este check, igual criterio
 * que ya usamos para eliminar un participante individual.
 */
export async function eliminarExamen(
  id_exam: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();

  const { count: iniciadas } = await supabase
    .from("exam_sesiones")
    .select("id_sesion", { count: "exact", head: true })
    .eq("parent_exam", id_exam)
    .not("iniciado_en", "is", null);

  if ((iniciadas ?? 0) > 0) {
    return {
      success: false,
      message: `No se puede eliminar: ${iniciadas} participante(s) ya presentaron (o están presentando) este examen.`,
    };
  }

  const { error } = await supabase.from("examenes").delete().eq("id_exam", id_exam);

  revalidatePath("/admin/examenes");

  if (error) {
    console.error("[eliminarExamen]", error);
    return { success: false, message: "No se pudo eliminar el examen." };
  }

  return { success: true, message: "Examen eliminado." };
}
