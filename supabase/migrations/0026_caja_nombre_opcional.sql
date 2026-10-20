-- ============================================================================
-- caja_nombre deja de ser obligatoria — el admin pidió poder quitar
-- también la caja del nombre del participante (antes era la única caja
-- fija que no se podía eliminar). Si queda null, generarDiplomaPdf
-- simplemente no dibuja el nombre en esta plantilla.
-- ============================================================================

alter table public.plantillas_diploma
  alter column caja_nombre drop not null;
