"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionState } from "@/lib/action-state";

export async function setPoolPreguntas(
  parent_exam: number,
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  let idsSeleccionados = formData
    .getAll("item_ids")
    .map((v) => Number(v))
    .filter((n) => !Number.isNaN(n));

  const supabase = createAdminClient();

  // Defensa en profundidad: si el examen tiene calificación automática, las
  // preguntas de texto_libre no pueden entrar al pool aunque alguien
  // manipule el formulario (la UI ya las deshabilita).
  const { data: examen } = await supabase
    .from("examenes")
    .select("auto_calificacion")
    .eq("id_exam", parent_exam)
    .single();

  if (examen?.auto_calificacion && idsSeleccionados.length > 0) {
    const { data: textoLibreIds } = await supabase
      .from("banco_items")
      .select("id_item")
      .in("id_item", idsSeleccionados)
      .eq("tipo", "texto_libre");

    const excluidos = new Set((textoLibreIds ?? []).map((i) => i.id_item));
    idsSeleccionados = idsSeleccionados.filter((id) => !excluidos.has(id));
  }

  // Reemplazo completo del pool: se borra lo anterior y se inserta la
  // selección actual. Simple y suficiente para el volumen de este proyecto.
  const { error: deleteError } = await supabase
    .from("exam_items")
    .delete()
    .eq("parent_exam", parent_exam);

  if (deleteError) {
    console.error("[setPoolPreguntas] delete", deleteError);
    return { success: false, message: "No se pudo guardar el pool de preguntas." };
  }

  if (idsSeleccionados.length > 0) {
    const { error: insertError } = await supabase.from("exam_items").insert(
      idsSeleccionados.map((parent_item) => ({ parent_exam, parent_item }))
    );

    if (insertError) {
      console.error("[setPoolPreguntas] insert", insertError);
      return { success: false, message: "No se pudo guardar el pool de preguntas." };
    }
  }

  revalidatePath(`/admin/examenes/${parent_exam}/preguntas`);
  revalidatePath("/admin/examenes");

  return {
    success: true,
    message: `Pool guardado: ${idsSeleccionados.length} pregunta${idsSeleccionados.length === 1 ? "" : "s"}.`,
  };
}
