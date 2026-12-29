-- Negociación: el contratante elige a un interesado, conversan, se proponen condiciones y cierran un acuerdo.

create type public.negotiation_status as enum ('open', 'agreed', 'ended');
create type public.message_kind as enum ('chosen', 'message', 'proposal', 'agreed', 'ended');

create table public.negotiations (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  worker_id uuid not null,
  employer_id uuid not null references public.employer_profiles (user_id) on delete cascade,
  status public.negotiation_status not null default 'open',
  -- Hasta entonces el contratante no puede dejarla para elegir a otra persona. Se borra cuando el profesional responde.
  respond_by timestamptz,
  proposal_id uuid unique, -- La propuesta vigente o, si hay acuerdo, la aceptada.
  updated_at timestamptz not null default now(),
  unique (job_id, worker_id), -- Si se vuelven a elegir, siguen en la misma conversación.
  foreign key (job_id, worker_id) references public.matches (job_id, worker_id) on delete cascade
);

-- Cada empleo tiene una sola negociación a la vez, y un solo acuerdo.
create unique index one_negotiation_per_job on public.negotiations (job_id) where status <> 'ended';

-- Todo lo que pasa en una negociación: lo que se escribe, lo que se propone y lo que se decide.
create table public.messages (
  id uuid primary key,
  negotiation_id uuid not null references public.negotiations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  kind public.message_kind not null,
  body text not null default '' check (char_length(body) <= 1000),
  created_at timestamptz not null default clock_timestamp(),
  check ((kind = 'message') = (body <> ''))
);

-- Las condiciones de un mensaje de tipo 'proposal'. No se editan: cualquier cambio es una propuesta nueva.
create table public.proposals (
  id uuid primary key references public.messages (id) on delete cascade,
  starts_on date not null,
  ends_on date not null,
  weekdays smallint[] not null,
  starts_at time not null,
  ends_at time not null,
  pay_unit public.pay_unit not null,
  pay_cents int not null check (pay_cents between 100 and 5000000),
  begins_at timestamptz not null generated always as ((starts_on + starts_at) at time zone 'America/Sao_Paulo') stored,
  check (starts_at <> ends_at)
);

-- Con `set null`, borrar una cuenta funciona sin importar en qué orden se borran sus filas.
alter table public.negotiations
  add foreign key (proposal_id) references public.proposals (id) on delete set null;

-- El teléfono y la dirección van aparte porque la otra persona los ve recién cuando hay acuerdo.
create table public.contacts (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  -- DDD y número. Los celulares tienen 9 dígitos y los fijos, 8 (Resolução Anatel 749/2022, arts. 11, 12 y 15).
  phone text not null check (phone ~ '^[1-9]{2}([7-9]\d{8}|[2-6]\d{7})$')
);

create table public.job_addresses (
  job_id uuid primary key references public.jobs (id) on delete cascade,
  address text not null check (address = btrim(address) and char_length(address) between 5 and 200)
);

alter table public.notifications
  add column negotiation_id uuid references public.negotiations (id) on delete cascade; -- También llevan `worker_id`.

create index on public.negotiations (worker_id, updated_at);
create index on public.negotiations (employer_id, updated_at);
create index on public.messages (negotiation_id, created_at);
create index on public.messages (sender_id);
create index on public.notifications (negotiation_id);

create function private.full_name(p_user_id uuid)
  returns text
  language sql
  stable
  security definer
  set search_path = ''
as $$ select full_name from public.profiles where id = p_user_id $$;

-- Las negociaciones de cada persona, con quién son y quién propuso las condiciones vigentes. El nombre se ve también
-- cuando terminan sin acuerdo y ya no se puede abrir el perfil.
create view public.deals with (security_invoker = true) as
select
  negotiation.*,
  proposal.sender_id as proposed_by,
  case
    when negotiation.employer_id = (select auth.uid()) then private.full_name(negotiation.worker_id)
    else coalesce(employer.company_name, private.first_name(negotiation.employer_id))
  end as other_name
from public.negotiations as negotiation
join public.employer_profiles as employer on employer.user_id = negotiation.employer_id
left join public.messages as proposal on proposal.id = negotiation.proposal_id;

-- Igual que antes, más el último caso: mientras negocian y cuando hay acuerdo.
create or replace function private.is_applicant(p_worker_id uuid)
  returns boolean
  language sql
  stable
  security definer
  set search_path = ''
