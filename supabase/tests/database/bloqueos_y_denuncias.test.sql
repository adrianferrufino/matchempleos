begin;
select plan(56);

\ir ../ayudas.psql

-- Los bloqueos y las denuncias solo se leen administrando la base.
create function pg_temp.reports() returns table (who text, subject text, target text, reason text, details text, evidence jsonb)
language sql stable security definer as $$
  select reporter.full_name, subject.full_name, target::text, reason::text, details, reports.evidence
  from private.reports
  join public.profiles as reporter on reporter.id = reporter_id
  join public.profiles as subject on subject.id = subject_id
  order by reports.created_at, target;
$$;

create function pg_temp.about(about text) returns void language sql as $$
  update public.worker_profiles set about = $1 where user_id = auth.uid();
$$;

grant execute on all functions in schema pg_temp to authenticated;

insert into auth.users (id, email)
select pg_temp.id(name), name || '@example.com' from unnest('{ana,bia,rita,saul}'::text[]) as name;
select pg_temp.sign_in('saul');
select public.save_employer_profile('Saul Reis', '1985-01-10', 'company', 'gama', '', 'Obras Reis');
select pg_temp.sign_in('rita');
select public.save_employer_profile('Rita Prado', '1985-01-10', 'person', 'guara');
select pg_temp.arrive('ana', 'Ana Souza');
select pg_temp.arrive('bia', 'Bia Lima');

-- Rita tiene de todo con Ana: un interés, una negociación, un acuerdo por empezar, uno en curso y uno terminado.
select pg_temp.agree('terminado', 'rita', 'ana');
select pg_temp.move('terminado', -3, -1);
select pg_temp.agree('en curso', 'rita', 'ana');
select pg_temp.move('en curso', -1, 1);
select pg_temp.agree('por empezar', 'rita', 'ana');
select pg_temp.choose('en negociación', 'rita', 'ana');
select pg_temp.publish(pg_temp.id('abierto'));
select pg_temp.publish(pg_temp.id('sin respuesta'));
select pg_temp.agree('de Saul', 'saul', 'ana');
select public.decide(pg_temp.id('abierto'), 'interested');
select pg_temp.sign_in('bia');
select public.decide(pg_temp.id('abierto'), 'interested');

-- Ana bloquea a Rita.
select pg_temp.sign_in('ana');
select throws_ok($$ select public.block(pg_temp.id('ana')) $$, '23514', null, 'nadie se bloquea a sí mismo');
select throws_ok($$ select public.block(gen_random_uuid()) $$, '23503', null, 'ni a alguien que no existe');
select lives_ok($$ select public.block(pg_temp.id('rita')) from generate_series(1, 2) $$, 'Ana bloquea a Rita; reintentar no falla');
select results_eq(
  'select * from public.blocked_people()', $$ values (pg_temp.id('rita'), 'Rita') $$,
  'la ve en su lista de bloqueados, solo con el primer nombre'
);
select results_eq(
  $$ select job.name, status::text, cancelled_by from public.deals
     join unnest('{terminado,en curso,por empezar,en negociación,de Saul}'::text[]) with ordinality as job (name, position)
       on job_id = pg_temp.id(job.name)
     order by position $$,
  $$ values ('terminado', 'ended', null), ('en curso', 'ended', null), ('por empezar', 'ended', pg_temp.id('ana')),
       ('en negociación', 'ended', null), ('de Saul', 'agreed', null) $$,
  'termina todo lo que tenían; el acuerdo que no empezó cuenta como cancelado, y lo demás sigue igual'
);
select ok(
  (select finishes_at <= now() from public.deals where job_id = pg_temp.id('en curso')), 'el trabajo en curso se da por terminado'
);
select results_eq(
  $$ select distinct phone from public.contacts where user_id <> auth.uid() $$, $$ values ('6133334444') $$,
  'Ana sigue viendo el teléfono de Saul'
);
select is_empty($$ select 1 from public.contacts where user_id = pg_temp.id('rita') $$, 'pero no el de Rita');
select is_empty(
  $$ select id from public.offers where open and employer_id = pg_temp.id('rita') $$, 'tampoco ve sus empleos abiertos'
);
select is_empty(
  $$ select 1 from pg_temp.told('sin respuesta') where who = 'Ana' $$, 'ni le quedan avisos de ellos'
);
select throws_ok(
  $$ select public.decide(pg_temp.id('abierto'), 'interested') $$, 'P0002', null, 'ni puede marcar interés'
);
select lives_ok($$ select public.rate(gen_random_uuid(), pg_temp.deal('terminado'), 1) $$, 'pero todavía la puede calificar');

