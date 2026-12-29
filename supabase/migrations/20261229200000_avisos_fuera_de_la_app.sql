-- Avisos fuera de la app: al teléfono en el momento o, si la persona no los activó, por correo cuando pasan 10 minutos
-- sin leer. No dicen nombres ni repiten lo que alguien escribió: se ven con la pantalla bloqueada.

create extension if not exists pg_net with schema extensions;

alter table public.personal_data
  add column language text not null default 'pt' check (language in ('pt', 'es')), -- El que usa en la app.
  add column email_notices boolean not null default true;

-- Los teléfonos con los avisos activados. Cada uno es de la última persona que abrió la app ahí.
create table private.push_tokens (
  token text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  seen_at timestamptz not null default now()
);

-- Los correos con avisos. `id` es el de la petición: con él se sabe si salió bien.
create table private.emails (
  id bigint primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.notifications add column email_id bigint references private.emails (id) on delete set null;

create table private.notice_texts (
  kind public.notification_kind primary key,
  pt text not null,
  es text not null
);

insert into private.notice_texts (kind, pt, es) values
  ('new_job', 'Novo trabalho que combina com você', 'Nuevo empleo que combina contigo'),
  ('workers_found', 'Mais profissionais combinam com seu trabalho', 'Más profesionales combinan con tu empleo'),
  ('interest', 'Alguém tem interesse no seu trabalho', 'Alguien tiene interés en tu empleo'),
  ('job_closed', 'Foi encerrado um trabalho em que você marcou interesse', 'Se cerró un empleo en el que marcaste interés'),
  ('chosen', 'Você foi escolhido para um trabalho', 'Te eligieron para un empleo'),
  ('message', 'Nova mensagem', 'Nuevo mensaje'),
  ('proposal', 'Nova proposta de condições', 'Nueva propuesta de condiciones'),
  ('agreed', 'Acordo fechado', 'Acuerdo cerrado'),
  ('ended', 'Uma negociação terminou sem acordo', 'Una negociación terminó sin acuerdo'),
  ('cancelled', 'Um acordo foi cancelado', 'Se canceló un acuerdo'),
  ('finished', 'O trabalho terminou. Como foi?', 'El trabajo terminó. ¿Cómo fue?'),
  ('rated', 'Você recebeu uma avaliação', 'Recibiste una calificación');

create index on private.push_tokens (user_id);
create index on private.emails (user_id, created_at);
create index on public.notifications (email_id);
create index on public.notifications (created_at) where read_at is null and email_id is null;

alter table private.push_tokens enable row level security; -- Sin reglas: solo las usan las funciones de abajo.
alter table private.emails enable row level security;
alter table private.notice_texts enable row level security;

grant update (email_notices) on public.personal_data to authenticated;

-- Igual que antes, pero anotar que un aviso salió por correo no es una novedad para la app.
drop trigger announce on public.notifications;
create trigger announce after insert or delete or update of count, created_at, read_at on public.notifications
  for each row execute function private.announce();

-- Los avisos sin leer, como se cuentan fuera de la app: de qué se trata, de qué empleo es y qué pantalla abre.
create view private.unread_notices with (security_invoker = true) as
select
  notice.id,
  notice.user_id,
  notice.kind,
  notice.created_at,
  notice.email_id,
  personal.language,
  case personal.language when 'es' then texts.es else texts.pt end as title,
  (
    select string_agg(
      case personal.language when 'es' then skill.name_es else skill.name_pt end, ', '
      order by trade.position, skill.position
    )
    from public.job_skills as asked
    join public.skills as skill on skill.id = asked.skill_id
    join public.trades as trade on trade.id = skill.trade_id
    where asked.job_id = notice.job_id and asked.required
  ) as job,
  case
    when notice.negotiation_id is null then '/trabalho?id=' || notice.job_id
    else '/negociacao?id=' || notice.negotiation_id
  end as path
from public.notifications as notice
join public.personal_data as personal using (user_id)
join private.notice_texts as texts using (kind)
where notice.read_at is null;

-- Manda al teléfono los avisos nuevos, en grupos de 100: es el máximo de Expo por petición.
create function private.push_notices()
  returns trigger
  language plpgsql
  security definer
  set search_path = ''
as $$
begin
  perform net.http_post(url := 'https://exp.host/--/api/v2/push/send', body := jsonb_agg(message))
  from (
    select
      (row_number() over () - 1) / 100 as batch,
      jsonb_build_object(
        'to', phone.token,
        'title', notice.title,
        'body', notice.job,
        'data', jsonb_build_object('path', notice.path),
        'sound', 'default',
        'priority', 'high',
        'channelId', 'default',
        -- El segundo mensaje de una misma conversación reemplaza al primero en vez de sumarse.
        'tag', notice.kind || notice.path,
        'collapseId', md5(notice.kind || notice.path)
      ) as message
    from changed
    join private.unread_notices as notice using (id)
    join private.push_tokens as phone on phone.user_id = notice.user_id
    where notice.created_at = now() -- Los otros cambios no son novedades.
  ) as messages
  group by batch;
  return null;
end;
$$;

create trigger push_new after insert on public.notifications
  referencing new table as changed for each statement execute function private.push_notices();
create trigger push_repeated after update on public.notifications
  referencing new table as changed for each statement execute function private.push_notices();

-- Lo que se configura en Vault: `resend_api_key`, `email_sender`, `app_url` y `support_email`.
create function private.secret(p_name text)
  returns text
  language sql
  stable
  set search_path = ''
as $$ select decrypted_secret from vault.decrypted_secrets where name = p_name $$;

-- Manda un correo con Resend y devuelve el número de la petición, o null si falta configurarlo.
create function private.send_email(p_to text, p_subject text, p_body text)
  returns bigint
  language sql
  set search_path = ''
as $$
  select net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || api_key, 'Content-Type', 'application/json', 'User-Agent', 'match-empleos'
    ),
    body := jsonb_build_object('from', sender, 'to', p_to, 'subject', p_subject, 'text', p_body),
    timeout_milliseconds := 15000
  )
  from (select private.secret('resend_api_key') as api_key, private.secret('email_sender') as sender) as config
  where api_key is not null and sender is not null and p_to is not null;
