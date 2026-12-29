begin;
select plan(19);

\ir ../ayudas.psql

-- Todo lo que quedó guardado de alguien, en una sola línea de texto.
create function pg_temp.trace(name text) returns text language sql stable security definer as $$
  select concat_ws(' ',
    (select jsonb_agg(row) from public.profiles as row where id = pg_temp.id(name)),
    (select jsonb_agg(row) from public.personal_data as row where user_id = pg_temp.id(name)),
    (select jsonb_agg(row) from public.contacts as row where user_id = pg_temp.id(name)),
    (select jsonb_agg(row) from public.worker_profiles as row where user_id = pg_temp.id(name)),
    (select jsonb_agg(row) from public.worker_skills as row where user_id = pg_temp.id(name)),
    (select jsonb_agg(row) from public.worker_availability as row where user_id = pg_temp.id(name)),
    (select jsonb_agg(row) from public.employer_profiles as row where user_id = pg_temp.id(name)),
    (select jsonb_agg(row) from public.jobs as row where employer_id = pg_temp.id(name)),
    (select jsonb_agg(row) from public.job_addresses as row join public.jobs on jobs.id = job_id where employer_id = pg_temp.id(name)),
    (select jsonb_agg(row) from public.messages as row where sender_id = pg_temp.id(name)),
    (select jsonb_agg(row) from public.ratings as row where pg_temp.id(name) in (author_id, subject_id)),
    (select jsonb_agg(row) from public.notifications as row where user_id = pg_temp.id(name)),
    (select jsonb_agg(row) from private.blocks as row where pg_temp.id(name) in (blocker_id, blocked_id))
  );
$$;

-- Cuáles de esas palabras aparecen todavía.
create function pg_temp.found(name text, words text[]) returns text[] language sql stable as $$
  select array(select word from unnest(words) as word where pg_temp.trace(name) like '%' || word || '%');
$$;

grant execute on all functions in schema pg_temp to authenticated;

insert into auth.users (id, email)
select pg_temp.id(name), name || '@example.com' from unnest('{ana,bia,rita,saul,vera}'::text[]) as name;
select pg_temp.sign_in('saul');
select public.save_employer_profile('Saul Reis', '1985-01-10', 'company', 'gama', 'Obras no Gama.', 'Obras Reis');
select pg_temp.sign_in('rita');
select public.save_employer_profile('Rita Prado', '1985-01-10', 'person', 'guara');
select pg_temp.arrive('ana', 'Ana Souza');
select pg_temp.arrive('bia', 'Bia Lima');

-- Ana tiene un trabajo terminado y calificado con Rita, un acuerdo por empezar con Saul e interés en otro empleo.
select pg_temp.agree('terminado', 'rita', 'ana');
select public.send_message(gen_random_uuid(), pg_temp.deal('terminado'), 'Chego às 8h');
select pg_temp.sign_in('rita');
select public.send_message(gen_random_uuid(), pg_temp.deal('terminado'), 'Combinado!');
select pg_temp.move('terminado', -3, -1);
select public.rate(gen_random_uuid(), pg_temp.deal('terminado'), 4, 'Pintou bem.');
select pg_temp.agree('por empezar', 'saul', 'ana');
select public.rate(gen_random_uuid(), pg_temp.deal('terminado'), 5, 'Paga na hora.');
select pg_temp.sign_in('rita');
select pg_temp.publish(pg_temp.id('abierto'));
select pg_temp.sign_in('ana');
select public.decide(pg_temp.id('abierto'), 'interested');

-- Ana borra su cuenta desde la app.
select is(
  pg_temp.found('ana', '{Ana,61999998888,1990-05-20,pintura,Chego,Paga na,Pintou}'),
  '{Ana,61999998888,1990-05-20,pintura,Chego,Paga na,Pintou}',
  'antes de borrarla hay de todo'
);
select lives_ok('select public.delete_account()', 'una persona borra su cuenta');
select throws_ok('select private.before_request()', 'PT401', null, 'su sesión deja de servir en el momento');
reset role;
select is_empty($$ select 1 from auth.users where id = pg_temp.id('ana') $$, 'no queda la cuenta ni el correo');
select is(
  pg_temp.found('ana', '{Ana,61999998888,1990-05-20,pintura,Chego,Paga na,Pintou}'), '{}',
  'ni su nombre, su teléfono, su fecha de nacimiento, sus habilidades, lo que escribió o lo que escribieron sobre ella'
);

-- Lo que ven las demás personas.
select pg_temp.sign_in('rita');
select results_eq(
  $$ select status::text, other_name, (select body from public.messages where kind = 'message') from public.deals where job_id = pg_temp.id('terminado') $$,
  $$ values ('ended', null, 'Combinado!') $$,
  'Rita conserva el acuerdo y lo que ella escribió, sin el nombre de Ana'
);
select throws_ok(
  $$ select public.rate(gen_random_uuid(), pg_temp.deal('terminado'), 1) $$, 'P0002', null, 'y ya no puede calificarla'
);
select isnt_empty(
  $$ select pay_cents from public.proposals where id = (select proposal_id from public.deals where job_id = pg_temp.id('terminado')) $$,
  'con las condiciones que habían acordado'
);
select is(
  (select reputation::text from public.reputations where user_id = pg_temp.id('rita')), '(5.0,1,1,0)', 'y las estrellas que le puso'
);
select is_empty('select 1 from public.applicants', 'ya no figura entre los interesados');
select is_empty(
  $$ select 1 from pg_temp.told('abierto') where kind = 'interest' $$, 'ni queda el aviso de su interés'
);
select pg_temp.sign_in('saul');
select results_eq(
  $$ select cancelled_by, (select closed_at is null from public.jobs where id = job_id) from public.deals where job_id = pg_temp.id('por empezar') $$,
  $$ values (pg_temp.id('ana'), true) $$,
  'el acuerdo que no empezó queda cancelado, y el empleo vuelve a estar abierto'
);
select results_eq(
  $$ select kind from pg_temp.told('por empezar') where who = 'Saul' $$, $$ values ('cancelled') $$, 'y Saul se entera'
);

-- Un contratante borra su cuenta, esta vez desde el panel de Supabase.
select pg_temp.sign_in('bia');
select public.decide(pg_temp.id('por empezar'), 'interested');
reset role;
select is(
  pg_temp.found('saul', '{Saul,Obras,quartos,QE 40,6133334444}'), '{Saul,Obras,quartos,QE 40,6133334444}', 'antes, sí'
);
delete from auth.users where id = pg_temp.id('saul');
select is(
  pg_temp.found('saul', '{Saul,Obras,quartos,QE 40,6133334444}'), '{}',
  'tampoco quedan el nombre de la empresa, el texto de sus empleos, la dirección ni el teléfono'
);
select results_eq(
  $$ select * from pg_temp.told('por empezar') $$, $$ values ('Bia', 'job_closed') $$, 'quien esperaba respuesta se entera de que terminó'
);

-- Alguien que no terminó de registrarse.
select pg_temp.sign_in('vera');
select lives_ok('select public.delete_account()', 'también se borra una cuenta sin perfil');
reset role;
select is_empty($$ select 1 from auth.users where id = pg_temp.id('vera') $$, 'del todo');
select results_eq(
  'select email::text from auth.users order by email', $$ values ('bia@example.com'), ('rita@example.com') $$, 'y las demás siguen igual'
);

select * from finish();
rollback;
