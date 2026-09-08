"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionState, FormActionState } from "@/lib/action-state";

export type CursoFormState = FormActionState;

type CursoInput = {
  titulo: string;
  descripcion: string | null;
  parent_plantilla: number | null;
  validado_por_inaciep: boolean;
};

function parseCursoInput(formData: FormData): CursoInput | { error: string } {
  // NFC: evita que acentos escritos como "o" + tilde combinante suelta
  // (algunos navegadores/teclados en Mac) rompan más adelante la
  // generación del PDF del diploma (WinAnsi no sabe codificar eso).
  const titulo = String(formData.get("titulo") ?? "").trim().normalize("NFC");
  const descripcion = String(formData.get("descripcion") ?? "").trim().normalize("NFC");
  const plantillaRaw = String(formData.get("parent_plantilla") ?? "").trim();
  const validado_por_inaciep = formData.get("validado_por_inaciep") === "on";

  if (!titulo) return { error: "El título es obligatorio." };

  return {
    titulo,
    descripcion: descripcion || null,
    parent_plantilla: plantillaRaw ? Number(plantillaRaw) : null,
    validado_por_inaciep,
  };
}

export async function crearCurso(
  _prevState: CursoFormState,
  formData: FormData
): Promise<CursoFormState> {
  await requireAdmin();

  const parsed = parseCursoInput(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("cursos")
    .insert(parsed)
    .select("id_curso")
    .single();

  if (error || !data) {
    console.error("[crearCurso]", error);
    return { error: "No se pudo crear el curso." };
  }

  revalidatePath("/admin/cursos");
  return {
    error: null,
    success: true,
    message: "Curso creado.",
    redirectTo: `/admin/cursos/${data.id_curso}`,
  };
}

export async function actualizarCurso(
  idCurso: number,
  _prevState: CursoFormState,
  formData: FormData
): Promise<CursoFormState> {
  await requireAdmin();

  const parsed = parseCursoInput(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = createAdminClient();
  const { error } = await supabase.from("cursos").update(parsed).eq("id_curso", idCurso);

  if (error) {
    console.error("[actualizarCurso]", error);
    return { error: "No se pudo actualizar el curso." };
  }

  revalidatePath("/admin/cursos");
  revalidatePath(`/admin/cursos/${idCurso}`);
  return {
    error: null,
    success: true,
    message: "Cambios guardados.",
    redirectTo: `/admin/cursos/${idCurso}`,
  };
}

export async function eliminarCurso(
  idCurso: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { error } = await supabase.from("cursos").delete().eq("id_curso", idCurso);

  revalidatePath("/admin/cursos");

  if (error) {
    console.error("[eliminarCurso]", error);
    return { success: false, message: "No se pudo eliminar el curso." };
  }
  return { success: true, message: "Curso eliminado." };
}
