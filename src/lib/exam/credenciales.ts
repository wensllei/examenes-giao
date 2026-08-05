import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

// Mismo alfabeto que GIAO v8: sin caracteres ambiguos (sin I, O, l, 0, 1).
const ALFABETO =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";

export function generarPassword(longitud = 10): string {
  let password = "";
  for (let i = 0; i < longitud; i++) {
    password += ALFABETO[Math.floor(Math.random() * ALFABETO.length)];
  }
  return password;
}

/**
 * Crea una sesión de examen (credenciales) para un participante si no
 * existe ya una sin iniciar para ese email en ese examen — evita duplicados,
 * igual que `crearSesionSiNecesario()` en GIAO v8.
 */
export async function crearSesionSiNecesario(
  supabase: SupabaseClient<Database>,
  params: {
    parent_exam: number;
    parent_part: number;
    email: string;
    tipo_estudiante: string;
  }
) {
  const { data: existente } = await supabase
    .from("exam_sesiones")
    .select("*")
    .eq("parent_exam", params.parent_exam)
    .ilike("email_cli", params.email)
    .is("iniciado_en", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existente) return { sesion: existente, creada: false };

  const { data: nueva, error } = await supabase
    .from("exam_sesiones")
    .insert({
      parent_exam: params.parent_exam,
      parent_part: params.parent_part,
      email_cli: params.email,
      tipo_estudiante: params.tipo_estudiante,
      password_exam: generarPassword(),
    })
    .select("*")
    .single();

  if (error || !nueva) {
    throw new Error(error?.message ?? "No se pudo crear la sesión de examen.");
  }

  return { sesion: nueva, creada: true };
}
