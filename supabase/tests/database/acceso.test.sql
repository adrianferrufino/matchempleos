begin;
select plan(15);

\ir ../ayudas.psql

delete from private.access_logs;

-- Lo que hace la API al recibir una petición, con las cabeceras que llegan.
create function pg_temp.request(headers text) returns void language sql as $$
  select set_config('request.headers', headers, true);
  select private.before_request();
$$;

create function pg_temp.logs(name text) returns setof text language sql stable security definer as $$
  select ip from private.access_logs where user_id = pg_temp.id(name) order by at, ip;
$$;

-- Una petición que solo lee, y su efecto deshecho al final.
create function pg_temp.read_only_request() returns text language plpgsql as $$
begin
  set local transaction_read_only = on;
  perform private.before_request();
  raise exception 'terminó bien';
exception when others then return sqlerrm;
end;
$$;

create function pg_temp.run_job(name text) returns void language plpgsql security definer as $$
begin
  execute (select command from cron.job where jobname = name);
end;
$$;

grant execute on all functions in schema pg_temp to anon, authenticated;

insert into auth.users (id, email)
select pg_temp.id(name), name || '@example.com' from unnest('{ana,bia}'::text[]) as name;

select pg_temp.sign_in('ana');
select is(pg_temp.read_only_request(), 'terminó bien', 'una petición que solo lee pasa');
select is_empty($$ select pg_temp.logs('ana') $$, 'sin dejar registro, porque no puede escribir');
select pg_temp.request('{"cf-connecting-ip": "200.1.1.1", "x-forwarded-for": "9.9.9.9, 200.1.1.1"}');
select pg_temp.request('{"cf-connecting-ip": "200.1.1.1", "x-forwarded-for": "9.9.9.9, 200.1.1.1"}');
select results_eq(
  $$ select pg_temp.logs('ana') $$, $$ values ('200.1.1.1') $$, 'las que escriben dejan uno cada 10 minutos, con la dirección'
);
select pg_temp.request('{"x-forwarded-for": "9.9.9.9, 200.2.2.2"}');
select results_eq(
  $$ select pg_temp.logs('ana') $$, $$ values ('200.1.1.1'), ('200.2.2.2') $$,
  'si cambia de dirección deja otro, y no cree en la que inventó quien llama'
);
reset role;
update private.access_logs set at = at - interval '11 minutes' where ip = '200.1.1.1';
select pg_temp.sign_in('ana');
select pg_temp.request('{"cf-connecting-ip": "200.1.1.1"}');
select is((select count(*)::int from pg_temp.logs('ana')), 3, 'pasados los 10 minutos también');
select lives_ok($$ select pg_temp.request('') $$, 'funciona aunque no lleguen cabeceras');

select throws_ok('select * from private.access_logs', '42501', null, 'nadie lee el registro desde la app');
select is_empty($$ select pg_temp.logs('bia') $$, 'quien no usó la app no tiene registros');
select set_config('role', 'anon', true), set_config('request.jwt.claims', '{"role": "anon"}', true);
select lives_ok($$ select pg_temp.request('{"cf-connecting-ip": "200.3.3.3"}') $$, 'un visitante también pasa');
reset role;
select is_empty($$ select * from private.access_logs where ip = '200.3.3.3' $$, 'sin registro, porque no hay cuenta');

-- Seis meses, aunque la persona borre su cuenta.
delete from auth.users where id = pg_temp.id('ana');
select is((select count(*)::int from pg_temp.logs('ana')), 4, 'el registro sobrevive a la cuenta');
update private.access_logs set at = now() - interval '6 months 1 day' where ip = '200.2.2.2';
update private.access_logs set at = now() - interval '6 months' + interval '1 day' where ip = '200.1.1.1';
select lives_ok($$ select pg_temp.run_job('borrar-accesos') $$, 'cada noche corre la limpieza');
select results_eq(
  $$ select distinct ip from private.access_logs where user_id = pg_temp.id('ana') and ip is not null $$,
  $$ values ('200.1.1.1') $$,
  'que borra lo que pasó de seis meses'
);
select lives_ok($$ select pg_temp.run_job('borrar-historial') $$, 'y el historial de las tareas');
select ok(
  exists (
    select 1 from pg_db_role_setting
    where setrole = 'authenticator'::regrole and 'pgrst.db_pre_request=private.before_request' = any (setconfig)
  ),
  'la API llama a esa función antes de cada petición'
);

select * from finish();
rollback;
