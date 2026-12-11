import type { createAdminClient } from "@/lib/supabase/admin";
import type { Tables } from "@/lib/supabase/database.types";

export type ConfigCasaRuiz = Tables<"casaruiz_config">;

/** Configuración única de Casa Ruiz (fila singleton, id=1 — sembrada en la
 * migración 0030_casaruiz_config_y_guia.sql, así que siempre existe). */
export async function obtenerConfiguracion(
  supabase: ReturnType<typeof createAdminClient>
): Promise<ConfigCasaRuiz> {
  const { data } = await supabase.from("casaruiz_config").select("*").eq("id", 1).single();
  return data!;
}
