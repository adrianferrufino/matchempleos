begin;
select plan(62);

create function pg_temp.id(name text) returns uuid language sql immutable as $$ select md5(name)::uuid $$;

-- Lo que hace la API al recibir una petición con sesión iniciada.
create function pg_temp.sign_in(name text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
    set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(name), 'role', 'authenticated')::text, true);
$$;

-- El próximo sábado, siempre en el futuro.
create function pg_temp.saturday() returns date language sql stable as $$
  select today + 1 + (13 - extract(isodow from today + 1)::int) % 7
  from (select (now() at time zone 'America/Sao_Paulo')::date) as brasilia (today);
$$;

create function pg_temp.register(name text, zone text, max_km int, skills jsonb, slots text[]) returns void language sql as $$
  select public.save_worker_profile(
    name, '1990-05-20', zone, skills,
    (select jsonb_agg(jsonb_build_object('weekday', split_part(slot, '-', 1), 'shift', split_part(slot, '-', 2)))
     from unnest(slots) as slot),
    'Sobre ' || name, max_km
  );
$$;

-- Un trabajo de sábado y domingo, de 8 h a 17 h, en Guará. Cada prueba cambia lo que le interesa.
create function pg_temp.publish(
  id uuid,
  skills jsonb default '[{"skill_id": "pintura", "level": "intermediate", "required": true}]',
  starts_on date default pg_temp.saturday(),
  ends_on date default pg_temp.saturday() + 1,
  weekdays smallint[] default '{6,7}',
  zone text default 'guara',
  pay_cents int default 18000
) returns void language sql as $$
  select public.publish_job(id, zone, starts_on, ends_on, weekdays, '08:00', '17:00', 'day', pay_cents, skills, ' Dois quartos. ');
$$;

grant execute on all functions in schema pg_temp to authenticated;

-- Se cuentan personas y avisos, así que se parte sin los datos que haya. El `rollback` del final los devuelve.
delete from auth.users;
insert into auth.users (id, email)
select pg_temp.id(name), name || '@example.com'
from unnest('{ana,bia,caio,davi,eva,fabio,gil,rita,saul}'::text[]) as name;

-- Turnos que ocupa un horario.
select is(private.slots('{6}', '08:00', '12:00'), '{6-morning}', 'de 8 a 12 es solo la mañana');
select is(private.slots('{6}', '08:00', '12:30'), '{6-afternoon,6-morning}', 'si pasa de las 12 también ocupa la tarde');
select is(private.slots('{6}', '18:00', '02:00'), '{6-night}', 'la noche incluye la madrugada siguiente');
select is(private.slots('{7}', '22:00', '08:00'), '{1-morning,7-night}', 'si pasa de las 6 ocupa la mañana siguiente');
select is(private.slots('{1}', '04:00', '10:00'), '{1-morning,7-night}', 'la madrugada es de la noche anterior');
select is(
  private.slots('{1,2}', '07:00', '07:00'),
  '{1-afternoon,1-morning,1-night,2-afternoon,2-morning,2-night,3-morning}',
  'un trabajo de 24 horas ocupa todo el día y la mañana siguiente'
);

-- Rita publica. Ana y Bia sirven; a los demás les falta una sola cosa.
select pg_temp.sign_in('rita');
select public.save_employer_profile('Rita Prado', '1985-01-10', 'person', 'guara', 'Reformo minha casa.');
select pg_temp.sign_in('saul');
select public.save_employer_profile('Saul Reis', '1985-01-10', 'company', 'gama', '', 'Obras Reis');

