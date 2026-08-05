"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

export type PreguntaFormState = { error: string | null };

const TIPOS = ["multiple", "verdadero_falso", "texto_libre"] as const;
type Tipo = (typeof TIPOS)[number];

type PreguntaInput = {
  tipo: Tipo;
  pregunta: string;
  opcion_a: string | null;
  opcion_b: string | null;
  opcion_c: string | null;
  opcion_d: string | null;
  respuesta_correcta: string | null;
};

function parsePreguntaInput(
  formData: FormData
): PreguntaInput | { error: string } {
  const tipoRaw = String(formData.get("tipo") ?? "");
  const pregunta = String(formData.get("pregunta") ?? "").trim();

  if (!TIPOS.includes(tipoRaw as Tipo)) {
    return { error: "Tipo de pregunta inválido." };
  }
  const tipo = tipoRaw as Tipo;

  if (!pregunta) return { error: "El enunciado es obligatorio." };

  if (tipo === "texto_libre") {
    return {
      tipo,
      pregunta,
      opcion_a: null,
      opcion_b: null,
      opcion_c: null,
      opcion_d: null,
      respuesta_correcta: null,
    };
  }

  if (tipo === "verdadero_falso") {
    const respuesta_correcta = String(formData.get("respuesta_correcta") ?? "");
    if (!["Verdadero", "Falso"].includes(respuesta_correcta)) {
      return { error: "Selecciona si la respuesta correcta es Verdadero o Falso." };
    }
    return {
      tipo,
      pregunta,
      opcion_a: null,
      opcion_b: null,
      opcion_c: null,
      opcion_d: null,
      respuesta_correcta,
    };
  }

  // multiple
  const opcion_a = String(formData.get("opcion_a") ?? "").trim();
  const opcion_b = String(formData.get("opcion_b") ?? "").trim();
  const opcion_c = String(formData.get("opcion_c") ?? "").trim();
  const opcion_d = String(formData.get("opcion_d") ?? "").trim();
  const respuesta_correcta = String(formData.get("respuesta_correcta") ?? "");

  if (!opcion_a || !opcion_b) {
    return { error: "Las opciones A y B son obligatorias (C y D son opcionales)." };
  }

  const opciones: Record<string, string> = { A: opcion_a, B: opcion_b };
  if (opcion_c) opciones.C = opcion_c;
  if (opcion_d) opciones.D = opcion_d;

  if (!respuesta_correcta || !opciones[respuesta_correcta]) {
    return { error: "Selecciona cuál opción es la respuesta correcta." };
  }

  return {
    tipo,
    pregunta,
    opcion_a,
    opcion_b,
    opcion_c: opcion_c || null,
    opcion_d: opcion_d || null,
    respuesta_correcta,
  };
}

export async function createPregunta(
  _prevState: PreguntaFormState,
  formData: FormData
): Promise<PreguntaFormState> {
  await requireAdmin();

  const parent_banco = Number(formData.get("parent_banco"));
  if (!parent_banco || Number.isNaN(parent_banco)) {
    return { error: "Banco inválido." };
  }

  const parsed = parsePreguntaInput(formData);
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

  const parsed = parsePreguntaInput(formData);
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
