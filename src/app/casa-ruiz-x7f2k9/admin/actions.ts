"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import type { TablesUpdate } from "@/lib/supabase/database.types";
import {
  idAdminActual,
  setCasaRuizAdminCookie,
  clearCasaRuizAdminCookie,
} from "@/lib/casaruiz/admin-session";
import { hashPasswordAdmin, verificarPasswordAdminHash } from "@/lib/casaruiz/admin-password";
import { minutosBloqueoRestante, registrarIntentoFallido, limpiarIntentos } from "@/lib/casaruiz/login-intentos";
import { obtenerConfiguracion } from "@/lib/casaruiz/config";
import type { ActionState, FormActionState } from "@/lib/action-state";

const BASE = "/casa-ruiz-x7f2k9/admin";

/** Exige sesión válida y devuelve el id_admin de quien está actuando —
 * algunas acciones (ej. desactivarUsuarioAdmin) lo necesitan para evitar
 * que un admin se desactive a sí mismo y se quede sin acceso. */
async function requireAdminCasaRuiz(): Promise<number> {
  const id = await idAdminActual();
  if (id === null) {
    redirect(`${BASE}/login`);
  }
  return id;
}

export async function iniciarSesionAdmin(
  _prevState: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  const usuario = String(formData.get("usuario") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!usuario || !password) return { error: "Ingresa tu usuario y contraseña." };

  const supabase = createAdminClient();

  // Se revisa el bloqueo ANTES de tocar la contraseña — un usuario
  // bloqueado ni siquiera llega a comparar el hash.
  const minutosRestantes = await minutosBloqueoRestante(supabase, usuario);
  if (minutosRestantes !== null) {
    return {
      error: `Demasiados intentos fallidos. Intenta de nuevo en ${minutosRestantes} minuto${minutosRestantes === 1 ? "" : "s"}.`,
    };
  }

  const { data: admin } = await supabase
    .from("casaruiz_admins")
    .select("id_admin, password_hash, activo")
    .eq("usuario", usuario)
    .maybeSingle();

  if (!admin || !admin.activo || !verificarPasswordAdminHash(password, admin.password_hash)) {
    await registrarIntentoFallido(supabase, usuario);
    return { error: "Usuario o contraseña incorrectos." };
  }

  await limpiarIntentos(supabase, usuario);
  await setCasaRuizAdminCookie(admin.id_admin);
  return { error: null, success: true, redirectTo: BASE };
}

export async function cerrarSesionAdmin() {
  await clearCasaRuizAdminCookie();
  redirect(`${BASE}/login`);
}

/** Sube una o más fotos del producto al bucket público — mismo patrón que
 * subirLogoInstitucion(), repetido por archivo. El sufijo aleatorio evita
 * colisiones de nombre entre varios archivos subidos en el mismo `Date.now()`. */
async function subirImagenesProducto(
  supabase: ReturnType<typeof createAdminClient>,
  sku: string,
  files: File[]
): Promise<string[] | null> {
  const urls: string[] = [];
  for (const file of files) {
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${sku}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await supabase.storage
      .from("casaruiz-productos")
      .upload(path, file, { upsert: true, contentType: file.type || undefined });

    if (error) {
      console.error("[subirImagenesProducto]", error);
      return null;
    }

    const { data } = supabase.storage.from("casaruiz-productos").getPublicUrl(path);
    urls.push(data.publicUrl);
  }
  return urls;
}

function leerArchivosImagen(formData: FormData): File[] {
  return formData.getAll("imagenes").filter((f): f is File => f instanceof File && f.size > 0);
}