as $$
  select exists (
    select 1
    from public.matches as match
    join public.jobs as job on job.id = match.job_id
    where match.worker_id = p_worker_id
      and match.employer_id = (select auth.uid())
      and match.status = 'interested'
      and job.closed_at is null
      and job.begins_at > now()
  ) or exists (
    select 1 from public.negotiations
    where worker_id = p_worker_id and employer_id = (select auth.uid()) and status <> 'ended'
  );
$$;

alter table public.negotiations enable row level security;
alter table public.messages enable row level security;
alter table public.proposals enable row level security;
alter table public.contacts enable row level security;
alter table public.job_addresses enable row level security;

create policy "cada persona ve sus negociaciones" on public.negotiations
  for select to authenticated using (worker_id = (select auth.uid()) or employer_id = (select auth.uid()));

-- Las reglas que siguen se apoyan en la anterior: al consultar `negotiations` solo aparecen las propias.
create policy "quien negocia lee la conversación" on public.messages
  for select to authenticated using (exists (select 1 from public.negotiations where negotiations.id = negotiation_id));

create policy "quien negocia ve las propuestas" on public.proposals
  for select to authenticated using (exists (select 1 from public.messages where messages.id = proposals.id));

create policy "quien negoció un empleo lo sigue viendo" on public.jobs
  for select to authenticated using (exists (select 1 from public.negotiations where negotiations.job_id = jobs.id));

create policy "cada persona maneja su teléfono" on public.contacts
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "con acuerdo se ve el teléfono de la otra persona" on public.contacts
  for select to authenticated using (
    exists (select 1 from public.negotiations where status = 'agreed' and user_id in (worker_id, employer_id))
  );

create policy "con acuerdo se ve el nombre completo de la otra persona" on public.profiles
  for select to authenticated using (
    exists (select 1 from public.negotiations where status = 'agreed' and profiles.id in (worker_id, employer_id))
  );

create policy "el contratante ve la dirección; el profesional, con acuerdo" on public.job_addresses
  for select to authenticated using (
    exists (
      select 1 from public.negotiations
      where negotiations.job_id = job_addresses.job_id and (status = 'agreed' or employer_id = (select auth.uid()))
    )
  );

grant select on public.negotiations, public.messages, public.proposals, public.job_addresses, public.deals
  to authenticated;
grant select, insert, update on public.contacts to authenticated;

-- Las fechas como se guardan: quedan solo los días de la semana que caen entre ellas, y empiezan y terminan en un día
-- de trabajo. El tope de un año evita además contar sin fin si llega una fecha infinita.
create function private.work_dates(
  p_starts_on date,
  p_ends_on date,
  p_weekdays smallint[],
  p_starts_at time,
  out starts_on date,
  out ends_on date,
  out weekdays smallint[]
)
  language plpgsql
  set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if p_starts_on < v_today or p_ends_on > v_today + 365 then
    raise exception 'El empleo tiene que ser entre hoy y dentro de un año' using errcode = '22023';
  end if;

  select min(day)::date, max(day)::date, array_agg(distinct extract(isodow from day)::smallint)
  into starts_on, ends_on, weekdays
  from generate_series(p_starts_on::timestamp, p_ends_on, interval '1 day') as day
  where extract(isodow from day) = any (p_weekdays);

  if starts_on is null or (starts_on + p_starts_at) at time zone 'America/Sao_Paulo' <= now() then
    raise exception 'El empleo tiene que empezar en el futuro' using errcode = '22023';
  end if;
end;
$$;

