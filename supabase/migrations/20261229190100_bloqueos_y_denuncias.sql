-- Bloquear y denunciar a alguien, filtrar lo que se escribe y frenar a quien repite algo sin parar.

create extension if not exists unaccent with schema extensions;

-- El bloqueo vale en los dos sentidos: ninguna de las dos personas encuentra a la otra.
create table private.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index on private.blocks (blocked_id);

create type public.report_target as enum ('job', 'worker', 'negotiation', 'rating');
create type public.report_reason as enum ('scam', 'abuse', 'discrimination', 'illegal', 'fake', 'unpaid', 'other');

create table private.reports (
  id uuid primary key,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  subject_id uuid not null references public.profiles (id) on delete cascade,
  target public.report_target not null,
  target_id uuid not null,
  reason public.report_reason not null,
  details text not null default '' check (char_length(details) <= 1000),
  evidence jsonb not null, -- Copia de lo denunciado, que después se puede editar o borrar.
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  check (reason <> 'other' or details <> '')
);

create index on private.reports (reporter_id, created_at);
create index on private.reports (subject_id);

-- Se compara palabra por palabra, sin tildes ni la "s" del plural. Faltan a propósito las que también son otra cosa, como
-- "verga" (dintel), "macaco" (gato hidráulico) o "Maricá" (una ciudad).
create table private.blocked_words (word text primary key);

insert into private.blocked_words (word) values
  ('baitola'), ('boceta'), ('boiola'), ('boquete'), ('buceta'), ('cabron'), ('caralho'), ('chingada'), ('chingar'),
  ('cocaina'), ('cuzao'), ('estuprador'), ('estuprar'), ('estupro'), ('fdp'), ('foda'), ('foder'), ('fodida'),
  ('fodido'), ('gilipolla'), ('hijueputa'), ('joder'), ('maconha'), ('malparido'), ('maricon'), ('merda'), ('mierda'),
  ('mongoloide'), ('pedofilia'), ('pedofilo'), ('pendeja'), ('pendejo'), ('piroca'), ('porno'), ('pornografia'),
  ('prostituicao'), ('prostituta'), ('prostituto'), ('punheta'), ('puta'), ('putaria'), ('puteiro'), ('puto'),
  ('quenga'), ('siririca'), ('traveco'), ('vadia'), ('vagabunda'), ('vagabundo'), ('viadinho'), ('viado'), ('xereca'),
  ('xota'), ('xoxota');

alter table private.blocks enable row level security;
alter table private.reports enable row level security; -- Sin reglas: solo la lee quien administra la base.
alter table private.blocked_words enable row level security;

create policy "cada persona consulta los bloqueos en los que está" on private.blocks
  for select to authenticated using ((select auth.uid()) in (blocker_id, blocked_id));

grant select on private.blocks to authenticated;

-- Igual que antes, sin las cuentas suspendidas ni las personas que se bloquearon.
create or replace view private.job_fits with (security_invoker = true) as
select
  *,
  not too_far and missing_skills = '{}' and missing_slots = '{}' as compatible
from (
  select
    job.id as job_id,
    job.employer_id,
    worker.user_id as worker_id,
    distance.km,
    coalesce(distance.km > worker.max_distance_km, false) as too_far,
    skill_fit.missing as missing_skills,
    slot_fit.missing as missing_slots,
    round(70 * skill_fit.coverage + 30 * greatest(0, 1 - distance.km / 50.0))::int as score
  from public.jobs as job
  cross join public.worker_profiles as worker
  join public.zone_distances as distance on distance.from_zone = worker.zone_id and distance.to_zone = job.zone_id
  cross join lateral (
    select
      sum(weight * points) / sum(weight) as coverage,
      coalesce(array_agg(skill_id order by skill_id) filter (where required and points = 0), '{}') as missing
    from (
      select
        asked.skill_id,
        asked.required,
        case when asked.required then 2 else 1 end as weight,
        case
          when known.level >= asked.level then 1
          when known.level = 'basic' and asked.level = 'advanced' then 0
          when known.level < asked.level then 0.5
          else 0
        end as points
      from public.job_skills as asked
      left join public.worker_skills as known
        on known.skill_id = asked.skill_id and known.user_id = worker.user_id
      where asked.job_id = job.id
    ) as skill
  ) as skill_fit
  cross join lateral (
    select coalesce(array_agg(slot order by slot), '{}') as missing
    from unnest(job.slots) as slot
    where slot not in (
      select free.weekday || '-' || free.shift
      from public.worker_availability as free
      where free.user_id = worker.user_id
    )
  ) as slot_fit
  where private.is_active(worker.user_id)
    and not exists (
      select 1 from private.blocks
      where (blocker_id = job.employer_id and blocked_id = worker.user_id)
        or (blocker_id = worker.user_id and blocked_id = job.employer_id)
    )
) as fit;