select pg_temp.sign_in('rita');
select is_empty('select * from public.blocked_people()', 'Rita no se entera de que la bloquearon');
select results_eq(
  $$ select worker_id from public.applicants $$, $$ values (pg_temp.id('bia')) $$, 'deja de ver a Ana entre los interesados'
);
select is_empty(
  $$ select 1 from public.worker_profiles where user_id = pg_temp.id('ana')
     union all select 1 from public.contacts where user_id = pg_temp.id('ana') $$,
  'y ya no ve su perfil ni su teléfono'
);
select results_eq(
  $$ select kind from pg_temp.told('en curso') where who = 'Rita' $$, $$ values ('agreed'), ('finished') $$,
  'recibe el aviso de que terminó el trabajo'
);
select results_eq(
  $$ select kind from pg_temp.told('por empezar') where who = 'Rita' $$, $$ values ('cancelled') $$, 'de que se canceló el otro'
);
select results_eq(
  $$ select kind from pg_temp.told('en negociación') where who = 'Rita' $$, $$ values ('ended') $$,
  'y de que terminó la negociación'
);
select throws_ok(
  $$ select public.send_message(gen_random_uuid(), pg_temp.deal('terminado'), 'Oi') $$, 'P0002', null, 'no le puede escribir'
);
select throws_ok(
  $$ select public.choose_worker(pg_temp.id('abierto'), pg_temp.id('ana')) $$, 'P0002', null, 'ni elegirla'
);
select pg_temp.publish(pg_temp.id('nuevo'));
select results_eq($$ select who from pg_temp.told('nuevo') $$, $$ values ('Bia') $$, 'un empleo nuevo de Rita no se le ofrece a Ana');
select pg_temp.sign_in('ana');
select pg_temp.arrive('ana', 'Ana Souza');
select results_eq(
  $$ select who from pg_temp.told('nuevo') $$, $$ values ('Bia') $$, 'tampoco cuando Ana vuelve a guardar su perfil'
);
select public.unblock(pg_temp.id('rita'));
select isnt_empty(
  $$ select id from public.offers where open and employer_id = pg_temp.id('rita') $$, 'si la desbloquea, vuelve a ver sus empleos'
);
select is_empty('select * from public.blocked_people()', 'y sale de la lista');

-- Rita bloquea a Bia.
select pg_temp.sign_in('rita');
select public.block(pg_temp.id('bia'));
select is_empty(
  $$ select 1 from public.applicants where worker_id = pg_temp.id('bia') $$, 'si bloquea quien contrata, el efecto es el mismo'
);
select pg_temp.sign_in('bia');
select is_empty($$ select id from public.offers where employer_id = pg_temp.id('rita') $$, 'en los dos sentidos');
select is_empty('select * from public.notifications', 'y sin avisos de esos empleos');

