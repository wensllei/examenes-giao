-- ============================================================================
-- Código de verificación (OTP) para buscar certificados por correo en
-- /validar — sin esto, cualquiera podría escribir correos al azar y ver de
-- inmediato si existe un certificado y a nombre de quién. Con el código, el
-- buscador nunca revela nada hasta que se demuestra acceso al buzón.
-- ============================================================================

create table public.validacion_otp (
  id_otp      bigint generated always as identity primary key,
  email       text not null,
  codigo      text not null,           -- 4 dígitos
  intentos    integer not null default 0,
  usado       boolean not null default false,
  expira_en   timestamptz not null,
  created_at  timestamptz not null default now()
);

create index idx_validacion_otp_email on public.validacion_otp (email);

comment on table public.validacion_otp is
  'Códigos OTP de un solo uso para la búsqueda pública por correo en /validar. Expiran a los 10 minutos; se invalidan tras 5 intentos fallidos.';

alter table public.validacion_otp enable row level security;
