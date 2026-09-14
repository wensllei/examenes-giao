-- ============================================================================
-- Casa Ruiz — agrega cómo se vende cada producto: por unidad, por kilo o por
-- libra, y (solo cuando es por unidad) el peso y volumen de esa unidad —
-- ej. una botella se vende "por unidad" pero pesa 355 g y tiene 355 ml.
-- ============================================================================

alter table public.casaruiz_productos
  add column unidad_venta text not null default 'unidad'
    check (unidad_venta in ('unidad', 'kg', 'lb')),
  add column peso text,
  add column volumen text;

comment on column public.casaruiz_productos.unidad_venta is
  'Cómo se vende el producto: unidad, kg (por kilo) o lb (por libra).';
comment on column public.casaruiz_productos.peso is
  'Peso de una unidad (texto libre, ej. "355 g") — solo aplica cuando unidad_venta = ''unidad''.';
comment on column public.casaruiz_productos.volumen is
  'Volumen de una unidad (texto libre, ej. "355 ml") — solo aplica cuando unidad_venta = ''unidad''.';
