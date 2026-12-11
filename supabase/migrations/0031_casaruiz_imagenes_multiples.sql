-- ============================================================================
-- Casa Ruiz — un producto puede tener varias fotos, no solo una. Se
-- reemplaza la columna imagen_url (una URL) por imagenes (arreglo de URLs,
-- en el orden en que se suben; la primera es la que se usa como portada en
-- el catálogo y en la tabla del admin).
-- ============================================================================

alter table public.casaruiz_productos
  add column imagenes text[] not null default '{}';

update public.casaruiz_productos
set imagenes = array[imagen_url]
where imagen_url is not null;

alter table public.casaruiz_productos
  drop column imagen_url;

comment on column public.casaruiz_productos.imagenes is
  'URLs en el bucket casaruiz-productos, en orden de subida — imagenes[0] es la portada que se muestra en el catálogo y en la tabla del admin.';