$$;

-- Un correo por persona con todo lo que no leyó, y como mucho uno por hora. Corre cada minuto y manda hasta 8, porque
-- Resend acepta 10 peticiones por segundo.
create function private.send_emails()
  returns void
  language plpgsql
  set search_path = ''
as $$
declare
  v_app_url text := rtrim(private.secret('app_url'), '/');
  v_person record;
  v_id bigint;
begin
  if v_app_url is null then return; end if;

  -- Los que fallaron se intentan de nuevo: al borrarlos, sus avisos vuelven a estar pendientes.
  delete from private.emails using net._http_response as response
  where response.id = emails.id
    and (response.status_code is null or response.status_code = 429 or response.status_code >= 500);

  for v_person in
    select
      user_id,
      account.email,
      notice.language,
      count(*) as total,
      array_agg(notice.id) as notices,
      min(notice.title || ': ' || notice.job) as only_one,
      string_agg(notice.title || ': ' || notice.job || E'\n' || v_app_url || notice.path, E'\n\n' order by notice.id) as list
    from private.unread_notices as notice
    join public.personal_data as personal using (user_id)
    join auth.users as account on account.id = user_id and account.email_confirmed_at is not null
    where notice.email_id is null
      and notice.created_at between now() - interval '1 day' and now() - interval '10 minutes'
      and personal.email_notices
      and not exists (select 1 from private.push_tokens where push_tokens.user_id = notice.user_id)
      and not exists (
        select 1 from private.emails
        where emails.user_id = notice.user_id and emails.created_at > now() - interval '1 hour'
      )
    group by user_id, account.email, notice.language
    order by min(notice.created_at)
    limit 8
  loop
    v_id := private.send_email(
      v_person.email,
      case
        when v_person.total = 1 then v_person.only_one
        when v_person.language = 'es' then format('Tienes %s avisos nuevos', v_person.total)
        else format('Você tem %s avisos novos', v_person.total)
      end,
      v_person.list || E'\n\n--\n' || format(
        case v_person.language
          when 'es' then 'Recibes este correo porque tienes una cuenta en Match Empleos. Para no recibir más avisos: %s/conta'
          else 'Você recebe este e-mail porque tem uma conta no Match Empleos. Para não receber mais avisos: %s/conta'
        end, v_app_url
      )
    );
    if v_id is null then return; end if;
    insert into private.emails (id, user_id) values (v_id, v_person.user_id);
    update public.notifications set email_id = v_id where id = any (v_person.notices);
  end loop;
end;
$$;

-- Quien atiende las denuncias se entera por correo. El contenido no viaja: se lee en la base.
create function private.tell_support()
  returns trigger
  language plpgsql
  security definer
  set search_path = ''
as $$
begin
  perform private.send_email(
    private.secret('support_email'),
    'Nueva denuncia: ' || new.reason,
    format(E'Para verla:\nselect * from private.reports where id = %L;', new.id)
  );
  return null;
end;
$$;

create trigger tell_support after insert on private.reports for each row execute function private.tell_support();

select cron.schedule('enviar-correos', '* * * * *', 'select private.send_emails()');

-- Expo avisa cuando un teléfono ya no tiene la app. Hay que dejar de escribirle.
select cron.schedule('olvidar-telefonos', '*/5 * * * *', $$
  delete from private.push_tokens using (
    select created, ticket -> 'details' ->> 'expoPushToken' as token
    from net._http_response cross join lateral jsonb_array_elements(content::jsonb -> 'data') as ticket
    where content like '%"DeviceNotRegistered"%'
  ) as gone
  where push_tokens.token = gone.token and seen_at < gone.created
$$);
select cron.schedule(
  'borrar-telefonos', '40 4 * * *', $$ delete from private.push_tokens where seen_at < now() - interval '60 days' $$
);
select cron.schedule(
  'borrar-correos', '50 4 * * *', $$ delete from private.emails where created_at < now() - interval '2 days' $$
);

-- La app la llama al abrirse: anota el idioma y el teléfono y, como escribe, también deja el registro de acceso.
create function private.check_in(p_language text, p_push_token text)
  returns void
  language sql
  security definer
  set search_path = ''
as $$
  update public.personal_data set language = p_language
  where user_id = (select auth.uid()) and language <> p_language;

  insert into private.push_tokens (token, user_id)
  select p_push_token, (select auth.uid()) where p_push_token is not null
  on conflict (token) do update set user_id = excluded.user_id, seen_at = excluded.seen_at;
$$;

-- Al salir de la cuenta, ese teléfono deja de recibir sus avisos.
create function private.forget_device(p_push_token text)
  returns void
  language sql
  security definer
  set search_path = ''
as $$ delete from private.push_tokens where token = p_push_token and user_id = (select auth.uid()) $$;

create function public.check_in(p_language text, p_push_token text default null)
  returns void
  language sql
  set search_path = ''
as $$ select private.check_in(p_language, p_push_token) $$;

create function public.forget_device(p_push_token text)
  returns void
  language sql
  set search_path = ''
as $$ select private.forget_device(p_push_token) $$;

grant execute on function
  private.check_in(text, text),
  private.forget_device(text),
  public.check_in(text, text),
  public.forget_device(text)
to authenticated;
