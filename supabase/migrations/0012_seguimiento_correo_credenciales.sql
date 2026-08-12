-- ============================================================================
-- Seguimiento del correo de credenciales: fecha real de envío + detección
-- (aproximada) de apertura vía pixel de seguimiento.
--
-- email_enviado ya existía (booleano) pero sin fecha — no permitía responder
-- "¿cuándo se mandó?". email_visto_en/email_visto_count se llenan desde el
-- endpoint público /api/email/pixel/[idSesion], que sirve una imagen 1x1
-- embebida en el correo de credenciales. No es 100% infalible (depende de
-- que el cliente de correo cargue imágenes), pero es la mejor señal posible
-- sin migrar a un proveedor transaccional con webhooks de entrega/apertura.
-- ============================================================================

alter table public.exam_sesiones
  add column email_enviado_en timestamptz,
  add column email_visto_en timestamptz,
  add column email_visto_count integer not null default 0;

comment on column public.exam_sesiones.email_enviado_en is
  'Fecha/hora exacta en que el SMTP aceptó el correo de credenciales para su entrega.';
comment on column public.exam_sesiones.email_visto_en is
  'Primera vez que se detectó la apertura del correo (pixel de seguimiento). Null si nunca se detectó.';
comment on column public.exam_sesiones.email_visto_count is
  'Cuántas veces se disparó el pixel de seguimiento — orientativo, no exacto (proxies de imágenes pueden inflar el conteo).';
