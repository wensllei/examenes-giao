import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// Admin de Casa Ruiz — proyecto aparte del sistema de exámenes, sin cuentas
// de Supabase Auth propias. Cada cuenta vive en casaruiz_admins (ver
// src/lib/casaruiz/admins.ts) con su propia contraseña (hasheada, ver
// admin-password.ts); la cookie solo guarda el id_admin firmado con HMAC —
// mismo mecanismo que la sesión de examen en src/lib/exam/session-cookie.ts —
// no reutiliza el login/MFA del admin de INACIEP a propósito, para mantener
// ambos paneles independientes.

const COOKIE_NAME = "casaruiz_admin";

function secret(): string {
  const s = process.env.CASARUIZ_ADMIN_SECRET;
  if (!s) throw new Error("Falta CASARUIZ_ADMIN_SECRET en .env.local");
  return s;
}

function sign(idAdmin: number): string {
  const hmac = createHmac("sha256", secret()).update(String(idAdmin)).digest("hex");
  return `${idAdmin}.${hmac}`;
}

function verify(value: string): number | null {
  const [idStr, hmac] = value.split(".");
  const idAdmin = Number(idStr);
  if (!idStr || !hmac || !Number.isInteger(idAdmin)) return null;

  const esperado = sign(idAdmin).split(".")[1];
  const a = Buffer.from(hmac);
  const b = Buffer.from(esperado);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return idAdmin;
}

export async function setCasaRuizAdminCookie(idAdmin: number) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, sign(idAdmin), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/casa-ruiz-x7f2k9",
    maxAge: 60 * 60 * 8, // 8 horas
  });
}

/** id_admin de la sesión actual, o null si no hay sesión válida. */
export async function idAdminActual(): Promise<number | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(COOKIE_NAME)?.value;
  if (!value) return null;
  return verify(value);
}

export async function tieneSesionAdminCasaRuiz(): Promise<boolean> {
  return (await idAdminActual()) !== null;
}

export async function clearCasaRuizAdminCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
