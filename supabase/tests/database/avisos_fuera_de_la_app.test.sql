begin;
select plan(40);

\ir ../ayudas.psql

delete from net.http_request_queue;

-- Lo que se mandó hasta ahora a una dirección: un mensaje por fila en el caso de los teléfonos, un correo en el otro.
create function pg_temp.pushed() returns table (phone text, message jsonb) language sql stable security definer as $$
  select phone, message - 'to'
  from net.http_request_queue
  cross join lateral jsonb_array_elements(convert_from(body, 'UTF8')::jsonb) as message
  cross join lateral jsonb_array_elements_text(message -> 'to') as phone
  where url = 'https://exp.host/--/api/v2/push/send' order by id, 1;
$$;

create function pg_temp.mailed() returns table (recipient text, subject text, body text) language sql stable security definer as $$
  select mail ->> 'to', mail ->> 'subject', mail ->> 'text'
  from (
    select id, convert_from(body, 'UTF8')::jsonb as mail from net.http_request_queue where url = 'https://api.resend.com/emails'
  ) as request order by id;
$$;

-- Empieza a contar de nuevo.
create function pg_temp.forget() returns void language sql security definer as $$ delete from net.http_request_queue $$;

-- Hace pasar el tiempo para los avisos y los correos.
create function pg_temp.wait(p_time interval) returns void language sql security definer as $$
  update public.notifications set created_at = created_at - p_time;
  update private.emails set created_at = created_at - p_time;
$$;

create function pg_temp.run_job(name text) returns void language plpgsql security definer as $$
begin
  execute (select command from cron.job where jobname = name);
end;
$$;

grant execute on all functions in schema pg_temp to authenticated;

insert into auth.users (id, email, email_confirmed_at)
select pg_temp.id(name), name || '@example.com', case when name <> 'caio' then now() end
from unnest('{ana,bia,caio,rita}'::text[]) as name;
select pg_temp.sign_in('rita');
select public.save_employer_profile('Rita Prado', '1985-01-10', 'person', 'guara');
select pg_temp.arrive('ana', 'Ana Souza');
select pg_temp.arrive('bia', 'Bia Lima');

-- Al abrir la app.
select pg_temp.sign_in('ana');
select lives_ok($$ select public.check_in('es', 'ExponentPushToken[ana]') $$, 'la app anota el idioma y el teléfono');
select is((select language from public.personal_data), 'es', 'le escribe en ese idioma');
select throws_ok($$ select public.check_in('fr') $$, '23514', null, 'si es uno de los dos que hay');
select throws_ok($$ select public.check_in('es', 'otra cosa') $$, '23514', null, 'y el teléfono, si es un código de Expo');
select throws_ok('select * from private.push_tokens', '42501', null, 'nadie lee los teléfonos desde la app');

-- Al teléfono, en el momento.
select pg_temp.sign_in('rita');
select pg_temp.publish(pg_temp.id('pintar'), '[
  {"skill_id": "hidraulica", "level": "basic", "required": false},
  {"skill_id": "pintura", "level": "basic", "required": true}
]');
select results_eq(
  'select * from pg_temp.pushed()',
  $$ select 'ExponentPushToken[ana]', jsonb_build_object(
       'title', 'Nuevo empleo que combina contigo',
       'body', (select name_es from public.skills where id = 'pintura'),
       'data', jsonb_build_object('path', '/trabalho?id=' || pg_temp.id('pintar')),
       'sound', 'default', 'priority', 'high', 'channelId', 'default',
       'tag', 'new_job/trabalho?id=' || pg_temp.id('pintar'),
       'collapseId', md5('new_job/trabalho?id=' || pg_temp.id('pintar'))
     ) $$,
  'llega solo a quien activó los avisos, con lo indispensable del empleo y la pantalla que abre'
);
select is((select length(message ->> 'collapseId') from pg_temp.pushed()), 32, 'el identificador de iPhone entra en 64 bytes');

