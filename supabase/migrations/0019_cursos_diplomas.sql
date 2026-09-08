-- Módulo Cursos: diplomas PDF automáticos (flujo manual, v1).
-- Independiente del sistema de certificaciones/certificados (esos se
-- siguen imprimiendo físicamente y no llevan diploma PDF).

create table public.plantillas_diploma (
  id_plantilla bigint generated always as identity primary key,
  nombre       text not null,
  pdf_url      text not null,
  ancho_pt     numeric not null,
  alto_pt      numeric not null,
  caja_nombre  jsonb not null,
  caja_titulo  jsonb,
  caja_fecha   jsonb,
  caja_qr      jsonb,
  created_at   timestamptz not null default now()
);

create table public.cursos (
  id_curso              bigint generated always as identity primary key,
  titulo                text not null,
  descripcion           text,
  parent_plantilla      bigint references public.plantillas_diploma (id_plantilla) on delete restrict,
  validado_por_inaciep  boolean not null default false,
  activo                boolean not null default true,
  created_at            timestamptz not null default now()
);

create table public.curso_participantes (
  id_participante bigint generated always as identity primary key,
  parent_curso    bigint not null references public.cursos (id_curso) on delete cascade,
  nombre          text not null,
  email           text not null,
  notas           text,
  created_at      timestamptz not null default now()
);
create index idx_curso_participantes_parent_curso on public.curso_participantes (parent_curso);
create index idx_curso_participantes_email on public.curso_participantes (lower(email));

create table public.diplomas (
  id_diploma           bigint generated always as identity primary key,
  parent_curso         bigint not null references public.cursos (id_curso) on delete cascade,
  parent_curso_part    bigint not null references public.curso_participantes (id_participante) on delete cascade,
  nombre_impreso       text not null,
  titulo_curso_impreso text not null,
  codigo_validacion    uuid unique,
  firma_integridad     text,
  emitido_en           timestamptz not null default now(),
  unique (parent_curso_part)
);
create index idx_diplomas_parent_curso on public.diplomas (parent_curso);

alter table public.plantillas_diploma enable row level security;
alter table public.cursos enable row level security;
alter table public.curso_participantes enable row level security;
alter table public.diplomas enable row level security;

-- Bucket público para las plantillas PDF en blanco (sin datos personales —
-- los diplomas ya con nombre impreso NUNCA se guardan en Storage, se
-- generan al vuelo en cada descarga; ver /api/cursos/.../diplomas).
insert into storage.buckets (id, name, public)
values ('plantillas-diploma', 'plantillas-diploma', true)
on conflict (id) do nothing;
