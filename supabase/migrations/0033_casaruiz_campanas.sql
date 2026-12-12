-- ============================================================================
-- Casa Ruiz — reemplaza el simple booleano en_promocion por campañas de
-- promoción reales: nombre, banner, rango de fechas (se muestran solas
-- entre fecha_inicio y fecha_fin) y un interruptor manual (activa) para
-- apagarlas antes de tiempo. Varios productos por campaña, vía tabla
-- puente — un producto puede estar en más de una campaña a la vez.
-- ============================================================================

create table public.casaruiz_campanas (
  id_campana    bigint generated always as identity primary key,
  nombre        text not null,
  imagen_url    text,
  fecha_inicio  date not null,
  fecha_fin     date not null,
  activa        boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint casaruiz_campanas_fechas_check check (fecha_fin >= fecha_inicio)
);

comment on table public.casaruiz_campanas is
  'Campañas de promoción de Casa Ruiz — visibles en el catálogo público solo cuando activa=true y hoy está entre fecha_inicio y fecha_fin.';

create table public.casaruiz_campana_productos (
  id_campana   bigint not null references public.casaruiz_campanas(id_campana) on delete cascade,
  id_producto  bigint not null references public.casaruiz_productos(id_producto) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (id_campana, id_producto)
);

create index idx_casaruiz_campana_productos_producto on public.casaruiz_campana_productos (id_producto);

comment on table public.casaruiz_campana_productos is
  'Qué productos pertenecen a cada campaña — relación muchos a muchos, un producto puede estar en varias campañas.';

alter table public.casaruiz_campanas enable row level security;
alter table public.casaruiz_campana_productos enable row level security;

-- Bucket público para los banners de campaña — mismo patrón que
-- casaruiz-productos.
insert into storage.buckets (id, name, public)
values ('casaruiz-campanas', 'casaruiz-campanas', true)
on conflict (id) do nothing;

-- en_promocion queda reemplazado por pertenecer (o no) a una campaña vigente.
alter table public.casaruiz_productos
  drop column en_promocion;
