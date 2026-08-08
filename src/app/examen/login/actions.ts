"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { setExamSessionCookie } from "@/lib/exam/session-cookie";

export type LoginExamenState = { error: string | null };

export async function loginExamen(
  _prevState: LoginExamenState,
  formData: FormData
): Promise<LoginExamenState> {
  const idExam = Number(formData.get("id_exam"));
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!idExam || Number.isNaN(idExam)) {
    return { error: "Examen inválido." };
  }
  if (!email || !password) {
    return { error: "Ingresa tu correo y contraseña." };
  }

  const supabase = createAdminClient();
  // Nota: no se usa .maybeSingle() a propósito — si por datos viejos hay más
  // de una sesión con el mismo email+password (ej. antes de este fix, un
  // "nuevo intento" reutilizaba la contraseña original), .maybeSingle()
  // lanza error de "múltiples filas" y el login falla con un mensaje
  // confuso. Se toma la sesión más reciente.
  const { data: sesiones } = await supabase
    .from("exam_sesiones")
    .select("*")
    .eq("parent_exam", idExam)
    .ilike("email_cli", email)
    .eq("password_exam", password)
    .order("created_at", { ascending: false })
    .limit(1);

  const sesion = sesiones?.[0];
  if (!sesion) {
    return { error: "Correo o contraseña incorrectos." };
  }

  await setExamSessionCookie(sesion.id_sesion);

  if (sesion.completado) redirect("/examen/fin");
  if (sesion.iniciado_en) redirect("/examen/pregunta");
  redirect("/examen/instrucciones");
}
