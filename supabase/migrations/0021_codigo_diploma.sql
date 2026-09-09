-- Identificador propio (UUID) para cada diploma, independiente de
-- codigo_validacion (que solo existe si el curso es "validado por
-- INACIEP"). codigo_diploma SIEMPRE existe y se usa para las URLs de
-- descarga/vista — evita exponer el id secuencial del participante
-- (1,2,3,4...) en esas rutas, mismo criterio que codigo_validacion en
-- certificados.
alter table public.diplomas
  add column codigo_diploma uuid not null default gen_random_uuid() unique;
