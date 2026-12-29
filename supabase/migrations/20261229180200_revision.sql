-- Pedir una revisión. Cuando la app dice que un empleo no combina, el profesional puede explicar por qué cree que sí, y
-- lo decide quien contrata (LGPD, art. 20: revisión de lo que se decidió de forma automática).

alter table public.matches add column review_note text check (char_length(review_note) between 1 and 300);

-- Igual que antes, con la reputación de quien contrata y la revisión que pidió el profesional. Quien canceló un acuerdo
-- no vuelve a ese empleo.
create or replace view public.offers with (security_invoker = true) as
select
  job.id,
  job.zone_id,
  job.starts_on,
  job.ends_on,
  job.weekdays,
  job.starts_at,
  job.ends_at,
  job.pay_unit,
  job.pay_cents,
  job.details,
  job.begins_at,
  job.closed_at is null and job.begins_at > now() and not exists (
    select 1 from public.negotiations
    where negotiations.job_id = job.id and negotiations.cancelled_by = (select auth.uid())
  ) as open,
  coalesce(employer.company_name, private.first_name(job.employer_id)) as employer_name,
  employer.kind as employer_kind,
  employer.about as employer_about,
  fit.km,
  fit.score,
  fit.too_far,
  fit.missing_skills,
  fit.missing_slots,
  fit.compatible,
  coalesce(match.status, 'pending') as status,
  match.decided_at,
  job.employer_id,
  private.reputation(job.employer_id) as reputation,
  match.review_note
from public.jobs as job
join public.employer_profiles as employer on employer.user_id = job.employer_id
join private.job_fits as fit on fit.job_id = job.id and fit.worker_id = (select auth.uid())
left join public.matches as match on match.job_id = job.id and match.worker_id = (select auth.uid());

-- Igual que antes, con la reputación de cada profesional, la revisión que pidió y lo que le falta.
create or replace view public.applicants with (security_invoker = true) as
select
  match.job_id,
  match.worker_id,
  match.decided_at,
  fit.km,
  fit.score,
  private.reputation(match.worker_id) as reputation,
  match.review_note,
  fit.too_far,
  fit.missing_skills,
  fit.missing_slots
from public.matches as match
join private.job_fits as fit on fit.job_id = match.job_id and fit.worker_id = match.worker_id
where match.employer_id = (select auth.uid()) and match.status = 'interested';

-- Igual que antes, pero lo que se puede responder lo define `offers`, y cualquier respuesta nueva borra la revisión.
create or replace function private.decide(p_job_id uuid, p_status public.match_status)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  v_worker_id uuid := (select auth.uid());
  v_employer_id uuid;
  v_negotiation public.negotiations;
begin
  -- Marcar interés comparte el perfil, así que exige un empleo abierto y compatible. Descartar o arrepentirse, no.
  select employer_id into v_employer_id
  from public.offers
  where id = p_job_id and (p_status <> 'interested' or (open and compatible));
  if v_employer_id is null then
    raise exception 'El empleo ya no está disponible' using errcode = 'P0002';
  end if;

  insert into public.matches (job_id, worker_id, employer_id, status, decided_at)
  values (p_job_id, v_worker_id, v_employer_id, p_status, now())
  on conflict (job_id, worker_id) do update
    set status = excluded.status, decided_at = excluded.decided_at, review_note = null;

  if p_status = 'interested' then
    insert into public.notifications (user_id, kind, job_id, worker_id)
    values (v_employer_id, 'interest', p_job_id, v_worker_id)
    on conflict do nothing;
    return;
  end if;

  -- La negociación se bloquea antes de tocar los avisos, igual que en `close_job`, para que no se esperen entre sí.
  select * into v_negotiation from public.negotiations
  where job_id = p_job_id and worker_id = v_worker_id and status <> 'ended'
  for no key update;
  if v_negotiation.status = 'agreed' then raise exception 'Ya hay un acuerdo' using errcode = 'P0002'; end if;

  delete from public.notifications
  where user_id = v_employer_id and kind = 'interest' and job_id = p_job_id and worker_id = v_worker_id;
  if v_negotiation.status = 'open' then perform private.log_message(v_negotiation, 'ended'); end if;
end;
$$;

-- Marca interés en un empleo que no combina. Sirve también si, mientras escribía, pasó a combinar.
create function private.ask_review(p_job_id uuid, p_note text)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  v_worker_id uuid := (select auth.uid());
  v_offer public.offers;
begin
  select * into v_offer from public.offers where id = p_job_id and open;
  if v_offer.id is null then raise exception 'El empleo ya no está disponible' using errcode = 'P0002'; end if;
  if v_offer.compatible then
    perform private.decide(p_job_id, 'interested');
    return;
  end if;

  -- El límite cuida a quien contrata: publicar promete avisos solo de quienes combinan.
  if (
    select count(*) from public.matches
    where worker_id = v_worker_id and job_id <> p_job_id and review_note is not null
      and decided_at > now() - interval '1 day'
  ) >= 5 then
    raise exception 'Demasiadas revisiones en un día' using errcode = 'PT429';
  end if;

  insert into public.matches (job_id, worker_id, employer_id, status, decided_at, review_note)
  values (p_job_id, v_worker_id, v_offer.employer_id, 'interested', now(), btrim(p_note, E' \n\r\t'))
  on conflict (job_id, worker_id) do update
    set status = excluded.status, decided_at = excluded.decided_at, review_note = excluded.review_note;
  insert into public.notifications (user_id, kind, job_id, worker_id)
  values (v_offer.employer_id, 'interest', p_job_id, v_worker_id)
  on conflict do nothing;
end;
$$;

create function public.ask_review(p_job_id uuid, p_note text)
  returns void
  language sql
  set search_path = ''
as $$ select private.ask_review(p_job_id, p_note) $$;

grant execute on function private.ask_review(uuid, text), public.ask_review(uuid, text) to authenticated;
