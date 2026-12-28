begin;
select plan(27);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@example.com'),
  ('33333333-3333-3333-3333-333333333333', 'carla@example.com');

-- Lo que hace la API al recibir una petición con sesión iniciada.
create function pg_temp.sign_in(user_id text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
    set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
$$;

create function pg_temp.eighteen_years_ago() returns date language sql as $$
  select ((now() at time zone 'America/Sao_Paulo') - interval '18 years')::date;
$$;

grant execute on function pg_temp.sign_in(text), pg_temp.eighteen_years_ago() to authenticated;

-- Ana es profesional.
select pg_temp.sign_in('11111111-1111-1111-1111-111111111111');

select throws_ok(
  $$ select public.save_worker_profile('Ana', pg_temp.eighteen_years_ago() + 1, 'gama', '[]', '[]') $$,
  '23514', null, 'quien cumple 18 mañana todavía no se puede registrar'
);
select is_empty('select * from public.profiles', 'si algo falla no queda guardado nada');

select lives_ok(
  $$ select public.save_worker_profile(
       '  Ana Souza ', pg_temp.eighteen_years_ago(), 'luziania',
       '[{"skill_id": "pintura", "level": "advanced"}, {"skill_id": "alvenaria", "level": "basic"}]',
       '[{"weekday": 1, "shift": "morning"}, {"weekday": 7, "shift": "night"}]',
       'Trabalho com cuidado.', 60) $$,
  'quien cumple 18 hoy se registra, también si vive en el Entorno'
);
select results_eq(
  'select role::text, full_name from public.profiles',
  $$ values ('worker', 'Ana Souza') $$,
  'queda como profesional y con el nombre sin espacios sobrantes'
);

select lives_ok(
  $$ select public.save_worker_profile(
       'Ana Souza', '1990-05-20', 'gama',
       '[{"skill_id": "pintura", "level": "intermediate"}]', '[{"weekday": 2, "shift": "afternoon"}]') $$,
  'puede editar su perfil'
);
select results_eq(
  'select skill_id, level::text from public.worker_skills',
  $$ values ('pintura', 'intermediate') $$,
  'al editar, las habilidades nuevas reemplazan a las anteriores'
);
select results_eq(
  'select weekday::int, shift::text from public.worker_availability',
  $$ values (2, 'afternoon') $$,
  'al editar, la disponibilidad nueva reemplaza a la anterior'
);
select results_eq(
  'select zone_id, max_distance_km::int, about from public.worker_profiles',
  $$ values ('gama', null::int, '') $$,
  'sin distancia máxima, acepta todo el Distrito Federal'
);

select throws_ok(
  $$ select public.save_employer_profile('Ana Souza', '1990-05-20', 'person', 'gama') $$,
  '23503', null, 'una cuenta de profesional no puede tener perfil de contratante'
);
select throws_ok(
  $$ update public.profiles set role = 'employer' $$, '42501', null, 'nadie cambia su rol'
);
select throws_ok(
  $$ update public.profiles set created_at = now() $$, '42501', null, 'nadie cambia su fecha de alta'
);
select throws_ok(
  $$ select public.save_worker_profile('Ana Souza', '1990-05-20', 'gama', '[{"skill_id": "nada", "level": "basic"}]', '[]') $$,
  '23503', null, 'no acepta una habilidad que no existe'
);
select throws_ok(
  $$ select public.save_worker_profile('Ana Souza', '1990-05-20', 'gama', '[]', '[{"weekday": 8, "shift": "night"}]') $$,
  '23514', null, 'no acepta un día que no existe'
);

-- Bruno es contratante.
select pg_temp.sign_in('22222222-2222-2222-2222-222222222222');

select throws_ok(
  $$ select public.save_employer_profile('Bruno', '1985-01-10', 'person', 'luziania') $$,
  '42501', null, 'un contratante no puede elegir una zona sin empleos'
);
select throws_ok(
  $$ select public.save_employer_profile('Bruno', '1985-01-10', 'company', 'gama') $$,
  '23514', null, 'una empresa necesita nombre'
);
select lives_ok(
  $$ select public.save_employer_profile('Bruno Lima', '1985-01-10', 'company', 'gama', '', 'Buffet Lima') $$,
  'un contratante se registra'
);
select lives_ok(
  $$ select public.save_employer_profile('Bruno Lima', '1985-01-10', 'person', 'guara') $$,
  'un contratante edita su perfil y deja de ser empresa'
);
select results_eq(
  'select kind::text, company_name, zone_id from public.employer_profiles',
  $$ values ('person', null::text, 'guara') $$,
  'el contratante ve su perfil actualizado'
);

-- Bruno no llega a los datos de Ana.
select is_empty(
  $$ select id from public.profiles where id <> '22222222-2222-2222-2222-222222222222' $$,
  'nadie ve el perfil de otra persona'
);
select is_empty(
  $$ select user_id from public.personal_data where user_id <> '22222222-2222-2222-2222-222222222222' $$,
  'nadie ve la fecha de nacimiento de otra persona'
);
select is_empty(
  $$ select user_id from public.worker_profiles
     union all select user_id from public.worker_skills
     union all select user_id from public.worker_availability $$,
  'nadie ve la zona, las habilidades ni la disponibilidad de otra persona'
);
select throws_ok(
  $$ insert into public.worker_skills values ('11111111-1111-1111-1111-111111111111', 'caixa', 'basic') $$,
  '42501', null, 'nadie escribe en el perfil de otra persona'
);
select is_empty(
  $$ update public.personal_data set birth_date = '1970-01-01'
     where user_id = '11111111-1111-1111-1111-111111111111' returning user_id $$,
  'nadie cambia los datos de otra persona'
);

-- Un visitante sin sesión.
select set_config('role', 'anon', true), set_config('request.jwt.claims', '{"role": "anon"}', true);
select throws_ok('select * from public.profiles', '42501', null, 'un visitante no lee perfiles');
select throws_ok(
  $$ select public.save_worker_profile('X', '1990-01-01', 'gama', '[]', '[]') $$,
  '42501', null, 'un visitante no crea perfiles'
);

-- Borrar la cuenta borra todo.
reset role;
delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
select is_empty(
  $$ select user_id from (
       select id as user_id from public.profiles
       union all select user_id from public.personal_data
       union all select user_id from public.worker_profiles
       union all select user_id from public.worker_skills
       union all select user_id from public.worker_availability
     ) as remaining where user_id = '11111111-1111-1111-1111-111111111111' $$,
  'al borrar la cuenta no queda ningún dato de la persona'
);
select is(
  (select count(*)::int from public.profiles where id = '22222222-2222-2222-2222-222222222222'), 1,
  'y las demás cuentas siguen igual'
);

select * from finish();
rollback;
