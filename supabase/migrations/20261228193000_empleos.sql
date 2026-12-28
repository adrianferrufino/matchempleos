-- Empleos, compatibilidad y avisos. Un empleo está abierto hasta que lo cierran o llega su hora de inicio.

-- La API no publica este esquema: lo que hay aquí solo se alcanza desde las funciones y vistas de `public`.
create schema private;
grant usage on schema private to authenticated;

create type public.pay_unit as enum ('hour', 'day', 'month');
create type public.match_status as enum ('pending', 'interested', 'dismissed');
create type public.notification_kind as enum ('new_job', 'workers_found', 'interest', 'job_closed');

-- Turnos de la semana que ocupa un horario, como '6-night'. Cada turno cuenta aunque se ocupe solo en parte.
create function private.slots(p_weekdays smallint[], p_starts_at time, p_ends_at time)
  returns text[]
  language sql
  immutable
  set search_path = ''
as $$
  select array_agg(distinct (weekday + shift.day + 6) % 7 + 1 || '-' || shift.name)
  from unnest(p_weekdays) as weekday
  cross join (
    select
      extract(epoch from p_starts_at) / 3600 as starts,
      extract(epoch from p_ends_at) / 3600 + case when p_ends_at <= p_starts_at then 24 else 0 end as ends
  ) as hours
  -- La noche va de 18 h a 6 h: la madrugada del lunes es parte de la noche del domingo.
  join (
    values
      (-1, 'night', -6, 6),
      (0, 'morning', 6, 12), (0, 'afternoon', 12, 18), (0, 'night', 18, 30),
      (1, 'morning', 30, 36), (1, 'afternoon', 36, 42), (1, 'night', 42, 54)
  ) as shift (day, name, from_hour, to_hour) on hours.starts < shift.to_hour and hours.ends > shift.from_hour;
$$;

create table public.jobs (
  id uuid primary key,
  employer_id uuid not null references public.employer_profiles (user_id) on delete cascade,
  zone_id text not null references public.zones (id),
  starts_on date not null,
  ends_on date not null,
  weekdays smallint[] not null, -- Días de la semana que se trabajan entre esas fechas. 1 es lunes.
  starts_at time not null,
  ends_at time not null, -- Si no es posterior a `starts_at`, termina al día siguiente.
  pay_unit public.pay_unit not null,
  pay_cents int not null check (pay_cents between 100 and 5000000),
  details text not null default '' check (char_length(details) <= 500),
  notified_count int not null default 0, -- Profesionales compatibles que recibieron el aviso.
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  begins_at timestamptz not null generated always as ((starts_on + starts_at) at time zone 'America/Sao_Paulo') stored,
  slots text[] not null generated always as (private.slots(weekdays, starts_at, ends_at)) stored,
  unique (id, employer_id),
  check (starts_on <= ends_on),
  check (starts_at <> ends_at)
);

create table public.job_skills (
  job_id uuid not null references public.jobs (id) on delete cascade,
  skill_id text not null references public.skills (id),
  level public.skill_level not null,
  required boolean not null,
  primary key (job_id, skill_id)
);

-- Una fila por profesional avisado, aunque después deje de ser compatible: así nadie recibe dos veces lo mismo.
create table public.matches (
  job_id uuid not null,
  worker_id uuid not null references public.worker_profiles (user_id) on delete cascade,
  employer_id uuid not null, -- Repite el de `jobs` para que los permisos de una tabla no dependan de la otra.
  status public.match_status not null default 'pending',
  decided_at timestamptz,
  primary key (job_id, worker_id),
  foreign key (job_id, employer_id) references public.jobs (id, employer_id) on delete cascade
);

create table public.notifications (
  id bigint primary key generated always as identity,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.notification_kind not null,
  job_id uuid not null references public.jobs (id) on delete cascade,
  worker_id uuid references public.worker_profiles (user_id) on delete cascade, -- Solo en 'interest'.
  count int not null default 1, -- Solo en 'workers_found': agrupa a los que llegan antes de leer el aviso.
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique nulls not distinct (user_id, job_id, kind, worker_id)
);

