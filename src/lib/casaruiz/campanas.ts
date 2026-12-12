import type { Tables } from "@/lib/supabase/database.types";

export type Campana = Tables<"casaruiz_campanas">;

/** Hoy en formato YYYY-MM-DD, para comparar contra fecha_inicio/fecha_fin
 * (columnas `date`, sin hora). */
function hoyISO(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Una campaña se muestra en el catálogo público solo si está activa (el
 * interruptor manual del admin) Y hoy cae dentro de su rango de fechas. */
export function estaVigente(campana: Pick<Campana, "activa" | "fecha_inicio" | "fecha_fin">): boolean {
  if (!campana.activa) return false;
  const hoy = hoyISO();
  return hoy >= campana.fecha_inicio && hoy <= campana.fecha_fin;
}

/** Estado legible para la lista del admin — distingue "activa pero fuera
 * de fecha" de "desactivada a propósito", que `estaVigente` no diferencia. */
export function etiquetaEstadoCampana(campana: Pick<Campana, "activa" | "fecha_inicio" | "fecha_fin">): string {
  if (!campana.activa) return "Desactivada";
  const hoy = hoyISO();
  if (hoy < campana.fecha_inicio) return "Próxima";
  if (hoy > campana.fecha_fin) return "Finalizada";
  return "Vigente";
}
