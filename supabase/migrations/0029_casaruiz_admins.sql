-- ============================================================================
-- Casa Ruiz — cuentas individuales de administrador, en vez de la única
-- contraseña compartida (CASARUIZ_ADMIN_PASSWORD) que usaba todo el equipo.
-- Cada cuenta tiene su propio usuario + contraseña (hasheada con scrypt,
-- ver src/lib/casaruiz/admin-password.ts); la cookie de sesión solo guarda
-- el id_admin firmado (ver src/lib/casaruiz/admin-session.ts) — sigue sin
-- usar Supabase Auth, igual que el resto de Casa Ruiz.
-- ============================================================================

create table public.casaruiz_admins (
  id_admin       bigint generated always as identity primary key,
  nombre         text not null,
  usuario        text not null unique,
  password_hash  text not null,
  activo         boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

comment on table public.casaruiz_admins is
  'Cuentas de administrador de Casa Ruiz — login propio (usuario + contraseña hasheada), sin relación con Supabase Auth ni con el admin de INACIEP.';
comment on column public.casaruiz_admins.password_hash is
  'Formato "salt:hash" en hex, scrypt (ver hashPasswordAdmin en src/lib/casaruiz/admin-password.ts). Nunca se guarda la contraseña en texto plano.';

alter table public.casaruiz_admins enable row level security;
