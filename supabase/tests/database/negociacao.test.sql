begin;
select plan(61);

\ir ../ayudas.psql

-- La negociación con cada profesional, aunque quien pregunta no pueda verla.
create function pg_temp.chat(worker text, job text default 'pintar') returns uuid language sql stable security definer as $$
  select id from public.negotiations where worker_id = pg_temp.id(worker) and job_id = pg_temp.id(job);
$$;

-- Los avisos de un empleo desde que se elige a alguien.
create function pg_temp.notices(job text) returns table (who text, kind text, count int, unread boolean)
language sql stable security definer as $$
  select split_part(full_name, ' ', 1), notice.kind::text, notice.count, read_at is null
  from public.notifications as notice join public.profiles on profiles.id = user_id
  where job_id = pg_temp.id(job) and notice.kind not in ('new_job', 'workers_found', 'interest') order by 1, 2;
$$;

-- Lo que alguien ve de otra persona y del lugar de trabajo.
create function pg_temp.contact(name text, out full_name text, out phone text, out address text) language sql stable as $$
  select
    (select full_name from public.profiles where id = pg_temp.id(name)),
    (select phone from public.contacts where user_id = pg_temp.id(name)),
    (select address from public.job_addresses where job_id = pg_temp.id('pintar'));
$$;

-- Dos días de trabajo dentro de diez días. Cada prueba cambia lo que le interesa.
create function pg_temp.propose(
  name text,
  worker text,
  job text default 'pintar',
  starts_on date default pg_temp.today() + 10,
  ends_on date default pg_temp.today() + 11,
  weekdays smallint[] default '{1,2,3,4,5,6,7}',
  phone text default '61999998888',
  address text default null
) returns void language sql as $$
  select public.propose(
    pg_temp.id(name), pg_temp.chat(worker, job), starts_on, ends_on, weekdays, '08:00', '17:00', 'day', 20000, phone, address
  );
$$;

create function pg_temp.accepts_phone(phone text) returns boolean language plpgsql as $$
begin
  insert into public.contacts (user_id, phone) values (auth.uid(), phone)
  on conflict (user_id) do update set phone = excluded.phone;
  return true;
exception when check_violation then
  return false;
end;
$$;

-- Alguien que sabe pintar y tiene toda la semana libre.
create function pg_temp.arrive(name text, full_name text) returns void language sql as $$
  select pg_temp.sign_in(name);
  select pg_temp.register(
    full_name, 'guara', null, '[{"skill_id": "pintura", "level": "advanced"}]',
    (select array_agg(day || '-' || shift) from generate_series(1, 7) as day, unnest('{morning,afternoon,night}'::text[]) as shift)
  );
$$;

grant execute on all functions in schema pg_temp to authenticated;

-- Rita publica tres empleos. A Ana le interesan todos y a Bia, dos. Caio también combina, pero todavía no decidió nada.
delete from auth.users;
insert into auth.users (id, email)
select pg_temp.id(name), name || '@example.com' from unnest('{ana,bia,caio,rita,saul}'::text[]) as name;

select pg_temp.sign_in('saul');
select public.save_employer_profile('Saul Reis', '1985-01-10', 'company', 'gama', '', 'Obras Reis');
select pg_temp.sign_in('rita');
select public.save_employer_profile('Rita Prado', '1985-01-10', 'person', 'guara');
select pg_temp.publish(
  pg_temp.id(name), starts_on => pg_temp.today() + days, ends_on => pg_temp.today() + days + 1, weekdays => '{1,2,3,4,5,6,7}'
) from (values ('pintar', 10), ('rebocar', 10), ('amanhã', 1)) as job (name, days);

select pg_temp.arrive('caio', 'Caio Dias');
select pg_temp.arrive('ana', 'Ana Souza');
select public.decide(id, 'interested') from public.jobs;
select pg_temp.arrive('bia', 'Bia Lima');
select public.decide(id, 'interested') from public.jobs where id <> pg_temp.id('amanhã');

