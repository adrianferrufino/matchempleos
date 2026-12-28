-- Perfiles. En esta fase cada persona ve solo lo suyo; la fase 2 abre el perfil del profesional al contratante
-- cuando el profesional marca "Tenho interesse".

create type public.user_role as enum ('worker', 'employer');
create type public.skill_level as enum ('basic', 'intermediate', 'advanced');
create type public.day_shift as enum ('morning', 'afternoon', 'night');
create type public.employer_kind as enum ('person', 'company');

-- Cada cuenta tiene un solo rol. `unique (id, role)` permite que las tablas de cada rol exijan el rol correcto.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null,
  full_name text not null check (full_name = btrim(full_name) and char_length(full_name) between 2 and 80),
  created_at timestamptz not null default now(),
  unique (id, role)
);

-- Datos que nadie más verá nunca. Van aparte porque los permisos por fila no pueden ocultar una sola columna.
create table public.personal_data (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  birth_date date not null,
  constraint adult check (
    birth_date between '1900-01-01' and ((now() at time zone 'America/Sao_Paulo') - interval '18 years')::date
  )
);

create table public.worker_profiles (
  user_id uuid primary key,
  role public.user_role not null default 'worker' check (role = 'worker'),
  zone_id text not null references public.zones (id),
  -- null: acepta empleos en todo el Distrito Federal.
  max_distance_km smallint check (max_distance_km between 1 and 200),
  about text not null default '' check (char_length(about) <= 500),
  unique (user_id, role),
  foreign key (user_id, role) references public.profiles (id, role) on delete cascade
);

create table public.worker_skills (
  user_id uuid not null references public.worker_profiles (user_id) on delete cascade,
  skill_id text not null references public.skills (id),
  level public.skill_level not null,
  primary key (user_id, skill_id)
);

create table public.worker_availability (
  user_id uuid not null references public.worker_profiles (user_id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7), -- 1 es lunes, como en ISO 8601.
  shift public.day_shift not null,
  primary key (user_id, weekday, shift)
);

create table public.employer_profiles (
  user_id uuid primary key,
  role public.user_role not null default 'employer' check (role = 'employer'),
  kind public.employer_kind not null,
  company_name text check (company_name = btrim(company_name) and char_length(company_name) between 2 and 80),
  zone_id text not null references public.zones (id),
  about text not null default '' check (char_length(about) <= 500),
  unique (user_id, role),
  foreign key (user_id, role) references public.profiles (id, role) on delete cascade,
  constraint company_has_name check ((kind = 'company') = (company_name is not null))
);

create index on public.worker_profiles (zone_id);
create index on public.worker_skills (skill_id);
create index on public.employer_profiles (zone_id);

alter table public.profiles enable row level security;
alter table public.personal_data enable row level security;
alter table public.worker_profiles enable row level security;
alter table public.worker_skills enable row level security;
alter table public.worker_availability enable row level security;
alter table public.employer_profiles enable row level security;

create policy "cada persona maneja su perfil" on public.profiles
  for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "cada persona maneja sus datos personales" on public.personal_data
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "cada profesional maneja su perfil" on public.worker_profiles
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "cada profesional maneja sus habilidades" on public.worker_skills
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "cada profesional maneja su disponibilidad" on public.worker_availability
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "cada contratante maneja su perfil, en una zona con empleos" on public.employer_profiles
  for all to authenticated using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.zones where zones.id = zone_id and zones.allows_jobs)
  );

-- Las columnas que no aparecen (rol tras crear la cuenta, fecha de alta) no se pueden cambiar desde la app.
grant select, insert (id, role, full_name), update (full_name) on public.profiles to authenticated;
grant select, insert, update (birth_date) on public.personal_data to authenticated;
grant select, insert (user_id, zone_id, max_distance_km, about), update (zone_id, max_distance_km, about)
  on public.worker_profiles to authenticated;
grant select, insert, delete on public.worker_skills, public.worker_availability to authenticated;
grant select, insert (user_id, kind, company_name, zone_id, about), update (kind, company_name, zone_id, about)
  on public.employer_profiles to authenticated;

-- Guardan el perfil completo de una vez: o queda todo o no queda nada. Corren con los permisos de quien las llama.
create function public.save_worker_profile(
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
end;
$$;

create function public.save_employer_profile(
  p_full_name text,
  p_birth_date date,
  p_kind public.employer_kind,
  p_zone_id text,
  p_about text default '',
  p_company_name text default null
)
  returns void
  language plpgsql
  set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  insert into public.profiles (id, role, full_name)
  values (v_user_id, 'employer', btrim(p_full_name))
  on conflict (id) do update set full_name = excluded.full_name;

  insert into public.personal_data (user_id, birth_date)
  values (v_user_id, p_birth_date)
  on conflict (user_id) do update set birth_date = excluded.birth_date;

  insert into public.employer_profiles (user_id, kind, company_name, zone_id, about)
  values (v_user_id, p_kind, btrim(p_company_name), p_zone_id, btrim(p_about))
  on conflict (user_id) do update
    set kind = excluded.kind, company_name = excluded.company_name,
      zone_id = excluded.zone_id, about = excluded.about;
end;
$$;

grant execute on function public.save_worker_profile(text, date, text, jsonb, jsonb, text, int) to authenticated;
grant execute on function public.save_employer_profile(text, date, public.employer_kind, text, text, text)
  to authenticated;
