-- ============================================================================
-- Los certificados se imprimen físicamente en lotes con fecha fija de
-- emisión/vigencia (no siempre "el momento exacto en que el admin dio
-- clic en Aprobar"). Se puede fijar por examen; si se deja vacío,
-- emitirCertificado() sigue usando el comportamiento anterior (ahora +2 años).
--
-- imagen_url: pauta/imagen del curso que se le muestra al participante antes
-- de iniciar, para que confirme que el examen corresponde al curso que tomó.
-- ============================================================================

alter table public.examenes
  add column cert_fecha_emision date,
  add column cert_fecha_vigencia date,
  add column imagen_url text;

comment on column public.examenes.cert_fecha_emision is
  'Fecha fija de emisión para los certificados de este examen (impresión física en lote). Si es null, se usa la fecha de aprobación.';
comment on column public.examenes.cert_fecha_vigencia is
  'Fecha fija de vigencia para los certificados de este examen. Si es null, se usa fecha de aprobación +2 años.';
comment on column public.examenes.imagen_url is
  'Imagen/pauta del curso, mostrada al participante antes de iniciar el examen.';

-- Bucket público para las imágenes/pautas de examen. Público = servidas por
-- Supabase Storage sin necesitar políticas RLS de storage.objects.
insert into storage.buckets (id, name, public)
values ('examenes-imagenes', 'examenes-imagenes', true)
on conflict (id) do nothing;