-- Denunciar.
select lives_ok(
  $$ select public.report(pg_temp.id('una'), 'job', pg_temp.id('de Saul 2'), 'scam', ' Pediu dinheiro. ')
     from (select pg_temp.sign_in('saul'), pg_temp.publish(pg_temp.id('de Saul 2')), pg_temp.sign_in('bia')) as published,
       generate_series(1, 2) $$,
  'un profesional denuncia un empleo; reintentar no falla'
);
select results_eq(
  $$ select who, subject, target, reason, details, evidence ->> 'details' from pg_temp.reports() $$,
  $$ values ('Bia Lima', 'Saul Reis', 'job', 'scam', 'Pediu dinheiro.', 'Dois quartos.') $$,
  'queda una sola denuncia, con una copia de lo publicado'
);
select lives_ok(
  $$ select public.report(pg_temp.id('una'), 'job', pg_temp.id('de Saul 2'), 'scam', 'Pediu dinheiro.')
     from (select public.block(pg_temp.id('saul'))) as blocked $$,
  'tampoco falla reintentar si además lo bloqueó y ya no ve ese empleo'
);
select public.unblock(pg_temp.id('saul'));
select throws_ok(
  $$ select public.report(gen_random_uuid(), 'job', pg_temp.id('abierto'), 'scam') $$, 'P0002', null, 'no se denuncia lo que no se ve'
);
select throws_ok(
  $$ select public.report(gen_random_uuid(), 'worker', pg_temp.id('bia'), 'fake') $$, 'P0002', null, 'ni a uno mismo'
);
select throws_ok(
  $$ select public.report(gen_random_uuid(), 'job', pg_temp.id('de Saul 2'), 'other') $$, '23514', null, '"otro motivo" hay que explicarlo'
);
select throws_ok('select * from private.reports', '42501', null, 'nadie lee las denuncias');
select pg_temp.sign_in('rita');
select lives_ok(
  $$ select public.report(gen_random_uuid(), 'negotiation', pg_temp.deal('terminado'), 'abuse') $$, 'se denuncia una conversación, aunque haya terminado'
);
select public.report(gen_random_uuid(), 'rating', id, 'abuse') from public.ratings;
select results_eq(
  $$ select target, jsonb_array_length(evidence) from pg_temp.reports() where target = 'negotiation' $$,
  $$ values ('negotiation', 3) $$,
  'con lo que se dijo en ella'
);
select is_empty(
  $$ select 1 from pg_temp.reports() where target = 'rating' $$, 'no se denuncia una calificación que todavía no se publicó'
);
select public.rate(gen_random_uuid(), pg_temp.deal('terminado'), 5);
select public.report(gen_random_uuid(), 'rating', id, 'abuse') from public.ratings where subject_id = auth.uid();
select results_eq(
  $$ select subject, evidence ->> 'stars' from pg_temp.reports() where target = 'rating' $$, $$ values ('Ana Souza', '1') $$,
  'cuando se publica, sí'
);
select pg_temp.sign_in('saul');
select public.report(gen_random_uuid(), 'worker', pg_temp.id('ana'), 'fake');
select results_eq(
  $$ select subject, evidence from pg_temp.reports() where target = 'worker' $$,
  $$ values ('Ana Souza', '{"about": "Sobre Ana Souza", "full_name": "Ana Souza"}'::jsonb) $$,
  'quien contrata denuncia un perfil que puede ver'
);

-- Palabras que no se permiten.
select pg_temp.sign_in('ana');
select throws_ok(
  $$ select pg_temp.about('Trabalho sério, sem PÚTAS!') $$, 'PT422', 'Hay una palabra que no se permite', 'una palabra prohibida se rechaza aunque lleve tilde, mayúsculas o plural'
);
select lives_ok(
  $$ select pg_temp.about('Eu pinto portas arrombadas, instalo vergas e uso macaco hidráulico em Maricá. Computador.') $$,
  'las palabras del oficio no'
);
select throws_ok(
  $$ select public.send_message(gen_random_uuid(), pg_temp.deal('de Saul'), 'Vai à merda') $$, 'PT422', null, 'tampoco se manda en un mensaje'
);
select throws_ok(
  $$ update public.profiles set full_name = 'Ana Caralho' where id = auth.uid() $$, 'PT422', null, 'ni se usa como nombre'
);

