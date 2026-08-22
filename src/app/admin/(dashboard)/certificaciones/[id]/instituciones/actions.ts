"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionState, FormActionState } from "@/lib/action-state";

export type InstitucionFormState = FormActionState;

/** Sube el logo al bucket público y devuelve su URL — misma idea que las
 * imágenes de examen/encuesta, en su propio bucket para no mezclarlas. */
async function subirLogoInstitucion(
  supabase: ReturnType<typeof createAdminClient>,
  parentCert: number,
  file: File
): Promise<string | null> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const path = `cert-${parentCert}-${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from("certificaciones-logos")
    .upload(path, file, { upsert: true, contentType: file.type || undefined });

  if (error) {
    console.error("[subirLogoInstitucion]", error);
    return null;
  }

  const { data } = supabase.storage.from("certificaciones-logos").getPublicUrl(path);
  return data.publicUrl;
}

export async function agregarInstitucion(
  parentCert: number,
  _prevState: InstitucionFormState,
  formData: FormData
): Promise<InstitucionFormState> {
  await requireAdmin();

  const nombre = String(formData.get("nombre") ?? "").trim();
  const logo = formData.get("logo");

  if (!nombre) return { error: "El nombre es obligatorio." };
  if (!(logo instanceof File) || logo.size === 0) {
    return { error: "El logo es obligatorio." };
  }

  const supabase = createAdminClient();

  const logo_url = await subirLogoInstitucion(supabase, parentCert, logo);
  if (!logo_url) return { error: "No se pudo subir el logo." };

  const { count } = await supabase
    .from("certificacion_instituciones")
    .select("id_institucion", { count: "exact", head: true })
    .eq("parent_cert", parentCert);

  const { error } = await supabase.from("certificacion_instituciones").insert({
    parent_cert: parentCert,
    nombre,
    logo_url,
    orden: count ?? 0,
  });

  if (error) {
    console.error("[agregarInstitucion]", error);
    return { error: "No se pudo guardar la institución." };
  }

  revalidatePath(`/admin/certificaciones/${parentCert}/instituciones`);
  return {
    error: null,
    success: true,
    message: "Institución agregada.",
    redirectTo: `/admin/certificaciones/${parentCert}/instituciones`,
  };
}

export async function eliminarInstitucion(
  parentCert: number,
  idInstitucion: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("certificacion_instituciones")
    .delete()
    .eq("id_institucion", idInstitucion);

  revalidatePath(`/admin/certificaciones/${parentCert}/instituciones`);

  if (error) {
    console.error("[eliminarInstitucion]", error);
    return { success: false, message: "No se pudo eliminar." };
  }

  return { success: true, message: "Institución eliminada." };
}

/** Intercambia el `orden` con la fila inmediatamente anterior/siguiente —
 * reordenamiento simple sin drag & drop. */
export async function moverInstitucion(
  parentCert: number,
  idInstitucion: number,
  direccion: "arriba" | "abajo",
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdmin();

  const supabase = createAdminClient();
  const { data: filas } = await supabase
    .from("certificacion_instituciones")
    .select("id_institucion, orden")
    .eq("parent_cert", parentCert)
    .order("orden", { ascending: true });

  if (!filas) return { success: false, message: "No se pudo reordenar." };

  const idx = filas.findIndex((f) => f.id_institucion === idInstitucion);
  const idxVecino = direccion === "arriba" ? idx - 1 : idx + 1;
  if (idx === -1 || idxVecino < 0 || idxVecino >= filas.length) {
    return { success: false, message: "No se pudo mover." };
  }

  const actual = filas[idx];
  const vecino = filas[idxVecino];

  await supabase
    .from("certificacion_instituciones")
    .update({ orden: vecino.orden })
    .eq("id_institucion", actual.id_institucion);
  await supabase
    .from("certificacion_instituciones")
    .update({ orden: actual.orden })
    .eq("id_institucion", vecino.id_institucion);

  revalidatePath(`/admin/certificaciones/${parentCert}/instituciones`);
  return { success: true, message: "Orden actualizado." };
}
