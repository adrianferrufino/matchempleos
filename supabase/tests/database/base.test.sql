begin;
select plan(5);

-- Una tabla y una función nuevas, creadas sin ningún `grant`.
create table public.nueva (id bigint generated always as identity);
create function public.nueva_funcion() returns int language sql as $$ select 1 $$;

select is_empty(
  $$ select c.relname, r.rolname, a.privilege_type
     from pg_class c
     cross join lateral aclexplode(c.relacl) a
     join pg_roles r on r.oid = a.grantee
     where c.oid in ('public.nueva'::regclass, 'public.nueva_id_seq'::regclass)
       and r.rolname in ('anon', 'authenticated', 'service_role') $$,
  'una tabla nueva no da ningún permiso a la API'
);

select ok(
  not has_function_privilege('anon', 'public.nueva_funcion()', 'execute')
    and not has_function_privilege('authenticated', 'public.nueva_funcion()', 'execute'),
  'una función nueva no se puede llamar desde la API'
);

set local role anon;
select throws_ok('select * from public.nueva', '42501', null, 'un visitante no lee una tabla nueva');
select is(public.ping(), 'ok', 'un visitante puede llamar a ping');

set local role authenticated;
select is(public.ping(), 'ok', 'un usuario con sesión puede llamar a ping');

reset role;
select * from finish();
rollback;
