"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionState, FormActionState } from "@/lib/action-state";

export type EncuestaFormState = FormActionState;

function generarSlug(): string {
  // 6 bytes -> 8 caracteres base64url, corto y suficiente para no adivinarse.
  return randomBytes(6).toString("base64url");
}

/** A diferencia de examenes/actions.ts, aquí ambas fechas son opcionales —
 * una encuesta sin fechas queda abierta indefinidamente. */
function toIso(datetimeLocal: string): string | null {
  if (!datetimeLocal) return null;
  const d = new Date(datetimeLocal);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

type EncuestaInput = {
  titulo: string;
  descripcion: string | null;
  mensaje_fin: string | null;
  fecha_inicio: string | null;
  fecha_fin: string | null;
};

function parseEncuestaInput(formData: FormData): EncuestaInput | { error: string } {
  const titulo = String(formData.get("titulo") ?? "").trim();
  const descripcion = String(formData.get("descripcion") ?? "").trim();
  const mensaje_fin = String(formData.get("mensaje_fin") ?? "").trim();
  const fecha_inicio = toIso(String(formData.get("fecha_inicio") ?? ""));
  const fecha_fin = toIso(String(formData.get("fecha_fin") ?? ""));

  if (!titulo) return { error: "El título es obligatorio." };
  if (fecha_inicio && fecha_fin && new Date(fecha_fin) <= new Date(fecha_inicio)) {
    return { error: "La fecha de cierre debe ser posterior a la de inicio." };
  }

  return {
    titulo,
    descripcion: descripcion || null,
    mensaje_fin: mensaje_fin || null,
    fecha_inicio,
    fecha_fin,
  };
}

export async function createEncuesta(
  _prevState: EncuestaFormState,
  formData: FormData
): Promise<EncuestaFormState> {
  await requireAdmin();

  const parsed = parseEncuestaInput(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("encuestas")
    .insert({ ...parsed, slug: generarSlug() })
    .select("id_encuesta")
    .single();

  if (error || !data) {
    console.error("[createEncuesta]", error);
    return { error: "No se pudo crear la encuesta." };
  }

  revalidatePath("/admin/encuestas");
  return {
    error: null,
    success: true,
    message: "Encuesta creada.",
    redirectTo: `/admin/encuestas/${data.id_encuesta}/preguntas`,
  };
}

export async function updateEncuesta(
  _prevState: EncuestaFormState,
  formData: FormData
): Promise<EncuestaFormState> {
  await requireAdmin();

  const idEncuesta = Number(formData.get("id_encuesta"));
  if (!idEncuesta || Number.isNaN(idEncuesta)) return { error: "Encuesta inválida." };

  const parsed = parseEncuestaInput(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("encuestas")
    .update(parsed)
    .eq("id_encuesta", idEncuesta);

  if (error) {
    console.error("[updateEncuesta]", error);
    return { error: "No se pudieron guardar los cambios." };
  }

  revalidatePath("/admin/encuestas");
  return {
    error: null,
    success: true,
    message: "Cambios guardados.",
    redirectTo: "/admin/encuestas",
  };
}

export async function toggleActivaEncuesta(
  idEncuesta: number,
  nuevoValor: boolean,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("encuestas")
    .update({ activa: nuevoValor })
    .eq("id_encuesta", idEncuesta);

  revalidatePath("/admin/encuestas");

  if (error) {
    console.error("[toggleActivaEncuesta]", error);
    return { success: false, message: "No se pudo actualizar el estado." };
  }

  return {
    success: true,
    message: nuevoValor ? "Encuesta activada." : "Encuesta desactivada.",
  };
}

/** Regenera el slug — para invalidar el link anterior si se compartió por error. */
export async function regenerarSlug(
  idEncuesta: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("encuestas")
    .update({ slug: generarSlug() })
    .eq("id_encuesta", idEncuesta);

  revalidatePath("/admin/encuestas");

  if (error) {
    console.error("[regenerarSlug]", error);
    return { success: false, message: "No se pudo regenerar el link." };
  }

  return { success: true, message: "Link regenerado — el anterior ya no funciona." };
}

/** Bloquea el borrado si ya hay respuestas reales — mismo criterio que el resto del proyecto. */
export async function eliminarEncuesta(
  idEncuesta: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { count } = await supabase
    .from("encuesta_sesiones")
    .select("id_sesion", { count: "exact", head: true })
    .eq("parent_encuesta", idEncuesta)
    .not("completado_en", "is", null);

  if (count && count > 0) {
    return {
      success: false,
      message: "No se puede eliminar: ya tiene respuestas registradas.",
    };
  }

  const { error } = await supabase.from("encuestas").delete().eq("id_encuesta", idEncuesta);

  revalidatePath("/admin/encuestas");

  if (error) {
    console.error("[eliminarEncuesta]", error);
    return { success: false, message: "No se pudo eliminar la encuesta." };
  }

  return { success: true, message: "Encuesta eliminada." };
}