select pg_temp.sign_in('ana');
select pg_temp.register('Ana Souza', 'guara', 5, '[{"skill_id": "pintura", "level": "advanced"}, {"skill_id": "alvenaria", "level": "basic"}]', '{6-morning,6-afternoon,7-morning,7-afternoon}');
select pg_temp.sign_in('bia');
select pg_temp.register('Bia Lima', 'luziania', null, '[{"skill_id": "pintura", "level": "basic"}]', '{6-morning,6-afternoon,7-morning,7-afternoon,1-night}');
select pg_temp.sign_in('caio');
select pg_temp.register('Caio Sem Habilidade', 'guara', null, '[{"skill_id": "alvenaria", "level": "advanced"}]', '{6-morning,6-afternoon,7-morning,7-afternoon}');
select pg_temp.sign_in('davi');
select pg_temp.register('Davi Lejos', 'planaltina', 10, '[{"skill_id": "pintura", "level": "advanced"}]', '{6-morning,6-afternoon,7-morning,7-afternoon}');
select pg_temp.sign_in('eva');
select pg_temp.register('Eva Ocupada', 'guara', null, '[{"skill_id": "pintura", "level": "advanced"}]', '{6-morning,6-afternoon,7-morning}');

select pg_temp.sign_in('rita');
select lives_ok($$ select pg_temp.publish(pg_temp.id('pintar')) $$, 'un contratante publica un empleo');
select results_eq(
  $$ select notified_count, details, begins_at from public.jobs $$,
  $$ values (2, 'Dois quartos.', (pg_temp.saturday() + time '08:00') at time zone 'America/Sao_Paulo') $$,
  'sabe a cuántos profesionales se avisó, y la hora de inicio es la de Brasilia'
);
select is_empty('select * from public.matches', 'pero no sabe quiénes son');
select is_empty(
  $$ select id from public.profiles where id <> pg_temp.id('rita') $$, 'ni puede ver el perfil de ninguno'
);

reset role;
select results_eq(
  $$ select profiles.full_name, kind::text from public.notifications join public.profiles on profiles.id = user_id order by 1 $$,
  $$ values ('Ana Souza', 'new_job'), ('Bia Lima', 'new_job') $$,
  'publicar avisa solo a los compatibles'
);
select results_eq(
  $$ select topic, private, payload - 'id' from realtime.messages
     where event = 'changed' and topic in (select 'user:' || id from auth.users) order by topic $$,
  $$ select 'user:' || id, true, '{}'::jsonb from (values (pg_temp.id('ana')), (pg_temp.id('bia'))) as told (id) order by 1 $$,
  'a cada uno por su canal privado y sin contar qué pasó'
);
select results_eq(
  $$ select profiles.full_name, missing_skills, too_far, missing_slots, compatible
     from private.job_fits join public.profiles on id = worker_id order by 1 $$,
  $$ values
    ('Ana Souza', '{}'::text[], false, '{}'::text[], true),
    ('Bia Lima', '{}', false, '{}', true),
    ('Caio Sem Habilidade', '{pintura}', false, '{}', false),
    ('Davi Lejos', '{}', true, '{}', false),
    ('Eva Ocupada', '{}', false, '{7-afternoon}', false) $$,
  'y a los demás se les puede decir qué les falta'
);

-- Puntos: 70 por habilidades y 30 por cercanía.
select results_eq(
  $$ select score from private.job_fits where worker_id = pg_temp.id('ana') $$, $$ values (100) $$,
  'saber todo lo que se pide y vivir en la misma zona da 100'
);
select results_eq(
  $$ select score, round(35 + 30 * (1 - km / 50.0))::int from private.job_fits where worker_id = pg_temp.id('bia') and km < 50 $$,
  $$ select score, score from private.job_fits where worker_id = pg_temp.id('bia') $$,
  'un nivel menos vale la mitad, y la cercanía baja con los kilómetros'
);
select pg_temp.sign_in('rita');
select pg_temp.publish(pg_temp.id('dos habilidades'), '[
  {"skill_id": "pintura", "level": "advanced", "required": true},
  {"skill_id": "hidraulica", "level": "basic", "required": false}
]');
reset role;
select results_eq(
  $$ select score, compatible from private.job_fits where job_id = pg_temp.id('dos habilidades') and worker_id = pg_temp.id('ana') $$,
  $$ values (77, true) $$,
  'a quien le falta una habilidad deseable no se lo excluye, pero pierde un tercio de los 70'
);
select results_eq(
  $$ select missing_skills, compatible from private.job_fits where job_id = pg_temp.id('dos habilidades') and worker_id = pg_temp.id('bia') $$,
  $$ values ('{pintura}'::text[], false) $$,
  'dos niveles menos que lo pedido es como no tener la habilidad'
);

