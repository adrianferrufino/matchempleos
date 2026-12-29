-- Expo rechaza entera la petición que mezcla teléfonos de otra app o trae un mensaje mal formado. Con una por persona,
-- lo que registre una cuenta no puede dejar sin avisos a las demás.

alter table private.push_tokens add check (token ~ '^Expo(nent)?PushToken\[[^]]{1,100}\]$');

-- Igual que antes, sin las cuentas suspendidas.
create or replace view private.unread_notices with (security_invoker = true) as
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
where notice.read_at is null and private.is_active(notice.user_id);

-- Igual que antes, pero lo que le llega junto a una persona se le cuenta en un solo aviso.
create or replace function private.push_notices()
  returns trigger
  language plpgsql
  security definer
  set search_path = ''
as $$
begin
  perform net.http_post(
    url := 'https://exp.host/--/api/v2/push/send',
    body := jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'to', phones.tokens,
      'title', message.title,
      'body', message.body,
      'data', jsonb_build_object('path', message.path),
      'sound', 'default',
      'priority', 'high',
      'channelId', 'default',
      -- El segundo mensaje de una misma conversación reemplaza al primero en vez de sumarse.
      'tag', message.tag,
      'collapseId', md5(message.tag)
    )))
  )
  from (
    select
      notice.user_id,
      notice.language,
      count(*) as total,
      min(notice.title) as title,
      min(notice.job) as job,
      min(notice.path) as path,
      min(notice.kind || notice.path) as tag
    from changed
    join private.unread_notices as notice using (id)
    where notice.created_at = now() -- Los otros cambios no son novedades.
    group by notice.user_id, notice.language
  ) as news
  cross join lateral (
    select news.title, news.job as body, news.path, news.tag
    where news.total = 1
    union all
    select
      format(case news.language when 'es' then 'Tienes %s avisos nuevos' else 'Você tem %s avisos novos' end, news.total),
      null, '/avisos', '/avisos'
    where news.total > 1
  ) as message
  join (
    select user_id, jsonb_agg(token) as tokens from private.push_tokens group by user_id
  ) as phones on phones.user_id = news.user_id;
  return null;
end;
$$;

-- Igual que antes, pero se quedan solo los 5 teléfonos que la persona usó por última vez.
create or replace function private.check_in(p_language text, p_push_token text)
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

  delete from private.push_tokens
  where user_id = (select auth.uid()) and token not in (
    select token from private.push_tokens where user_id = (select auth.uid()) order by seen_at desc limit 5
  );
$$;
