-- ============================================================================
-- Casa Ruiz — catálogo web + admin de productos.
--
-- Proyecto aparte del sistema de exámenes/certificaciones (vive en la misma
-- base de datos y el mismo despliegue de Vercel, en una ruta pública no
-- listada). Sigue el mismo patrón del resto del proyecto: RLS habilitado
-- sin políticas — el `service_role` del admin client (usado tanto por el
-- admin como por las páginas públicas del catálogo, en Server Components)
-- bypassea RLS; no hay acceso directo desde el navegador con la anon key.
-- ============================================================================

create table public.casaruiz_productos (
  id_producto     bigint generated always as identity primary key,
  sku             text not null unique,
  codigo_barra    text not null,
  nombre          text not null,
  categoria       text not null,
  clasificacion   text not null,
  precio          numeric(10, 2) not null check (precio >= 0),
  imagen_url      text,
  en_promocion    boolean not null default false,
  activo          boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index idx_casaruiz_productos_activo on public.casaruiz_productos (activo);
create index idx_casaruiz_productos_categoria on public.casaruiz_productos (categoria);

comment on table public.casaruiz_productos is
  'Catálogo de productos de Casa Ruiz — admin propio en /casa-ruiz-x7f2k9/admin, sin relación con el admin de INACIEP.';

alter table public.casaruiz_productos enable row level security;

-- Bucket público para las fotos de producto — mismo enfoque que
-- certificaciones-logos / examenes-imagenes.
insert into storage.buckets (id, name, public)
values ('casaruiz-productos', 'casaruiz-productos', true)
on conflict (id) do nothing;

-- Semilla: los 11 productos ya definidos para el catálogo (mismos
-- SKU/código de barra/precio inventados en la primera versión del sitio).
insert into public.casaruiz_productos
  (sku, codigo_barra, nombre, categoria, clasificacion, precio, imagen_url, en_promocion)
values
  ('CR-1001', '7501112223301', 'Frijol Cranberry', 'Abarrotes', 'Leguminosas', 4.49, '/casaruiz-seed/frijol-cranberry.jpg', false),
  ('CR-1002', '7501112223318', 'Frijol Pinto', 'Abarrotes', 'Leguminosas', 3.99, '/casaruiz-seed/frijol-pinto.jpg', false),
  ('CR-1003', '7501112223325', 'Frijol Negro', 'Abarrotes', 'Leguminosas', 3.99, '/casaruiz-seed/frijol-negro.jpg', true),
  ('CR-2001', '7501112224001', 'Peñafiel Naranja', 'Bebidas', 'Refrescos', 1.79, '/casaruiz-seed/penafiel-naranja.jpg', false),
  ('CR-2002', '7501112224018', 'Peñafiel Manzana', 'Bebidas', 'Refrescos', 1.79, '/casaruiz-seed/penafiel-manzana.jpg', false),
  ('CR-2003', '7501112224025', 'Peñafiel Agua Mineral', 'Bebidas', 'Aguas minerales', 1.49, '/casaruiz-seed/penafiel-agua-mineral.jpg', false),
  ('CR-2004', '7501112224032', 'Topo Chico', 'Bebidas', 'Aguas minerales', 1.99, '/casaruiz-seed/topo-chico.jpg', true),
  ('CR-3001', '7501112225701', 'Flor de Jamaica', 'Hierbas y Especias', 'Infusiones', 2.99, '/casaruiz-seed/flor-de-jamaica.jpg', false),
  ('CR-3002', '7501112225718', 'Chile Piquín', 'Hierbas y Especias', 'Chiles secos', 3.49, '/casaruiz-seed/chile-piquin.jpg', true),
  ('CR-3003', '7501112225725', 'Chile California', 'Hierbas y Especias', 'Chiles secos', 3.99, '/casaruiz-seed/chile-california.jpg', false),
  ('CR-3004', '7501112225732', 'Chile de Árbol', 'Hierbas y Especias', 'Chiles secos', 3.49, '/casaruiz-seed/chile-arbol.jpg', false);
