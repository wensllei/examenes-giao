-- ============================================================================
-- Endurecimiento de public.rls_auto_enable() (preexistente, agregada por
-- Supabase a todo proyecto nuevo — activa RLS automático al crear tablas).
--
-- get_advisors marcó WARN "Public Can Execute SECURITY DEFINER Function"
-- para anon/authenticated. En la práctica es inofensivo: es una función de
-- tipo `event_trigger`, que Postgres NO permite invocar directamente via
-- llamada normal/RPC (solo la dispara el propio evento CREATE TABLE) — pero
-- se revoca el EXECUTE de todas formas para cerrar el aviso sin riesgo de
-- romper nada (el event trigger la sigue ejecutando igual, no depende de
-- que anon/authenticated tengan permiso de invocarla directamente).
-- ============================================================================

revoke execute on function public.rls_auto_enable() from anon, authenticated;
