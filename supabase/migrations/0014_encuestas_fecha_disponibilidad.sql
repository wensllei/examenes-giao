-- ============================================================================
-- Ventana de disponibilidad opcional para encuestas — mismo concepto que
-- fecha_inicio/fecha_fin en examenes, pero NULABLE: a diferencia de un
-- examen (que siempre tiene ventana obligatoria), una encuesta puede
-- quedarse abierta indefinidamente si no se configura ninguna fecha.
-- ============================================================================

alter table public.encuestas
  add column fecha_inicio timestamptz,
  add column fecha_fin    timestamptz;

comment on column public.encuestas.fecha_inicio is 'Desde cuándo se puede responder. Null = sin restricción de inicio.';
comment on column public.encuestas.fecha_fin is 'Hasta cuándo se puede responder. Null = sin restricción de cierre.';