-- Una conversación.
select pg_temp.sign_in('ana');
select public.decide(pg_temp.id('pintar'), 'interested');
select pg_temp.sign_in('rita');
select public.check_in('pt', 'ExponentPushToken[rita]');
select public.choose_worker(pg_temp.id('pintar'), pg_temp.id('ana'));
select pg_temp.forget();
select public.send_message(gen_random_uuid(), (select id from public.deals), 'Meu segredo');
select public.send_message(gen_random_uuid(), (select id from public.deals), 'Outro segredo');
select results_eq(
  $$ select phone, message ->> 'title', message -> 'data' ->> 'path', count(*) from pg_temp.pushed() group by 1, 2, 3 $$,
  $$ select 'ExponentPushToken[ana]', 'Nuevo mensaje', '/negociacao?id=' || id, 2::bigint from public.deals $$,
  'cada mensaje avisa a la otra persona y abre la negociación'
);
select is((select count(distinct message ->> 'tag')::int from pg_temp.pushed()), 1, 'el segundo reemplaza al primero');
select is_empty(
  $$ select 1 from pg_temp.pushed() where message::text ~* 'segredo|rita|prado' $$, 'sin contar quién escribe ni qué dice'
);
select pg_temp.forget();
select pg_temp.sign_in('ana');
update public.notifications set read_at = now();
select is_empty('select * from pg_temp.pushed()', 'leer los avisos no manda otro');

-- Un teléfono que cambia de manos.
select pg_temp.sign_in('bia');
select public.forget_device('ExponentPushToken[ana]');
select pg_temp.sign_in('rita');
select public.send_message(gen_random_uuid(), (select id from public.deals), 'Oi');
select is((select count(*)::int from pg_temp.pushed()), 1, 'nadie apaga los avisos del teléfono de otra persona');
select pg_temp.forget();
select pg_temp.sign_in('bia');
select public.check_in('pt', 'ExponentPushToken[ana]');
select pg_temp.sign_in('rita');
select public.send_message(gen_random_uuid(), (select id from public.deals), 'Oi');
select is_empty('select * from pg_temp.pushed()', 'si otra persona entra en ese teléfono, deja de recibir lo de la anterior');
select pg_temp.sign_in('bia');
select public.forget_device('ExponentPushToken[ana]');
select pg_temp.sign_in('rita');
select pg_temp.publish(pg_temp.id('otro'));
select is_empty('select * from pg_temp.pushed()', 'y al salir de la cuenta, no recibe nada');

-- Varias personas y varios teléfonos a la vez.
reset role;
insert into private.push_tokens (token, user_id, seen_at)
select 'ExponentPushToken[' || n || ']', pg_temp.id('bia'), now() - n * interval '1 day' from generate_series(1, 7) as n;
select pg_temp.sign_in('bia');
select public.check_in('pt', 'ExponentPushToken[nuevo]');
select pg_temp.sign_in('ana');
select public.check_in('es', 'ExponentPushToken[ana]');
select pg_temp.sign_in('rita');
select pg_temp.publish(pg_temp.id('para las dos'));
reset role;
select results_eq(
  $$ select array_agg(phone order by phone) from net.http_request_queue
     cross join lateral jsonb_array_elements_text(convert_from(body, 'UTF8')::jsonb -> 0 -> 'to') as phone group by id order by 1 $$,
  $$ values
    ('{ExponentPushToken[1],ExponentPushToken[2],ExponentPushToken[3],ExponentPushToken[4],ExponentPushToken[nuevo]}'::text[]),
    ('{ExponentPushToken[ana]}') $$,
  'va una petición por persona, a los 5 teléfonos que usó por última vez'
);

-- Varias novedades a la vez para la misma persona.
select pg_temp.forget();
select pg_temp.arrive('caio', 'Caio Dias');
reset role;
select results_eq(
  'select * from pg_temp.pushed()',
  $$ values ('ExponentPushToken[rita]', jsonb_build_object(
       'title', 'Você tem 3 avisos novos', 'data', '{"path": "/avisos"}'::jsonb,
       'sound', 'default', 'priority', 'high', 'channelId', 'default', 'tag', '/avisos', 'collapseId', md5('/avisos')
     )) $$,
  'lo que llega junto se cuenta en un solo aviso, que abre la lista'
);

-- Una cuenta suspendida.
select isnt_empty($$ select 1 from private.unread_notices where user_id = pg_temp.id('bia') $$, 'Bia tiene avisos sin leer');
update auth.users set banned_until = now() + interval '1 day' where id = pg_temp.id('bia');
select is_empty($$ select 1 from private.unread_notices where user_id = pg_temp.id('bia') $$, 'si la suspenden, ninguno le llega');
update auth.users set banned_until = null where id = pg_temp.id('bia');

