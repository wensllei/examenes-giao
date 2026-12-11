import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

// scrypt (nativo de node:crypto, sin dependencia externa) — mismo criterio
// que el resto de Casa Ruiz (HMAC con node:crypto en admin-session.ts) de
// evitar paquetes cuando la librería estándar alcanza.
const KEYLEN = 64;

/** Hashea una contraseña para guardarla en `casaruiz_admins.password_hash`.
 * Formato `salt:hash`, ambos en hex. */
export function hashPasswordAdmin(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, KEYLEN).toString("hex");
  return `${salt}:${hash}`;
}

/** Verifica una contraseña contra el hash guardado — timing-safe. */
export function verificarPasswordAdminHash(password: string, almacenado: string): boolean {
  const [salt, hashHex] = almacenado.split(":");
  if (!salt || !hashHex) return false;

  const intento = scryptSync(password, salt, KEYLEN);
  const guardado = Buffer.from(hashHex, "hex");
  if (intento.length !== guardado.length) return false;
  return timingSafeEqual(intento, guardado);
}
