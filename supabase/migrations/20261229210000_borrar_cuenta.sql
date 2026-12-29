-- Borrar la cuenta. Se borra lo que identifica a la persona y lo que escribió. Con las demás personas quedan, sin su
-- nombre, las condiciones de los acuerdos y las estrellas que les puso.

-- El perfil sobrevive a la cuenta, vacío: de él dependen los acuerdos de las otras personas.
alter table public.profiles drop constraint profiles_id_fkey;
alter table public.profiles alter column full_name drop not null; -- null: la persona borró su cuenta.

-- Vale para cualquier forma de borrar la cuenta: desde la app, desde la web o desde el panel de Supabase.
create function private.erase_account()
  returns trigger
  language plpgsql
  security definer
  set search_path = ''
as $$
begin
  if not exists (select 1 from public.profiles where id = old.id) then return null; end if; -- No terminó de registrarse.

  perform private.leave(old.id);

  update public.profiles set full_name = null where id = old.id;
  delete from public.personal_data where user_id = old.id;
  delete from public.contacts where user_id = old.id;
  delete from public.worker_skills where user_id = old.id;
  delete from public.worker_availability where user_id = old.id;
  update public.worker_profiles set about = '', max_distance_km = null where user_id = old.id;
  update public.employer_profiles set about = '', kind = 'person', company_name = null where user_id = old.id;

  update public.jobs set details = '' where employer_id = old.id;
  delete from public.job_addresses where job_id in (select id from public.jobs where employer_id = old.id);
  delete from public.messages where sender_id = old.id and kind = 'message';
  update public.ratings set comment = '' where author_id = old.id;
  delete from public.ratings where subject_id = old.id;

  delete from public.notifications where user_id = old.id;
  delete from private.push_tokens where user_id = old.id;
  delete from private.emails where user_id = old.id;
  delete from private.blocks where old.id in (blocker_id, blocked_id);
  return null;
end;
$$;

create trigger erase_account after delete on auth.users
  for each row execute function private.erase_account();

create function private.delete_account()
  returns void
  language sql
  security definer
  set search_path = ''
as $$ delete from auth.users where id = (select auth.uid()) $$;

create function public.delete_account()
  returns void
  language sql
  set search_path = ''
as $$ select private.delete_account() $$;

grant execute on function private.delete_account(), public.delete_account() to authenticated;
