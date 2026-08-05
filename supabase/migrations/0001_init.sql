-- ============================================================================
-- Sistema de Exámenes GIAO — esquema inicial (Fase 1)
-- Adaptado del modelo MySQL de GIAO v8 documentado en CONTEXT.md, sección 3.
--
-- Decisiones aplicadas (ver CONTEXT.md):
--  - Independencia total de GIAO, sin excepciones: ni participantes/registros/
--    sesiones ni certificados tienen FK, join o sincronización hacia
--    user_cli, reg_pub, publicacion, detalle_user_titulacion, etc. El proyecto
--    GIAO va a desaparecer, así que no se construye ningún puente hacia él
--    (decisión tomada y confirmada el 2026-08-04, ver CONTEXT.md sección 6.2).
--  - Fase 1: sin pasarela de pago integrada (sin columnas Stripe/preventas).
--  - Modelo completo de banco de preguntas con selección aleatoria.
--  - Certificación con folio propio (numero_serie autoincremental por cert).
--  - participantes separado de exam_sesiones (registro/inscripción vs intento).
--
-- Convención: bigint identity para PKs, timestamptz para fechas, RLS activado
-- en todas las tablas (el backend accede con la service_role key, que
-- bypassea RLS; cualquier acceso con anon/authenticated key queda bloqueado
-- por defecto hasta que se diseñen políticas específicas).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- certificaciones
-- ---------------------------------------------------------------------------
create table public.certificaciones (
  id_cert       bigint generated always as identity primary key,
  nombre        text not null,
  prefijo       text not null unique,
  sede          text not null default 'MX',
  serie_inicial integer not null default 1,
  descripcion   text,
  activo        boolean not null default true,
  created_at    timestamptz not null default now()
);

comment on table public.certificaciones is 'Certificaciones ofrecidas (ej. "Auditor Interno ISO 37001"). Independiente de cualquier catálogo de GIAO.';

-- ---------------------------------------------------------------------------
-- bancos_preguntas
-- ---------------------------------------------------------------------------
create table public.bancos_preguntas (
  id_banco    bigint generated always as identity primary key,
  parent_cert bigint not null references public.certificaciones (id_cert) on delete cascade,
  nombre      text not null,
  descripcion text,
  activo      boolean not null default true,
  created_at  timestamptz not null default now()
);

create index idx_bancos_preguntas_parent_cert on public.bancos_preguntas (parent_cert);

-- ---------------------------------------------------------------------------
-- banco_items (preguntas)
-- ---------------------------------------------------------------------------
create table public.banco_items (
  id_item            bigint generated always as identity primary key,
  parent_banco       bigint not null references public.bancos_preguntas (id_banco) on delete cascade,
  tipo                text not null check (tipo in ('multiple', 'verdadero_falso', 'texto_libre')),
  pregunta            text not null,
  opcion_a             text,
  opcion_b             text,
  opcion_c             text,
  opcion_d             text,
  respuesta_correcta   text,  -- no aplica para texto_libre
  activo               boolean not null default true,
  created_at           timestamptz not null default now()
);

create index idx_banco_items_parent_banco on public.banco_items (parent_banco);

-- ---------------------------------------------------------------------------
-- examenes
-- ---------------------------------------------------------------------------
create table public.examenes (
  id_exam           bigint generated always as identity primary key,
  parent_cert       bigint not null references public.certificaciones (id_cert) on delete restrict,
  titulo            text not null,
  fecha_inicio      timestamptz not null,
  fecha_fin         timestamptz not null,
  num_preguntas     integer not null default 10,
  tiempo_total_min  integer not null default 60,
  puntaje_min       numeric(5,2) not null default 70,
  intentos_max      integer not null default 1,
  msg_inicio        text,
  msg_fin           text,
  cert_descripcion  text,
  activo            boolean not null default true,
  modo_prueba       boolean not null default false,
  token_prueba      text unique,
  created_at        timestamptz not null default now(),
  check (fecha_fin > fecha_inicio)
);

create index idx_examenes_parent_cert on public.examenes (parent_cert);

comment on column public.examenes.token_prueba is 'Token de 32 bytes hex para URL privada de modo prueba, igual que en GIAO v8.';

-- ---------------------------------------------------------------------------
-- exam_items (pool de preguntas asignadas a un examen, N:M)
-- ---------------------------------------------------------------------------
create table public.exam_items (
  id_exam_item bigint generated always as identity primary key,
  parent_exam  bigint not null references public.examenes (id_exam) on delete cascade,
  parent_item  bigint not null references public.banco_items (id_item) on delete cascade,
  created_at   timestamptz not null default now(),
  unique (parent_exam, parent_item)
);

create index idx_exam_items_parent_exam on public.exam_items (parent_exam);
create index idx_exam_items_parent_item on public.exam_items (parent_item);

