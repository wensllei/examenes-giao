-- ============================================================================
-- Casa Ruiz — deja de ser tienda en línea (sin precios visibles, sin pago) y
-- pasa a venderse por mayoreo: se agrega "caja" como unidad de venta y se
-- vuelve la opción por default para productos nuevos. Los productos ya
-- existentes conservan su unidad_venta actual (unidad/kg/lb) — el admin
-- puede cambiarla manualmente si aplica.
-- ============================================================================

alter table public.casaruiz_productos
  drop constraint casaruiz_productos_unidad_venta_check;

alter table public.casaruiz_productos
  add constraint casaruiz_productos_unidad_venta_check
    check (unidad_venta in ('caja', 'unidad', 'kg', 'lb'));

alter table public.casaruiz_productos
  alter column unidad_venta set default 'caja';

comment on column public.casaruiz_productos.unidad_venta is
  'Cómo se vende el producto: caja (mayoreo, default), unidad, kg (por kilo) o lb (por libra).';
