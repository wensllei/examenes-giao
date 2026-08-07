"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionState, FormActionState } from "@/lib/action-state";

export type BancoFormState = FormActionState;

type BancoInput = {
  nombre: string;
  descripcion: string | null;
};

function parseBancoInput(formData: FormData): BancoInput | { error: string } {
  const nombre = String(formData.get("nombre") ?? "").trim();
  const descripcion = String(formData.get("descripcion") ?? "").trim();

  if (!nombre) return { error: "El nombre es obligatorio." };

  return { nombre, descripcion: descripcion || null };
}

export async function createBanco(
  _prevState: BancoFormState,
  formData: FormData
): Promise<BancoFormState> {
  await requireAdmin();

  const parsed = parseBancoInput(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("bancos_preguntas")
    .insert(parsed)
    .select("id_banco")
    .single();

  if (error) {
    console.error("[createBanco]", error);
    return { error: "No se pudo crear el banco de preguntas." };
  }

  revalidatePath("/admin/bancos");
  return {
    error: null,
    success: true,
    message: "Banco de preguntas creado.",
    redirectTo: `/admin/bancos/${data.id_banco}`,
  };
}

export async function updateBanco(
  _prevState: BancoFormState,
  formData: FormData
): Promise<BancoFormState> {
  await requireAdmin();

  const idRaw = formData.get("id_banco");
  const id_banco = Number(idRaw);
  if (!idRaw || Number.isNaN(id_banco)) return { error: "Banco inválido." };

  const parsed = parseBancoInput(formData);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("bancos_preguntas")
    .update(parsed)
    .eq("id_banco", id_banco);

  if (error) {
    console.error("[updateBanco]", error);
    return { error: "No se pudo actualizar el banco de preguntas." };
  }

  revalidatePath("/admin/bancos");
  revalidatePath(`/admin/bancos/${id_banco}`);
  return {
    error: null,
    success: true,
    message: "Cambios guardados.",
    redirectTo: `/admin/bancos/${id_banco}`,
  };
}

export async function toggleActivoBanco(
  id_banco: number,
  nuevoValor: boolean,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("bancos_preguntas")
    .update({ activo: nuevoValor })
    .eq("id_banco", id_banco);

  revalidatePath("/admin/bancos");
  revalidatePath(`/admin/bancos/${id_banco}`);

  if (error) {
    console.error("[toggleActivoBanco]", error);
    return { success: false, message: "No se pudo cambiar el estado." };
  }

  return {
    success: true,
    message: nuevoValor ? "Banco activado." : "Banco desactivado.",
  };
}

/**
 * Elimina un banco de preguntas (y sus preguntas, en cascada) — solo si
 * ningún examen lo tiene asignado. La DB ya lo protege con "on delete
 * restrict" desde examenes.parent_banco; acá lo validamos antes para un
 * mensaje claro en vez de un error crudo de Postgres.
 */
export async function eliminarBanco(
  id_banco: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();

  const { count: examenes } = await supabase
    .from("examenes")
    .select("id_exam", { count: "exact", head: true })
    .eq("parent_banco", id_banco);

  if ((examenes ?? 0) > 0) {
    return {
      success: false,
      message: `No se puede eliminar: ${examenes} examen(es) usan este banco.`,
    };
  }

  const { error } = await supabase
    .from("bancos_preguntas")
    .delete()
    .eq("id_banco", id_banco);

  revalidatePath("/admin/bancos");

  if (error) {
    console.error("[eliminarBanco]", error);
    return { success: false, message: "No se pudo eliminar el banco." };
  }

  return { success: true, message: "Banco eliminado." };
}