-- Límites.
select lives_ok(
  $$ select public.send_message(gen_random_uuid(), pg_temp.deal('de Saul'), 'Oi') from generate_series(1, 20) $$,
  'se puede escribir seguido'
);
select throws_ok(
  $$ select public.send_message(gen_random_uuid(), pg_temp.deal('de Saul'), 'Oi') from generate_series(1, 30) $$, 'PT429', null,
  'pero no más de 30 mensajes por minuto'
);
reset role;
insert into public.messages (id, negotiation_id, sender_id, kind, body)
select gen_random_uuid(), pg_temp.deal('de Saul'), pg_temp.id('ana'), 'agreed', '' from generate_series(1, 30);
select pg_temp.sign_in('ana');
select lives_ok($$ select public.cancel_deal(pg_temp.deal('de Saul')) $$, 'el límite no impide cancelar');
select throws_ok(
  $$ select public.report(gen_random_uuid(), 'job', pg_temp.id('de Saul 2'), 'fake') from generate_series(1, 21) $$, 'PT429', null,
  'nadie denuncia más de 20 veces por día'
);
select pg_temp.sign_in('saul');
select throws_ok(
  $$ select pg_temp.publish(gen_random_uuid()) from generate_series(1, 21) $$, 'PT429', null, 'ni publica más de 20 empleos'
);

-- Suspender a alguien.
select throws_ok($$ select private.suspend(pg_temp.id('ana')) $$, '42501', null, 'desde la app nadie suspende a nadie');
select lives_ok('select private.before_request()', 'una cuenta activa pasa la revisión de cada petición');
select pg_temp.publish(pg_temp.id('queda abierto'));
select pg_temp.sign_in('ana');
select public.decide(pg_temp.id('queda abierto'), 'interested');
reset role;
insert into auth.sessions (id, user_id) values (gen_random_uuid(), pg_temp.id('saul'));
select private.suspend(pg_temp.id('saul'));
select results_eq(
  $$ select (select count(*)::int from public.jobs where employer_id = users.id and closed_at is null),
       (select count(*)::int from public.negotiations where employer_id = users.id and status <> 'ended'),
       (select count(*)::int from auth.sessions where user_id = users.id), banned_until > now() + interval '10 years'
     from auth.users where id = pg_temp.id('saul') $$,
  $$ values (0, 0, 0, true) $$,
  'al suspender una cuenta se cierra todo lo suyo y no puede volver a entrar'
);
select results_eq(
  $$ select * from pg_temp.told('queda abierto') $$, $$ values ('Ana', 'job_closed') $$, 'quien esperaba respuesta se entera'
);
select pg_temp.sign_in('saul');
select throws_ok('select private.before_request()', 'PT401', null, 'una sesión que ya tenía abierta deja de servir en el momento');
reset role;
select private.suspend(pg_temp.id('ana'));
select is_empty(
  $$ select 1 from private.job_fits where worker_id = pg_temp.id('ana') $$, 'a un profesional suspendido no le llegan empleos'
);
update auth.users set banned_until = null where id = pg_temp.id('ana');
select isnt_empty(
  $$ select 1 from private.job_fits where worker_id = pg_temp.id('ana') $$, 'hasta que se le levanta la suspensión'
);

-- Cuánto se guardan las denuncias.
update private.reports set resolved_at = now() - interval '7 months' where id = (select id from private.reports order by id limit 1);
update private.reports set created_at = now() - interval '7 months' where resolved_at is null;
create temp table before as select count(*) as total from private.reports;
do $$ begin execute (select command from cron.job where jobname = 'borrar-denuncias'); end $$;
select is(
  (select count(*) from private.reports), (select total - 1 from before),
  'se borran seis meses después de resolverlas, y nunca antes'
);

select * from finish();
rollback;
