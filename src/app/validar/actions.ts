"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { buscarCertificados, type ResultadoBusquedaCertificado } from "@/lib/exam/certificados";
import { enviarCodigoValidacion } from "@/lib/email/enviar-codigo-validacion";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

const INTENTOS_MAXIMOS = 5;
const VIGENCIA_MINUTOS = 10;

async function generarYEnviarOtp(supabase: SupabaseClient<Database>, email: string) {
  const codigo = String(Math.floor(1000 + Math.random() * 9000));
  const expiraEn = new Date(Date.now() + VIGENCIA_MINUTOS * 60_000).toISOString();

  // Limpia códigos viejos sin usar de este correo — evita que se acumulen y
  // que quede ambiguo cuál es "el vigente".
  await supabase.from("validacion_otp").delete().eq("email", email).eq("usado", false);
  await supabase.from("validacion_otp").insert({ email, codigo, expira_en: expiraEn });
  await enviarCodigoValidacion({ to: email, codigo });
}

async function verificarOtp(
  supabase: SupabaseClient<Database>,
  email: string,
  codigo: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!/^\d{4}$/.test(codigo)) {
    return { ok: false, error: "El código debe tener 4 dígitos." };
  }

  const { data: otp } = await supabase
    .from("validacion_otp")
    .select("*")
    .eq("email", email)
    .eq("usado", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!otp || new Date(otp.expira_en).getTime() < Date.now()) {
    return { ok: false, error: "Código incorrecto o expirado. Solicita uno nuevo." };
  }
  if (otp.intentos >= INTENTOS_MAXIMOS) {
    await supabase.from("validacion_otp").update({ usado: true }).eq("id_otp", otp.id_otp);
    return { ok: false, error: "Demasiados intentos. Solicita un código nuevo." };
  }
  if (otp.codigo !== codigo) {
    await supabase.from("validacion_otp").update({ intentos: otp.intentos + 1 }).eq("id_otp", otp.id_otp);
    return { ok: false, error: "Código incorrecto o expirado. Solicita uno nuevo." };
  }

  await supabase.from("validacion_otp").update({ usado: true }).eq("id_otp", otp.id_otp);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Flujo por correo (/validar) — sí confirma si el correo tiene certificado o
// no (INACIEP emite certificados de muchos temas/cátedras — que "tenga uno"
// no es un dato sensible), pero el NOMBRE y los detalles solo se muestran
// después de verificar el código.
//
// El flujo por código de validación (QR/UUID) NO pasa por aquí — decisión
// explícita: quien tiene el código ya tiene acceso legítimo, se muestra
// directo en /validar/[codigo] (ver src/lib/exam/firma-certificado.ts para
// la protección de integridad de esos datos).
// ---------------------------------------------------------------------------

export type SolicitarCodigoState = {
  ok: boolean;
  existe: boolean;
  error: string | null;
  email: string | null;
};

export async function solicitarCodigoValidacion(
  _prevState: SolicitarCodigoState,
  formData: FormData
): Promise<SolicitarCodigoState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!email || !email.includes("@")) {
    return { ok: false, existe: false, error: "Ingresa un correo electrónico válido.", email: null };
  }

  const supabase = createAdminClient();
  const resultados = await buscarCertificados(supabase, email);
  const existe = resultados.length > 0;

  if (existe) {
    try {
      await generarYEnviarOtp(supabase, email);
    } catch (err) {
      console.error("[solicitarCodigoValidacion]", err);
      return { ok: false, existe: true, error: "No se pudo enviar el código. Intenta de nuevo.", email };
    }
  }

  return { ok: true, existe, error: null, email };
}

export type VerificarCodigoState = {
  error: string | null;
  redirectTo?: string;
  resultados?: ResultadoBusquedaCertificado[];
};

export async function verificarCodigoValidacion(
  _prevState: VerificarCodigoState,
  formData: FormData
): Promise<VerificarCodigoState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const codigo = String(formData.get("codigo") ?? "").trim();

  const supabase = createAdminClient();
  const resultadoOtp = await verificarOtp(supabase, email, codigo);
  if (!resultadoOtp.ok) return { error: resultadoOtp.error };

  const resultados = await buscarCertificados(supabase, email);
  if (resultados.length === 0) return { error: "No se encontró ningún certificado para este correo." };
  if (resultados.length === 1) return { error: null, redirectTo: `/validar/${resultados[0].codigo_validacion}` };
  return { error: null, resultados };
}
