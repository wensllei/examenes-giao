import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Verifica que haya una sesión de admin activa (y, si tiene 2FA activado,
 * que ya haya pasado el código de Google Authenticator) antes de permitir
 * una operación privilegiada (create/update/delete vía service_role).
 *
 * El middleware ya protege /admin/*, pero las Server Actions no siempre
 * pasan por el middleware de la misma request (ej. llamadas desde un
 * formulario cacheado) — esta es la defensa real antes de tocar la DB
 * con la key que bypassea RLS.
 */
export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
    redirect("/admin/mfa/verificar");
  }

  return user;
}
