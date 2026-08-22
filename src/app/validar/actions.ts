"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { buscarCertificados } from "@/lib/exam/certificados";
import { enviarCodigoValidacion } from "@/lib/email/enviar-codigo-validacion";

const INTENTOS_MAXIMOS = 5;
const VIGENCIA_MINUTOS = 10;

export type SolicitarCodigoState = {
  ok: boolean;
  error: string | null;
  email: string | null;
};

/**
 * Genera y manda un código de 4 dígitos al correo — pero SIEMPRE responde
 * igual (ok:true, mismo mensaje genérico) exista o no un certificado con ese
 * correo. Si no existe, simplemente no se manda nada. Así la respuesta en sí
 * nunca revela si un correo está o no en el catálogo — sin esto, alguien
 * podría probar correos al azar y usar la respuesta para enumerar quién
 * tiene certificado con solo mirar si "sí" o "no" se mandó algo.
 */
export async function solicitarCodigoValidacion(
  _prevState: SolicitarCodigoState,
  formData: FormData
): Promise<SolicitarCodigoState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();

  if (!email || !email.includes("@")) {
    return { ok: false, error: "Ingresa un correo electrónico válido.", email: null };
  }

  const supabase = createAdminClient();

  try {
    const resultados = await buscarCertificados(supabase, email);

    if (resultados.length > 0) {
      const codigo = String(Math.floor(1000 + Math.random() * 9000));
      const expiraEn = new Date(Date.now() + VIGENCIA_MINUTOS * 60_000).toISOString();

      // Limpia códigos viejos sin usar de este correo — evita que se
      // acumulen y que quede ambiguo cuál es "el vigente".
      await supabase.from("validacion_otp").delete().eq("email", email).eq("usado", false);

      await supabase.from("validacion_otp").insert({ email, codigo, expira_en: expiraEn });

      await enviarCodigoValidacion({ to: email, codigo });
    }
  } catch (err) {
    console.error("[solicitarCodigoValidacion]", err);
    // No se distingue el error al usuario — mismo mensaje genérico siempre.
  }

  return { ok: true, error: null, email };
}

export type VerificarCodigoState = {
  error: string | null;
  redirectTo?: string;
  resultados?: { id_certificado: number; codigo_validacion: string; nombre: string; certificacion: string | null; folio: string }[];
};

export async function verificarCodigoValidacion(
  _prevState: VerificarCodigoState,
  formData: FormData
): Promise<VerificarCodigoState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const codigo = String(formData.get("codigo") ?? "").trim();

  if (!/^\d{4}$/.test(codigo)) {
    return { error: "El código debe tener 4 dígitos." };
  }

  const supabase = createAdminClient();

  const { data: otp } = await supabase
    .from("validacion_otp")
    .select("*")
    .eq("email", email)
    .eq("usado", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!otp || new Date(otp.expira_en).getTime() < Date.now()) {
    return { error: "Código incorrecto o expirado. Solicita uno nuevo." };
  }

  if (otp.intentos >= INTENTOS_MAXIMOS) {
    await supabase.from("validacion_otp").update({ usado: true }).eq("id_otp", otp.id_otp);
    return { error: "Demasiados intentos. Solicita un código nuevo." };
  }

  if (otp.codigo !== codigo) {
    await supabase
      .from("validacion_otp")
      .update({ intentos: otp.intentos + 1 })
      .eq("id_otp", otp.id_otp);
    return { error: "Código incorrecto o expirado. Solicita uno nuevo." };
  }

  await supabase.from("validacion_otp").update({ usado: true }).eq("id_otp", otp.id_otp);

  const resultados = await buscarCertificados(supabase, email);

  if (resultados.length === 0) {
    return { error: "No se encontró ningún certificado para este correo." };
  }
  if (resultados.length === 1) {
    return { error: null, redirectTo: `/validar/${resultados[0].codigo_validacion}` };
  }
  return { error: null, resultados };
}
