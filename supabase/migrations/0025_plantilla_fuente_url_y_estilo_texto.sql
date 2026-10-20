-- ============================================================================
-- Plantillas de diploma — dos mejoras más:
--
-- 1) Tipografía personalizada por URL directa: el nombre de familia de
--    Google Fonts no siempre funciona (algunas fuentes variables, ej.
--    "Jost", generan un .ttf que la librería de incrustado no puede leer
--    — error confirmado al probarlo). Se agrega una URL directa a un
--    archivo .ttf como alternativa: si está presente, se usa esa en vez
--    de ir a buscar por nombre a Google Fonts.
--
-- 2) Estilo de texto por caja (negrita/cursiva/subrayado) — ya vive dentro
--    del jsonb de cada caja (caja_nombre, caja_titulo, caja_fecha, caja_qr,
--    cajas_texto), así que no requiere columnas nuevas, solo documentarlo.
-- ============================================================================

alter table public.plantillas_diploma
  add column fuente_custom_url text;

comment on column public.plantillas_diploma.fuente_custom_url is
  'URL directa a un archivo .ttf — alternativa a fuente_custom_nombre cuando el nombre de la familia en Google Fonts no se puede incrustar.';