-- Lo que ve cada profesional.
select pg_temp.sign_in('ana');
select results_eq(
  $$ select employer_name, employer_kind::text, employer_about, km, score, compatible, status::text, open
     from public.offers where id = pg_temp.id('pintar') $$,
  $$ values ('Rita', 'person', 'Reformo minha casa.', 0, 100, true, 'pending', true) $$,
  'el profesional ve el empleo y solo el primer nombre de quien contrata'
);
select is_empty(
  $$ select id from public.profiles where id <> pg_temp.id('ana') $$, 'pero no el perfil completo de quien contrata'
);
select results_eq(
  'select distinct notifications.user_id, matches.worker_id from public.notifications, public.matches',
  $$ values (pg_temp.id('ana'), pg_temp.id('ana')) $$,
  'cada persona ve solo sus avisos y sus decisiones'
);
select results_eq(
  $$ select skill_id, level::text, required from public.job_skills where job_id = pg_temp.id('pintar') $$,
  $$ values ('pintura', 'intermediate', true) $$,
  've lo que pide el empleo'
);
select pg_temp.sign_in('eva');
select results_eq(
  $$ select missing_slots, compatible from public.offers where id = pg_temp.id('pintar') $$,
  $$ values ('{7-afternoon}'::text[], false) $$,
  'quien no es compatible también puede ver el empleo, con lo que le falta'
);
select throws_ok(
  $$ select public.decide(pg_temp.id('pintar'), 'interested') $$, 'P0002', null, 'pero no puede marcar interés'
);
select pg_temp.sign_in('saul');
select is_empty('select id from public.jobs', 'un contratante no ve los empleos de otros');
select is_empty('select id from public.offers', 'ni con la vista de los profesionales');

-- Ana marca interés: recién ahí Rita ve su perfil.
select pg_temp.sign_in('ana');
select lives_ok($$ select public.decide(pg_temp.id('pintar'), 'interested') $$, 'un compatible marca interés');
select lives_ok($$ select public.decide(pg_temp.id('pintar'), 'interested') $$, 'repetirlo no hace nada');
select pg_temp.sign_in('bia');
select public.decide(pg_temp.id('pintar'), 'dismissed');

select pg_temp.sign_in('rita');
select results_eq(
  $$ select kind::text, worker_id, count from public.notifications $$,
  $$ values ('interest', pg_temp.id('ana'), 1) $$,
  'el contratante recibe un aviso de quien tiene interés, y ninguno de quien descarta'
);
select results_eq(
  $$ select profiles.full_name, about, km, score
     from public.applicants join public.worker_profiles on user_id = worker_id join public.profiles on id = worker_id $$,
  $$ values ('Ana Souza', 'Sobre Ana Souza', 0, 100) $$,
  'y ve su perfil'
);
select results_eq(
  'select (select count(*)::int from public.worker_skills), (select count(*)::int from public.worker_availability)',
  $$ values (2, 4) $$,
  'con todas sus habilidades y su disponibilidad'
);
select is_empty('select * from public.personal_data where user_id <> pg_temp.id(''rita'')', 'pero nunca su fecha de nacimiento');
select throws_ok(
  $$ delete from public.profiles where id = pg_temp.id('ana') $$, '42501', null, 'no puede borrar su perfil'
);
delete from public.worker_skills where user_id = pg_temp.id('ana');
update public.worker_profiles set about = 'cambiado' where user_id = pg_temp.id('ana');
select results_eq(
  'select (select count(*)::int from public.worker_skills), about from public.worker_profiles',
  $$ values (2, 'Sobre Ana Souza') $$,
  'ni tocar sus habilidades o su texto'
);
select pg_temp.sign_in('saul');
select is_empty(
  'select worker_id from public.applicants union select id from public.profiles where id <> pg_temp.id(''saul'')',
  'otro contratante no la ve'
);

