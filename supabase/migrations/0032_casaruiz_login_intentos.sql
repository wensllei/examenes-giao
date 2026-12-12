-- ============================================================================
-- Casa Ruiz — bloqueo temporal por intentos fallidos de login. El admin de
-- Casa Ruiz no usa Supabase Auth (a propósito, ver admin-session.ts), así
-- que no hereda el rate-limiting que sí trae Supabase Auth para el admin de
-- INACIEP — esta tabla es el reemplazo mínimo: después de varios intentos
-- fallidos con el mismo `usuario`, se bloquea ese usuario por un rato,
-- sin importar la IP (más simple y más robusto contra proxies/botnets
-- distribuidos que un bloqueo solo por IP).
-- ============================================================================

create table public.casaruiz_login_intentos (
  usuario            text primary key,
  intentos_fallidos  integer not null default 0,
  bloqueado_hasta    timestamptz,
  ultimo_intento     timestamptz not null default now()
);

comment on table public.casaruiz_login_intentos is
  'Intentos fallidos de login del admin de Casa Ruiz, por usuario (no por IP). Ver src/lib/casaruiz/login-intentos.ts.';

alter table public.casaruiz_login_intentos enable row level security;
