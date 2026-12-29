begin;
select plan(44);

\ir ../ayudas.psql

-- Estrellas, calificaciones, trabajos terminados y acuerdos cancelados.
create function pg_temp.reputation(name text) returns text language sql stable as $$
  select reputation::text from public.reputations where user_id = pg_temp.id(name);
$$;

create function pg_temp.rate(job text, stars int, comment text default '', id text default null) returns void language sql as $$
  select public.rate(coalesce(pg_temp.id(id), gen_random_uuid()), pg_temp.deal(job), stars, comment);
$$;

grant execute on all functions in schema pg_temp to authenticated;

insert into auth.users (id, email)
select pg_temp.id(name), name || '@example.com' from unnest('{ana,bia,caio,rita,saul}'::text[]) as name;
select pg_temp.sign_in('saul');
select public.save_employer_profile('Saul Reis', '1985-01-10', 'company', 'gama', '', 'Obras Reis');
select pg_temp.sign_in('rita');
select public.save_employer_profile('Rita Prado', '1985-01-10', 'person', 'guara');
select pg_temp.arrive('ana', 'Ana Souza');
select pg_temp.arrive('bia', 'Bia Lima');

-- Cuándo termina un trabajo.
select pg_temp.agree('pintar', 'rita', 'ana');
select is(
  (select finishes_at from public.deals where job_id = pg_temp.id('pintar')),
  (pg_temp.saturday() + 1 + time '17:00') at time zone 'America/Sao_Paulo',
  'el trabajo termina con el último día acordado'
);
reset role;
update public.proposals set ends_at = '02:00' where id = (select proposal_id from public.negotiations where id = pg_temp.deal('pintar'));
select is(
  (select finishes_at from public.proposals where id = (select proposal_id from public.negotiations where id = pg_temp.deal('pintar'))),
  (pg_temp.saturday() + 2 + time '02:00') at time zone 'America/Sao_Paulo',
  'y si es de noche, a la mañana siguiente'
);

-- Antes de tiempo.
select pg_temp.sign_in('ana');
select throws_ok($$ select pg_temp.rate('pintar', 5) $$, 'P0002', null, 'no se califica un trabajo que no terminó');
select throws_ok(
  $$ select public.finish_job(pg_temp.deal('pintar')) $$, '22023', null, 'ni se da por terminado uno que no empezó'
);
select is(pg_temp.reputation('ana'), '(,0,0,0)', 'al principio nadie tiene reputación');

-- El profesional cancela.
select pg_temp.sign_in('bia');
select throws_ok(
  $$ select public.cancel_deal(pg_temp.deal('pintar')) $$, 'P0002', null, 'nadie cancela el acuerdo de otras personas'
);
reset role;
insert into public.matches (job_id, worker_id, employer_id, status) values (pg_temp.id('pintar'), pg_temp.id('bia'), pg_temp.id('rita'), 'interested')
on conflict (job_id, worker_id) do update set status = 'interested';
insert into public.notifications (user_id, kind, job_id) values (pg_temp.id('bia'), 'job_closed', pg_temp.id('pintar'));
select pg_temp.arrive('caio', 'Caio Dias');
select pg_temp.sign_in('ana');
select lives_ok($$ select public.cancel_deal(pg_temp.deal('pintar')) $$, 'el profesional cancela antes de empezar');
select results_eq(
  $$ select status::text, cancelled_by, rate_until from public.deals where job_id = pg_temp.id('pintar') $$,
  $$ values ('ended', pg_temp.id('ana'), null::timestamptz) $$,
  'el acuerdo termina, queda anotado quién canceló, y esa persona no califica'
);
select is(pg_temp.reputation('ana'), '(,0,0,1)', 'su perfil lo muestra');
select is_empty(
  $$ select phone from public.contacts where user_id = pg_temp.id('rita') $$, 'y deja de ver el teléfono de la otra'
);
select results_eq(
  $$ select closed_at is null, notified_count from public.jobs where id = pg_temp.id('pintar') $$,
  $$ values (true, 3) $$,
  'el empleo vuelve a estar abierto, también para quien llegó mientras estaba cerrado'
);
select results_eq(
  $$ select * from pg_temp.told('pintar') $$,
  $$ values ('Caio', 'new_job'), ('Rita', 'cancelled') $$,
  'se enteran quien contrata y quien todavía no había respondido; a quien ya esperaba no le queda un aviso falso'
);
select throws_ok(
  $$ select public.decide(pg_temp.id('pintar'), 'interested') $$, 'P0002', null, 'quien canceló no vuelve a ese empleo'
);
select is((select open from public.offers where id = pg_temp.id('pintar')), false, 'ni lo ve entre los abiertos');
select pg_temp.sign_in('rita');
select lives_ok(
  $$ select public.choose_worker(pg_temp.id('pintar'), pg_temp.id('bia')) $$, 'el contratante elige a otra persona'
);
select results_eq(
  $$ select rate_until > now() from public.deals where id = pg_temp.deal('pintar') $$, $$ values (true) $$,
  'y puede calificar a quien canceló'
);
select lives_ok($$ select pg_temp.rate('pintar', 2, ' Cancelou na véspera. ') $$, 'aunque no hubo trabajo');
select pg_temp.sign_in('ana');
select results_eq(
  $$ select stars::int, comment, published_at <= now() from public.ratings $$, $$ values (2, 'Cancelou na véspera.', true) $$,
  'esa calificación se publica en el momento'
);
select is(pg_temp.reputation('ana'), '(2.0,1,0,1)', 'y cuenta en la reputación');

