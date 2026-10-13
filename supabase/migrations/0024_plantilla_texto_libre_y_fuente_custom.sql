-- ============================================================================
-- Plantillas de diploma — dos mejoras pedidas por el usuario:
--
-- 1) Cajas de texto libre: además de nombre/título/fecha/QR (fijos, ligados
--    a los datos del curso/participante), el admin puede agregar cuantas
--    cajas de texto literal quiera (ej. "Firma del director", el nombre de
--    la institución, un lema) — se guardan como un arreglo jsonb, cada una
--    con su propio texto + geometría (mismo shape que las cajas fijas).
--
-- 2) Tipografía personalizada vía Google Fonts: además del catálogo
--    pre-empaquetado (helvetica/times_roman/eb_garamond/montserrat), el
--    admin puede escribir el nombre de cualquier familia de Google Fonts;
--    se descarga y embebe en el momento de generar el PDF (ver
--    cargarFuenteGoogleBytes en generar-diploma.ts).
-- ============================================================================

alter table public.plantillas_diploma
  add column cajas_texto jsonb not null default '[]'::jsonb,
  add column fuente_custom_nombre text;

comment on column public.plantillas_diploma.cajas_texto is
  'Cajas de texto literal adicionales (array de {id, texto, x, y, ancho, alto, alineacion?, tamanoFuente?}) — no están ligadas a datos del participante/curso.';
comment on column public.plantillas_diploma.fuente_custom_nombre is
  'Nombre de familia de Google Fonts cuando fuente = ''custom'' (ej. "Playfair Display").';
