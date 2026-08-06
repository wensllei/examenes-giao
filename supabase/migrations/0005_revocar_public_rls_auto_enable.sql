-- El grant real era a PUBLIC (todo rol lo hereda), no a anon/authenticated
-- directamente — por eso el revoke anterior (0004) no bastó. Se revoca de
-- PUBLIC y se re-otorga explícitamente solo a postgres (el rol que necesita
-- ejecutar cosas administrativas; el event trigger en sí no depende de este
-- grant para funcionar, como se explicó en 0004).
revoke execute on function public.rls_auto_enable() from public;
grant execute on function public.rls_auto_enable() to postgres;
