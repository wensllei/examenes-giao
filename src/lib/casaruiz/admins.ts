import type { Tables } from "@/lib/supabase/database.types";

/** Cuenta de administrador de Casa Ruiz — independiente de Supabase Auth y
 * del admin de INACIEP (ver src/lib/casaruiz/admin-session.ts). */
export type AdminCasaRuiz = Tables<"casaruiz_admins">;
