import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Firma de integridad (Nivel 1) — HMAC-SHA256 sobre los campos clave del
 * folio, calculado por el propio servidor. Detecta si un certificado fue
 * editado DIRECTO en la base de datos (fuera de la app, ej. con
 * credenciales de Supabase comprometidas): si alguien cambia nombre, correo,
 * condición, etc. sin pasar por emitirCertificado()/actualizarCertificado(),
 * la firma guardada deja de coincidir con los datos actuales.
 *
 * No es una firma digital PKI real (no hay llave pública que un tercero
 * pueda verificar sin confiar en este servidor) — ver "Nivel 2" en
 * HANDOFF.md para lo que se necesitaría para eso.
 */

export type DatosParaFirma = {
  id_certificado: number;
  nombre: string;
  email: string;
  prefijo: string;
  numero_serie: number;
  tipo_estudiante: string;
  sede: string;
  condicion: boolean;
  parent_cert: number;
  parent_participante: number | null;
};

function payload(c: DatosParaFirma): string {
  return [
    c.id_certificado,
    c.nombre.trim().toLowerCase(),
    c.email.trim().toLowerCase(),
    c.prefijo.trim().toUpperCase(),
    c.numero_serie,
    c.tipo_estudiante,
    c.sede,
    c.condicion,
    c.parent_cert,
    c.parent_participante ?? "",
  ].join("|");
}

function secreto(): string {
  const s = process.env.CERTIFICADO_FIRMA_SECRET;
  if (!s) throw new Error("Falta CERTIFICADO_FIRMA_SECRET en .env.local");
  return s;
}

export function calcularFirmaCertificado(c: DatosParaFirma): string {
  return createHmac("sha256", secreto()).update(payload(c)).digest("hex");
}

/** null/undefined en `firmaGuardada` = fila nunca firmada (no se puede verificar, no se trata como alterada). */
export function verificarFirmaCertificado(
  c: DatosParaFirma,
  firmaGuardada: string | null | undefined
): "sin_firma" | "valida" | "alterada" {
  if (!firmaGuardada) return "sin_firma";

  const esperada = Buffer.from(calcularFirmaCertificado(c));
  const guardada = Buffer.from(firmaGuardada);
  if (esperada.length !== guardada.length || !timingSafeEqual(esperada, guardada)) {
    return "alterada";
  }
  return "valida";
}