-- Teléfonos que ya no tienen la app.
update private.push_tokens set seen_at = now() - interval '1 hour';
update private.push_tokens set seen_at = now() where token = 'ExponentPushToken[3]';
insert into net._http_response (id, status_code, content, created) values
  (-1, 200, '{"data": [
    {"status": "ok", "id": "x"},
    {"status": "error", "message": "x", "details": {"error": "DeviceNotRegistered", "expoPushToken": "ExponentPushToken[2]"}},
    {"status": "error", "message": "x", "details": {"error": "DeviceNotRegistered", "expoPushToken": "ExponentPushToken[3]"}}
  ]}', now() - interval '5 minutes'),
  (-2, 500, 'esto no es JSON', now());
select lives_ok($$ select pg_temp.run_job('olvidar-telefonos') $$, 'se revisan las respuestas de Expo');
select results_eq(
  $$ select token from unnest('{1,2,3}'::text[]) as n join private.push_tokens on token = 'ExponentPushToken[' || n || ']' order by 1 $$,
  $$ values ('ExponentPushToken[1]'), ('ExponentPushToken[3]') $$,
  'deja de escribir al teléfono que ya no tiene la app, salvo que haya vuelto'
);
update private.push_tokens set seen_at = now() - interval '61 days' where token = 'ExponentPushToken[1]';
select pg_temp.run_job('borrar-telefonos');
select is(
  (select count(*)::int from private.push_tokens where user_id = pg_temp.id('bia')), 3, 'y al que no abre la app hace 60 días'
);

-- Por correo, a quien no activó los avisos. Primero sin configurar.
delete from private.push_tokens;
delete from public.notifications;
delete from vault.secrets;
select pg_temp.forget();
select pg_temp.sign_in('rita');
select pg_temp.publish(pg_temp.id('por correo'));
reset role;
select pg_temp.wait('11 minutes');
select lives_ok('select private.send_emails()', 'sin configurar el correo no falla');
select is_empty('select * from pg_temp.mailed()', 'ni manda nada');

select vault.create_secret('re_prueba', 'resend_api_key');
select vault.create_secret('Match Empleos <avisos@example.com>', 'email_sender');
select vault.create_secret('https://app.example.com/', 'app_url');
select vault.create_secret('ayuda@example.com', 'support_email');
select pg_temp.wait('-2 minutes');
select private.send_emails();
select is_empty('select * from pg_temp.mailed()', 'espera 10 minutos, por si la persona abre la app');
select pg_temp.wait('2 minutes');
select pg_temp.sign_in('bia');
update public.personal_data set email_notices = false where user_id = pg_temp.id('bia');
reset role;
select private.send_emails();
select results_eq(
  'select * from pg_temp.mailed()',
  $$ values (
    'ana@example.com', 'Nuevo empleo que combina contigo: Pintura',
    'Nuevo empleo que combina contigo: Pintura' || E'\nhttps://app.example.com/trabalho?id=' || pg_temp.id('por correo')
      || E'\n\n--\nRecibes este correo porque tienes una cuenta en Match Empleos. Para no recibir más avisos: https://app.example.com/conta'
  ) $$,
  'manda uno en el idioma de cada persona, y ninguno a quien los apagó'
);
select results_eq(
  $$ select headers ->> 'Authorization', headers ->> 'User-Agent', convert_from(body, 'UTF8')::jsonb ->> 'from' from net.http_request_queue $$,
  $$ values ('Bearer re_prueba', 'match-empleos', 'Match Empleos <avisos@example.com>') $$, 'con lo que pide Resend'
);
select private.send_emails();
select is((select count(*)::int from pg_temp.mailed()), 1, 'el mismo aviso no se manda dos veces');

