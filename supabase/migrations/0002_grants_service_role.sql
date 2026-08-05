-- ============================================================================
-- Grants explícitos para service_role.
--
-- Causa raíz: 0001_init.sql creó las tablas pero no le otorgó privilegios a
-- nivel tabla al rol service_role. RLS habilitado + BYPASSRLS en service_role
-- no alcanza: Postgres exige GRANT de tabla independientemente de RLS. Sin
-- esto, cualquier insert/select/update/delete del backend (que usa
-- service_role) falla con "permission denied for table X" (42501).
--
-- anon/authenticated quedan sin grants adicionales aquí — siguen bloqueados
-- por RLS sin políticas, como se documentó en 0001_init.sql.
-- ============================================================================

grant usage on schema public to service_role;

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Para que las tablas que se creen después (futuras migraciones) hereden
-- estos privilegios automáticamente sin tener que repetir este GRANT cada vez.
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;

alter default privileges in schema public
  grant usage, select on sequences to service_role;