-- Salario mínimo por hora. La app avisa si la tarifa queda por debajo, pero deja publicar.
create table public.minimum_wages (
  valid_from date primary key,
  hour_cents int not null
);

insert into public.minimum_wages (valid_from, hour_cents) values
  ('2026-01-01', 737), -- Decreto 12.797/2025
  ('2027-01-01', 830), -- Decreto 13.219/2026
  ('2027-12-16', 872); -- El mismo decreto: baja la jornada máxima a 40 horas.

create index on public.jobs (employer_id);
create index on public.jobs (zone_id);
create index on public.jobs (begins_at) where closed_at is null;
create index on public.job_skills (skill_id);
create index on public.matches (worker_id, status);
create index on public.matches (employer_id);
create index on public.notifications (job_id);
create index on public.notifications (worker_id);

-- Compatibilidad de cada profesional con cada empleo. Es la única definición: la usan los avisos y las pantallas.
-- Filtra por habilidades obligatorias, distancia y horarios. Un nivel menos que el pedido vale la mitad; dos, nada.
-- Puntos: 70 por habilidades (las obligatorias pesan el doble) y 30 por cercanía, que llegan a 0 a los 50 km.
create view private.job_fits with (security_invoker = true) as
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
) as fit;

-- El profesional ve el nombre de la empresa o, si contrata una persona, solo su primer nombre.
create function private.first_name(p_user_id uuid)
  returns text
  language sql
  stable
  security definer
  set search_path = ''
as $$ select split_part(full_name, ' ', 1) from public.profiles where id = p_user_id $$;

-- Los empleos que puede ver un profesional, con lo que combina y lo que le falta para cada uno.
create view public.offers with (security_invoker = true) as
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
  job.closed_at is null and job.begins_at > now() as open,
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
  match.decided_at
from public.jobs as job
join public.employer_profiles as employer on employer.user_id = job.employer_id
join private.job_fits as fit on fit.job_id = job.id and fit.worker_id = (select auth.uid())
left join public.matches as match on match.job_id = job.id and match.worker_id = (select auth.uid());

-- Los profesionales interesados en los empleos abiertos de un contratante.
create view public.applicants with (security_invoker = true) as
select match.job_id, match.worker_id, match.decided_at, fit.km, fit.score
from public.matches as match
join private.job_fits as fit on fit.job_id = match.job_id and fit.worker_id = match.worker_id
where match.employer_id = (select auth.uid()) and match.status = 'interested';

-- Con esto el contratante llega al perfil del profesional: solo si marcó interés y mientras el empleo está abierto.
create function private.is_applicant(p_worker_id uuid)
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
  );
$$;

alter table public.jobs enable row level security;
alter table public.job_skills enable row level security;
alter table public.matches enable row level security;
alter table public.notifications enable row level security;
alter table public.minimum_wages enable row level security;

create policy "el contratante ve sus empleos; el profesional, los abiertos y los que le interesaron" on public.jobs
  for select to authenticated using (
    employer_id = (select auth.uid())
    or (
      closed_at is null
      and begins_at > now()
      and exists (select 1 from public.worker_profiles where user_id = (select auth.uid()))
    )
    or exists (
      select 1 from public.matches
      where matches.job_id = jobs.id and matches.worker_id = (select auth.uid()) and matches.status = 'interested'
    )
  );

create policy "quien ve un empleo ve lo que pide" on public.job_skills
  for select to authenticated using (exists (select 1 from public.jobs where jobs.id = job_id));

create policy "quien ve un empleo ve a quien contrata" on public.employer_profiles
  for select to authenticated using (exists (select 1 from public.jobs where jobs.employer_id = user_id));

create policy "el profesional ve los suyos; el contratante, solo los interesados" on public.matches
  for select to authenticated using (
    worker_id = (select auth.uid()) or (employer_id = (select auth.uid()) and status = 'interested')
  );

create policy "el contratante ve el nombre de los interesados" on public.profiles
  for select to authenticated using (private.is_applicant(id));

create policy "el contratante ve el perfil de los interesados" on public.worker_profiles
  for select to authenticated using (private.is_applicant(user_id));

create policy "el contratante ve las habilidades de los interesados" on public.worker_skills
  for select to authenticated using (private.is_applicant(user_id));

