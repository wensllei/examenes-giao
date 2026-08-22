-- ============================================================================
-- Firma de integridad (Nivel 1) para certificados — no es una firma digital
-- legal/PKI (eso es el "Nivel 2", documentado como pendiente en HANDOFF.md),
-- es un sello HMAC calculado por el propio servidor sobre los campos clave
-- del folio (nombre, correo, prefijo, numero_serie, tipo, sede, condición,
-- certificación, participante ligado). Si alguien edita la fila DIRECTO en
-- la base de datos (fuera de la app, ej. con credenciales comprometidas),
-- la firma guardada deja de coincidir con los datos actuales — el
-- validador lo detecta y avisa.
-- ============================================================================

alter table public.certificados
  add column firma_integridad text;

comment on column public.certificados.firma_integridad is
  'HMAC-SHA256 (CERTIFICADO_FIRMA_SECRET) sobre los campos clave del folio. Null = fila sin firmar todavía (se recalcula en el backfill inicial y en cada emisión/edición). No es una firma digital PKI real.';