-- El contratante cancela.
select pg_temp.agree('rebocar', 'rita', 'ana');
select pg_temp.sign_in('rita');
select public.cancel_deal(pg_temp.deal('rebocar'));
select results_eq(
  $$ select closed_at is not null from public.jobs where id = pg_temp.id('rebocar') $$, $$ values (true) $$,
  'si cancela el contratante, el empleo queda cerrado'
);
select results_eq(
  $$ select * from pg_temp.told('rebocar') $$, $$ values ('Ana', 'cancelled') $$, 'y se entera el profesional'
);
select throws_ok(
  $$ select public.cancel_deal(pg_temp.deal('rebocar')) $$, 'P0002', null, 'no se cancela dos veces'
);

-- Empieza el trabajo.
select pg_temp.agree('lixar', 'rita', 'ana');
select pg_temp.move('lixar', -1, 3);
select throws_ok(
  $$ select public.cancel_deal(pg_temp.deal('lixar')) $$, '22023', null, 'cuando ya empezó no se puede cancelar'
);
select lives_ok(
  $$ select public.finish_job(pg_temp.deal('lixar')) from generate_series(1, 2) $$,
  'pero sí darlo por terminado; reintentar no falla'
);
reset role;
select private.finish_deals();
select results_eq(
  $$ select who from pg_temp.told('lixar') where kind = 'finished' $$, $$ values ('Rita') $$,
  'se entera solo la otra persona'
);

-- Termina solo.
select pg_temp.agree('emassar', 'rita', 'ana');
select pg_temp.move('emassar', -3, -1);
reset role;
select private.finish_deals() from generate_series(1, 2);
select results_eq(
  $$ select who from pg_temp.told('emassar') where kind = 'finished' $$, $$ values ('Ana'), ('Rita') $$,
  'cuando llega la hora de fin se avisa una vez a cada persona'
);
select results_eq(
  $$ select schedule, command from cron.job where jobname = 'terminar-acuerdos' $$,
  $$ values ('* * * * *', 'select private.finish_deals()') $$,
  'la base lo revisa cada minuto'
);

-- Calificar.
select pg_temp.sign_in('ana');
select throws_ok($$ select pg_temp.rate('emassar', 6) $$, '23514', null, 'son de 1 a 5 estrellas');
select throws_ok($$ select pg_temp.rate('emassar', 5, repeat('a', 501)) $$, '23514', null, 'con un comentario corto');
select lives_ok(
  $$ select pg_temp.rate('emassar', 5, 'Pagou na hora.', 'de Ana') from generate_series(1, 2) $$,
  'el profesional califica; reintentar no falla'
);
select throws_ok($$ select pg_temp.rate('emassar', 1) $$, 'P0002', null, 'una sola vez');
select results_eq(
  $$ select published_at from public.ratings where id = pg_temp.id('de Ana') $$,
  $$ select finishes_at + interval '14 days' from public.deals where job_id = pg_temp.id('emassar') $$,
  've la suya, que se publica dentro de 14 días'
);
select pg_temp.sign_in('rita');
select is_empty(
  $$ select id from public.ratings where subject_id = pg_temp.id('rita') $$, 'la otra persona todavía no la lee'
);
select is(pg_temp.reputation('rita'), '(,0,2,1)', 'ni cuenta en su reputación');
select ok(
  exists (select 1 from pg_temp.told('emassar') where who = 'Rita' and kind = 'rated'), 'pero sabe que la calificaron'
);
select pg_temp.rate('emassar', 4);
select results_eq(
  $$ select stars::int, comment from public.ratings where subject_id = pg_temp.id('rita') $$,
  $$ values (5, 'Pagou na hora.') $$,
  'cuando las dos calificaron, se publican'
);
select pg_temp.sign_in('ana');
select is(pg_temp.reputation('ana'), '(3.0,2,2,1)', 'la reputación promedia todas las publicadas');

-- Quién las lee.
select pg_temp.sign_in('saul');
select is_empty('select id from public.ratings', 'quien no puede ver un perfil no lee sus calificaciones');
select is(pg_temp.reputation('ana'), null, 'ni su reputación');
select pg_temp.publish(pg_temp.id('fachada'));
select pg_temp.sign_in('ana');
select public.decide(pg_temp.id('fachada'), 'interested');
select pg_temp.sign_in('saul');
select results_eq(
  $$ select (reputation).stars, (select count(*)::int from public.ratings) from public.applicants where job_id = pg_temp.id('fachada') $$,
  $$ values (3.0, 2) $$,
  'quien recibe su interés, sí'
);
select throws_ok('select author_id from public.ratings', '42501', null, 'pero no puede averiguar quién las escribió');
select pg_temp.sign_in('rita');
select pg_temp.publish(pg_temp.id('muro'));
select pg_temp.sign_in('caio');
select results_eq(
  $$ select (reputation).stars, (select count(*)::int from public.ratings) from public.offers where id = pg_temp.id('muro') $$,
  $$ values (5.0, 1) $$,
  'y los profesionales ven la de quien publica un empleo'
);

-- Se acaba el tiempo.
select pg_temp.move('lixar', -20, -15);
reset role;
select private.finish_deals();
select pg_temp.sign_in('ana');
select throws_ok($$ select pg_temp.rate('lixar', 5) $$, 'P0002', null, 'después de 14 días ya no se califica');
select results_eq(
  $$ select status::text from public.deals where id = pg_temp.deal('lixar') $$, $$ values ('ended') $$,
  'y se cierran la conversación y los datos de contacto'
);

select * from finish();
rollback;
