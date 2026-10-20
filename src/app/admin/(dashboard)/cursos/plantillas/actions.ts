"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionState, FormActionState } from "@/lib/action-state";
import { medirPaginaPdf, type CajaPdf, type CajaTexto, type FuenteId, FUENTES } from "@/lib/diplomas/generar-diploma";

function esFuenteValida(v: string): v is FuenteId {
  return FUENTES.some((f) => f.id === v);
}

export type PlantillaFormState = FormActionState;

/** Sube el PDF en blanco al bucket público — sin datos personales, a
 * diferencia de los diplomas ya generados (que nunca se guardan). */
async function subirPdfPlantilla(
  supabase: ReturnType<typeof createAdminClient>,
  file: File
): Promise<string | null> {
  const path = `plantilla-${Date.now()}.pdf`;
  const { error } = await supabase.storage
    .from("plantillas-diploma")
    .upload(path, file, { upsert: true, contentType: "application/pdf" });

  if (error) {
    console.error("[subirPdfPlantilla]", error);
    return null;
  }

  const { data } = supabase.storage.from("plantillas-diploma").getPublicUrl(path);
  return data.publicUrl;
}

export async function subirPlantillaDiploma(
  _prevState: PlantillaFormState,
  formData: FormData
): Promise<PlantillaFormState> {
  await requireAdmin();

  const nombre = String(formData.get("nombre") ?? "").trim();
  const archivo = formData.get("archivo");
  const fuenteRaw = String(formData.get("fuente") ?? "eb_garamond");

  if (!nombre) return { error: "El nombre es obligatorio." };
  if (!(archivo instanceof File) || archivo.size === 0) {
    return { error: "Selecciona un archivo PDF." };
  }
  if (!esFuenteValida(fuenteRaw)) return { error: "Tipografía inválida." };

  const supabase = createAdminClient();

  const pdf_url = await subirPdfPlantilla(supabase, archivo);
  if (!pdf_url) return { error: "No se pudo subir el PDF." };

  let ancho_pt: number;
  let alto_pt: number;
  try {
    const bytes = new Uint8Array(await archivo.arrayBuffer());
    const medidas = await medirPaginaPdf(bytes);
    ancho_pt = medidas.ancho;
    alto_pt = medidas.alto;
  } catch (err) {
    console.error("[subirPlantillaDiploma] medirPaginaPdf", err);
    return { error: "El archivo no parece ser un PDF válido." };
  }

  // Caja de nombre por defecto: una franja horizontal centrada — el admin
  // la ajusta con el picker visual antes de usar la plantilla.
  const cajaNombreInicial: CajaPdf = {
    x: ancho_pt * 0.2,
    y: alto_pt * 0.45,
    ancho: ancho_pt * 0.6,
    alto: alto_pt * 0.08,
  };

  const { data, error } = await supabase
    .from("plantillas_diploma")
    .insert({
      nombre,
      pdf_url,
      ancho_pt,
      alto_pt,
      caja_nombre: cajaNombreInicial,
      fuente: fuenteRaw,
    })
    .select("id_plantilla")
    .single();

  if (error || !data) {
    console.error("[subirPlantillaDiploma] insert", error);
    return { error: "No se pudo guardar la plantilla." };
  }

  revalidatePath("/admin/cursos/plantillas");
  return {
    error: null,
    success: true,
    message: "Plantilla subida. Ahora ubica las cajas de texto.",
    redirectTo: `/admin/cursos/plantillas/${data.id_plantilla}/picker`,
  };
}

export async function eliminarPlantilla(
  idPlantilla: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { count } = await supabase
    .from("cursos")
    .select("id_curso", { count: "exact", head: true })
    .eq("parent_plantilla", idPlantilla);

  if (count && count > 0) {
    return {
      success: false,
      message: `No se puede eliminar: ${count} curso(s) usan esta plantilla.`,
    };
  }

  const { error } = await supabase
    .from("plantillas_diploma")
    .delete()
    .eq("id_plantilla", idPlantilla);

  revalidatePath("/admin/cursos/plantillas");

  if (error) {
    console.error("[eliminarPlantilla]", error);
    return { success: false, message: "No se pudo eliminar." };
  }
  return { success: true, message: "Plantilla eliminada." };
}

/** Guarda las cajas configuradas en el picker visual — llamada
 * directamente desde el cliente (no es un <form>, son datos ya calculados). */
export async function guardarCajasPlantilla(
  idPlantilla: number,
  cajas: {
    caja_nombre: CajaPdf | null;
    caja_titulo: CajaPdf | null;
    caja_fecha: CajaPdf | null;
    caja_qr: CajaPdf | null;
    cajas_texto: CajaTexto[];
    fuente: FuenteId;
    fuente_custom_nombre: string | null;
    fuente_custom_url: string | null;
  }
): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();

  if (cajas.fuente === "custom" && !cajas.fuente_custom_nombre?.trim() && !cajas.fuente_custom_url?.trim()) {
    return { ok: false, error: "Escribe el nombre de la familia de Google Fonts o pega la URL de un .ttf." };
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("plantillas_diploma")
    .update(cajas)
    .eq("id_plantilla", idPlantilla);

  if (error) {
    console.error("[guardarCajasPlantilla]", error);
    return { ok: false, error: "No se pudieron guardar las cajas." };
  }

  revalidatePath(`/admin/cursos/plantillas/${idPlantilla}/picker`);
  return { ok: true };
}
