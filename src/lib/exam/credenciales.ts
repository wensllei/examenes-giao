import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { enviarCredencialesExamen } from "@/lib/email/enviar-credenciales";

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
 * existe ya una sin iniciar para ESE participante en ese examen — evita
 * duplicados, igual que `crearSesionSiNecesario()` en GIAO v8.
 *
 * El filtro es por `parent_part` (no solo por email): dos participantes
 * distintos pueden compartir el mismo correo en el mismo examen (ej. alta
 * duplicada) y cada uno debe conservar su propia sesión — filtrar solo por
 * email causaba que el segundo participante "heredara" silenciosamente la
 * sesión del primero y se quedara sin credenciales propias.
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
    .eq("parent_part", params.parent_part)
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

/**
 * Envía el correo de credenciales para una sesión ya creada y marca
 * email_enviado. No lanza si falla el envío — las credenciales ya quedan
 * visibles en la UI del admin como respaldo. Compartido entre alta
 * individual, edición (confirmar pago) e importación masiva.
 */
export type ResultadoEnvio = { ok: boolean; error?: string };

export async function enviarCredencialesSiAplica(
  supabase: SupabaseClient<Database>,
  params: {
    idSesion: number;
    parentExam: number;
    email: string;
    nombre: string;
    password: string;
  }
): Promise<ResultadoEnvio> {
  const { data: examen } = await supabase
    .from("examenes")
    .select("titulo, fecha_inicio, fecha_fin, certificaciones(nombre)")
    .eq("id_exam", params.parentExam)
    .single();

  if (!examen) return { ok: false, error: "No se encontró el examen." };

  try {
    await enviarCredencialesExamen({
      to: params.email,
      nombre: params.nombre,
      tituloExamen: examen.titulo,
      certNombre: examen.certificaciones?.nombre ?? null,
      fechaInicio: examen.fecha_inicio,
      fechaFin: examen.fecha_fin,
      idExam: params.parentExam,
      idSesion: params.idSesion,
      password: params.password,
    });

    await supabase
      .from("exam_sesiones")
      .update({ email_enviado: true, email_enviado_en: new Date().toISOString() })
      .eq("id_sesion", params.idSesion);

    return { ok: true };
  } catch (err) {
    console.error("[enviarCredencialesSiAplica]", err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Error desconocido al enviar el correo.",
    };
  }
}
