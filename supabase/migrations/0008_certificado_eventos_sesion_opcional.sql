-- ============================================================================
-- Permite eventos de certificado SIN sesión de examen — necesario para
-- importar el historial real de certificaciones emitidas por GIAO (legacy),
-- donde no existe ningún registro de examen en esta plataforma.
--
-- Sigue el mismo criterio que 0007: parent_participante/parent_sesion
-- describen el ORIGEN cuando lo hay (examen presentado aquí), pero no son
-- obligatorios para que un certificado o un evento de su cronología exista.
-- ============================================================================

alter table public.certificado_eventos
  alter column parent_sesion drop not null;

comment on column public.certificado_eventos.parent_sesion is
  'Sesión de examen que originó este evento, si se presentó en este sistema. Null para historial importado de GIAO.';
