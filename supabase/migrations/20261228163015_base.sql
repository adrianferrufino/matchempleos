-- Por defecto Supabase abre a los visitantes anónimos todo lo que se crea en `public`.
-- Aquí se invierte: nada es accesible hasta que una migración lo permita con un `grant`.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated, service_role;

alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated, service_role;

alter default privileges for role postgres in schema public
  revoke all on functions from anon, authenticated, service_role;

alter default privileges for role postgres
  revoke execute on functions from public;

-- La app la llama al abrir para saber si el servidor responde y tiene las migraciones aplicadas.
create function public.ping()
  returns text
  language sql
  stable
  set search_path = ''
  as $$ select 'ok' $$;

grant execute on function public.ping() to anon, authenticated;