-- Elegir.
select pg_temp.sign_in('saul');
select throws_ok(
  $$ select public.choose_worker(pg_temp.id('pintar'), pg_temp.id('ana')) $$, 'P0002', null, 'nadie elige en el empleo de otro'
);
select pg_temp.sign_in('ana');
select throws_ok(
  $$ select public.choose_worker(pg_temp.id('pintar'), pg_temp.id('ana')) $$, 'P0002', null, 'ni se elige a sí mismo'
);
select pg_temp.sign_in('rita');
select throws_ok(
  $$ select public.choose_worker(pg_temp.id('pintar'), pg_temp.id('caio')) $$, 'P0002', null, 'ni a quien no marcó interés'
);
select lives_ok(
  $$ select public.choose_worker(pg_temp.id('pintar'), pg_temp.id('ana')) $$, 'el contratante elige a una persona interesada'
);
select is(
  public.choose_worker(pg_temp.id('pintar'), pg_temp.id('ana')), pg_temp.chat('ana'),
  'si repite la elección, vuelve a la misma negociación'
);
select throws_ok(
  $$ select public.choose_worker(pg_temp.id('pintar'), pg_temp.id('bia')) $$, 'P0002', 'Ya hay una negociación abierta',
  'no puede negociar un empleo con dos personas a la vez'
);
select results_eq(
  $$ select * from pg_temp.notices('pintar') $$,
  $$ values ('Ana', 'chosen', 1, true), ('Rita', 'chosen', 1, false) $$,
  'las dos reciben el aviso; quien eligió ya lo tiene leído'
);
select results_eq(
  'select status::text, other_name, respond_by, proposal_id, proposed_by from public.deals',
  $$ values ('open', 'Ana Souza', now() + interval '24 hours', null::uuid, null::uuid) $$,
  'la persona elegida tiene 24 horas para responder'
);
select public.choose_worker(pg_temp.id('amanhã'), pg_temp.id('ana'));
select results_eq(
  $$ select respond_by from public.deals where job_id = pg_temp.id('amanhã') $$,
  $$ select now() + (begins_at - now()) / 2 from public.jobs where id = pg_temp.id('amanhã') $$,
  'o la mitad del tiempo que falta, si el empleo empieza pronto'
);
select pg_temp.sign_in('ana');
select results_eq(
  'select distinct other_name from public.deals', $$ values ('Rita') $$,
  'el profesional ve solo el primer nombre de quien contrata'
);
select pg_temp.sign_in('bia');
select is_empty(
  'select id from public.deals union select id from public.messages', 'a quien no eligieron no se le muestra nada'
);

-- Conversar.
select pg_temp.sign_in('rita');
select lives_ok(
  $$ select public.send_message(pg_temp.id('oi'), pg_temp.chat('ana'), E' Oi, Ana!\n ') from generate_series(1, 2) $$,
  'el contratante escribe; reintentar no falla'
);
select public.send_message(pg_temp.id('pode?'), pg_temp.chat('ana'), 'Pode começar às 8h?');
select pg_temp.sign_in('ana');
select results_eq(
  $$ select kind::text, body from public.messages where negotiation_id = pg_temp.chat('ana') order by created_at $$,
  $$ values ('chosen', ''), ('message', 'Oi, Ana!'), ('message', 'Pode começar às 8h?') $$,
  'el profesional lee toda la conversación, sin repetidos'
);
select results_eq(
  $$ select kind, count from pg_temp.notices('pintar') where who = 'Ana' $$,
  $$ values ('chosen', 1), ('message', 2) $$,
  'y recibe un solo aviso con los mensajes sin leer'
);
select throws_ok(
  $$ select public.send_message(gen_random_uuid(), pg_temp.chat('ana'), E' \n ') $$, '23514', null, 'no se manda un mensaje vacío'
);
select throws_ok(
  $$ select public.send_message(gen_random_uuid(), pg_temp.chat('ana'), repeat('a', 1001)) $$, '23514', null, 'ni uno interminable'
);

