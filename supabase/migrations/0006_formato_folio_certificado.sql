-- ============================================================================
-- Formato real de folio de certificado (INACIEP), reemplaza el formato
-- genérico anterior (PREFIJO-00001).
--
-- Formato objetivo: prefijo/tipo_estudiante-anio_certificacion/numero_serieSede
-- Ejemplo primera emisión:      FIOC/R-2021/001MX
-- Ejemplo tras recertificación: FIOC/R-2026/001MX-R2026
--
-- Al recertificar (mismo participante, misma certificación, intento NUEVO):
-- se actualiza la MISMA fila (mismo numero_serie/folio base), se actualiza
-- anio_certificacion al año actual, fecha_emision/fecha_vigencia se
-- refrescan (+2 años), se incrementa veces_recertificado (activa el sufijo
-- -R{año}) y se agrega una entrada a cronologia.
-- ============================================================================

alter table public.certificados
  add column tipo_estudiante text not null default 'S' check (tipo_estudiante in ('R', 'S')),
  add column anio_certificacion integer not null default extract(year from now())::integer,
  add column sede text not null default 'MX',
  add column condicion boolean not null default true,
  add column veces_recertificado integer not null default 0,
  add column cronologia text not null default '';

comment on column public.certificados.tipo_estudiante is
  'R=Regular (viene de curso) | S=Suficiencia — snapshot del participante al momento de emitir/renovar.';
comment on column public.certificados.anio_certificacion is
  'Año que aparece en el folio. En la emisión original = año de fecha_emision. En cada recertificación se actualiza al año de la recert.';
comment on column public.certificados.sede is
  'Snapshot de certificaciones.sede al momento de emitir (igual criterio que "prefijo": no depende de que la certificación no cambie después).';
comment on column public.certificados.condicion is
  'true = Activo, false = Inactivo (revocado/dado de baja manualmente por el admin).';
comment on column public.certificados.veces_recertificado is
  '0 = certificado original (folio sin sufijo). >0 = veces que se ha recertificado (folio con sufijo -R{anio_certificacion}).';
comment on column public.certificados.cronologia is
  'Historial de eventos separados por coma, ej. "C2021, R2023, R2026" (C=certificación inicial, R=recertificación).';
