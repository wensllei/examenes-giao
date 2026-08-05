"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

export type BancoFormState = { error: string | null };

type BancoInput = {
  nombre: string;
  parent_cert: number;
  descripcion: string | null;
};

function parseBancoInput(formData: FormData): BancoInput | { error: string } {
  const nombre = String(formData.get("nombre") ?? "").trim();
  const parent_cert = Number(formData.get("parent_cert"));
  const descripcion = String(formData.get("descripcion") ?? "").trim();

  if (!nombre) return { error: "El nombre es obligatorio." };
  if (!parent_cert || Number.isNaN(parent_cert)) {
    return { error: "Selecciona una certificación." };
  }

  return { nombre, parent_cert, descripcion: descripcion || null };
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
  redirect(`/admin/bancos/${data.id_banco}`);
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
  redirect(`/admin/bancos/${id_banco}`);
}

export async function toggleActivoBanco(id_banco: number, nuevoValor: boolean) {
  await requireAdmin();

  const supabase = createAdminClient();
  await supabase
    .from("bancos_preguntas")
    .update({ activo: nuevoValor })
    .eq("id_banco", id_banco);

  revalidatePath("/admin/bancos");
  revalidatePath(`/admin/bancos/${id_banco}`);
}
