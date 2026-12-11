-- ============================================================================
-- Casa Ruiz — historial de pedidos en el admin. Hasta ahora un pedido solo
-- existía como mensaje de WhatsApp (nada se guardaba si el cliente no
-- llegaba a enviarlo, o si el popup se bloqueaba): esta tabla guarda una
-- copia del pedido en el mismo momento en que se construye el mensaje de
-- WhatsApp, para que el admin tenga registro aunque el WhatsApp en sí se
-- pierda, y pueda marcarlo como completado.
-- ============================================================================

create table public.casaruiz_pedidos (
  id_pedido    bigint generated always as identity primary key,
  contacto     text not null,
  negocio      text not null,
  telefono     text not null,
  nota         text,
  items        jsonb not null,
  estado       text not null default 'pendiente' check (estado in ('pendiente', 'completado')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index idx_casaruiz_pedidos_estado on public.casaruiz_pedidos (estado);
create index idx_casaruiz_pedidos_created_at on public.casaruiz_pedidos (created_at desc);

comment on table public.casaruiz_pedidos is
  'Historial de pedidos de Casa Ruiz — una copia se guarda al momento de armar el mensaje de WhatsApp (ver src/app/casa-ruiz-x7f2k9/(tienda)/pedido-actions.ts), independiente de si el cliente llega a enviarlo.';
comment on column public.casaruiz_pedidos.items is
  'Snapshot de los productos pedidos: [{ idProducto, sku, nombre, unidadVenta, cantidad }, ...]. No referencia casaruiz_productos por fila — así el historial no cambia si el producto se edita o desactiva después.';

alter table public.casaruiz_pedidos enable row level security;
