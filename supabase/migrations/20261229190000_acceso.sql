-- Quién puede usar la API, y el registro de accesos que pide el Marco Civil da Internet (Lei 12.965/2014, art. 15).

-- Sin clave foránea a propósito: el registro se guarda 6 meses aunque la persona borre su cuenta.
create table private.access_logs (
  user_id uuid not null,
  ip text,
  at timestamptz not null default now()
);

create index on private.access_logs (user_id, at);
alter table private.access_logs enable row level security; -- Sin reglas: solo la lee quien administra la base.

-- Falso si la cuenta está suspendida o se borró.
create function private.is_active(p_user_id uuid)
  returns boolean
  language sql
  stable
  security definer
  set search_path = ''
as $$
  select exists (
    select 1 from auth.users where id = p_user_id and (banned_until is null or banned_until <= now())
  );
$$;

-- La API llama a esta función antes de cada petición.
create function private.before_request()
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_headers jsonb := nullif(current_setting('request.headers', true), '');
  -- La última dirección de `x-forwarded-for` la agrega el servidor. Las anteriores las pudo inventar quien llama.
  v_ip text := coalesce(v_headers ->> 'cf-connecting-ip', btrim(split_part(v_headers ->> 'x-forwarded-for', ',', -1)));
begin
  if v_user_id is null then return; end if;

  -- Una cuenta suspendida o borrada deja de funcionar en el momento, aunque su sesión todavía no haya vencido.
  if not private.is_active(v_user_id) then
    raise exception 'La cuenta ya no está activa' using errcode = 'PT401';
  end if;

  -- Una fila cada 10 minutos de uso desde la misma dirección. Las peticiones que solo leen no dejan escribir: por eso la
  -- app llama a `check_in` al abrirse.
  if current_setting('transaction_read_only') = 'on' then return; end if;
  insert into private.access_logs (user_id, ip)
  select v_user_id, v_ip
  where not exists (
    select 1 from private.access_logs
    where user_id = v_user_id and ip is not distinct from v_ip and at > now() - interval '10 minutes'
  );
end;
$$;

grant usage on schema private to anon;
grant execute on function private.before_request() to anon, authenticated;
grant execute on function private.is_active(uuid) to authenticated;
alter role authenticator in database postgres set pgrst.db_pre_request = 'private.before_request';
notify pgrst, 'reload config';

select cron.schedule(
  'borrar-accesos', '10 4 * * *', $$ delete from private.access_logs where at < now() - interval '6 months' $$
);
-- Las tareas programadas dejan una fila cada vez que corren.
select cron.schedule(
  'borrar-historial', '20 4 * * *', $$ delete from cron.job_run_details where end_time < now() - interval '7 days' $$
);
