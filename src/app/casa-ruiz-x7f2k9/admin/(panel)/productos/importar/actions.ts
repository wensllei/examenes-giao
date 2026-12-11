"use server";

import * as XLSX from "xlsx";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { idAdminActual } from "@/lib/casaruiz/admin-session";

export type ImportState = {
  error: string | null;
  result: {
    guardados: number;
    fallidos: { fila: number; motivo: string }[];
  } | null;
};

function normalizeHeader(h: string): string {
  return h
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

type Campo = "sku" | "codigo_barra" | "nombre" | "categoria" | "clasificacion" | "precio" | "unidad_venta" | "peso" | "volumen";

const HEADER_MAP: Record<string, Campo> = {
  sku: "sku",
  codigodebarra: "codigo_barra",
  codigobarra: "codigo_barra",
  codigo: "codigo_barra",
  nombre: "nombre",
  nombredelproducto: "nombre",
  categoria: "categoria",
  clasificacion: "clasificacion",
  precio: "precio",
  preciousd: "precio",
  unidaddeventa: "unidad_venta",
  unidadventa: "unidad_venta",
  sevende: "unidad_venta",
  unidad: "unidad_venta",
  peso: "peso",
  pesodelaunidad: "peso",
  volumen: "volumen",
  volumendelaunidad: "volumen",
};

const UNIDADES_VALIDAS = ["caja", "unidad", "kg", "lb"];

/** Importación masiva por Excel — sin fotos (se agregan por producto desde
 * el formulario individual). Si el SKU ya existe se ACTUALIZA ese producto
 * con lo que traiga la fila (upsert por sku); si es nuevo, se agrega. No
 * toca `imagenes`, `activo` ni `en_promocion` de productos existentes —
 * esos se omiten del upsert a propósito, así una fila no puede borrar
 * fotos ni cambiar promociones sin querer. */
export async function importarProductosExcel(
  _prevState: ImportState,
  formData: FormData
): Promise<ImportState> {
  if (!(await idAdminActual())) {
    redirect("/casa-ruiz-x7f2k9/admin/login");
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Selecciona un archivo de Excel (.xlsx).", result: null };
  }

  let filas: Record<string, unknown>[];
  try {
    const buffer = await file.arrayBuffer();
    const libro = XLSX.read(buffer, { type: "array" });
    const hoja = libro.Sheets[libro.SheetNames[0]];
    filas = XLSX.utils.sheet_to_json<Record<string, unknown>>(hoja, { defval: "" });
  } catch (err) {
    console.error("[importarProductosExcel] parse", err);
    return { error: "No se pudo leer el archivo. ¿Es un .xlsx válido?", result: null };
  }

  if (filas.length === 0) {
    return { error: "El archivo no tiene filas de datos.", result: null };
  }

  type FilaProducto = {
    sku: string;
    codigo_barra: string;
    nombre: string;
    categoria: string;
    clasificacion: string;
    precio: number;
    unidad_venta: string;
    peso: string | null;
    volumen: string | null;
  };

  const validos: FilaProducto[] = [];
  const fallidos: { fila: number; motivo: string }[] = [];
  const skusVistos = new Set<string>();

  filas.forEach((row, i) => {
    const fila = i + 2;
    const campos: Record<Campo, string> = {
      sku: "",
      codigo_barra: "",
      nombre: "",
      categoria: "",
      clasificacion: "",
      precio: "",
      unidad_venta: "",
      peso: "",
      volumen: "",
    };

    for (const [header, valor] of Object.entries(row)) {
      const canonical = HEADER_MAP[normalizeHeader(header)];
      if (canonical) campos[canonical] = String(valor ?? "").trim().normalize("NFC");
    }

    const vacia = Object.values(campos).every((v) => !v);
    if (vacia) return;

    if (!campos.sku) {
      fallidos.push({ fila, motivo: "Falta el SKU." });
      return;
    }
    if (skusVistos.has(campos.sku)) {
      fallidos.push({ fila, motivo: `SKU duplicado dentro del mismo archivo: "${campos.sku}".` });
      return;
    }
    if (!campos.codigo_barra || !campos.nombre || !campos.categoria || !campos.clasificacion) {
      fallidos.push({ fila, motivo: "Faltan campos obligatorios (código de barra, nombre, categoría o clasificación)." });
      return;
    }

    const precio = Number(campos.precio.replace(",", "."));
    if (!Number.isFinite(precio) || precio < 0) {
      fallidos.push({ fila, motivo: `Precio inválido: "${campos.precio}".` });
      return;
    }

    const unidad = campos.unidad_venta.toLowerCase() || "caja";
    if (!UNIDADES_VALIDAS.includes(unidad)) {
      fallidos.push({ fila, motivo: `Unidad de venta inválida: "${campos.unidad_venta}". Usa caja, unidad, kg o lb.` });
      return;
    }

    skusVistos.add(campos.sku);
    validos.push({
      sku: campos.sku,
      codigo_barra: campos.codigo_barra,
      nombre: campos.nombre,
      categoria: campos.categoria,
      clasificacion: campos.clasificacion,
      precio,
      unidad_venta: unidad,
      peso: unidad === "unidad" ? campos.peso || null : null,
      volumen: unidad === "unidad" ? campos.volumen || null : null,
    });
  });

  let guardados = 0;
  if (validos.length > 0) {
    const supabase = createAdminClient();
    const { error, count } = await supabase
      .from("casaruiz_productos")
      .upsert(validos, { onConflict: "sku", count: "exact" });

    if (error) {
      console.error("[importarProductosExcel] upsert", error);
      return { error: "Las filas pasaron la validación pero no se pudieron guardar.", result: null };
    }
    guardados = count ?? validos.length;
  }

  revalidatePath("/casa-ruiz-x7f2k9/admin");

  return { error: null, result: { guardados, fallidos } };
}
