-- Replace the original owner's literal in already-deployed legacy functions/defaults.
-- Use only the existing verified owner registry; preserve permissions, rows and recipient history.
begin;
create or replace function private.portal_faculty_owner_email()
returns text language sql stable security definer set search_path='' as $$
 select email from private.portal_faculty
 where role='owner' and enabled and private.faculty_identity_valid(user_id)
$$;
revoke all on function private.portal_faculty_owner_email() from public,anon,authenticated;
grant execute on function private.portal_faculty_owner_email() to service_role;
do $$
declare
 owner_email text:=private.portal_faculty_owner_email();
 fn regprocedure;
 def text;
begin
 if owner_email is null then raise exception 'EXISTING_OWNER_NOT_VERIFIED'; end if;
 foreach fn in array array[
   to_regprocedure('public.admin_change_student(uuid,uuid,text,text)'),
   to_regprocedure('public.register_portal_member(text,text)'),
   to_regprocedure('public.register_portal_member_v2(text,text,text,integer)'),
   to_regprocedure('public.register_portal_member_v3(text,text,text,integer,smallint)')
 ] loop
  if fn is null then continue; end if;
  def:=pg_get_functiondef(fn);
  if strpos(def,quote_literal(owner_email))>0 then
   execute replace(def,quote_literal(owner_email),'private.portal_faculty_owner_email()');
  end if;
 end loop;
end $$;
-- Existing rows and primary keys are unchanged; keep the compatibility fallback for older callers.
alter table public.study_plan_admin_reports alter column recipient_email set default private.portal_faculty_owner_email();
alter table public.ready_report_deliveries alter column recipient_email set default private.portal_faculty_owner_email();
do $$ begin
 if not exists (select 1 from private.portal_faculty where role='owner' and enabled and private.faculty_identity_valid(user_id)) then
  raise exception 'EXISTING_OWNER_NOT_VERIFIED';
 end if;
 if exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname in ('public','private') and strpos(lower(p.prosrc),lower(private.portal_faculty_owner_email()))>0) then
  raise exception 'OWNER_LITERAL_REMAINS';
 end if;
end $$;
commit;
