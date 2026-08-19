-- ============================================================================
-- Módulo de encuestas — independiente del motor de exámenes.
--
-- Diferencias clave frente a exámenes:
--  - Acceso público por URL con slug aleatorio (sin login, sin credenciales).
--  - Respuestas anónimas: no hay tabla de "participantes", solo una sesión
--    de respuesta por persona que contesta.
--  - Sin calificación/aprobación — es para recolectar datos, no evaluar.
--  - Las preguntas admiten una imagen propia (admin) y, si el tipo es
--    'imagen', el encuestado sube una imagen como respuesta.
--
-- Igual que el resto del proyecto: RLS habilitado sin políticas — el backend
-- accede con service_role (bypassa RLS + tiene grants por defecto desde
-- 0002_grants_service_role.sql), anon/authenticated quedan bloqueados.
-- ============================================================================

create table public.encuestas (
  id_encuesta bigint generated always as identity primary key,
  titulo      text not null,
  descripcion text,          -- HTML enriquecido (RichTextField), se muestra antes de empezar
  mensaje_fin text,          -- HTML enriquecido, se muestra al terminar
  slug        text not null unique,   -- token aleatorio para la URL pública /encuesta/[slug]
  activa      boolean not null default true,
  created_at  timestamptz not null default now()
);

comment on table public.encuestas is 'Encuestas de satisfacción/servicio — acceso público anónimo por slug, sin relación con el motor de exámenes.';

create table public.encuesta_preguntas (
  id_pregunta     bigint generated always as identity primary key,
  parent_encuesta bigint not null references public.encuestas (id_encuesta) on delete cascade,
  texto           text not null,
  tipo            text not null check (tipo in ('texto_libre', 'opcion_multiple', 'escala', 'si_no', 'imagen')),
  imagen_url      text,       -- imagen que el ADMIN adjunta a la pregunta (opcional)
  opciones        jsonb,      -- array de strings — solo para tipo 'opcion_multiple'
  escala_max      integer,    -- 5 o 10 — solo para tipo 'escala'
  requerida       boolean not null default true,
  orden           integer not null default 0,
  activa          boolean not null default true,
  created_at      timestamptz not null default now()
);

create index idx_encuesta_preguntas_parent_encuesta on public.encuesta_preguntas (parent_encuesta);

comment on column public.encuesta_preguntas.imagen_url is 'Imagen que acompaña el enunciado de la pregunta (ej. "¿qué opinas de este empaque?").';
comment on column public.encuesta_preguntas.tipo is 'texto_libre | opcion_multiple | escala (1..escala_max) | si_no | imagen (el encuestado sube una foto como respuesta).';

create table public.encuesta_sesiones (
  id_sesion       bigint generated always as identity primary key,
  parent_encuesta bigint not null references public.encuestas (id_encuesta) on delete cascade,
  iniciado_en     timestamptz not null default now(),
  completado_en   timestamptz,
  created_at      timestamptz not null default now()
);

create index idx_encuesta_sesiones_parent_encuesta on public.encuesta_sesiones (parent_encuesta);

comment on table public.encuesta_sesiones is 'Un intento de respuesta anónimo — sin ligar a ningún participante/identidad.';

create table public.encuesta_respuestas (
  id_respuesta       bigint generated always as identity primary key,
  parent_sesion      bigint not null references public.encuesta_sesiones (id_sesion) on delete cascade,
  parent_pregunta    bigint not null references public.encuesta_preguntas (id_pregunta) on delete cascade,
  respuesta_texto    text,      -- texto_libre
  respuesta_opcion   text,      -- opcion_multiple | si_no ('si' / 'no')
  respuesta_escala   integer,   -- escala
  respuesta_imagen_url text,    -- imagen (subida por el encuestado)
  created_at         timestamptz not null default now(),
  unique (parent_sesion, parent_pregunta)
);

create index idx_encuesta_respuestas_parent_sesion on public.encuesta_respuestas (parent_sesion);
create index idx_encuesta_respuestas_parent_pregunta on public.encuesta_respuestas (parent_pregunta);

alter table public.encuestas           enable row level security;
alter table public.encuesta_preguntas  enable row level security;
alter table public.encuesta_sesiones   enable row level security;
alter table public.encuesta_respuestas enable row level security;

-- Bucket público para imágenes de preguntas (admin) y respuestas tipo
-- 'imagen' (encuestado) — mismo enfoque que examenes-imagenes (0010).
insert into storage.buckets (id, name, public)
values ('encuestas-imagenes', 'encuestas-imagenes', true)
on conflict (id) do nothing;
