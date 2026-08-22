-- ============================================================================
-- Instituciones que validan/avalan una certificación — sus logos se
-- muestran en el validador público (/validar/[codigo]), en fila horizontal,
-- y el texto "Validación emitida conjuntamente por..." se arma con esta
-- lista en vez de tener INACIEP/GIAO fijos en el código.
-- ============================================================================

create table public.certificacion_instituciones (
  id_institucion  bigint generated always as identity primary key,
  parent_cert     bigint not null references public.certificaciones (id_cert) on delete cascade,
  nombre          text not null,   -- se muestra en negrita en el párrafo del validador (sigla o nombre completo, a elección del admin)
  logo_url        text not null,
  orden           integer not null default 0,
  created_at      timestamptz not null default now()
);

create index idx_certificacion_instituciones_parent_cert on public.certificacion_instituciones (parent_cert);

comment on table public.certificacion_instituciones is
  'Logos + nombre de las instituciones que avalan una certificación — se muestran horizontalmente en el validador público.';

alter table public.certificacion_instituciones enable row level security;

-- Bucket público para los logos — mismo enfoque que examenes-imagenes/encuestas-imagenes.
insert into storage.buckets (id, name, public)
values ('certificaciones-logos', 'certificaciones-logos', true)
on conflict (id) do nothing;
