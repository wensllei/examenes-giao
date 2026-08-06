"use server";

import * as XLSX from "xlsx";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  crearSesionSiNecesario,
  enviarCredencialesSiAplica,
} from "@/lib/exam/credenciales";

export type ImportState = {
  error: string | null;
  result: {
    insertados: number;
    fallidos: { fila: number; motivo: string }[];
  } | null;
};

function normalizeHeader(h: string): string {
  return h
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const HEADER_MAP: Record<string, "nombre" | "email"> = {
  nombre: "nombre",
  nombrecompleto: "nombre",
  email: "email",
  correo: "email",
  correoelectronico: "email",
};

export async function importarParticipantes(
  _prevState: ImportState,
  formData: FormData
): Promise<ImportState> {
  await requireAdmin();

  const parentExam = Number(formData.get("parent_exam"));
  if (!parentExam || Number.isNaN(parentExam)) {
    return { error: "Examen inválido.", result: null };
  }

  const notificar = formData.get("notificar") === "on";

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Selecciona un archivo de Excel (.xlsx).", result: null };
  }

  let filas: Record<string, unknown>[];
  try {
    const buffer = await file.arrayBuffer();
    const libro = XLSX.read(buffer, { type: "array" });
    const hoja = libro.Sheets[libro.SheetNames[0]];
    filas = XLSX.utils.sheet_to_json<Record<string, unknown>>(hoja, {
      defval: "",
    });
  } catch (err) {
    console.error("[importarParticipantes] parse", err);
    return {
      error: "No se pudo leer el archivo. ¿Es un .xlsx válido?",
      result: null,
    };
  }

  if (filas.length === 0) {
    return { error: "El archivo no tiene filas de datos.", result: null };
  }

  const validos: { parent_exam: number; nombre: string; email: string }[] = [];
  const fallidos: { fila: number; motivo: string }[] = [];

  filas.forEach((row, i) => {
    const fila = i + 2;
    const fields = { nombre: "", email: "" };

    for (const [header, valor] of Object.entries(row)) {
      const canonical = HEADER_MAP[normalizeHeader(header)];
      if (canonical) fields[canonical] = String(valor ?? "").trim();
    }

    if (!fields.nombre && !fields.email) return; // fila vacía, se ignora

    if (!fields.nombre) {
      fallidos.push({ fila, motivo: "Falta el nombre." });
      return;
    }
    if (!fields.email || !fields.email.includes("@")) {
      fallidos.push({ fila, motivo: `Correo inválido: "${fields.email}".` });
      return;
    }

    validos.push({
      parent_exam: parentExam,
      nombre: fields.nombre,
      email: fields.email.toLowerCase(),
    });
  });

  if (validos.length > 0) {
    const supabase = createAdminClient();
    const { data: creados, error } = await supabase
      .from("participantes")
      .insert(validos)
      .select("id_participante, nombre, email");

    if (error) {
      console.error("[importarParticipantes] insert", error);
      return {
        error: "Los participantes pasaron la validación pero no se pudieron guardar.",
        result: null,
      };
    }

    // Genera credenciales para cada uno (siempre) y, si "notificar" viene
    // marcado, manda el correo también — el punto de importar 50 personas
    // es no tener que darle "Generar credenciales" uno por uno. Secuencial
    // (no en paralelo) para no saturar el SMTP de un solo golpe.
    for (const p of creados ?? []) {
      try {
        const { sesion } = await crearSesionSiNecesario(supabase, {
          parent_exam: parentExam,
          parent_part: p.id_participante,
          email: p.email,
          tipo_estudiante: "S",
        });
        if (notificar) {
          await enviarCredencialesSiAplica(supabase, {
            idSesion: sesion.id_sesion,
            parentExam,
            email: p.email,
            nombre: p.nombre,
            password: sesion.password_exam,
          });
        }
      } catch (err) {
        console.error("[importarParticipantes] credenciales", p.email, err);
      }
    }
  }

  revalidatePath(`/admin/examenes/${parentExam}/participantes`);

  return { error: null, result: { insertados: validos.length, fallidos } };
}