-- Termina lo que una persona tiene en curso con otra o, si no se dice con quién, con todas. Queda como decisión suya.
create function private.leave(p_user_id uuid, p_other_id uuid default null)
  returns void
  language plpgsql
  set search_path = ''
as $$
declare
  v_negotiation public.negotiations;
  v_job_id uuid;
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user_id)::text, true);

  -- Los empleos se bloquean primero, como en `close_job`, y siempre en el mismo orden, como en `match_worker`.
  perform 1 from public.jobs
  where (p_other_id is null and employer_id = p_user_id)
    or id in (
      select job_id from public.matches
      where p_user_id in (worker_id, employer_id) and (p_other_id is null or p_other_id in (worker_id, employer_id))
    )
  order by id
  for no key update;

  for v_negotiation in
    select * from public.negotiations
    where status <> 'ended'
      and p_user_id in (worker_id, employer_id)
      and (p_other_id is null or p_other_id in (worker_id, employer_id))
    order by job_id
  loop
    if v_negotiation.status = 'open' then
      perform private.log_message(v_negotiation, 'ended');
    elsif exists (select 1 from public.proposals where id = v_negotiation.proposal_id and begins_at > now()) then
      perform private.cancel_deal(v_negotiation.id);
    else
      perform private.finish_job(v_negotiation.id);
      update public.negotiations set status = 'ended' where id = v_negotiation.id;
    end if;
  end loop;

  if p_other_id is null then
    for v_job_id in
      select id from public.jobs where employer_id = p_user_id and closed_at is null and begins_at > now() order by id
    loop
      perform private.close_job(v_job_id);
    end loop;
  end if;

  -- El profesional deja de figurar como interesado, y desaparecen los avisos sobre esos empleos.
  with withdrawn as (
    update public.matches set status = 'dismissed', decided_at = now(), review_note = null
    where (p_other_id is null and worker_id = p_user_id)
      or (p_user_id in (worker_id, employer_id) and p_other_id in (worker_id, employer_id))
    returning job_id, worker_id
  )
  delete from public.notifications as notice using withdrawn
  where notice.job_id = withdrawn.job_id
    and notice.negotiation_id is null
    and withdrawn.worker_id in (notice.user_id, notice.worker_id);
end;
$$;

create function private.block(p_user_id uuid)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
begin
  insert into private.blocks (blocker_id, blocked_id) values ((select auth.uid()), p_user_id) on conflict do nothing;
  perform private.leave((select auth.uid()), p_user_id);
end;
$$;

create function private.unblock(p_user_id uuid)
  returns void
  language sql
  security definer
  set search_path = ''
as $$ delete from private.blocks where blocker_id = (select auth.uid()) and blocked_id = p_user_id $$;

create function private.blocked_people()
  returns table (user_id uuid, name text)
  language sql
  stable
  security definer
  set search_path = ''
as $$
  select blocked_id, coalesce(employer.company_name, split_part(person.full_name, ' ', 1))
  from private.blocks
  join public.profiles as person on person.id = blocked_id
  left join public.employer_profiles as employer on employer.user_id = blocked_id
  where blocker_id = (select auth.uid())
  order by blocks.created_at desc;
$$;

-- Quién escribió una calificación. La API no lo muestra.
create function private.author_of(p_rating_id uuid)
  returns uuid
  language sql
  stable
  security definer
  set search_path = ''
as $$ select author_id from public.ratings where id = p_rating_id $$;

create function private.report(
  p_id uuid,
  p_subject_id uuid,
  p_target public.report_target,
  p_target_id uuid,
  p_reason public.report_reason,
  p_details text,
  p_evidence jsonb
)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
begin
  if p_subject_id is null or p_subject_id = (select auth.uid()) then
    raise exception 'Ya no se puede denunciar' using errcode = 'P0002';
  end if;
  insert into private.reports (id, reporter_id, subject_id, target, target_id, reason, details, evidence)
  values (
    p_id, (select auth.uid()), p_subject_id, p_target, p_target_id, p_reason, btrim(p_details, E' \n\r\t'), p_evidence
  )
  on conflict (id) do nothing; -- La app lo intentó de nuevo.
end;
$$;

-- Lo usa quien atiende las denuncias: cierra todo lo que la persona tiene en curso y no la deja volver a entrar.
create function private.suspend(p_user_id uuid)
  returns void
  language plpgsql
  set search_path = ''
as $$
begin
  perform private.leave(p_user_id);
  update auth.users set banned_until = now() + interval '100 years' where id = p_user_id;
  delete from auth.sessions where user_id = p_user_id;
end;
$$;

