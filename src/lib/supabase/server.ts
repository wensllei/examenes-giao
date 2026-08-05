import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "./database.types";

/**
 * Cliente de Supabase para Server Components, Server Actions y Route Handlers.
 * Usa la anon key + cookies de sesión — respeta RLS igual que el cliente de
 * navegador, pero puede leer/escribir la sesión del usuario autenticado
 * (admin) vía cookies httpOnly.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Ignorado: ocurre cuando setAll se llama desde un Server
            // Component (no puede escribir cookies). El middleware se
            // encarga de refrescar la sesión en esos casos.
          }
        },
      },
    }
  );
}
