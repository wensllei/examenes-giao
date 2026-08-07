-- ============================================================================
-- Permite certificados SIN participante de este sistema — necesario para
-- importar certificados históricos (emitidos fuera de esta plataforma,
-- ej. datos heredados de GIAO) que nunca presentaron examen aquí.
--
-- nombre/email ahora viven directo en la fila (igual criterio que
-- prefijo/sede: una foto fija, no una referencia obligatoria).
-- parent_participante pasa a ser opcional — solo se llena cuando el
-- certificado sí nace de un examen presentado en este sistema.
-- ============================================================================

alter table public.certificados
  alter column parent_participante drop not null,
  add column nombre text not null default '',
  add column email text not null default '';

alter table public.certificados alter column nombre drop default;
alter table public.certificados alter column email drop default;

-- Evita duplicar folio para el mismo correo dentro de la misma certificación
-- (complementa el unique(parent_cert, parent_participante) ya existente,
-- que no aplica cuando parent_participante es null).
alter table public.certificados
  add constraint certificados_parent_cert_email_key unique (parent_cert, email);

comment on column public.certificados.nombre is
  'Nombre completo del titular. Siempre presente, venga o no de un participante de este sistema.';
comment on column public.certificados.email is
  'Correo del titular. Siempre presente, venga o no de un participante de este sistema.';
