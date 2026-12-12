import type { createAdminClient } from "@/lib/supabase/admin";

const LIMITE_INTENTOS = 5;
const BLOQUEO_MINUTOS = 15;

/** Si el usuario está bloqueado ahora mismo, minutos restantes; si no, null.
 * Se consulta ANTES de verificar la contraseña — un usuario bloqueado ni
 * siquiera llega a comparar el hash. */
export async function minutosBloqueoRestante(
  supabase: ReturnType<typeof createAdminClient>,
  usuario: string
): Promise<number | null> {
  const { data } = await supabase
    .from("casaruiz_login_intentos")
    .select("bloqueado_hasta")
    .eq("usuario", usuario)
    .maybeSingle();

  if (!data?.bloqueado_hasta) return null;
  const restanteMs = new Date(data.bloqueado_hasta).getTime() - Date.now();
  if (restanteMs <= 0) return null;
  return Math.ceil(restanteMs / 60_000);
}

/** Registra un intento fallido; al llegar a LIMITE_INTENTOS, bloquea el
 * usuario por BLOQUEO_MINUTOS (se recalcula cada vez que sigue fallando). */
export async function registrarIntentoFallido(
  supabase: ReturnType<typeof createAdminClient>,
  usuario: string
): Promise<void> {
  const { data } = await supabase
    .from("casaruiz_login_intentos")
    .select("intentos_fallidos")
    .eq("usuario", usuario)
    .maybeSingle();

  const intentos = (data?.intentos_fallidos ?? 0) + 1;
  const bloqueado_hasta =
    intentos >= LIMITE_INTENTOS ? new Date(Date.now() + BLOQUEO_MINUTOS * 60_000).toISOString() : null;

  await supabase.from("casaruiz_login_intentos").upsert({
    usuario,
    intentos_fallidos: intentos,
    bloqueado_hasta,
    ultimo_intento: new Date().toISOString(),
  });
}

/** Login correcto — se borra el historial de intentos de ese usuario. */
export async function limpiarIntentos(
  supabase: ReturnType<typeof createAdminClient>,
  usuario: string
): Promise<void> {
  await supabase.from("casaruiz_login_intentos").delete().eq("usuario", usuario);
}
