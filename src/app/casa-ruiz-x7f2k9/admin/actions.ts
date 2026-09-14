"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import type { TablesUpdate } from "@/lib/supabase/database.types";
import {
  tieneSesionAdminCasaRuiz,
  verificarPasswordAdmin,
  setCasaRuizAdminCookie,
  clearCasaRuizAdminCookie,
} from "@/lib/casaruiz/admin-session";
import type { ActionState, FormActionState } from "@/lib/action-state";

const BASE = "/casa-ruiz-x7f2k9/admin";

async function requireAdminCasaRuiz() {
  if (!(await tieneSesionAdminCasaRuiz())) {
    redirect(`${BASE}/login`);
  }
}

export async function iniciarSesionAdmin(
  _prevState: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  const password = String(formData.get("password") ?? "");
  if (!password) return { error: "Ingresa la contraseña." };

  if (!verificarPasswordAdmin(password)) {
    return { error: "Contraseña incorrecta." };
  }

  await setCasaRuizAdminCookie();
  return { error: null, success: true, redirectTo: BASE };
}

export async function cerrarSesionAdmin() {
  await clearCasaRuizAdminCookie();
  redirect(`${BASE}/login`);
}

/** Sube la foto del producto al bucket público — mismo patrón que
 * subirLogoInstitucion(). */
async function subirImagenProducto(
  supabase: ReturnType<typeof createAdminClient>,
  sku: string,
  file: File
): Promise<string | null> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${sku}-${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from("casaruiz-productos")
    .upload(path, file, { upsert: true, contentType: file.type || undefined });

  if (error) {
    console.error("[subirImagenProducto]", error);
    return null;
  }

  const { data } = supabase.storage.from("casaruiz-productos").getPublicUrl(path);
  return data.publicUrl;
}

function leerCamposProducto(formData: FormData) {
  const unidad_venta = String(formData.get("unidad_venta") ?? "unidad").trim();
  return {
    sku: String(formData.get("sku") ?? "").trim(),
    codigo_barra: String(formData.get("codigo_barra") ?? "").trim(),
    nombre: String(formData.get("nombre") ?? "").trim(),
    categoria: String(formData.get("categoria") ?? "").trim(),
    clasificacion: String(formData.get("clasificacion") ?? "").trim(),
    precio: Number(formData.get("precio")),
    en_promocion: formData.get("en_promocion") === "on",
    unidad_venta,
    // Peso/volumen solo tienen sentido cuando se vende "por unidad" — si
    // cambian a kg/lb se limpian, para no dejar datos huérfanos.
    peso: unidad_venta === "unidad" ? String(formData.get("peso") ?? "").trim() || null : null,
    volumen: unidad_venta === "unidad" ? String(formData.get("volumen") ?? "").trim() || null : null,
  };
}

export async function crearProducto(
  _prevState: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  await requireAdminCasaRuiz();

  const campos = leerCamposProducto(formData);
  if (!campos.sku || !campos.codigo_barra || !campos.nombre || !campos.categoria || !campos.clasificacion) {
    return { error: "Todos los campos son obligatorios." };
  }
  if (!Number.isFinite(campos.precio) || campos.precio < 0) {
    return { error: "El precio no es válido." };
  }
  if (!["unidad", "kg", "lb"].includes(campos.unidad_venta)) {
    return { error: "La unidad de venta no es válida." };
  }

  const supabase = createAdminClient();

  let imagen_url: string | null = null;
  const imagen = formData.get("imagen");
  if (imagen instanceof File && imagen.size > 0) {
    imagen_url = await subirImagenProducto(supabase, campos.sku, imagen);
    if (!imagen_url) return { error: "No se pudo subir la imagen." };
  }

  const { error } = await supabase.from("casaruiz_productos").insert({
    ...campos,
    imagen_url,
  });

  if (error) {
    console.error("[crearProducto]", error);
    if (error.code === "23505") return { error: "Ya existe un producto con ese SKU." };
    return { error: "No se pudo guardar el producto." };
  }

  revalidatePath(BASE);
  return { error: null, success: true, message: "Producto agregado.", redirectTo: BASE };
}

export async function actualizarProducto(
  idProducto: number,
  _prevState: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  await requireAdminCasaRuiz();

  const campos = leerCamposProducto(formData);
  if (!campos.sku || !campos.codigo_barra || !campos.nombre || !campos.categoria || !campos.clasificacion) {
    return { error: "Todos los campos son obligatorios." };
  }
  if (!Number.isFinite(campos.precio) || campos.precio < 0) {
    return { error: "El precio no es válido." };
  }
  if (!["unidad", "kg", "lb"].includes(campos.unidad_venta)) {
    return { error: "La unidad de venta no es válida." };
  }

  const supabase = createAdminClient();

  const update: TablesUpdate<"casaruiz_productos"> = {
    ...campos,
    updated_at: new Date().toISOString(),
  };

  const imagen = formData.get("imagen");
  if (imagen instanceof File && imagen.size > 0) {
    const imagen_url = await subirImagenProducto(supabase, campos.sku, imagen);
    if (!imagen_url) return { error: "No se pudo subir la imagen." };
    update.imagen_url = imagen_url;
  }

  const { error } = await supabase
    .from("casaruiz_productos")
    .update(update)
    .eq("id_producto", idProducto);

  if (error) {
    console.error("[actualizarProducto]", error);
    if (error.code === "23505") return { error: "Ya existe un producto con ese SKU." };
    return { error: "No se pudo actualizar el producto." };
  }

  revalidatePath(BASE);
  return { error: null, success: true, message: "Producto actualizado.", redirectTo: BASE };
}

/** "Eliminar" = desactivar (activo = false) — el producto deja de mostrarse
 * en el catálogo público pero no se borra el registro. */
export async function desactivarProducto(
  idProducto: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdminCasaRuiz();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("casaruiz_productos")
    .update({ activo: false, updated_at: new Date().toISOString() })
    .eq("id_producto", idProducto);

  revalidatePath(BASE);

  if (error) {
    console.error("[desactivarProducto]", error);
    return { success: false, message: "No se pudo desactivar." };
  }
  return { success: true, message: "Producto desactivado." };
}

export async function reactivarProducto(
  idProducto: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdminCasaRuiz();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("casaruiz_productos")
    .update({ activo: true, updated_at: new Date().toISOString() })
    .eq("id_producto", idProducto);

  revalidatePath(BASE);

  if (error) {
    console.error("[reactivarProducto]", error);
    return { success: false, message: "No se pudo reactivar." };
  }
  return { success: true, message: "Producto reactivado." };
}
