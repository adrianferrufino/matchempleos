-- Igual que antes, pero reintentar una denuncia no falla aunque lo denunciado ya no se vea: pasa si además se bloqueó a
-- esa persona.
create or replace function private.report(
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
  if exists (select 1 from private.reports where id = p_id and reporter_id = (select auth.uid())) then return; end if;
  if p_subject_id is null or p_subject_id = (select auth.uid()) then
    raise exception 'Ya no se puede denunciar' using errcode = 'P0002';
  end if;
  insert into private.reports (id, reporter_id, subject_id, target, target_id, reason, details, evidence)
  values (
    p_id, (select auth.uid()), p_subject_id, p_target, p_target_id, p_reason, btrim(p_details, E' \n\r\t'), p_evidence
  )
  on conflict (id) do nothing; -- Llegó dos veces a la vez.
end;
$$;