-- Ana se arrepiente.
select pg_temp.sign_in('ana');
select public.decide(pg_temp.id('pintar'), 'pending');
select pg_temp.sign_in('rita');
select is_empty(
  $$ select worker_id from public.applicants union select id from public.profiles where id <> pg_temp.id('rita') $$,
  'si se arrepiente, el contratante deja de ver el perfil'
);
select is_empty('select * from public.notifications', 'y desaparece el aviso');

-- Nadie se salta las funciones.
select pg_temp.sign_in('ana');
select throws_ok(
  $$ update public.matches set status = 'interested' $$, '42501', null, 'el interés no se cambia por fuera de la función'
);
select throws_ok(
  $$ insert into public.jobs (id) values (gen_random_uuid()) $$, '42501', null, 'ni se publica un empleo directamente'
);
select throws_ok(
  $$ insert into public.notifications (user_id, kind, job_id) values (pg_temp.id('rita'), 'interest', pg_temp.id('pintar')) $$,
  '42501', null, 'ni se inventan avisos'
);
select throws_ok(
  $$ select pg_temp.publish(gen_random_uuid()) $$, '23503', null, 'un profesional no puede publicar empleos'
);
select throws_ok('select private.slots(''{1}'', ''08:00'', ''09:00'')', '42501', null, 'lo interno no se puede llamar');

-- Reglas al publicar.
select pg_temp.sign_in('rita');
select throws_ok(
  $$ select public.publish_job(gen_random_uuid(), 'guara', today, today, '{1,2,3,4,5,6,7}', '00:00', '08:00', 'day', 18000,
       '[{"skill_id": "pintura", "level": "basic", "required": true}]')
     from (select (now() at time zone 'America/Sao_Paulo')::date) as brasilia (today) $$,
  '22023', 'El empleo tiene que empezar en el futuro', 'no se publica un empleo que ya empezó'
);
select throws_ok(
  $$ select pg_temp.publish(gen_random_uuid(), starts_on => '-infinity') $$,
  '22023', null, 'ni uno sin principio, que dejaría a la base contando días'
);
select throws_ok(
  $$ select pg_temp.publish(gen_random_uuid(), ends_on => pg_temp.saturday() + 400) $$,
  '22023', null, 'ni uno que termina en más de un año'
);
select throws_ok(
  $$ select pg_temp.publish(gen_random_uuid(), zone => 'luziania') $$, '22023', null, 'ni uno fuera del Distrito Federal'
);
select throws_ok(
  $$ select pg_temp.publish(gen_random_uuid(), '[{"skill_id": "pintura", "level": "basic", "required": false}]') $$,
  '22023', null, 'ni uno sin habilidad obligatoria'
);
select throws_ok(
  $$ select pg_temp.publish(gen_random_uuid(), pay_cents => 0) $$, '23514', null, 'ni uno sin pago'
);
select lives_ok(
  $$ select pg_temp.publish(pg_temp.id('sin extremos'), starts_on => pg_temp.saturday() - 1, ends_on => pg_temp.saturday() + 5, weekdays => '{6,2,4}') $$,
  'los días de la semana se eligen dentro de las fechas'
);
select results_eq(
  $$ select starts_on, ends_on, weekdays::int[] from public.jobs where id = pg_temp.id('sin extremos') $$,
  $$ values (pg_temp.saturday(), pg_temp.saturday() + 5, '{2,4,6}'::int[]) $$,
  'y las fechas se ajustan al primer y al último día de trabajo'
);
reset role;
create temp table before as select count(*) as total from public.notifications;
select pg_temp.sign_in('rita');
select lives_ok($$ select pg_temp.publish(pg_temp.id('pintar')) $$, 'reintentar la misma publicación no falla');
reset role;
select results_eq(
  $$ select count(*) - (select total from before), (select count(*) from public.jobs where employer_id = pg_temp.id('rita')) from public.notifications $$,
  $$ values (0::bigint, 3::bigint) $$,
  'ni duplica el empleo o los avisos'
);