-- El plazo.
select pg_temp.sign_in('rita');
select throws_ok(
  $$ select public.end_negotiation(pg_temp.chat('ana')) $$, '22023', null,
  'el contratante no la termina mientras el profesional está a tiempo de responder'
);
reset role;
update public.negotiations set respond_by = now() - interval '1 second' where id = pg_temp.chat('ana', 'amanhã');
select pg_temp.sign_in('rita');
select lives_ok($$ select public.end_negotiation(pg_temp.chat('ana', 'amanhã')) $$, 'si vence el plazo, sí');
select results_eq(
  $$ select * from pg_temp.notices('amanhã') $$, $$ values ('Ana', 'ended', 1, true) $$,
  'el profesional se entera, y los avisos anteriores de esa negociación desaparecen'
);
select results_eq(
  $$ select worker_id from public.applicants where job_id = pg_temp.id('amanhã') $$, $$ values (pg_temp.id('ana')) $$,
  'pero sigue entre los interesados'
);
select is(
  public.choose_worker(pg_temp.id('amanhã'), pg_temp.id('ana')), pg_temp.chat('ana', 'amanhã'),
  'si lo vuelve a elegir, siguen en la misma conversación'
);
select results_eq(
  $$ select status::text, respond_by > now() from public.deals where job_id = pg_temp.id('amanhã') $$,
  $$ values ('open', true) $$,
  'con un plazo nuevo'
);
select pg_temp.sign_in('ana');
select public.send_message(gen_random_uuid(), pg_temp.chat('ana'), 'Posso, sim.');
select is(
  (select respond_by from public.deals where id = pg_temp.chat('ana')), null, 'cuando el profesional responde, el plazo se termina'
);

-- Nadie se salta las funciones.
select throws_ok(
  $$ insert into public.messages (id, negotiation_id, sender_id, kind) values (gen_random_uuid(), pg_temp.chat('ana'), pg_temp.id('rita'), 'agreed') $$,
  '42501', null, 'no se inventan mensajes de la otra persona'
);
select throws_ok(
  $$ update public.negotiations set status = 'agreed' $$, '42501', null, 'ni se cierra un acuerdo por fuera de la función'
);
select throws_ok(
  $$ insert into public.contacts (user_id, phone) values (pg_temp.id('rita'), '61999998888') $$, '42501', null,
  'ni se cambia el teléfono de otra persona'
);
select pg_temp.sign_in('saul');
select throws_ok(
  $$ select public.send_message(gen_random_uuid(), pg_temp.chat('ana'), 'Oi') $$, 'P0002', null, 'ni se escribe en una negociación ajena'
);
select is_empty('select id from public.deals union select id from public.messages', 'ni se lee');

-- El teléfono.
select results_eq(
  $$ select phone from unnest(array[
       '61999998888', '61799998888', '6133334444', '6166664444', '6199999888', '61599998888', '01999998888', '6133334',
       '5561999998888', '(61) 99999-8888', ''
     ]) as phone where pg_temp.accepts_phone(phone) $$,
  $$ values ('61999998888'), ('61799998888'), ('6133334444'), ('6166664444') $$,
  'solo se guardan un celular o un fijo de Brasil, con DDD'
);

