import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

/**
 * Cliente con la service_role key — bypassea RLS por completo.
 *
 * ⚠️ SOLO usar en código de servidor (Server Actions, Route Handlers, jobs).
 * Nunca importar desde un Client Component ni exponer esta key al navegador.
 * Se usa para operaciones administrativas del propio backend: crear
 * exámenes, sortear preguntas, generar sesiones/credenciales, calificar,
 * emitir certificados, etc. — todo lo que las políticas RLS bloquean por
 * defecto para anon/authenticated.
 */
export function createAdminClient() {
  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
