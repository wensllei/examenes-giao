import { requireAdmin } from "@/lib/supabase/require-admin";
import { MfaPanel } from "./mfa-panel";

export default async function SeguridadPage() {
  await requireAdmin();

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">Seguridad</h1>
      <p className="mb-6 text-sm text-slate-500">
        Verificación en dos pasos con Google Authenticator (o cualquier app
        compatible con TOTP: Authy, 1Password, etc.).
      </p>

      <MfaPanel />
    </div>
  );
}