-- Proponer.
select pg_temp.sign_in('ana');
select throws_ok(
  $$ select pg_temp.propose('sin teléfono', 'ana', phone => null) $$, '23502', null, 'para proponer hay que dejar el teléfono'
);
select lives_ok(
  $$ select pg_temp.propose('de Ana', 'ana', starts_on => pg_temp.today() + 10, ends_on => pg_temp.today() + 20,
       weekdays => array[extract(isodow from pg_temp.today() + 12)::smallint], address => 'Rua que Ana inventa, 1') $$,
  'el profesional propone condiciones'
);
select results_eq(
  $$ select proposed_by, starts_on, ends_on from public.deals join public.proposals on proposals.id = proposal_id
     where deals.id = pg_temp.chat('ana') $$,
  $$ values (pg_temp.id('ana'), pg_temp.today() + 12, pg_temp.today() + 19) $$,
  'pasan a ser las vigentes, con las fechas ajustadas a los días de trabajo'
);
select throws_ok(
  $$ select public.accept_proposal(pg_temp.id('de Ana'), '61999998888') $$, 'P0002', null, 'nadie acepta su propia propuesta'
);
select throws_ok(
  $$ select pg_temp.propose('ya empezó', 'ana', starts_on => pg_temp.today() - 1) $$, '22023', null, 'ni propone empezar en el pasado'
);
select pg_temp.sign_in('rita');
select results_eq(
  $$ select * from pg_temp.contact('ana') $$, $$ values ('Ana Souza', null, null) $$,
  'antes del acuerdo, el contratante no ve el teléfono'
);
select throws_ok(
  $$ select pg_temp.propose('sin dirección', 'ana') $$, '23502', null, 'el contratante también tiene que dejar la dirección'
);
select lives_ok(
  $$ select pg_temp.propose('de Rita', 'ana', phone => '6133334444', address => ' QE 40, casa 3 ') $$, 'y puede contraproponer'
);
select throws_ok(
  $$ select public.accept_proposal(pg_temp.id('de Ana'), '6133334444', 'QE 40, casa 3') $$, 'P0002', null,
  'una propuesta reemplazada ya no se puede aceptar'
);
select pg_temp.sign_in('ana');
select pg_temp.propose('de Ana', 'ana');
select is(
  (select proposal_id from public.deals where id = pg_temp.chat('ana')), pg_temp.id('de Rita'),
  'reintentar una propuesta vieja no la vuelve a poner como vigente'
);
select results_eq(
  $$ select * from pg_temp.contact('rita') $$, $$ values (null::text, null::text, null::text) $$,
  'antes del acuerdo, el profesional no ve el apellido, el teléfono ni la dirección'
);

-- Cerrar el acuerdo.
reset role;
update public.proposals set starts_on = pg_temp.today() - 1 where id = pg_temp.id('de Rita');
select pg_temp.sign_in('ana');
select throws_ok(
  $$ select public.accept_proposal(pg_temp.id('de Rita'), '61999998888') $$, 'P0002', null, 'no se acepta un empleo que ya empezó'
);
reset role;
update public.proposals set starts_on = pg_temp.today() + 10 where id = pg_temp.id('de Rita');
select pg_temp.sign_in('saul');
select throws_ok(
  $$ select public.accept_proposal(pg_temp.id('de Rita'), '61999998888') $$, 'P0002', null, 'ni una propuesta ajena'
);
select pg_temp.sign_in('ana');
select lives_ok(
  $$ select public.accept_proposal(pg_temp.id('de Rita'), '61988887777') from generate_series(1, 2) $$,
  'aceptar la propuesta vigente cierra el acuerdo; reintentar no falla'
);
select results_eq(
  $$ select status::text, proposal_id, (select closed_at is not null from public.jobs where id = job_id) from public.deals where id = pg_temp.chat('ana') $$,
  $$ values ('agreed', pg_temp.id('de Rita'), true) $$,
  'quedan las condiciones aceptadas y el empleo deja de estar abierto'
);
select results_eq(
  $$ select * from pg_temp.notices('pintar') $$,
  $$ values ('Ana', 'agreed', 1, false), ('Bia', 'job_closed', 1, true), ('Rita', 'agreed', 1, true) $$,
  'las dos reciben el aviso, y quien esperaba respuesta se entera de que terminó'
);
select results_eq(
  $$ select * from pg_temp.contact('rita') $$, $$ values ('Rita Prado', '6133334444', 'QE 40, casa 3') $$,
  'el profesional ve el nombre completo, el teléfono y la dirección'
);
select pg_temp.sign_in('rita');
select results_eq(
  $$ select * from pg_temp.contact('ana') $$, $$ values ('Ana Souza', '61988887777', 'QE 40, casa 3') $$,
  'y el contratante, el teléfono'
);
select isnt_empty(
  $$ select 1 from public.worker_profiles where user_id = pg_temp.id('ana') $$, 'que sigue viendo el perfil con el empleo cerrado'
);
select pg_temp.sign_in('bia');
select is_empty(
  $$ select phone from public.contacts union select address from public.job_addresses
     union select full_name from public.profiles where id <> pg_temp.id('bia') $$,
  'nadie más ve esos datos'
);