-- Igual que antes, con las fechas calculadas por `work_dates`.
create or replace function private.publish_job(
  p_id uuid,
  p_zone_id text,
  p_starts_on date,
  p_ends_on date,
  p_weekdays smallint[],
  p_starts_at time,
  p_ends_at time,
  p_pay_unit public.pay_unit,
  p_pay_cents int,
  p_skills jsonb,
  p_details text
)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  v_employer_id uuid := (select auth.uid());
begin
  -- Se cortó la conexión después de publicar y la app lo intentó de nuevo.
  if exists (select 1 from public.jobs where id = p_id and employer_id = v_employer_id) then return; end if;

  if not exists (select 1 from public.zones where id = p_zone_id and allows_jobs) then
    raise exception 'En esa zona no hay empleos' using errcode = '22023';
  end if;

  insert into public.jobs
    (id, employer_id, zone_id, starts_on, ends_on, weekdays, starts_at, ends_at, pay_unit, pay_cents, details)
  select
    p_id, v_employer_id, p_zone_id, dates.starts_on, dates.ends_on, dates.weekdays, p_starts_at, p_ends_at, p_pay_unit,
    p_pay_cents, btrim(p_details)
  from private.work_dates(p_starts_on, p_ends_on, p_weekdays, p_starts_at) as dates;

  insert into public.job_skills (job_id, skill_id, level, required)
  select p_id, asked.skill_id, asked.level, asked.required
  from jsonb_to_recordset(p_skills) as asked (skill_id text, level public.skill_level, required boolean);

  if not exists (select 1 from public.job_skills where job_id = p_id and required) then
    raise exception 'El empleo necesita una habilidad obligatoria' using errcode = '22023';
  end if;

  with fitting as (
    insert into public.matches (job_id, worker_id, employer_id)
    select job_id, worker_id, employer_id from private.job_fits where job_id = p_id and compatible
    returning worker_id
  ), told as (
    insert into public.notifications (user_id, kind, job_id)
    select worker_id, 'new_job', p_id from fitting
  )
  update public.jobs set notified_count = (select count(*) from fitting) where id = p_id;
end;
$$;

-- Una negociación de quien llama. La bloquea, para que dos cambios a la vez vayan en fila.
create function private.my_negotiation(p_id uuid, p_statuses public.negotiation_status[])
  returns public.negotiations
  language plpgsql
  set search_path = ''
as $$
declare
  v_negotiation public.negotiations;
begin
  select * into v_negotiation from public.negotiations
  where id = p_id and status = any (p_statuses) and (select auth.uid()) in (worker_id, employer_id)
  for no key update;
  if not found then raise exception 'La negociación ya no está abierta' using errcode = 'P0002'; end if;
  return v_negotiation;
end;
$$;