create policy "el contratante ve la disponibilidad de los interesados" on public.worker_availability
  for select to authenticated using (private.is_applicant(user_id));

create policy "cada persona maneja sus avisos" on public.notifications
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "con sesión se lee el salario mínimo" on public.minimum_wages for select to authenticated using (true);

create policy "cada persona escucha solo sus avisos" on realtime.messages
  for select to authenticated using (
    extension = 'broadcast' and (select realtime.topic()) = 'user:' || (select auth.uid())
  );

-- Todo lo demás se escribe con las funciones de abajo.
grant select on public.jobs, public.job_skills, public.matches, public.notifications, public.minimum_wages,
  public.offers, public.applicants, private.job_fits to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Le dice al dispositivo que hay algo nuevo. No manda el contenido: la app lo pide con sus permisos.
create function private.announce()
  returns trigger
  language plpgsql
  security definer
  set search_path = ''
as $$
begin
  if tg_op <> 'UPDATE' or new.read_at is null then
    perform realtime.send('{}', 'changed', 'user:' || coalesce(new.user_id, old.user_id), true);
  end if;
  return null;
end;
$$;

create trigger announce after insert or update or delete on public.notifications
  for each row execute function private.announce();

create function private.publish_job(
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
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_starts_on date;
  v_ends_on date;
  v_weekdays smallint[];
begin
  -- Se cortó la conexión después de publicar y la app lo intentó de nuevo.
  if exists (select 1 from public.jobs where id = p_id and employer_id = v_employer_id) then return; end if;

  if not exists (select 1 from public.zones where id = p_zone_id and allows_jobs) then
    raise exception 'En esa zona no hay empleos' using errcode = '22023';
  end if;
  -- También es el tope para contar los días: con una fecha infinita no se terminaría nunca.
  if p_starts_on < v_today or p_ends_on > v_today + 365 then
    raise exception 'El empleo tiene que ser entre hoy y dentro de un año' using errcode = '22023';
  end if;

  -- Quedan solo los días que caen entre las fechas, y las fechas empiezan y terminan en un día de trabajo.
  select min(day)::date, max(day)::date, array_agg(distinct extract(isodow from day)::smallint)
  into v_starts_on, v_ends_on, v_weekdays
  from generate_series(p_starts_on::timestamp, p_ends_on, interval '1 day') as day
  where extract(isodow from day) = any (p_weekdays);

  if v_starts_on is null or (v_starts_on + p_starts_at) at time zone 'America/Sao_Paulo' <= now() then
    raise exception 'El empleo tiene que empezar en el futuro' using errcode = '22023';
  end if;

  insert into public.jobs
    (id, employer_id, zone_id, starts_on, ends_on, weekdays, starts_at, ends_at, pay_unit, pay_cents, details)
  values
    (p_id, v_employer_id, p_zone_id, v_starts_on, v_ends_on, v_weekdays, p_starts_at, p_ends_at, p_pay_unit,
      p_pay_cents, btrim(p_details));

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

-- Al guardar su perfil, un profesional puede pasar a ser compatible con empleos ya publicados. Él los ve en la app;
-- el aviso es para los contratantes.
create function private.match_worker()
  returns void
  language sql
  security definer
  set search_path = ''
as $$
  with fitting as (
    insert into public.matches (job_id, worker_id, employer_id)
    select fit.job_id, fit.worker_id, fit.employer_id
    from private.job_fits as fit
    join public.jobs as job on job.id = fit.job_id
    where fit.worker_id = (select auth.uid()) and fit.compatible and job.closed_at is null and job.begins_at > now()
    on conflict do nothing
    returning job_id, employer_id
  ), told as (
    insert into public.notifications as notification (user_id, kind, job_id)
    select employer_id, 'workers_found', job_id from fitting
    on conflict (user_id, job_id, kind, worker_id) do update set
      count = case when notification.read_at is null then notification.count + 1 else 1 end,
      created_at = now(),
      read_at = null
  )
  update public.jobs set notified_count = notified_count + 1 where id in (select job_id from fitting);
$$;

create function private.decide(p_job_id uuid, p_status public.match_status)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
declare
  v_worker_id uuid := (select auth.uid());
  v_employer_id uuid;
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
  else
    delete from public.notifications
    where user_id = v_employer_id and kind = 'interest' and job_id = p_job_id and worker_id = v_worker_id;
  end if;
end;
$$;

create function private.close_job(p_job_id uuid)
  returns void
  language plpgsql
  security definer
  set search_path = ''
as $$
begin
  update public.jobs set closed_at = now()
  where id = p_job_id and employer_id = (select auth.uid()) and closed_at is null;
  if not found then return; end if;

  -- Los avisos de un empleo cerrado ya no sirven. Solo se entera quien estaba esperando respuesta.
  delete from public.notifications where job_id = p_job_id;
  insert into public.notifications (user_id, kind, job_id)
  select worker_id, 'job_closed', p_job_id from public.matches where job_id = p_job_id and status = 'interested';
end;
$$;

-- Lo que puede llamar la app. `p_id` lo elige la app para que reintentar no publique dos veces.
create function public.publish_job(
  p_id uuid,
  p_zone_id text,
  p_starts_on date,
  p_ends_on date,
  p_weekdays smallint[],
  p_starts_at time,
  p_ends_at time,
  p_pay_unit public.pay_unit,
  p_pay_cents int,
  p_skills jsonb, -- [{"skill_id": "pintura", "level": "basic", "required": true}]
  p_details text default ''
)
  returns void
  language sql
  set search_path = ''
as $$
  select private.publish_job(
    p_id, p_zone_id, p_starts_on, p_ends_on, p_weekdays, p_starts_at, p_ends_at, p_pay_unit, p_pay_cents, p_skills,
    p_details
  );
$$;

create function public.close_job(p_job_id uuid)
  returns void
  language sql
  set search_path = ''
as $$ select private.close_job(p_job_id) $$;

-- 'pending' deshace una decisión anterior: el contratante deja de ver el perfil.
create function public.decide(p_job_id uuid, p_status public.match_status)
  returns void
  language sql
  set search_path = ''
as $$ select private.decide(p_job_id, p_status) $$;

-- Igual que antes, más la última línea.
create or replace function public.save_worker_profile(
  p_full_name text,
  p_birth_date date,
  p_zone_id text,
  p_skills jsonb, -- [{"skill_id": "pintura", "level": "basic"}]
  p_availability jsonb, -- [{"weekday": 1, "shift": "morning"}]
  p_about text default '',
  p_max_distance_km int default null
)
  returns void
  language plpgsql
  set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  insert into public.profiles (id, role, full_name)
  values (v_user_id, 'worker', btrim(p_full_name))
  on conflict (id) do update set full_name = excluded.full_name;

  insert into public.personal_data (user_id, birth_date)
  values (v_user_id, p_birth_date)
  on conflict (user_id) do update set birth_date = excluded.birth_date;

  insert into public.worker_profiles (user_id, zone_id, max_distance_km, about)
  values (v_user_id, p_zone_id, p_max_distance_km, btrim(p_about))
  on conflict (user_id) do update
    set zone_id = excluded.zone_id, max_distance_km = excluded.max_distance_km, about = excluded.about;

  delete from public.worker_skills where user_id = v_user_id;
  insert into public.worker_skills (user_id, skill_id, level)
  select v_user_id, choice.skill_id, choice.level
  from jsonb_to_recordset(p_skills) as choice (skill_id text, level public.skill_level);

  delete from public.worker_availability where user_id = v_user_id;
  insert into public.worker_availability (user_id, weekday, shift)
  select v_user_id, choice.weekday, choice.shift
  from jsonb_to_recordset(p_availability) as choice (weekday smallint, shift public.day_shift);

  perform private.match_worker();
end;
$$;

grant execute on function
  private.first_name(uuid),
  private.is_applicant(uuid),
  private.publish_job(uuid, text, date, date, smallint[], time, time, public.pay_unit, int, jsonb, text),
  private.close_job(uuid),
  private.decide(uuid, public.match_status),
  private.match_worker(),
  public.publish_job(uuid, text, date, date, smallint[], time, time, public.pay_unit, int, jsonb, text),
  public.close_job(uuid),
  public.decide(uuid, public.match_status)
to authenticated;