-- El acuerdo no cambia.
select pg_temp.sign_in('ana');
select throws_ok($$ select pg_temp.propose('tarde', 'ana') $$, 'P0002', null, 'después del acuerdo no hay más propuestas');
select throws_ok($$ select public.end_negotiation(pg_temp.chat('ana')) $$, 'P0002', null, 'ni se deshace');
select throws_ok($$ select public.decide(pg_temp.id('pintar'), 'pending') $$, 'P0002', null, 'tampoco retirando el interés');
select pg_temp.sign_in('rita');
select throws_ok(
  $$ select public.choose_worker(pg_temp.id('pintar'), pg_temp.id('bia')) $$, 'P0002', null, 'ni se elige a otra persona'
);
select lives_ok(
  $$ select public.send_message(gen_random_uuid(), pg_temp.chat('ana'), 'Até lá!') $$, 'pero pueden seguir conversando'
);

-- Terminar sin acuerdo.
select public.choose_worker(pg_temp.id('rebocar'), pg_temp.id('bia'));
select pg_temp.sign_in('bia');
select pg_temp.propose('de Bia', 'bia', 'rebocar');
select public.end_negotiation(pg_temp.chat('bia', 'rebocar'));
select throws_ok(
  $$ select public.send_message(gen_random_uuid(), pg_temp.chat('bia', 'rebocar'), 'Oi') $$, 'P0002', null,
  'el profesional la termina cuando quiere, y ahí se corta la conversación'
);
select pg_temp.sign_in('rita');
select results_eq(
  $$ select status::text, other_name, (select count(*)::int from public.profiles where id = worker_id) from public.deals
     where id = pg_temp.chat('bia', 'rebocar') $$,
  $$ values ('ended', 'Bia Lima', 0) $$,
  'el contratante recuerda con quién habló, pero ya no ve el perfil'
);
select throws_ok(
  $$ select public.choose_worker(pg_temp.id('rebocar'), pg_temp.id('bia')) $$, 'P0002', null, 'ni la puede volver a elegir'
);
select public.choose_worker(pg_temp.id('rebocar'), pg_temp.id('ana'));
select public.close_job(pg_temp.id('rebocar'));
select results_eq(
  $$ select (select status::text from public.deals where id = pg_temp.chat('ana', 'rebocar')), who, kind from pg_temp.notices('rebocar') $$,
  $$ values ('ended', 'Ana', 'job_closed') $$,
  'puede elegir a otra; si cierra el empleo, la negociación termina con un solo aviso'
);
select pg_temp.sign_in('ana');
select public.decide(pg_temp.id('amanhã'), 'pending');
select is(
  (select status::text from public.deals where id = pg_temp.chat('ana', 'amanhã')), 'ended', 'retirar el interés también la termina'
);

-- Borrar una cuenta se lleva sus negociaciones.
reset role;
select lives_ok($$ delete from auth.users where id = pg_temp.id('ana') $$, 'se puede borrar la cuenta de quien negoció');
select lives_ok($$ delete from auth.users where id = pg_temp.id('rita') $$, 'también la de quien contrató');

select * from finish();
rollback;
