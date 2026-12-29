-- Lo que pasa después del acuerdo: se puede cancelar hasta que empieza el trabajo y, cuando termina, cada persona
-- califica a la otra. A quien cancela lo califica solo la persona que se quedó esperando.

create extension if not exists pg_cron with schema pg_catalog;

alter table public.proposals add column finishes_at timestamptz not null generated always as (
  (ends_on + ends_at + case when ends_at > starts_at then interval '0' else interval '1 day' end)
    at time zone 'America/Sao_Paulo'
) stored;

alter table public.negotiations
  -- Cuándo termina el trabajo acordado. Si alguien cancela o lo da por terminado antes, pasa a ser ese momento.
  add column finishes_at timestamptz,
  add column cancelled_by uuid check (cancelled_by in (worker_id, employer_id));

update public.negotiations set finishes_at = proposals.finishes_at
from public.proposals where proposals.id = proposal_id and status = 'agreed';

alter table public.negotiations add check (finishes_at is not null or (status <> 'agreed' and cancelled_by is null));

create table public.ratings (
  id uuid primary key,
  negotiation_id uuid not null references public.negotiations (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  subject_id uuid not null references public.profiles (id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  published_at timestamptz not null, -- Hasta entonces la ve solo quien la escribió.
  unique (negotiation_id, author_id)
);

create index on public.negotiations (finishes_at) where status = 'agreed';
create index on public.ratings (subject_id, published_at);
create index on public.ratings (author_id);

-- Tiempo para calificar después del trabajo. Cuando se acaba se publica lo que haya, aunque falte una de las dos partes.
create function private.rating_time()
  returns interval
  language sql
  immutable
  set search_path = ''
as $$ select interval '14 days' $$;

create type public.reputation as (
  stars numeric(2, 1), -- null si todavía nadie calificó a esa persona.
  ratings int,
  finished int,
  cancelled int
);

-- Lo que se sabe de alguien por sus trabajos anteriores.
create function private.reputation(p_user_id uuid)
  returns public.reputation
  language sql
  stable
  security definer
  set search_path = ''
as $$
  select
    (select avg(rating.stars) from public.ratings as rating
      where rating.subject_id = p_user_id and rating.published_at <= now())::numeric(2, 1),
    (select count(*)::int from public.ratings where subject_id = p_user_id and published_at <= now()),
    (select count(*)::int from public.negotiations
      where p_user_id in (worker_id, employer_id) and cancelled_by is null and finishes_at <= now()),
    (select count(*)::int from public.negotiations where cancelled_by = p_user_id);
$$;

-- La reputación propia y la de las personas cuyo perfil se puede ver.
create view public.reputations with (security_invoker = true) as
select user_id, private.reputation(user_id) as reputation from public.worker_profiles
union all
select user_id, private.reputation(user_id) from public.employer_profiles;

-- Igual que antes, y hasta cuándo puede calificar quien consulta.
drop view public.deals;
create view public.deals with (security_invoker = true) as
select
  negotiation.*,
  proposal.sender_id as proposed_by,
  other.name as other_name,
  case
    when other.name is not null -- Quien borró su cuenta no tiene nombre, y ya no se califica.
      and negotiation.finishes_at <= now()
      and negotiation.finishes_at + private.rating_time() > now()
      and negotiation.cancelled_by is distinct from (select auth.uid())
      and not exists (
        select 1 from public.ratings
        where ratings.negotiation_id = negotiation.id and ratings.subject_id <> (select auth.uid())
      )
    then negotiation.finishes_at + private.rating_time()
  end as rate_until
from public.negotiations as negotiation
join public.employer_profiles as employer on employer.user_id = negotiation.employer_id
cross join lateral (
  select case
    when negotiation.employer_id = (select auth.uid()) then private.full_name(negotiation.worker_id)
    else coalesce(employer.company_name, private.first_name(negotiation.employer_id))
  end as name
) as other
left join public.messages as proposal on proposal.id = negotiation.proposal_id;

alter table public.ratings enable row level security;

create policy "cada persona ve lo que opinó y lo publicado sobre quienes puede ver" on public.ratings
  for select to authenticated using (
    author_id = (select auth.uid())
    or (
      published_at <= now()
      and (
        exists (select 1 from public.worker_profiles where user_id = subject_id)
        or exists (select 1 from public.employer_profiles where user_id = subject_id)
      )
    )
  );

grant select on public.reputations, public.deals to authenticated;
-- Falta `author_id` a propósito: la app promete que un comentario aparece sin el nombre de quien lo escribió.
grant select (id, negotiation_id, subject_id, stars, comment, created_at, published_at) on public.ratings to authenticated;

-- Igual que antes, y anota cuándo termina el trabajo acordado o quién lo canceló.
create or replace function private.log_message(
  p_negotiation public.negotiations,
  p_kind public.message_kind,
  p_id uuid default gen_random_uuid(),
  p_body text default ''
)
  returns void
  language plpgsql
  set search_path = ''
as $$
declare
  v_sender_id uuid := (select auth.uid());
begin
  insert into public.messages (id, negotiation_id, sender_id, kind, body)
  values (p_id, p_negotiation.id, v_sender_id, p_kind, p_body);

  update public.negotiations set
    status = case
      when p_kind = 'agreed' then 'agreed'
      when p_kind in ('ended', 'cancelled') then 'ended'
      else status
    end,
    respond_by = case when worker_id <> v_sender_id then respond_by end,
    finishes_at = case
      when p_kind = 'agreed' then (select proposals.finishes_at from public.proposals where id = proposal_id)
      when p_kind in ('cancelled', 'finished') then now()
      else finishes_at
    end,
    cancelled_by = case when p_kind = 'cancelled' then v_sender_id else cancelled_by end,
    updated_at = now()
  where id = p_negotiation.id;

  if p_kind in ('ended', 'cancelled') then
    delete from public.notifications where negotiation_id = p_negotiation.id;
  end if;

  insert into public.notifications as notification (user_id, kind, job_id, worker_id, negotiation_id, read_at)
  select
    person_id, p_kind::text::public.notification_kind, p_negotiation.job_id, p_negotiation.worker_id, p_negotiation.id,
    case when person_id = v_sender_id then now() end
  from unnest(array[p_negotiation.worker_id, p_negotiation.employer_id]) as person_id
  where person_id <> v_sender_id or p_kind in ('chosen', 'agreed')
  on conflict (user_id, job_id, kind, worker_id) do update set
    count = case when notification.read_at is null then notification.count + 1 else 1 end,
    created_at = now(),
    read_at = excluded.read_at;
end;
$$;

-- Deshace un acuerdo antes de que empiece el trabajo. Si cancela el profesional, el empleo vuelve a estar abierto.
create function private.cancel_deal(p_negotiation_id uuid)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_job_id uuid;
  v_negotiation public.negotiations;
begin
  -- El empleo se bloquea antes que la negociación, igual que en `close_job`, para que no se esperen entre sí.
  select job_id into v_job_id from public.negotiations
  where id = p_negotiation_id and v_user_id in (worker_id, employer_id);
  perform 1 from public.jobs where id = v_job_id for no key update;
  v_negotiation := private.my_negotiation(p_negotiation_id, '{agreed}');
  if exists (select 1 from public.proposals where id = v_negotiation.proposal_id and begins_at <= now()) then
    raise exception 'El trabajo ya empezó' using errcode = '22023';
  end if;

  perform private.log_message(v_negotiation, 'cancelled');
  if v_user_id = v_negotiation.employer_id then return; end if;

  update public.matches set status = 'dismissed', decided_at = now()
  where job_id = v_job_id and worker_id = v_user_id;
  update public.jobs set closed_at = null where id = v_job_id and begins_at > now();
  if not found then return; end if;

  -- Quien ya había marcado interés sigue ahí para que lo elijan. A quien no respondió se le avisa como la primera vez.
  delete from public.notifications where job_id = v_job_id and kind = 'job_closed';
  with fitting as (
    insert into public.matches (job_id, worker_id, employer_id)
    select job_id, worker_id, employer_id from private.job_fits where job_id = v_job_id and compatible
    on conflict do nothing
    returning worker_id
  )
  update public.jobs set notified_count = notified_count + (select count(*) from fitting) where id = v_job_id;
  insert into public.notifications (user_id, kind, job_id)
  select worker_id, 'new_job', v_job_id from public.matches where job_id = v_job_id and status = 'pending';
end;
$$;

-- Da por terminado un trabajo que ya empezó, sin esperar a la fecha acordada.
create function private.finish_job(p_negotiation_id uuid)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  v_negotiation public.negotiations := private.my_negotiation(p_negotiation_id, '{agreed}');
begin
  if v_negotiation.finishes_at <= now() then return; end if; -- Ya había terminado.
  if exists (select 1 from public.proposals where id = v_negotiation.proposal_id and begins_at > now()) then
    raise exception 'El trabajo todavía no empezó' using errcode = '22023';
  end if;
  perform private.log_message(v_negotiation, 'finished');
end;
$$;

-- Cuando llega la hora de fin, avisa a las dos personas. Cuando se acaba el tiempo para calificar, cierra la
-- negociación: ya no se puede escribir ni ver el teléfono, el nombre completo y la dirección.
create function private.finish_deals()
  returns void
  language sql
  set search_path = ''
as $$
  insert into public.notifications (user_id, kind, job_id, worker_id, negotiation_id)
  select person_id, 'finished', job_id, worker_id, id
  from public.negotiations as negotiation
  cross join unnest(array[worker_id, employer_id]) as person_id
  where status = 'agreed'
    and finishes_at <= now()
    and finishes_at + private.rating_time() > now()
    and not exists (select 1 from public.notifications where negotiation_id = negotiation.id and kind = 'finished')
  on conflict do nothing;

  update public.negotiations set status = 'ended'
  where status = 'agreed' and finishes_at + private.rating_time() <= now();
$$;

select cron.schedule('terminar-acuerdos', '* * * * *', 'select private.finish_deals()');

create function private.rate(p_id uuid, p_negotiation_id uuid, p_stars int, p_comment text)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  v_author_id uuid := (select auth.uid());
  -- Bloqueada: si las dos personas califican a la vez, la segunda ve la calificación de la primera.
  v_negotiation public.negotiations := private.my_negotiation(p_negotiation_id, '{agreed,ended}');
  v_subject_id uuid := case
    when v_author_id = v_negotiation.worker_id then v_negotiation.employer_id else v_negotiation.worker_id
  end;
  v_published_at timestamptz;
begin
  if exists (select 1 from public.ratings where id = p_id) then return; end if; -- La app lo intentó de nuevo.
  select rate_until into v_published_at from public.deals where id = p_negotiation_id;
  if v_published_at is null then raise exception 'Ya no se puede calificar' using errcode = 'P0002'; end if;

  -- Si hubo una cancelación califica una sola persona: no hay a quién esperar.
  if v_negotiation.cancelled_by is not null then v_published_at := now(); end if;
  insert into public.ratings (id, negotiation_id, author_id, subject_id, stars, comment, published_at)
  values (p_id, p_negotiation_id, v_author_id, v_subject_id, p_stars, btrim(p_comment, E' \n\r\t'), v_published_at);
  if (select count(*) from public.ratings where negotiation_id = p_negotiation_id) = 2 then
    update public.ratings set published_at = now() where negotiation_id = p_negotiation_id;
  end if;

  insert into public.notifications (user_id, kind, job_id, worker_id, negotiation_id)
  values (v_subject_id, 'rated', v_negotiation.job_id, v_negotiation.worker_id, p_negotiation_id);
end;
$$;

create function public.cancel_deal(p_negotiation_id uuid)
  returns void
  language sql
  set search_path = ''
as $$ select private.cancel_deal(p_negotiation_id) $$;

create function public.finish_job(p_negotiation_id uuid)
  returns void
  language sql
  set search_path = ''
as $$ select private.finish_job(p_negotiation_id) $$;

create function public.rate(p_id uuid, p_negotiation_id uuid, p_stars int, p_comment text default '')
  returns void
  language sql
  set search_path = ''
as $$ select private.rate(p_id, p_negotiation_id, p_stars, p_comment) $$;

grant execute on function
  private.rating_time(),
  private.reputation(uuid),
  private.cancel_deal(uuid),
  private.finish_job(uuid),
  private.rate(uuid, uuid, int, text),
  public.cancel_deal(uuid),
  public.finish_job(uuid),
  public.rate(uuid, uuid, int, text)
to authenticated;
