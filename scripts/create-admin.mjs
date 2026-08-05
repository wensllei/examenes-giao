// Utilidad de línea de comandos para dar de alta administradores en Supabase
// Auth. No hay UI de "invitar admin" todavía (fase 1) — se usa este script.
//
// Uso:
//   node --env-file=.env.local scripts/create-admin.mjs correo@dominio.com "contraseña-temporal"
//
// El admin queda con el email ya confirmado (email_confirm: true), puede
// iniciar sesión de inmediato en /admin/login con esas credenciales.

import { createClient } from "@supabase/supabase-js";

const [, , email, password] = process.argv;

if (!email || !password) {
  console.error(
    'Uso: node --env-file=.env.local scripts/create-admin.mjs correo@dominio.com "contraseña"'
  );
  process.exit(1);
}

if (password.length < 8) {
  console.error("La contraseña debe tener al menos 8 caracteres.");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceRoleKey) {
  console.error(
    "Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY. Corre con --env-file=.env.local"
  );
  process.exit(1);
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data, error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
});

if (error) {
  console.error("Error creando el admin:", error.message);
  process.exit(1);
}

console.log(`✅ Admin creado: ${data.user.email} (id: ${data.user.id})`);