-- Como mucho uno por hora.
select pg_temp.sign_in('rita');
select pg_temp.publish(pg_temp.id('segundo'));
select pg_temp.publish(pg_temp.id('tercero'));
reset role;
select pg_temp.wait('11 minutes');
select private.send_emails();
select is((select count(*)::int from pg_temp.mailed()), 1, 'lo nuevo espera a que pase una hora');
select pg_temp.wait('50 minutes');
select pg_temp.forget();
select private.send_emails();
select results_eq(
  $$ select subject, (body like '%' || pg_temp.id('segundo') || '%' and body like '%' || pg_temp.id('tercero') || '%') from pg_temp.mailed() $$,
  $$ values ('Tienes 2 avisos nuevos', true) $$,
  'y va todo junto'
);

-- Si el correo no salió.
insert into net._http_response (id, status_code) select id, 429 from net.http_request_queue;
select pg_temp.forget();
select private.send_emails();
select is((select count(*)::int from pg_temp.mailed()), 1, 'si Resend no lo aceptó, se intenta de nuevo');
insert into net._http_response (id, status_code) select id, 200 from net.http_request_queue;
select pg_temp.forget();
select private.send_emails();
select is_empty('select * from pg_temp.mailed()', 'y si lo aceptó, no');

-- Quiénes no reciben correos.
select pg_temp.sign_in('ana');
select public.check_in('es', 'ExponentPushToken[ana]');
select pg_temp.sign_in('rita');
select pg_temp.publish(pg_temp.id('cuarto'));
reset role;
select pg_temp.wait('2 hours');
select pg_temp.forget();
select private.send_emails();
select is_empty(
  'select * from pg_temp.mailed()', 'ni quien ya los recibe en el teléfono ni quien no confirmó su correo'
);
delete from private.push_tokens;
select pg_temp.wait('23 hours');
select private.send_emails();
select is_empty(
  $$ select * from pg_temp.mailed() where recipient = 'ana@example.com' $$, 'un aviso de hace más de un día ya no se manda'
);

-- De a ocho por minuto.
delete from public.notifications;
delete from private.emails;
select pg_temp.forget();
insert into auth.users (id, email, email_confirmed_at)
select pg_temp.id('p' || n), 'p' || n || '@example.com', now() from generate_series(1, 10) as n;
select pg_temp.arrive('p' || n, 'Pessoa ' || n) from generate_series(1, 10) as n;
select pg_temp.sign_in('rita');
select pg_temp.publish(pg_temp.id('para diez'));
reset role;
select pg_temp.wait('11 minutes');
select private.send_emails();
select is((select count(*)::int from pg_temp.mailed()), 8, 'manda ocho por minuto, porque Resend acepta diez por segundo');
select private.send_emails();
select is((select count(*)::int from pg_temp.mailed()), 12, 'y sigue con los demás en el siguiente: los diez, Ana y Rita');
select is(
  (select body from pg_temp.mailed() where recipient = 'p1@example.com'),
  'Novo trabalho que combina com você: Pintura' || E'\nhttps://app.example.com/trabalho?id=' || pg_temp.id('para diez')
    || E'\n\n--\nVocê recebe este e-mail porque tem uma conta no Match Empleos. Para não receber mais avisos: https://app.example.com/conta',
  'en portugués si la persona no cambió el idioma'
);

-- Anotar que un aviso salió por correo no es una novedad para la app.
delete from realtime.messages;
update public.notifications set email_id = null;
select is_empty('select * from realtime.messages', 'la app no se entera de los correos');
update public.notifications set read_at = null, count = 2;
select isnt_empty('select * from realtime.messages', 'solo de lo nuevo');

-- Una denuncia.
select pg_temp.forget();
select pg_temp.sign_in('ana');
select public.report(pg_temp.id('denuncia'), 'job', pg_temp.id('para diez'), 'scam', 'Pediu dinheiro adiantado');
select results_eq(
  'select * from pg_temp.mailed()',
  $$ values (
    'ayuda@example.com', 'Nueva denuncia: scam',
    E'Para verla:\nselect * from private.reports where id = ''' || pg_temp.id('denuncia') || ''';'
  ) $$,
  'quien atiende las denuncias se entera, sin que el contenido viaje por correo'
);

-- Cada tipo de aviso tiene su texto.
reset role;
select is_empty(
  $$ select kind from unnest(enum_range(null::public.notification_kind)) as kind where kind not in (select kind from private.notice_texts) $$,
  'ningún tipo de aviso se queda sin texto'
);

select * from finish();
rollback;
