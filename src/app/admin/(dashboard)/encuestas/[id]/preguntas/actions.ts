"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { subirImagenEncuesta } from "@/lib/encuestas/imagenes";
import type { ActionState, FormActionState } from "@/lib/action-state";

export type PreguntaFormState = FormActionState;

const TIPOS = ["texto_libre", "opcion_multiple", "escala", "si_no", "imagen"] as const;

type PreguntaInput = {
  texto: string;
  tipo: (typeof TIPOS)[number];
  opciones: string[] | null;
  escala_max: number | null;
  requerida: boolean;
};

function parsePreguntaInput(formData: FormData): PreguntaInput | { error: string } {
  const texto = String(formData.get("texto") ?? "").trim();
  const tipo = String(formData.get("tipo") ?? "");
  const requerida = formData.get("requerida") === "on";

  if (!texto) return { error: "El enunciado es obligatorio." };
  if (!TIPOS.includes(tipo as (typeof TIPOS)[number])) {
    return { error: "Tipo de pregunta inválido." };
  }

  let opciones: string[] | null = null;
  if (tipo === "opcion_multiple") {
    opciones = String(formData.get("opciones") ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (opciones.length < 2) {
      return { error: "Opción múltiple necesita al menos 2 opciones (una por línea)." };
    }
  }

  let escala_max: number | null = null;
  if (tipo === "escala") {
    escala_max = Number(formData.get("escala_max") ?? 5);
    if (![5, 10].includes(escala_max)) escala_max = 5;
  }

  return {
    texto,
    tipo: tipo as (typeof TIPOS)[number],
    opciones,
    escala_max,
    requerida,
  };
}

export async function crearPregunta(
  encuestaId: number,
  _prevState: PreguntaFormState,
  formData: FormData
): Promise<PreguntaFormState> {
  await requireAdmin();

  const parsed = parsePreguntaInput(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = createAdminClient();

  const { count } = await supabase
    .from("encuesta_preguntas")
    .select("id_pregunta", { count: "exact", head: true })
    .eq("parent_encuesta", encuestaId);

  const { data, error } = await supabase
    .from("encuesta_preguntas")
    .insert({ ...parsed, parent_encuesta: encuestaId, orden: count ?? 0 })
    .select("id_pregunta")
    .single();

  if (error || !data) {
    console.error("[crearPregunta]", error);
    return { error: "No se pudo crear la pregunta." };
  }

  const imagen = formData.get("imagen");
  if (imagen instanceof File && imagen.size > 0) {
    const imagen_url = await subirImagenEncuesta(
      supabase,
      `pregunta-${data.id_pregunta}`,
      imagen
    );
    if (imagen_url) {
      await supabase
        .from("encuesta_preguntas")
        .update({ imagen_url })
        .eq("id_pregunta", data.id_pregunta);
    }
  }

  revalidatePath(`/admin/encuestas/${encuestaId}/preguntas`);
  return {
    error: null,
    success: true,
    message: "Pregunta agregada.",
    redirectTo: `/admin/encuestas/${encuestaId}/preguntas`,
  };
}

export async function actualizarPregunta(
  encuestaId: number,
  idPregunta: number,
  _prevState: PreguntaFormState,
  formData: FormData
): Promise<PreguntaFormState> {
  await requireAdmin();

  const parsed = parsePreguntaInput(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = createAdminClient();

  const quitarImagen = formData.get("quitar_imagen") === "on";
  const imagen = formData.get("imagen");
  let imagen_url: string | null | undefined;
  if (imagen instanceof File && imagen.size > 0) {
    imagen_url = await subirImagenEncuesta(supabase, `pregunta-${idPregunta}`, imagen);
  } else if (quitarImagen) {
    imagen_url = null;
  }

  const { error } = await supabase
    .from("encuesta_preguntas")
    .update(imagen_url !== undefined ? { ...parsed, imagen_url } : parsed)
    .eq("id_pregunta", idPregunta);

  if (error) {
    console.error("[actualizarPregunta]", error);
    return { error: "No se pudieron guardar los cambios." };
  }

  revalidatePath(`/admin/encuestas/${encuestaId}/preguntas`);
  return {
    error: null,
    success: true,
    message: "Cambios guardados.",
    redirectTo: `/admin/encuestas/${encuestaId}/preguntas`,
  };
}

export async function toggleActivaPregunta(
  encuestaId: number,
  idPregunta: number,
  nuevoValor: boolean,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("encuesta_preguntas")
    .update({ activa: nuevoValor })
    .eq("id_pregunta", idPregunta);

  revalidatePath(`/admin/encuestas/${encuestaId}/preguntas`);

  if (error) {
    console.error("[toggleActivaPregunta]", error);
    return { success: false, message: "No se pudo actualizar." };
  }

  return { success: true, message: nuevoValor ? "Pregunta activada." : "Pregunta desactivada." };
}

/** Bloquea el borrado si ya hay respuestas reales — mismo criterio que el resto del proyecto. */
export async function eliminarPregunta(
  encuestaId: number,
  idPregunta: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { count } = await supabase
    .from("encuesta_respuestas")
    .select("id_respuesta", { count: "exact", head: true })
    .eq("parent_pregunta", idPregunta);

  if (count && count > 0) {
    return {
      success: false,
      message: "No se puede eliminar: ya tiene respuestas registradas. Puedes desactivarla.",
    };
  }

  const { error } = await supabase
    .from("encuesta_preguntas")
    .delete()
    .eq("id_pregunta", idPregunta);

  revalidatePath(`/admin/encuestas/${encuestaId}/preguntas`);

  if (error) {
    console.error("[eliminarPregunta]", error);
    return { success: false, message: "No se pudo eliminar la pregunta." };
  }

  return { success: true, message: "Pregunta eliminada." };
}
