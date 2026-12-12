"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminCasaRuiz } from "../../actions";
import type { ActionState, FormActionState } from "@/lib/action-state";
import type { TablesUpdate } from "@/lib/supabase/database.types";

const BASE = "/casa-ruiz-x7f2k9/admin/promociones";

/** Sube el banner de la campaña al bucket público — mismo patrón que
 * subirImagenesProducto() en el admin de productos. */
async function subirBannerCampana(
  supabase: ReturnType<typeof createAdminClient>,
  nombre: string,
  file: File
): Promise<string | null> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const slug = nombre.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "campana";
  const path = `${slug}-${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from("casaruiz-campanas")
    .upload(path, file, { upsert: true, contentType: file.type || undefined });

  if (error) {
    console.error("[subirBannerCampana]", error);
    return null;
  }

  const { data } = supabase.storage.from("casaruiz-campanas").getPublicUrl(path);
  return data.publicUrl;
}

function leerCamposCampana(formData: FormData) {
  return {
    nombre: String(formData.get("nombre") ?? "").trim(),
    fecha_inicio: String(formData.get("fecha_inicio") ?? ""),
    fecha_fin: String(formData.get("fecha_fin") ?? ""),
    activa: formData.get("activa") === "on",
  };
}

export async function crearCampana(_prevState: FormActionState, formData: FormData): Promise<FormActionState> {
  await requireAdminCasaRuiz();

  const campos = leerCamposCampana(formData);
  if (!campos.nombre || !campos.fecha_inicio || !campos.fecha_fin) {
    return { error: "Todos los campos son obligatorios." };
  }
  if (campos.fecha_fin < campos.fecha_inicio) {
    return { error: "La fecha de fin no puede ser antes que la fecha de inicio." };
  }

  const supabase = createAdminClient();

  let imagen_url: string | null = null;
  const imagen = formData.get("imagen");
  if (imagen instanceof File && imagen.size > 0) {
    imagen_url = await subirBannerCampana(supabase, campos.nombre, imagen);
    if (!imagen_url) return { error: "No se pudo subir el banner." };
  }

  const { data, error } = await supabase
    .from("casaruiz_campanas")
    .insert({ ...campos, imagen_url })
    .select("id_campana")
    .single();

  if (error) {
    console.error("[crearCampana]", error);
    return { error: "No se pudo crear la campaña." };
  }

  revalidatePath(BASE);
  return {
    error: null,
    success: true,
    message: "Campaña creada. Ahora agrega los productos.",
    redirectTo: `${BASE}/${data.id_campana}/editar`,
  };
}

export async function actualizarCampana(
  idCampana: number,
  _prevState: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  await requireAdminCasaRuiz();

  const campos = leerCamposCampana(formData);
  if (!campos.nombre || !campos.fecha_inicio || !campos.fecha_fin) {
    return { error: "Todos los campos son obligatorios." };
  }
  if (campos.fecha_fin < campos.fecha_inicio) {
    return { error: "La fecha de fin no puede ser antes que la fecha de inicio." };
  }

  const supabase = createAdminClient();

  const update: TablesUpdate<"casaruiz_campanas"> = {
    ...campos,
    updated_at: new Date().toISOString(),
  };

  const imagen = formData.get("imagen");
  if (imagen instanceof File && imagen.size > 0) {
    const imagen_url = await subirBannerCampana(supabase, campos.nombre, imagen);
    if (!imagen_url) return { error: "No se pudo subir el banner." };
    update.imagen_url = imagen_url;
  }

  const { error } = await supabase.from("casaruiz_campanas").update(update).eq("id_campana", idCampana);

  if (error) {
    console.error("[actualizarCampana]", error);
    return { error: "No se pudo actualizar la campaña." };
  }

  revalidatePath(BASE);
  revalidatePath(`${BASE}/${idCampana}/editar`);
  return { error: null, success: true, message: "Campaña actualizada." };
}

export async function desactivarCampana(
  idCampana: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdminCasaRuiz();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("casaruiz_campanas")
    .update({ activa: false, updated_at: new Date().toISOString() })
    .eq("id_campana", idCampana);

  revalidatePath(BASE);

  if (error) {
    console.error("[desactivarCampana]", error);
    return { success: false, message: "No se pudo desactivar." };
  }
  return { success: true, message: "Campaña desactivada." };
}

export async function reactivarCampana(
  idCampana: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdminCasaRuiz();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("casaruiz_campanas")
    .update({ activa: true, updated_at: new Date().toISOString() })
    .eq("id_campana", idCampana);

  revalidatePath(BASE);

  if (error) {
    console.error("[reactivarCampana]", error);
    return { success: false, message: "No se pudo reactivar." };
  }
  return { success: true, message: "Campaña reactivada." };
}

/** Se llaman directo desde el cliente (no vía useActionState) porque el
 * buscador de productos de la campaña necesita una respuesta inmediata,
 * no un ciclo de formulario. */
export async function agregarProductoCampana(idCampana: number, idProducto: number): Promise<ActionState> {
  await requireAdminCasaRuiz();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("casaruiz_campana_productos")
    .insert({ id_campana: idCampana, id_producto: idProducto });

  if (error) {
    if (error.code === "23505") return { success: false, message: "Ese producto ya está en la campaña." };
    console.error("[agregarProductoCampana]", error);
    return { success: false, message: "No se pudo agregar el producto." };
  }

  revalidatePath(`${BASE}/${idCampana}/editar`);
  return { success: true, message: "Producto agregado a la campaña." };
}

export async function quitarProductoCampana(idCampana: number, idProducto: number): Promise<ActionState> {
  await requireAdminCasaRuiz();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("casaruiz_campana_productos")
    .delete()
    .eq("id_campana", idCampana)
    .eq("id_producto", idProducto);

  if (error) {
    console.error("[quitarProductoCampana]", error);
    return { success: false, message: "No se pudo quitar el producto." };
  }

  revalidatePath(`${BASE}/${idCampana}/editar`);
  return { success: true, message: "Producto quitado de la campaña." };
}

export type ProductoBusqueda = { id_producto: number; nombre: string; sku: string; imagenes: string[] };

/** Busca productos activos para agregar a una campaña, excluyendo los que
 * ya están en ella — igual que la paginación del admin de productos, no
 * carga el catálogo completo. */
export async function buscarProductosParaCampana(query: string, idCampana: number): Promise<ProductoBusqueda[]> {
  await requireAdminCasaRuiz();

  const supabase = createAdminClient();

  let builder = supabase
    .from("casaruiz_productos")
    .select("id_producto, nombre, sku, imagenes")
    .eq("activo", true)
    .order("nombre")
    .limit(20);

  const q = query.trim().replace(/[%,]/g, "");
  if (q) builder = builder.or(`nombre.ilike.%${q}%,sku.ilike.%${q}%`);

  const [{ data: productos }, { data: yaEn }] = await Promise.all([
    builder,
    supabase.from("casaruiz_campana_productos").select("id_producto").eq("id_campana", idCampana),
  ]);

  const idsYaEn = new Set((yaEn ?? []).map((r) => r.id_producto));
  return (productos ?? []).filter((p) => !idsYaEn.has(p.id_producto));
}
