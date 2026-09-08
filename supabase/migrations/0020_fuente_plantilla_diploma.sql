-- Selección de tipografía por plantilla de diploma. Ver src/lib/diplomas/
-- generar-diploma.ts (FUENTES) para las opciones válidas.
alter table public.plantillas_diploma
  add column fuente text not null default 'eb_garamond';
