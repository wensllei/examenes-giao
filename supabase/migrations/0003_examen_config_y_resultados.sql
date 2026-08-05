-- ============================================================================
-- Config adicional de examen (calificación automática, orden de preguntas)
-- + seguimiento de notificación de resultados.
-- ============================================================================

alter table public.examenes
  add column auto_calificacion boolean not null default false,
  add column orden_preguntas text not null default 'aleatorio'
    check (orden_preguntas in ('aleatorio', 'secuencial'));

comment on column public.examenes.auto_calificacion is
  'Si es true, al terminar el participante se aprueba/certifica y notifica automático (solo permitido si el pool no tiene preguntas texto_libre).';
comment on column public.examenes.orden_preguntas is
  'aleatorio = sorteo (default, igual GIAO v8) | secuencial = mismo orden para todos (por id_item).';

alter table public.exam_sesiones
  add column resultado_notificado boolean not null default false;

comment on column public.exam_sesiones.resultado_notificado is
  'true una vez que se le envió el correo de resultado (aprobado/certificado) al participante.';
