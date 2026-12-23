-- Maintain alumni news and its audit entry in one transaction.
-- The Edge API authenticates the caller; only service_role may execute this RPC.
create or replace function public.admin_mutate_alumni_news(
 p_news_id text, p_action text, p_expected_updated_at text,
 p_actor_user_id uuid, p_changes jsonb default '{}'::jsonb
) returns boolean
language plpgsql security invoker set search_path = ''
as $$
declare
 v_before text;
 v_after text;
 v_version text;
 v_stamp text;
begin
 if p_actor_user_id is null or p_action is null or p_action not in ('adminNewsEdit','adminNewsDelete','adminNewsRestore') then
  return false;
 end if;
 select status, updated_at into v_before, v_version
 from public.alumni_news where id = p_news_id for update;
 if not found or v_version is distinct from p_expected_updated_at then return false; end if;
 if p_action = 'adminNewsRestore' then
  if v_before is distinct from 'DELETED' then return false; end if;
  v_after := 'HIDDEN';
 else
  if v_before is null or v_before not in ('PENDING','APPROVED','REJECTED','HIDDEN') then return false; end if;
  v_after := case when p_action = 'adminNewsDelete' then 'DELETED' else v_before end;
 end if;
 v_stamp := to_char(clock_timestamp() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"');
 if p_action = 'adminNewsEdit' then
  -- Explicit columns exclude identity, approval, status and mail fields.
  update public.alumni_news set
   news_type=p_changes->>'news_type',title=p_changes->>'title',content=p_changes->>'content',
   company=p_changes->>'company',job_title=p_changes->>'job_title',organization=p_changes->>'organization',
   position_title=p_changes->>'position_title',school_name=p_changes->>'school_name',
   degree_or_program=p_changes->>'degree_or_program',event_date=p_changes->>'event_date',
   location=p_changes->>'location',relationship=p_changes->>'relationship',external_url=p_changes->>'external_url',
   updated_at=v_stamp
  where id=p_news_id;
 else
  update public.alumni_news set status=v_after,updated_at=v_stamp where id=p_news_id;
 end if;
 insert into public.alumni_audit_logs(actor_user_id,action,target_kind,target_id,previous_status,new_status)
 values(p_actor_user_id,p_action,'alumni_news',p_news_id,v_before,v_after);
 return true;
end;
$$;
revoke all on function public.admin_mutate_alumni_news(text,text,text,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.admin_mutate_alumni_news(text,text,text,uuid,jsonb) to service_role;