-- Al guardar su perfil, un profesional pasa a ser compatible con lo ya publicado.
select pg_temp.sign_in('eva');
select pg_temp.register('Eva Ocupada', 'guara', null, '[{"skill_id": "pintura", "level": "advanced"}]', '{6-morning,6-afternoon,7-morning,7-afternoon}');
select is(
  (select array_agg(id order by id) from public.offers where compatible),
  (select array_agg(id order by id) from unnest(array[pg_temp.id('pintar'), pg_temp.id('dos habilidades')]) as id),
  'al cambiar su perfil ve los empleos que ahora combinan'
);
select pg_temp.sign_in('fabio');
select pg_temp.register('Fabio Nuevo', 'guara', null, '[{"skill_id": "pintura", "level": "advanced"}]', '{6-morning,6-afternoon,7-morning,7-afternoon}');
select pg_temp.register('Fabio Nuevo', 'guara', null, '[{"skill_id": "pintura", "level": "intermediate"}]', '{6-morning,6-afternoon,7-morning,7-afternoon}');
select pg_temp.sign_in('rita');
select results_eq(
  $$ select kind::text, count, (select notified_count from public.jobs where id = job_id) from public.notifications where job_id = pg_temp.id('pintar') $$,
  $$ values ('workers_found', 2, 4) $$,
  'el contratante recibe un solo aviso con los dos nuevos, aunque uno guarde dos veces'
);
update public.notifications set read_at = now();
select pg_temp.sign_in('gil');
select pg_temp.register('Gil Nuevo', 'guara', null, '[{"skill_id": "pintura", "level": "advanced"}]', '{6-morning,6-afternoon,7-morning,7-afternoon}');
select pg_temp.sign_in('rita');
select results_eq(
  $$ select count, read_at is null from public.notifications where job_id = pg_temp.id('pintar') $$,
  $$ values (1, true) $$,
  'si ya había leído el aviso, la cuenta empieza de nuevo'
);

-- Rita cierra el empleo. Ana esperaba respuesta.
select pg_temp.sign_in('ana');
select public.decide(pg_temp.id('pintar'), 'interested');
select pg_temp.sign_in('saul');
select public.close_job(pg_temp.id('pintar'));
select pg_temp.sign_in('rita');
select is((select closed_at from public.jobs where id = pg_temp.id('pintar')), null, 'nadie cierra el empleo de otro');
select public.close_job(pg_temp.id('pintar'));
select isnt((select closed_at from public.jobs where id = pg_temp.id('pintar')), null, 'el contratante cierra su empleo');
select is_empty(
  $$ select worker_id from public.applicants union select id from public.profiles where id <> pg_temp.id('rita') $$,
  'al cerrar deja de ver los perfiles'
);
reset role;
select results_eq(
  $$ select user_id, kind::text from public.notifications where job_id = pg_temp.id('pintar') $$,
  $$ values (pg_temp.id('ana'), 'job_closed') $$,
  'solo se avisa a quien esperaba respuesta, y los avisos viejos se borran'
);
select pg_temp.sign_in('ana');
select results_eq(
  $$ select open, status::text from public.offers where id = pg_temp.id('pintar') $$,
  $$ values (false, 'interested') $$,
  'quien tenía interés lo sigue viendo, como cerrado'
);
select pg_temp.sign_in('bia');
select is_empty($$ select id from public.offers where id = pg_temp.id('pintar') $$, 'los demás ya no lo ven');

-- Los avisos en vivo.
select set_config('realtime.topic', 'user:' || pg_temp.id('bia'), true);
select isnt_empty('select 1 from realtime.messages', 'cada persona escucha su canal');
select set_config('realtime.topic', 'user:' || pg_temp.id('ana'), true);
select is_empty('select 1 from realtime.messages', 'y no el de otra');

select * from finish();
rollback;
