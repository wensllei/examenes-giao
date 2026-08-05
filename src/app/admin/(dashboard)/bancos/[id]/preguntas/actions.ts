"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { fieldsFromFormData, parsePreguntaFields } from "./pregunta-schema";

export type PreguntaFormState = { error: string | null };

export async function createPregunta(
  _prevState: PreguntaFormState,
  formData: FormData
): Promise<PreguntaFormState> {
  await requireAdmin();

  const parent_banco = Number(formData.get("parent_banco"));
  if (!parent_banco || Number.isNaN(parent_banco)) {
    return { error: "Banco inválido." };
  }

  const parsed = parsePreguntaFields(fieldsFromFormData(formData));
  if ("error" in parsed) return { error: parsed.error };

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("banco_items")
    .insert({ ...parsed, parent_banco });

  if (error) {
    console.error("[createPregunta]", error);
    return { error: "No se pudo crear la pregunta." };
  }

  revalidatePath(`/admin/bancos/${parent_banco}`);
  redirect(`/admin/bancos/${parent_banco}`);
}

export async function updatePregunta(
  _prevState: PreguntaFormState,
  formData: FormData
): Promise<PreguntaFormState> {
  await requireAdmin();

  const id_item = Number(formData.get("id_item"));
  const parent_banco = Number(formData.get("parent_banco"));
  if (!id_item || Number.isNaN(id_item) || !parent_banco) {
    return { error: "Pregunta inválida." };
  }

  const parsed = parsePreguntaFields(fieldsFromFormData(formData));
  if ("error" in parsed) return { error: parsed.error };

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("banco_items")
    .update(parsed)
    .eq("id_item", id_item);

  if (error) {
    console.error("[updatePregunta]", error);
    return { error: "No se pudo actualizar la pregunta." };
  }

  revalidatePath(`/admin/bancos/${parent_banco}`);
  redirect(`/admin/bancos/${parent_banco}`);
}

export async function toggleActivoPregunta(
  id_item: number,
  parent_banco: number,
  nuevoValor: boolean
) {
  await requireAdmin();

  const supabase = createAdminClient();
  await supabase
    .from("banco_items")
    .update({ activo: nuevoValor })
    .eq("id_item", id_item);

  revalidatePath(`/admin/bancos/${parent_banco}`);
}