function leerCamposProducto(formData: FormData) {
  const unidad_venta = String(formData.get("unidad_venta") ?? "caja").trim();
  return {
    sku: String(formData.get("sku") ?? "").trim(),
    codigo_barra: String(formData.get("codigo_barra") ?? "").trim(),
    nombre: String(formData.get("nombre") ?? "").trim(),
    categoria: String(formData.get("categoria") ?? "").trim(),
    clasificacion: String(formData.get("clasificacion") ?? "").trim(),
    precio: Number(formData.get("precio")),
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
  if (!["caja", "unidad", "kg", "lb"].includes(campos.unidad_venta)) {
    return { error: "La unidad de venta no es válida." };
  }

  const supabase = createAdminClient();

  let imagenes: string[] = [];
  const archivos = leerArchivosImagen(formData);
  if (archivos.length > 0) {
    const subidas = await subirImagenesProducto(supabase, campos.sku, archivos);
    if (!subidas) return { error: "No se pudieron subir las fotos." };
    imagenes = subidas;
  }

  const { error } = await supabase.from("casaruiz_productos").insert({
    ...campos,
    imagenes,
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
  if (!["caja", "unidad", "kg", "lb"].includes(campos.unidad_venta)) {
    return { error: "La unidad de venta no es válida." };
  }

  const supabase = createAdminClient();

  const existentes = formData.getAll("imagenes_existentes").map(String);
  const archivos = leerArchivosImagen(formData);
  let imagenes = existentes;
  if (archivos.length > 0) {
    const subidas = await subirImagenesProducto(supabase, campos.sku, archivos);
    if (!subidas) return { error: "No se pudieron subir las fotos." };
    imagenes = [...existentes, ...subidas];
  }

  const update: TablesUpdate<"casaruiz_productos"> = {
    ...campos,
    imagenes,
    updated_at: new Date().toISOString(),
  };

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

/** A diferencia del resto de acciones de este archivo, se llama directo
 * desde el cliente (no vía useActionState/<form>) porque antes de mutar
 * necesita recolectar contraseña y/o guía de despacho con prompts
 * secuenciales — ver CompletarPedidoBoton en pedidos/completar-pedido-boton.tsx. */
export async function marcarPedidoCompletado(
  idPedido: number,
  password?: string,
  guiaDespacho?: string
): Promise<ActionState> {
  const idActual = await requireAdminCasaRuiz();

  const supabase = createAdminClient();
  const config = await obtenerConfiguracion(supabase);

  if (config.completar_requiere_password) {
    if (!password) return { success: false, message: "Falta la contraseña de confirmación." };
    const { data: admin } = await supabase
      .from("casaruiz_admins")
      .select("password_hash")
      .eq("id_admin", idActual)
      .maybeSingle();
    if (!admin || !verificarPasswordAdminHash(password, admin.password_hash)) {
      return { success: false, message: "Contraseña incorrecta." };
    }
  }

  if (config.completar_requiere_guia && !guiaDespacho?.trim()) {
    return { success: false, message: "Falta el número de guía de despacho." };
  }

  const { error } = await supabase
    .from("casaruiz_pedidos")
    .update({
      estado: "completado",
      guia_despacho: guiaDespacho?.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id_pedido", idPedido);

  revalidatePath(`${BASE}/pedidos`);

  if (error) {
    console.error("[marcarPedidoCompletado]", error);
    return { success: false, message: "No se pudo marcar como completado." };
  }
  return { success: true, message: "Pedido marcado como completado." };
}

export async function marcarPedidoPendiente(
  idPedido: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdminCasaRuiz();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("casaruiz_pedidos")
    .update({ estado: "pendiente", updated_at: new Date().toISOString() })
    .eq("id_pedido", idPedido);

  revalidatePath(`${BASE}/pedidos`);

  if (error) {
    console.error("[marcarPedidoPendiente]", error);
    return { success: false, message: "No se pudo marcar como pendiente." };
  }
  return { success: true, message: "Pedido marcado como pendiente." };
}

export async function crearUsuarioAdmin(
  _prevState: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  await requireAdminCasaRuiz();

  const nombre = String(formData.get("nombre") ?? "").trim();
  const usuario = String(formData.get("usuario") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!nombre || !usuario || !password) {
    return { error: "Todos los campos son obligatorios." };
  }
  if (password.length < 8) {
    return { error: "La contraseña debe tener al menos 8 caracteres." };
  }

  const supabase = createAdminClient();
  const { error } = await supabase.from("casaruiz_admins").insert({
    nombre,
    usuario,
    password_hash: hashPasswordAdmin(password),
  });

  if (error) {
    console.error("[crearUsuarioAdmin]", error);
    if (error.code === "23505") return { error: "Ya existe un usuario con ese nombre de usuario." };
    return { error: "No se pudo crear el usuario." };
  }

  revalidatePath(`${BASE}/usuarios`);
  return { error: null, success: true, message: "Usuario creado.", redirectTo: `${BASE}/usuarios` };
}

export async function actualizarUsuarioAdmin(
  idAdmin: number,
  _prevState: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  await requireAdminCasaRuiz();

  const nombre = String(formData.get("nombre") ?? "").trim();
  const usuario = String(formData.get("usuario") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!nombre || !usuario) {
    return { error: "Nombre y usuario son obligatorios." };
  }
  if (password && password.length < 8) {
    return { error: "La contraseña debe tener al menos 8 caracteres." };
  }

  const supabase = createAdminClient();
  const update: TablesUpdate<"casaruiz_admins"> = {
    nombre,
    usuario,
    updated_at: new Date().toISOString(),
  };
  // Contraseña en blanco = se conserva la actual, mismo criterio que la
  // imagen en producto-form.tsx (dejar vacío para no reemplazarla).
  if (password) update.password_hash = hashPasswordAdmin(password);

  const { error } = await supabase.from("casaruiz_admins").update(update).eq("id_admin", idAdmin);

  if (error) {
    console.error("[actualizarUsuarioAdmin]", error);
    if (error.code === "23505") return { error: "Ya existe un usuario con ese nombre de usuario." };
    return { error: "No se pudo actualizar el usuario." };
  }

  revalidatePath(`${BASE}/usuarios`);
  return { error: null, success: true, message: "Usuario actualizado.", redirectTo: `${BASE}/usuarios` };
}

export async function desactivarUsuarioAdmin(
  idAdmin: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  const idActual = await requireAdminCasaRuiz();
  if (idActual === idAdmin) {
    return { success: false, message: "No puedes desactivar tu propia cuenta." };
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("casaruiz_admins")
    .update({ activo: false, updated_at: new Date().toISOString() })
    .eq("id_admin", idAdmin);

  revalidatePath(`${BASE}/usuarios`);

  if (error) {
    console.error("[desactivarUsuarioAdmin]", error);
    return { success: false, message: "No se pudo desactivar." };
  }
  return { success: true, message: "Usuario desactivado." };
}

export async function reactivarUsuarioAdmin(
  idAdmin: number,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdminCasaRuiz();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("casaruiz_admins")
    .update({ activo: true, updated_at: new Date().toISOString() })
    .eq("id_admin", idAdmin);

  revalidatePath(`${BASE}/usuarios`);

  if (error) {
    console.error("[reactivarUsuarioAdmin]", error);
    return { success: false, message: "No se pudo reactivar." };
  }
  return { success: true, message: "Usuario reactivado." };
}

export async function actualizarConfiguracion(
  _prevState: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  await requireAdminCasaRuiz();

  const unidadesActivas = formData.getAll("unidades_activas").map(String);
  if (unidadesActivas.length === 0) {
    return { error: "Debe haber al menos una unidad de venta activa." };
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("casaruiz_config")
    .update({
      unidades_activas: unidadesActivas,
      completar_requiere_password: formData.get("completar_requiere_password") === "on",
      completar_requiere_guia: formData.get("completar_requiere_guia") === "on",
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);

  if (error) {
    console.error("[actualizarConfiguracion]", error);
    return { error: "No se pudo guardar la configuración." };
  }

  revalidatePath(`${BASE}/configuracion`);
  revalidatePath(BASE);
  return { error: null, success: true, message: "Configuración guardada." };
}

/** Prende/apaga la promoción de un producto sin pasar por el form completo
 * de edición — botón directo en la tabla de productos. */
export async function alternarPromocionProducto(
  idProducto: number,
  nuevoValor: boolean,
  _prevState: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireAdminCasaRuiz();

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("casaruiz_productos")
    .update({ en_promocion: nuevoValor, updated_at: new Date().toISOString() })
    .eq("id_producto", idProducto);

  revalidatePath(BASE);

  if (error) {
    console.error("[alternarPromocionProducto]", error);
    return { success: false, message: "No se pudo actualizar la promoción." };
  }
  return {
    success: true,
    message: nuevoValor ? "Producto puesto en promoción." : "Producto quitado de promoción.",
  };
}
