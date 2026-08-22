-- ============================================================================
-- Validador público de certificados con QR.
--
-- Cada certificado gana un identificador NO adivinable (UUID) para su URL
-- pública de validación — a propósito, no se usa id_certificado (secuencial,
-- permitiría enumerar/adivinar folios ajenos con solo cambiar el número).
-- gen_random_uuid() ya viene disponible en Postgres 13+ sin necesitar
-- habilitar pgcrypto aparte (Supabase corre en una versión más reciente).
-- ============================================================================

alter table public.certificados
  add column codigo_validacion uuid not null default gen_random_uuid() unique;

comment on column public.certificados.codigo_validacion is
  'Identificador público no secuencial para /validar/[codigo] — el QR impreso en el certificado físico apunta aquí.';
