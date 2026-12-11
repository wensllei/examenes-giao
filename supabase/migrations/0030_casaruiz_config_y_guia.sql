-- ============================================================================
-- Casa Ruiz — menú de Configuración: qué unidades de venta se pueden elegir
-- al crear/editar un producto (no afecta productos ya guardados, solo las
-- opciones disponibles de ahora en adelante), y qué se exige al marcar un
-- pedido como "Completado" (siempre hay una advertencia de confirmación;
-- esto agrega, opcionalmente, pedir la contraseña del admin y/o un número
-- de guía de despacho). Fila única (singleton) — no hay necesidad de más
-- de una configuración.
-- ============================================================================

create table public.casaruiz_config (
  id                            smallint primary key default 1,
  unidades_activas              text[] not null default array['caja'],
  completar_requiere_password   boolean not null default false,
  completar_requiere_guia       boolean not null default false,
  updated_at                    timestamptz not null default now(),
  constraint casaruiz_config_singleton check (id = 1)
);

insert into public.casaruiz_config (id) values (1);

comment on table public.casaruiz_config is
  'Configuración única (singleton) de Casa Ruiz — ver src/lib/casaruiz/config.ts.';
comment on column public.casaruiz_config.unidades_activas is
  'Unidades de venta elegibles en el formulario de producto: subconjunto de caja/unidad/kg/lb. No afecta productos ya guardados con una unidad que luego se desactive aquí.';

alter table public.casaruiz_config enable row level security;

-- Guía de despacho, capturada opcionalmente al marcar un pedido como
-- completado (ver completar_requiere_guia arriba).
alter table public.casaruiz_pedidos
  add column guia_despacho text;

comment on column public.casaruiz_pedidos.guia_despacho is
  'Número de guía de despacho capturado al marcar el pedido como completado, si casaruiz_config.completar_requiere_guia está activo. Null si no se pidió o el pedido sigue pendiente.';
