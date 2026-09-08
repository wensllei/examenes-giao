import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Firma de integridad (Nivel 1) para diplomas de curso — mismo criterio
 * que `firma-certificado.ts` (HMAC-SHA256, detecta edición directa en la
 * base de datos fuera de la app). Reutiliza la misma variable de entorno
 * CERTIFICADO_FIRMA_SECRET — el payload distinto ya separa el dominio de
 * las dos firmas, no hace falta un segundo secreto.
 */

export type DatosParaFirmaDiploma = {
  id_diploma: number;
  nombre_impreso: string;
  titulo_curso_impreso: string;
  parent_curso: number;
  parent_curso_part: number;
  codigo_validacion: string | null;
};

function payload(d: DatosParaFirmaDiploma): string {
  return [
    "diploma",
    d.id_diploma,
    d.nombre_impreso.trim().toLowerCase(),
    d.titulo_curso_impreso.trim().toLowerCase(),
    d.parent_curso,
    d.parent_curso_part,
    d.codigo_validacion ?? "",
  ].join("|");
}

function secreto(): string {
  const s = process.env.CERTIFICADO_FIRMA_SECRET;
  if (!s) throw new Error("Falta CERTIFICADO_FIRMA_SECRET en .env.local");
  return s;
}

export function calcularFirmaDiploma(d: DatosParaFirmaDiploma): string {
  return createHmac("sha256", secreto()).update(payload(d)).digest("hex");
}

export function verificarFirmaDiploma(
  d: DatosParaFirmaDiploma,
  firmaGuardada: string | null | undefined
): "sin_firma" | "valida" | "alterada" {
  if (!firmaGuardada) return "sin_firma";

  const esperada = Buffer.from(calcularFirmaDiploma(d));
  const guardada = Buffer.from(firmaGuardada);
  if (esperada.length !== guardada.length || !timingSafeEqual(esperada, guardada)) {
    return "alterada";
  }
  return "valida";
}
