-- ============================================================================
-- Rediseño: los bancos de preguntas dejan de pertenecer a una certificación.
-- Un banco ahora es una biblioteca de preguntas standalone (nombre +
-- preguntas, cargadas una por una o por Excel) — sin campo de certificación.
--
-- La relación banco<->examen se vuelve directa: al crear un examen se elige
-- EXPLÍCITAMENTE qué banco de preguntas usará (examenes.parent_banco), en
-- vez de inferirlo por "bancos que comparten la certificación del examen".
-- ============================================================================

alter table public.bancos_preguntas
  drop constraint bancos_preguntas_parent_cert_fkey,
  drop column parent_cert;

alter table public.examenes
  add column parent_banco bigint references public.bancos_preguntas (id_banco) on delete restrict;

comment on column public.examenes.parent_banco is
  'Banco de preguntas que este examen usa. Se elige al crear el examen — ya no se infiere por certificación compartida.';

-- Backfill del único examen de prueba existente hoy (banco 1, mismo que
-- compartía su certificación antes del rediseño).
update public.examenes set parent_banco = 1 where parent_banco is null;

alter table public.examenes alter column parent_banco set not null;