-- Rechaza un texto con una palabra prohibida y dice cuál es. Sus argumentos son las columnas que revisa.
create function private.check_words()
  returns trigger
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  v_word text;
begin
  select token into v_word
  from unnest(tg_argv) as checked
  cross join lateral regexp_split_to_table(lower(extensions.unaccent(to_jsonb(new) ->> checked)), '[^a-z0-9]+') as token
  where rtrim(token, 's') in (select word from private.blocked_words)
  limit 1;
  if found then raise exception 'Hay una palabra que no se permite' using errcode = 'PT422', detail = v_word; end if;
  return new;
end;
$$;

-- Frena a quien repite algo demasiado seguido. Sus argumentos son la columna de la persona, el máximo y en qué tiempo.
create function private.check_limit()
  returns trigger
  language plpgsql
  set search_path = ''
as $$
declare
  v_count int;
begin
  execute format(
    'select count(*) from %I.%I where %I = $1 and created_at > now() - $2::interval',
    tg_table_schema, tg_table_name, tg_argv[0]
  ) into v_count using (to_jsonb(new) ->> tg_argv[0])::uuid, tg_argv[2];
  if v_count >= tg_argv[1]::int then
    raise exception 'Demasiadas veces en poco tiempo' using errcode = 'PT429';
  end if;
  return new;
end;
$$;

create trigger check_words before insert or update of full_name on public.profiles
  for each row execute function private.check_words('full_name');
create trigger check_words before insert or update of about on public.worker_profiles
  for each row execute function private.check_words('about');
create trigger check_words before insert or update of company_name, about on public.employer_profiles
  for each row execute function private.check_words('company_name', 'about');
create trigger check_words before insert on public.jobs
  for each row execute function private.check_words('details');
create trigger check_words before insert or update of review_note on public.matches
  for each row when (new.review_note is not null) execute function private.check_words('review_note');
create trigger check_words before insert on public.messages
  for each row execute function private.check_words('body');
create trigger check_words before insert on public.ratings
  for each row execute function private.check_words('comment');

create trigger check_limit before insert on public.jobs
  for each row execute function private.check_limit('employer_id', '20', '1 day');
create trigger check_limit before insert on public.messages
  for each row when (new.kind in ('message', 'proposal')) -- Cancelar o terminar se puede siempre.
  execute function private.check_limit('sender_id', '30', '1 minute');
create trigger check_limit before insert on private.reports
  for each row execute function private.check_limit('reporter_id', '20', '1 day');

drop index public.messages_sender_id_idx;
create index on public.messages (sender_id, created_at);
drop index public.jobs_employer_id_idx;
create index on public.jobs (employer_id, created_at);

select cron.schedule(
  'borrar-denuncias', '30 4 * * *', $$ delete from private.reports where resolved_at < now() - interval '6 months' $$
);

create function public.block(p_user_id uuid)
  returns void
  language sql
  set search_path = ''
as $$ select private.block(p_user_id) $$;

create function public.unblock(p_user_id uuid)
  returns void
  language sql
  set search_path = ''
as $$ select private.unblock(p_user_id) $$;

create function public.blocked_people()
  returns table (user_id uuid, name text)
  language sql
  stable
  set search_path = ''
as $$ select * from private.blocked_people() $$;

-- La copia de lo denunciado se arma con los permisos de quien denuncia: solo puede denunciar lo que ve.
create function public.report(
  p_id uuid,
  p_target public.report_target,
  p_target_id uuid,
  p_reason public.report_reason,
  p_details text default ''
)
  returns void
  language plpgsql
  set search_path = ''
as $$
declare
  v_subject_id uuid;
  v_evidence jsonb;
begin
  case p_target
    when 'job' then
      select employer_id, to_jsonb(offer) into v_subject_id, v_evidence
      from public.offers as offer where id = p_target_id;
    when 'worker' then
      select user_id, jsonb_build_object('full_name', full_name, 'about', about) into v_subject_id, v_evidence
      from public.worker_profiles join public.profiles on id = user_id where user_id = p_target_id;
    when 'negotiation' then
      select case when worker_id = (select auth.uid()) then employer_id else worker_id end into v_subject_id
      from public.negotiations where id = p_target_id;
      select jsonb_agg(to_jsonb(latest) order by created_at) into v_evidence
      from (
        select sender_id, kind, body, created_at from public.messages where negotiation_id = p_target_id
        order by created_at desc limit 200
      ) as latest;
    when 'rating' then
      select private.author_of(id), jsonb_build_object('stars', stars, 'comment', comment) into v_subject_id, v_evidence
      from public.ratings where id = p_target_id;
  end case;
  perform private.report(p_id, v_subject_id, p_target, p_target_id, p_reason, p_details, v_evidence);
end;
$$;

grant execute on function
  private.block(uuid),
  private.unblock(uuid),
  private.blocked_people(),
  private.author_of(uuid),
  private.report(uuid, uuid, public.report_target, uuid, public.report_reason, text, jsonb),
  public.block(uuid),
  public.unblock(uuid),
  public.blocked_people(),
  public.report(uuid, public.report_target, uuid, public.report_reason, text)
to authenticated;
