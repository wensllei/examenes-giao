"use server";

import * as XLSX from "xlsx";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  parsePreguntaFields,
  type PreguntaFieldsRaw,
  type PreguntaInput,
} from "../pregunta-schema";

export type ImportState = {
  error: string | null;
  result: {
    insertadas: number;
    fallidas: { fila: number; motivo: string }[];
  } | null;
};

const HEADER_MAP: Record<string, keyof PreguntaFieldsRaw> = {
  tipo: "tipo",
  pregunta: "pregunta",
  enunciado: "pregunta",
  opciona: "opcion_a",
  opcionb: "opcion_b",
  opcionc: "opcion_c",
  opciond: "opcion_d",
  respuestacorrecta: "respuesta_correcta",
  correcta: "respuesta_correcta",
};

function normalizeHeader(h: string): string {
  return h
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function rowToFields(row: Record<string, unknown>): PreguntaFieldsRaw {
  const fields: PreguntaFieldsRaw = {
    tipo: "",
    pregunta: "",
    opcion_a: "",
    opcion_b: "",
    opcion_c: "",
    opcion_d: "",
    respuesta_correcta: "",
  };

  for (const [header, valor] of Object.entries(row)) {
    const canonical = HEADER_MAP[normalizeHeader(header)];
    if (canonical) fields[canonical] = String(valor ?? "").trim();
  }

  return fields;
}

export async function importarPreguntas(
  _prevState: ImportState,
  formData: FormData
): Promise<ImportState> {
  await requireAdmin();

  const parent_banco = Number(formData.get("parent_banco"));
  if (!parent_banco || Number.isNaN(parent_banco)) {
    return { error: "Banco inválido.", result: null };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Selecciona un archivo de Excel (.xlsx).", result: null };
  }

  let filas: Record<string, unknown>[];
  try {
    const buffer = await file.arrayBuffer();
    const libro = XLSX.read(buffer, { type: "array" });
    const nombreHoja = libro.SheetNames[0];
    const hoja = libro.Sheets[nombreHoja];
    filas = XLSX.utils.sheet_to_json<Record<string, unknown>>(hoja, {
      defval: "",
    });
  } catch (err) {
    console.error("[importarPreguntas] parse", err);
    return {
      error: "No se pudo leer el archivo. ¿Es un .xlsx válido?",
      result: null,
    };
  }

  if (filas.length === 0) {
    return { error: "El archivo no tiene filas de datos.", result: null };
  }

  const validas: PreguntaInput[] = [];
  const fallidas: { fila: number; motivo: string }[] = [];

  filas.forEach((row, i) => {
    const fila = i + 2; // fila 1 = encabezados
    const fields = rowToFields(row);

    // Fila completamente vacía (ej. al final del Excel) — se ignora en silencio.
    const vacia = Object.values(fields).every((v) => v === "");
    if (vacia) return;

    const parsed = parsePreguntaFields(fields);
    if ("error" in parsed) {
      fallidas.push({ fila, motivo: parsed.error });
    } else {
      validas.push(parsed);
    }
  });

  if (validas.length > 0) {
    const supabase = createAdminClient();
    const { error } = await supabase
      .from("banco_items")
      .insert(validas.map((v) => ({ ...v, parent_banco })));

    if (error) {
      console.error("[importarPreguntas] insert", error);
      return {
        error: "Las preguntas pasaron la validación pero no se pudieron guardar en la base de datos.",
        result: null,
      };
    }
  }

  revalidatePath(`/admin/bancos/${parent_banco}`);

  return {
    error: null,
    result: { insertadas: validas.length, fallidas },
  };
}
