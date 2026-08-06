-- ============================================================================
-- Rediseño de certificados: separa el FOLIO (identidad estable de la
-- persona en esa certificación — no cambia entre recertificaciones) del
-- HISTORIAL DE EVENTOS (una fila por cada emisión/recertificación).
--
-- Formato de folio: prefijo/tipo_estudiante-anio/numero_serieSede
--   Primera emisión:      FIOC/R-2021/001MX
--   Tras recertificación: FIOC/R-2026/001MX-R2026 (año y sufijo -R vienen
--   del evento de recertificación MÁS RECIENTE de certificado_eventos).
--
-- certificados        = folio maestro, UNO por participante+certificación.
--                        numero_serie NUNCA cambia una vez asignado.
-- certificado_eventos = una fila por cada vez que se emite/recertifica.
--                        numero_serie/id_titulo NO vive aquí como llave —
--                        esta tabla solo referencia certificados por FK.
--
-- Se reemplaza la tabla certificados anterior (sin datos reales todavía,
-- solo pruebas) en vez de ALTER incremental — más limpio para este cambio.
-- ============================================================================

drop table if exists public.certificados cascade;

create table public.certificados (
  id_certificado      bigint generated always as identity primary key,
  parent_cert         bigint not null references public.certificaciones (id_cert) on delete restrict,
  parent_participante bigint not null references public.participantes (id_participante) on delete restrict,
  prefijo             text not null,
  numero_serie        integer not null,
  tipo_estudiante     text not null check (tipo_estudiante in ('R', 'S')),
  sede                text not null,
  condicion           boolean not null default true,
  created_at          timestamptz not null default now(),
  unique (parent_cert, parent_participante),
  unique (parent_cert, numero_serie)
);

comment on table public.certificados is
  'Folio maestro: UNO por participante+certificación. numero_serie es el "id_titulo" del formato de folio y no cambia entre recertificaciones — lo que cambia es el año/sufijo, calculado del evento más reciente en certificado_eventos.';
comment on column public.certificados.condicion is
  'true = Activo, false = Inactivo (revocado/dado de baja manualmente por el admin).';

create table public.certificado_eventos (
  id_evento         bigint generated always as identity primary key,
  parent_certificado bigint not null references public.certificados (id_certificado) on delete cascade,
  parent_sesion     bigint not null references public.exam_sesiones (id_sesion) on delete restrict,
  tipo_evento       text not null check (tipo_evento in ('certificacion', 'recertificacion')),
  anio              integer not null,
  fecha_emision     timestamptz not null default now(),
  fecha_vigencia    timestamptz not null,
  created_at        timestamptz not null default now()
);

comment on table public.certificado_eventos is
  'Cronología: una fila por cada emisión original o recertificación. El primer evento de un certificado es tipo_evento=certificacion, los siguientes son recertificacion.';

create index idx_certificado_eventos_parent_certificado on public.certificado_eventos (parent_certificado);
create index idx_certificados_parent_participante on public.certificados (parent_participante);

alter table public.certificados enable row level security;
alter table public.certificado_eventos enable row level security;
