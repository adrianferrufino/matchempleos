-- Igual que antes, pero primero bloquea los empleos, y siempre en el mismo orden. Dos profesionales que guardaban su
-- perfil a la vez podían quedar esperándose entre sí, y la base de datos cancelaba lo que había guardado uno de ellos.
create or replace function private.match_worker()
  returns void
  language sql
  security definer
  set search_path = ''
as $$
  with open_jobs as (
    select job.id, job.employer_id
    from public.jobs as job
    join private.job_fits as fit on fit.job_id = job.id
    where fit.worker_id = (select auth.uid()) and fit.compatible and job.closed_at is null and job.begins_at > now()
    order by job.id
    for no key update of job
  ), fitting as (
    insert into public.matches (job_id, worker_id, employer_id)
    select id, (select auth.uid()), employer_id from open_jobs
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