-- Deja constancia en la conversación, cambia el estado si terminó y avisa a la otra persona. Elegir y cerrar el acuerdo
-- queda en los avisos de las dos, aunque quien lo hizo ya lo da por leído.
create function private.log_message(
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
    status = case when p_kind in ('agreed', 'ended') then p_kind::text::public.negotiation_status else status end,
    respond_by = case when worker_id <> v_sender_id then respond_by end,
    updated_at = now()
  where id = p_negotiation.id;

  if p_kind = 'ended' then delete from public.notifications where negotiation_id = p_negotiation.id; end if;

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

-- Cuando un empleo deja de estar abierto, sus avisos ya no sirven. Solo se entera quien estaba esperando respuesta.
create function private.tell_job_closed(p_job_id uuid, p_chosen_id uuid default null)
  returns void
  language plpgsql
  set search_path = ''
as $$
begin
  delete from public.notifications where job_id = p_job_id;
  insert into public.notifications (user_id, kind, job_id)
  select worker_id, 'job_closed', p_job_id from public.matches
  where job_id = p_job_id and status = 'interested' and worker_id is distinct from p_chosen_id;
end;
$$;

create function private.choose_worker(p_job_id uuid, p_worker_id uuid)
  returns uuid
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  v_job public.jobs;
  v_negotiation public.negotiations;
begin
  -- Con el empleo y el interés bloqueados, nadie elige a dos personas ni a quien se está arrepintiendo.
  select * into v_job from public.jobs
  where id = p_job_id and employer_id = (select auth.uid()) and closed_at is null and begins_at > now()
  for no key update;
  perform 1 from public.matches
  where job_id = v_job.id and worker_id = p_worker_id and status = 'interested'
  for no key update;
  if not found then raise exception 'Ya no se puede elegir a esta persona' using errcode = 'P0002'; end if;

  select * into v_negotiation from public.negotiations where job_id = p_job_id and status <> 'ended';
  if v_negotiation.worker_id = p_worker_id then return v_negotiation.id; end if; -- La app lo intentó de nuevo.
  if found then raise exception 'Ya hay una negociación abierta' using errcode = 'P0002'; end if;

  -- Tiene 24 horas para responder o, si el empleo empieza antes de 48, la mitad del tiempo que falta.
  insert into public.negotiations (job_id, worker_id, employer_id, respond_by)
  values (p_job_id, p_worker_id, v_job.employer_id, now() + least(interval '24 hours', (v_job.begins_at - now()) / 2))
  on conflict (job_id, worker_id) do update
    set status = 'open', respond_by = excluded.respond_by, proposal_id = null
  returning * into v_negotiation;

  perform private.log_message(v_negotiation, 'chosen');
  return v_negotiation.id;
end;
$$;

create function private.send_message(p_id uuid, p_negotiation_id uuid, p_body text)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  v_negotiation public.negotiations := private.my_negotiation(p_negotiation_id, '{open,agreed}');
begin
  if exists (select 1 from public.messages where id = p_id) then return; end if; -- La app lo intentó de nuevo.
  perform private.log_message(v_negotiation, 'message', p_id, btrim(p_body, E' \n\r\t'));
end;
$$;

-- Lo que la otra persona va a necesitar si hay acuerdo: el teléfono de quien llama y, si contrata, la dirección.
create function private.save_contact(p_negotiation public.negotiations, p_phone text, p_address text)
  returns void
  language plpgsql
  set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  insert into public.contacts (user_id, phone) values (v_user_id, p_phone)
  on conflict (user_id) do update set phone = excluded.phone;

  if v_user_id = p_negotiation.employer_id then
    insert into public.job_addresses (job_id, address) values (p_negotiation.job_id, btrim(p_address))
    on conflict (job_id) do update set address = excluded.address;
  end if;
end;
$$;

create function private.propose(
  p_id uuid,
  p_negotiation_id uuid,
  p_starts_on date,
  p_ends_on date,
  p_weekdays smallint[],
  p_starts_at time,
  p_ends_at time,
  p_pay_unit public.pay_unit,
  p_pay_cents int,
  p_phone text,
  p_address text
)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  v_negotiation public.negotiations := private.my_negotiation(p_negotiation_id, '{open}');
begin
  if exists (select 1 from public.messages where id = p_id) then return; end if; -- La app lo intentó de nuevo.
  perform private.save_contact(v_negotiation, p_phone, p_address);
  perform private.log_message(v_negotiation, 'proposal', p_id);

  insert into public.proposals (id, starts_on, ends_on, weekdays, starts_at, ends_at, pay_unit, pay_cents)
  select p_id, dates.starts_on, dates.ends_on, dates.weekdays, p_starts_at, p_ends_at, p_pay_unit, p_pay_cents
  from private.work_dates(p_starts_on, p_ends_on, p_weekdays, p_starts_at) as dates;

  update public.negotiations set proposal_id = p_id where id = v_negotiation.id;
end;
$$;

-- Aceptar la propuesta vigente cierra el acuerdo: las condiciones ya no cambian y el empleo deja de estar abierto.
create function private.accept_proposal(p_proposal_id uuid, p_phone text, p_address text)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_negotiation public.negotiations;
begin
  -- El empleo se bloquea antes que la negociación, igual que en `close_job`, para que no se esperen entre sí.
  perform 1 from public.jobs
  where id = (select job_id from public.negotiations where proposal_id = p_proposal_id)
  for no key update;
  select * into v_negotiation from public.negotiations
  where proposal_id = p_proposal_id and status <> 'ended' and v_user_id in (worker_id, employer_id)
  for no key update;
  if v_negotiation.status = 'agreed' then return; end if; -- La app lo intentó de nuevo.

  -- Tiene que ser la última, de la otra persona, y no puede haber pasado su hora de inicio.
  perform 1
  from public.proposals as proposal
  join public.messages as message using (id)
  where proposal.id = v_negotiation.proposal_id and message.sender_id <> v_user_id and proposal.begins_at > now();
  if not found then raise exception 'La propuesta ya no se puede aceptar' using errcode = 'P0002'; end if;

  perform private.save_contact(v_negotiation, p_phone, p_address);
  update public.jobs set closed_at = now() where id = v_negotiation.job_id;
  perform private.tell_job_closed(v_negotiation.job_id, v_negotiation.worker_id);
  perform private.log_message(v_negotiation, 'agreed');
end;
$$;

-- Igual que antes, y si se estaba negociando, dejar de tener interés termina la negociación.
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
  select fit.employer_id into v_employer_id
  from private.job_fits as fit
  join public.jobs as job on job.id = fit.job_id
  where fit.job_id = p_job_id
    and fit.worker_id = v_worker_id
    and (p_status <> 'interested' or (fit.compatible and job.closed_at is null and job.begins_at > now()));
  if v_employer_id is null then
    raise exception 'El empleo ya no está disponible' using errcode = 'P0002';
  end if;

  insert into public.matches (job_id, worker_id, employer_id, status, decided_at)
  values (p_job_id, v_worker_id, v_employer_id, p_status, now())
  on conflict (job_id, worker_id) do update set status = excluded.status, decided_at = excluded.decided_at;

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

-- Terminar sin acuerdo. El profesional puede hacerlo siempre; el contratante espera a que responda o a que venza el plazo.
create function private.end_negotiation(p_negotiation_id uuid)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  v_job_id uuid;
  v_negotiation public.negotiations;
begin
  select job_id into v_job_id from public.negotiations
  where id = p_negotiation_id and worker_id = (select auth.uid()) and status = 'open';
  if found then
    perform private.decide(v_job_id, 'dismissed'); -- Así tampoco lo vuelven a elegir.
    return;
  end if;

  v_negotiation := private.my_negotiation(p_negotiation_id, '{open}');
  if v_negotiation.respond_by > now() then
    raise exception 'El profesional todavía está a tiempo de responder' using errcode = '22023';
  end if;
  perform private.log_message(v_negotiation, 'ended');
end;
$$;

-- Igual que antes, y si se estaba negociando, termina la negociación.
create or replace function private.close_job(p_job_id uuid)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  v_negotiation public.negotiations;
begin
  update public.jobs set closed_at = now()
  where id = p_job_id and employer_id = (select auth.uid()) and closed_at is null;
  if not found then return; end if;

  select * into v_negotiation from public.negotiations where job_id = p_job_id and status = 'open' for no key update;
  if found then perform private.log_message(v_negotiation, 'ended'); end if;
  perform private.tell_job_closed(p_job_id);
end;
$$;

-- Lo que puede llamar la app. Los `p_id` los elige la app para que reintentar no repita nada.
create function public.choose_worker(p_job_id uuid, p_worker_id uuid)
  returns uuid
  language sql
  set search_path = ''
as $$ select private.choose_worker(p_job_id, p_worker_id) $$;

create function public.send_message(p_id uuid, p_negotiation_id uuid, p_body text)
  returns void
  language sql
  set search_path = ''
as $$ select private.send_message(p_id, p_negotiation_id, p_body) $$;

create function public.propose(
  p_id uuid,
  p_negotiation_id uuid,
  p_starts_on date,
  p_ends_on date,
  p_weekdays smallint[],
  p_starts_at time,
  p_ends_at time,
  p_pay_unit public.pay_unit,
  p_pay_cents int,
  p_phone text,
  p_address text default null -- Solo quien contrata.
)
  returns void
  language sql
  set search_path = ''
as $$
  select private.propose(
    p_id, p_negotiation_id, p_starts_on, p_ends_on, p_weekdays, p_starts_at, p_ends_at, p_pay_unit, p_pay_cents,
    p_phone, p_address
  );
$$;

create function public.accept_proposal(p_proposal_id uuid, p_phone text, p_address text default null)
  returns void
  language sql
  set search_path = ''
as $$ select private.accept_proposal(p_proposal_id, p_phone, p_address) $$;

create function public.end_negotiation(p_negotiation_id uuid)
  returns void
  language sql
  set search_path = ''
as $$ select private.end_negotiation(p_negotiation_id) $$;

grant execute on function
  private.full_name(uuid),
  private.choose_worker(uuid, uuid),
  private.send_message(uuid, uuid, text),
  private.propose(uuid, uuid, date, date, smallint[], time, time, public.pay_unit, int, text, text),
  private.accept_proposal(uuid, text, text),
  private.end_negotiation(uuid),
  public.choose_worker(uuid, uuid),
  public.send_message(uuid, uuid, text),
  public.propose(uuid, uuid, date, date, smallint[], time, time, public.pay_unit, int, text, text),
  public.accept_proposal(uuid, text, text),
  public.end_negotiation(uuid)
to authenticated;
