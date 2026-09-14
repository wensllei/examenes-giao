import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// Admin de Casa Ruiz — proyecto aparte del sistema de exámenes, sin cuentas
// de Supabase Auth propias. Una sola contraseña compartida (CASARUIZ_ADMIN_PASSWORD)
// abre una cookie httpOnly firmada (HMAC), mismo patrón que la sesión de
// examen en src/lib/exam/session-cookie.ts — no reutiliza el login/MFA del
// admin de INACIEP a propósito, para mantener ambos paneles independientes.

const COOKIE_NAME = "casaruiz_admin";
const TOKEN = "ok";

function secret(): string {
  const s = process.env.CASARUIZ_ADMIN_SECRET;
  if (!s) throw new Error("Falta CASARUIZ_ADMIN_SECRET en .env.local");
  return s;
}

function sign(): string {
  const hmac = createHmac("sha256", secret()).update(TOKEN).digest("hex");
  return `${TOKEN}.${hmac}`;
}

function verify(value: string): boolean {
  const [token, hmac] = value.split(".");
  if (token !== TOKEN || !hmac) return false;

  const expected = sign().split(".")[1];
  const a = Buffer.from(hmac);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function verificarPasswordAdmin(password: string): boolean {
  const esperado = process.env.CASARUIZ_ADMIN_PASSWORD;
  if (!esperado) throw new Error("Falta CASARUIZ_ADMIN_PASSWORD en .env.local");

  const a = Buffer.from(password);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function setCasaRuizAdminCookie() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, sign(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/casa-ruiz-x7f2k9",
    maxAge: 60 * 60 * 8, // 8 horas
  });
}

export async function tieneSesionAdminCasaRuiz(): Promise<boolean> {
  const cookieStore = await cookies();
  const value = cookieStore.get(COOKIE_NAME)?.value;
  if (!value) return false;
  return verify(value);
}

export async function clearCasaRuizAdminCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
