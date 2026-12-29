begin;
select plan(19);

\ir ../ayudas.psql

insert into auth.users (id, email)
select pg_temp.id(name), name || '@example.com' from unnest('{ana,caio,rita,saul}'::text[]) as name;
select pg_temp.sign_in('rita');
select public.save_employer_profile('Rita Prado', '1985-01-10', 'person', 'guara');
select pg_temp.arrive('ana', 'Ana Souza');

-- Caio sabe de albañilería, vive lejos y no trabaja los domingos por la tarde.
select pg_temp.sign_in('caio');
select pg_temp.register(
  'Caio Dias', 'planaltina', 10, '[{"skill_id": "alvenaria", "level": "advanced"}]', '{6-morning,6-afternoon,7-morning}'
);
select pg_temp.sign_in('rita');
select pg_temp.publish(pg_temp.id('pintar'));

select pg_temp.sign_in('caio');
select throws_ok(
  $$ select public.decide(pg_temp.id('pintar'), 'interested') $$, 'P0002', null,
  'quien no combina no marca interés como los demás'
);
select lives_ok($$ select public.ask_review(pg_temp.id('pintar'), '  Pintei casas por 3 anos. ') $$, 'pero puede pedir una revisión');
select results_eq(
  $$ select status::text, review_note, compatible from public.offers where id = pg_temp.id('pintar') $$,
  $$ values ('interested', 'Pintei casas por 3 anos.', false) $$,
  'y ve lo que explicó'
);

-- Decide quien contrata.
select pg_temp.sign_in('rita');
select results_eq(
  'select worker_id, review_note, too_far, missing_skills, missing_slots from public.applicants',
  $$ values (pg_temp.id('caio'), 'Pintei casas por 3 anos.', true, '{pintura}'::text[], '{7-afternoon}'::text[]) $$,
  'quien contrata lee la explicación y ve qué le falta'
);
select results_eq(
  $$ select full_name from public.profiles where id <> pg_temp.id('rita') $$, $$ values ('Caio Dias') $$, 'con su perfil'
);
select results_eq('select kind::text from public.notifications', $$ values ('interest') $$, 'y recibe un aviso');

-- Si se arrepiente, no queda nada.
select pg_temp.sign_in('caio');
select public.decide(pg_temp.id('pintar'), 'pending');
select is((select review_note from public.offers where id = pg_temp.id('pintar')), null, 'arrepentirse borra la explicación');
select pg_temp.sign_in('rita');
select is_empty(
  'select worker_id from public.applicants union all select worker_id from public.notifications', 'y el interés'
);

-- Quien contrata puede elegirlo.
select pg_temp.sign_in('caio');
select public.ask_review(pg_temp.id('pintar'), 'Pintei casas por 3 anos.');
select pg_temp.sign_in('rita');
select lives_ok(
  $$ select public.choose_worker(pg_temp.id('pintar'), pg_temp.id('caio')) $$, 'se puede elegir a quien pidió una revisión'
);

-- Quien combina no la necesita.
select pg_temp.publish(pg_temp.id('otro'));
select pg_temp.sign_in('ana');
select public.ask_review(pg_temp.id('otro'), 'Quero muito.');
select results_eq(
  $$ select status::text, review_note from public.offers where id = pg_temp.id('otro') $$,
  $$ values ('interested', null) $$,
  'si el empleo ya combina, queda como un interés común'
);

-- Lo que no se acepta.
select pg_temp.sign_in('caio');
select throws_ok($$ select public.ask_review(pg_temp.id('otro'), '   ') $$, '23514', null, 'hay que explicar algo');
select throws_ok(
  $$ select public.ask_review(pg_temp.id('otro'), 'Que merda') $$, 'PT422', null, 'sin palabras prohibidas'
);
select throws_ok(
  $$ update public.matches set review_note = 'x' $$, '42501', null, 'y solo con la función'
);
select pg_temp.sign_in('rita');
select throws_ok(
  $$ select public.ask_review(pg_temp.id('otro'), 'Oi') $$, 'P0002', null, 'quien contrata no pide revisiones'
);
select public.close_job(pg_temp.id('otro'));
select pg_temp.sign_in('caio');
select throws_ok(
  $$ select public.ask_review(pg_temp.id('otro'), 'Oi') $$, 'P0002', null, 'ni se pide en un empleo cerrado'
);

-- Cinco por día.
select pg_temp.sign_in('rita');
select pg_temp.publish(pg_temp.id('n' || n)) from generate_series(1, 5) as n;
select pg_temp.sign_in('caio');
select lives_ok(
  $$ select public.ask_review(pg_temp.id('n' || n), 'Aprendo rápido.') from generate_series(1, 4) as n $$,
  'se pueden pedir cinco en un día'
);
select throws_ok(
  $$ select public.ask_review(pg_temp.id('n5'), 'Aprendo rápido.') $$, 'PT429', null, 'pero no seis'
);
select lives_ok($$ select public.ask_review(pg_temp.id('n4'), 'Aprendo muito rápido.') $$, 'corregir una explicación no cuenta');
reset role;
update public.matches set decided_at = now() - interval '25 hours' where worker_id = pg_temp.id('caio');
select pg_temp.sign_in('caio');
select lives_ok($$ select public.ask_review(pg_temp.id('n5'), 'Aprendo rápido.') $$, 'y al día siguiente se puede seguir');

select * from finish();
rollback;