-- ---------------------------------------------------------------------------
-- participantes (registro/inscripción — independiente de GIAO)
-- Carga manual en fase 1: ya pagaron fuera del sistema.
-- ---------------------------------------------------------------------------
create table public.participantes (
  id_participante bigint generated always as identity primary key,
  parent_exam     bigint not null references public.examenes (id_exam) on delete cascade,
  nombre          text not null,
  email           text not null,
  tipo_estudiante text not null default 'S' check (tipo_estudiante in ('R', 'S')), -- R=Regular(curso) | S=Suficiencia
  monto           numeric(10,2),
  forma_pago      text check (forma_pago in ('stripe', 'transferencia', 'cortesia')),
  stat_pag        text not null default 'pagado' check (stat_pag in ('pendiente', 'pagado', 'cortesia', 'fallido')),
  fecha_pago      timestamptz,
  notas           text,
  created_at      timestamptz not null default now()
);

create index idx_participantes_parent_exam on public.participantes (parent_exam);
create index idx_participantes_email on public.participantes (lower(email));

comment on table public.participantes is 'Inscripción/registro de un participante a un examen. Carga manual en fase 1 — sin FK ni referencia a user_cli/reg_pub de GIAO.';

-- ---------------------------------------------------------------------------
-- exam_sesiones (un intento de examen = identidad de acceso)
-- ---------------------------------------------------------------------------
create table public.exam_sesiones (
  id_sesion       bigint generated always as identity primary key,
  parent_exam     bigint not null references public.examenes (id_exam) on delete cascade,
  parent_part     bigint references public.participantes (id_participante) on delete set null,
  email_cli       text not null,
  tipo_estudiante text not null default 'R' check (tipo_estudiante in ('R', 'S')),
  password_exam   text not null,
  preguntas_json  jsonb,                 -- array de id_item sorteados para esta sesión
  pregunta_actual integer not null default 0,
  iniciado_en     timestamptz,
  terminado_en    timestamptz,
  completado      boolean not null default false,
  puntaje         numeric(5,2),
  aprobado        boolean,
  email_enviado   boolean not null default false,
  created_at      timestamptz not null default now()
);

create index idx_exam_sesiones_parent_exam on public.exam_sesiones (parent_exam);
create index idx_exam_sesiones_parent_part on public.exam_sesiones (parent_part);
create index idx_exam_sesiones_login on public.exam_sesiones (parent_exam, lower(email_cli), password_exam);

comment on table public.exam_sesiones is 'Cada fila = un intento de examen, con su propia contraseña, cronómetro y respuestas. parent_part nullable: permite sesiones sin registro previo (ej. "nuevo intento" manual).';

-- ---------------------------------------------------------------------------
-- exam_respuestas
-- ---------------------------------------------------------------------------
create table public.exam_respuestas (
  id_respuesta   bigint generated always as identity primary key,
  parent_sesion  bigint not null references public.exam_sesiones (id_sesion) on delete cascade,
  parent_pregunta bigint not null references public.banco_items (id_item) on delete cascade,
  respuesta      text,
  es_correcta    boolean,  -- NULL = pendiente de calificar (texto_libre)
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (parent_sesion, parent_pregunta)
);

create index idx_exam_respuestas_parent_sesion on public.exam_respuestas (parent_sesion);

comment on table public.exam_respuestas is 'Respuesta guardada por pregunta dentro de una sesión (equivalente al INSERT...ON DUPLICATE KEY UPDATE de GIAO, aquí vía unique + upsert).';

-- ---------------------------------------------------------------------------
-- certificados (folio propio, 100% independiente)
-- ---------------------------------------------------------------------------
create table public.certificados (
  id_certificado    bigint generated always as identity primary key,
  parent_cert       bigint not null references public.certificaciones (id_cert) on delete restrict,
  parent_sesion     bigint not null references public.exam_sesiones (id_sesion) on delete restrict,
  prefijo           text not null,
  numero_serie      integer not null,
  fecha_emision     timestamptz not null default now(),
  fecha_vigencia    timestamptz not null,   -- 2 años desde emisión, igual que GIAO
  created_at        timestamptz not null default now(),
  unique (parent_cert, parent_sesion)  -- evita duplicar certificado para el mismo intento
);

create index idx_certificados_parent_sesion on public.certificados (parent_sesion);

comment on table public.certificados is 'Folio propio del nuevo sistema, sin ningún vínculo hacia GIAO. Decisión 2026-08-04: se descartó el puente de sincronización hacia detalle_user_titulacion — el proyecto GIAO va a desaparecer, así que este sistema queda totalmente independiente.';

-- ============================================================================
-- Row Level Security — bloqueo por defecto.
-- El backend (Next.js/Vercel) debe usar la service_role key, que bypassea RLS.
-- No se crean políticas para anon/authenticated: no hay acceso público directo
-- a estas tablas por ahora. Añadir políticas explícitas si en el futuro se
-- necesita acceso desde el cliente (ej. Supabase Auth para el admin).
-- ============================================================================
alter table public.certificaciones   enable row level security;
alter table public.bancos_preguntas  enable row level security;
alter table public.banco_items       enable row level security;
alter table public.examenes          enable row level security;
alter table public.exam_items        enable row level security;
alter table public.participantes     enable row level security;
alter table public.exam_sesiones     enable row level security;
alter table public.exam_respuestas   enable row level security;
alter table public.certificados      enable row level security;
