-- Extend the existing administrator gate without weakening its server/session checks.
-- Existing super_admin remains the internal compatibility role; registry distinguishes owner/faculty.
create table private.portal_faculty (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(btrim(name)) between 2 and 80),
 email text unique check (email is null or (email=lower(btrim(email)) and char_length(email)<=254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$')),
 user_id uuid unique references auth.users(id) on delete restrict,
 role text not null default 'faculty' check (role in ('owner','faculty')),
 enabled boolean not null default true,
 mail_verified boolean not null default false,
 mail_types text[] not null default array['signup','study','learning','career','alumni']::text[]
   check (mail_types <@ array['signup','study','learning','career','alumni']::text[]),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 mail_since timestamptz not null default now(),
 check (not mail_verified or email is not null),
 check (user_id is null or email is not null)
);
create unique index portal_faculty_one_owner on private.portal_faculty(role) where role='owner';
alter table private.portal_faculty enable row level security;
revoke all on private.portal_faculty from public,anon,authenticated;
create table private.portal_faculty_audit (
 id bigint generated always as identity primary key,
 faculty_id uuid not null references private.portal_faculty(id),
 actor_user_id uuid not null references auth.users(id),
 action text not null,
 created_at timestamptz not null default now()
);
alter table private.portal_faculty_audit enable row level security;
revoke all on private.portal_faculty_audit from public,anon,authenticated;
-- Preserve the one existing verified owner; fail closed if the production identity differs.
insert into private.portal_faculty(name,email,user_id,role,mail_verified,mail_since)
 select p.full_name,lower(u.email),u.id,'owner',true,'-infinity'::timestamptz
 from auth.users u join public.profiles p on p.user_id=u.id
 join public.account_roles r on r.user_id=u.id
 where lower(p.email)=lower(u.email)
   and u.email_confirmed_at is not null and p.approval_status='approved'
   and p.signup_type='staff' and r.role='super_admin' and p.enrollment_status='enrolled'
   and (u.banned_until is null or u.banned_until<=now());
do $$ begin
 if (select count(*) from private.portal_faculty where role='owner')<>1 then
  raise exception 'EXISTING_OWNER_NOT_VERIFIED';
 end if;
end $$;

-- Only server functions can create staff profiles. Keep all existing student/alumni constraints.
alter table public.profiles drop constraint profiles_signup_identity;
alter table public.profiles add constraint profiles_signup_identity check (
 (signup_type='student' and ((student_no is not null and graduation_year is null)
  or (enrollment_status in ('early_employment','graduated') and alumni_source_id is not null
      and graduation_year between 2000 and extract(year from current_date)::integer+5)))
 or (signup_type='staff' and student_no is null and graduation_year is null and academic_year is null)
 or (signup_type='alumni' and student_no is null and graduation_year is not null
     and graduation_year between 1900 and extract(year from current_date)::integer)
);

create function private.faculty_identity_valid(p_user_id uuid)
 returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from private.portal_faculty f
  join auth.users u on u.id=f.user_id join public.profiles p on p.user_id=u.id
  join public.account_roles r on r.user_id=u.id
  where f.user_id=p_user_id and f.enabled and f.email=lower(u.email)
   and f.email=lower(p.email) and u.email_confirmed_at is not null
   and (u.banned_until is null or u.banned_until<=now())
   and p.signup_type='staff' and p.approval_status='approved'
   and p.enrollment_status='enrolled' and r.role='super_admin')
$$;
revoke all on function private.faculty_identity_valid(uuid) from public,anon,authenticated;
create or replace function public.portal_super_admin_allowed()
 returns boolean language sql stable security definer set search_path='' as $$
 select private.portal_read_allowed() and private.faculty_identity_valid(auth.uid())
$$;
create function public.portal_owner_allowed()
 returns boolean language sql stable security definer set search_path='' as $$
 select public.portal_super_admin_allowed() and exists(
  select 1 from private.portal_faculty where user_id=auth.uid() and role='owner')
$$;
revoke all on function public.portal_owner_allowed() from public,anon;
grant execute on function public.portal_owner_allowed() to authenticated;

-- Approved school addresses can enter the separate staff signup flow, never normal student signup.
-- Bound faculty addresses cannot change via self-service Auth email update.
create or replace function private.portal_reject_kopo_auth_signup()
 returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' and new.email is distinct from old.email
 and exists(select 1 from private.portal_faculty where user_id=old.id) then
  raise exception using errcode='23514',message='FACULTY_EMAIL_CHANGE_REQUIRES_OWNER';
 end if;
 if tg_op='INSERT' and new.raw_user_meta_data->>'signup_type'='staff' then
  if exists(select 1 from private.portal_faculty f where f.email=lower(btrim(new.email))
    and f.enabled and f.role='faculty' and f.user_id is null) then return new; end if;
  raise exception using errcode='23514',message='FACULTY_SIGNUP_NOT_ENABLED';
 end if;
 if (tg_op='INSERT' or new.email is distinct from old.email)
 and split_part(lower(btrim(coalesce(new.email,''))),'@',2) ~ '(^|[.])kopo[.]ac[.]kr$' then
  raise exception using errcode='23514',message='KOPO_EMAIL_SIGNUP_NOT_ALLOWED';
 end if;
 return new;
end $$;

-- Called only by the verified account itself. Never upgrades an existing student/alumnus.
create function public.register_faculty_member()
 returns public.profiles language plpgsql security definer set search_path='' as $$
declare u auth.users%rowtype; f private.portal_faculty%rowtype; p public.profiles%rowtype;
begin
 select * into u from auth.users where id=auth.uid();
 if u.id is null or u.email_confirmed_at is null or (u.banned_until is not null and u.banned_until>now())
 then raise exception 'EMAIL_NOT_VERIFIED'; end if;
 select * into f from private.portal_faculty where email=lower(u.email) and enabled for update;
 if f.id is null or f.role<>'faculty' or (f.user_id is not null and f.user_id<>u.id)
 then raise exception 'FACULTY_SIGNUP_NOT_ENABLED'; end if;
 select * into p from public.profiles where user_id=u.id;
 if p.user_id is not null and (p.signup_type<>'staff' or f.user_id is distinct from u.id)
 then raise exception 'EXISTING_NON_FACULTY_ACCOUNT'; end if;
 if f.user_id=u.id then return p; end if;
 insert into public.profiles(user_id,full_name,email,student_no,academic_year,graduation_year,signup_type,approval_status,enrollment_status,mobile_phone)
 values(u.id,f.name,f.email,null,null,null,'staff','approved','enrolled',null) returning * into p;
 insert into public.account_roles(user_id,role) values(u.id,'super_admin')
 on conflict(user_id) do update set role='super_admin';
 update private.portal_faculty set user_id=u.id,mail_verified=true,mail_since=case when mail_verified then mail_since else now() end,updated_at=now() where id=f.id;
 insert into private.portal_faculty_audit(faculty_id,actor_user_id,action) values(f.id,u.id,'registered');
 return p;
end $$;
revoke all on function public.register_faculty_member() from public,anon;
grant execute on function public.register_faculty_member() to authenticated;

create function public.faculty_admin_list()
 returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not public.portal_owner_allowed() then raise exception 'OWNER_NOT_AUTHORIZED'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object(
  'id',f.id,'name',f.name,'email',f.email,'role',f.role,'enabled',f.enabled,
  'registered',f.user_id is not null,'mail_verified',f.mail_verified,
  'identity_valid',private.faculty_identity_valid(f.user_id),'mail_types',f.mail_types,
  'created_at',f.created_at,'updated_at',f.updated_at) order by f.role='owner' desc,f.created_at)
  from private.portal_faculty f),'[]'::jsonb);
end $$;

create function public.faculty_admin_save(p_id uuid,p_name text,p_email text,p_enabled boolean,p_mail_verified boolean,p_mail_types text[])
 returns uuid language plpgsql security definer set search_path='' as $$
declare f private.portal_faculty%rowtype; v_id uuid; v_name text:=btrim(p_name); v_email text:=nullif(lower(btrim(p_email)),'');
begin
 if not public.portal_owner_allowed() then raise exception 'OWNER_NOT_AUTHORIZED'; end if;
 if v_name is null or char_length(v_name) not between 2 and 80 or p_enabled is null or p_mail_verified is null
  or p_mail_types is null or not (p_mail_types <@ array['signup','study','learning','career','alumni']::text[])
  or array_position(p_mail_types,null) is not null
  or (v_email is not null and (char_length(v_email)>254 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'))
  or (p_mail_verified and v_email is null) then raise exception 'INVALID_FACULTY'; end if;
 if p_id is not null then
  select * into f from private.portal_faculty where id=p_id for update;
  if f.id is null then raise exception 'FACULTY_NOT_FOUND'; end if;
  if f.role='owner' and (not p_enabled or v_email is distinct from f.email) then raise exception 'OWNER_PROTECTED'; end if;
  if f.user_id is not null and v_email is distinct from f.email then raise exception 'LINKED_EMAIL_IMMUTABLE'; end if;
 end if;
 if v_email is not null and exists(select 1 from auth.users u join public.profiles p on p.user_id=u.id
  where lower(u.email)=v_email and (f.user_id is distinct from u.id or p.signup_type<>'staff'))
 then raise exception 'EMAIL_ALREADY_USED'; end if;
 if p_id is null then
  insert into private.portal_faculty(name,email,enabled,mail_verified,mail_types)
  values(v_name,v_email,p_enabled,p_mail_verified,p_mail_types) returning id into v_id;
 else
  update private.portal_faculty set name=v_name,email=v_email,enabled=p_enabled,
   mail_verified=case when f.user_id is not null then true when v_email is distinct from f.email then false else p_mail_verified end,
   mail_types=p_mail_types,updated_at=now(),
   mail_since=case when v_email is distinct from f.email or (p_enabled and not f.enabled) or (p_mail_verified and not f.mail_verified) then now() else f.mail_since end
  where id=f.id returning id into v_id;
  if f.user_id is not null and f.role='faculty' then
   if p_enabled and not f.enabled then
    if not exists(select 1 from auth.users where id=f.user_id and lower(email)=f.email and email_confirmed_at is not null
     and (banned_until is null or banned_until<=now())) then raise exception 'EMAIL_NOT_VERIFIED'; end if;
    update public.profiles set approval_status='approved',full_name=v_name,updated_at=now() where user_id=f.user_id and signup_type='staff';
    update public.account_roles set role='super_admin' where user_id=f.user_id;
   elsif not p_enabled and f.enabled then
    update public.profiles set approval_status='suspended',updated_at=now() where user_id=f.user_id and signup_type='staff';
    update public.account_roles set role='student' where user_id=f.user_id;
    update private.portal_sessions set revoked_at=now() where user_id=f.user_id and revoked_at is null;
   else
    update public.profiles set full_name=v_name,updated_at=now() where user_id=f.user_id and signup_type='staff';
   end if;
  end if;
 end if;
 insert into private.portal_faculty_audit(faculty_id,actor_user_id,action)
 values(v_id,auth.uid(),case when p_id is null then 'created' when not p_enabled then 'disabled' else 'updated' end);
 return v_id;
end $$;
revoke all on function public.faculty_admin_list(),public.faculty_admin_save(uuid,text,text,boolean,boolean,text[]) from public,anon;
grant execute on function public.faculty_admin_list(),public.faculty_admin_save(uuid,text,text,boolean,boolean,text[]) to authenticated;

-- Recipients are resolved solely on the server. Pending faculty may receive mail only after
-- the owner explicitly verifies the mailbox; binding requires separate Supabase email verification.
create function public.faculty_mail_recipients(p_kind text,p_event_at timestamptz default now())
 returns table(email text,user_id uuid,is_owner boolean) language sql stable security definer set search_path='' as $$
 select f.email,f.user_id,f.role='owner' from private.portal_faculty f
 where f.enabled and f.email is not null and f.mail_verified and p_kind=any(f.mail_types)
  and f.mail_since<=p_event_at
  and (private.faculty_identity_valid(f.user_id) or
    (f.user_id is null and f.role='faculty' and not exists(
       select 1 from auth.users u join public.profiles p on p.user_id=u.id
       where lower(u.email)=f.email and p.signup_type<>'staff')))
 order by f.role='owner' desc,f.email
$$;
revoke all on function public.faculty_mail_recipients(text,timestamptz) from public,anon,authenticated;
grant execute on function public.faculty_mail_recipients(text,timestamptz) to service_role;

-- Legacy delivery defaults resolve from the protected owner registry, not a literal address.
create or replace function private.portal_faculty_owner_email()
returns text language sql stable security definer set search_path='' as $$
 select email from private.portal_faculty where role='owner' and enabled and private.faculty_identity_valid(user_id)
$$;
revoke all on function private.portal_faculty_owner_email() from public,anon,authenticated;
grant execute on function private.portal_faculty_owner_email() to service_role;

-- Keep existing delivery histories, now with one claim per event AND recipient.
alter table public.signup_admin_notification_deliveries drop constraint signup_admin_notification_deliveries_pkey;
alter table public.signup_admin_notification_deliveries add primary key(user_id,recipient_email);
alter table public.study_plan_admin_reports add column recipient_email text not null default private.portal_faculty_owner_email();
alter table public.study_plan_admin_reports drop constraint study_plan_admin_reports_pkey;
alter table public.study_plan_admin_reports add primary key(week_start,report_type,recipient_email);
alter table public.ready_report_deliveries add column recipient_email text not null default private.portal_faculty_owner_email();
alter table public.ready_report_deliveries drop constraint ready_report_deliveries_pkey;
alter table public.ready_report_deliveries add primary key(week_start,recipient_email);
-- Historical default exists for backwards compatibility with old edge deployments during rollout.
-- New code always provides a resolved recipient.
alter policy study_settings_admin_update on public.study_settings
 using ((select public.portal_owner_allowed())) with check ((select public.portal_owner_allowed()));

CREATE OR REPLACE FUNCTION public.register_portal_member_v4(p_name text, p_student_no text, p_signup_type text, p_graduation_year integer, p_academic_year smallint, p_mobile_phone text)
 RETURNS profiles
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 v_user auth.users%rowtype;
 v_profile public.profiles%rowtype;
 v_is_professor_email boolean;
 v_mobile text;
begin
 if auth.uid() is null then raise exception 'AUTH_REQUIRED'; end if;
 select * into v_user from auth.users where id=auth.uid();
 if v_user.id is null or v_user.email_confirmed_at is null then
  raise exception 'EMAIL_NOT_VERIFIED';
 end if;
 if exists(select 1 from private.portal_faculty f where f.email=lower(v_user.email) and f.enabled)
   or v_user.raw_user_meta_data->>'signup_type'='staff' then
  raise exception 'USE_FACULTY_REGISTRATION';
 end if;
 v_is_professor_email := false;
 if char_length(btrim(coalesce(p_name,''))) not between 2 and 80 then
  raise exception 'INVALID_NAME';
 end if;
 if p_signup_type is null or p_signup_type not in ('student','alumni') then
  raise exception 'INVALID_TYPE';
 end if;
 if p_signup_type='alumni' and
   (p_student_no is not null or p_graduation_year is null
    or p_graduation_year not between 1900 and extract(year from current_date)
    or p_academic_year is not null) then
  raise exception 'INVALID_ALUMNI';
 end if;
 if p_signup_type='student' and p_graduation_year is not null then
  raise exception 'INVALID_YEAR';
 end if;
 if not v_is_professor_email and p_signup_type='student'
  and (p_student_no is null or btrim(p_student_no) !~ '^[0-9A-Za-z-]{3,30}$') then
  raise exception 'INVALID_STUDENT_NUMBER';
 end if;
 if (not v_is_professor_email and p_signup_type='student'
     and (p_academic_year is null or p_academic_year not in (1,2)))
    or (v_is_professor_email and p_academic_year is not null) then
  raise exception 'INVALID_GRADE';
 end if;
 if not v_is_professor_email then
  if p_mobile_phone is null or btrim(p_mobile_phone) !~ '^[0-9 -]+$' then
   raise exception 'MOBILE_PHONE_REQUIRED';
  end if;
  v_mobile:=regexp_replace(btrim(p_mobile_phone),'[^0-9]','','g');
  if v_mobile !~ '^01[016789][0-9]{7,8}$' then
   raise exception 'INVALID_MOBILE_PHONE';
  end if;
 else
  v_mobile:=null;
 end if;
 insert into public.profiles
  (user_id,full_name,email,student_no,approval_status,enrollment_status,
   signup_type,graduation_year,academic_year,mobile_phone)
 values
  (v_user.id,btrim(p_name),lower(v_user.email),
   case when v_is_professor_email then null else btrim(p_student_no) end,
   'pending',case when p_signup_type='alumni' then 'graduated' else 'enrolled' end,
   case when v_is_professor_email then 'staff' else p_signup_type end,
   p_graduation_year,
   case when v_is_professor_email or p_signup_type='alumni'
    then null else p_academic_year end,v_mobile)
 on conflict(user_id) do nothing;
 insert into public.account_roles(user_id,role)
  values(v_user.id,'student') on conflict(user_id) do nothing;
 if not v_is_professor_email and p_signup_type='student' then
  insert into public.user_preferences(user_id,preferred_grade)
   values(v_user.id,p_academic_year::text)
   on conflict(user_id) do nothing;
 end if;
 select * into v_profile from public.profiles where user_id=v_user.id;
 return v_profile;
end
$function$
;


create function public.faculty_admin_mail_history(p_id uuid)
 returns jsonb language plpgsql stable security definer set search_path='' as $$
declare address text;
begin
 if not public.portal_owner_allowed() then raise exception 'OWNER_NOT_AUTHORIZED'; end if;
 select email into address from private.portal_faculty where id=p_id;
 if address is null then return '[]'::jsonb; end if;
 return coalesce((select jsonb_agg(to_jsonb(x) order by x.at desc) from (
  select kind,status,at from (
   select 'signup' as kind,delivery_status as status,coalesce(sent_at,attempted_at) as at
    from public.signup_admin_notification_deliveries where recipient_email=address
   union all select 'study',status,coalesce(sent_at,created_at)
    from public.study_plan_admin_reports where recipient_email=address
   union all select 'learning',status,coalesce(sent_at,created_at)
    from public.report_deliveries where recipient_email=address and report_type='super_admin'
   union all select 'career',status,coalesce(sent_at,updated_at)
    from public.ready_report_deliveries where recipient_email=address
   union all select 'alumni',status,coalesce(sent_at,created_at)
    from public.alumni_network_mail_outbox where recipient=address and event_type='approval'
  ) d order by at desc limit 30
 ) x),'[]'::jsonb);
end $$;
revoke all on function public.faculty_admin_mail_history(uuid) from public,anon;
grant execute on function public.faculty_admin_mail_history(uuid) to authenticated;

-- Completed zero-credit reviews remain historical needs_review rows.
-- Count only sessions genuinely awaiting a teacher review.
CREATE OR REPLACE FUNCTION public.portal_admin_health_summary()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
 v_connections integer;
 v_active integer;
 v_max integer;
 v_deadlocks bigint;
BEGIN
 IF NOT public.portal_owner_allowed() THEN
  RAISE EXCEPTION 'ADMIN_NOT_AUTHORIZED' USING ERRCODE='42501';
 END IF;
 SELECT count(*) FILTER(WHERE backend_type='client backend'),
        count(*) FILTER(WHERE state='active' AND backend_type='client backend')
 INTO v_connections,v_active
 FROM pg_catalog.pg_stat_activity;
 v_max:=current_setting('max_connections')::integer;
 SELECT COALESCE(deadlocks,0) INTO v_deadlocks
 FROM pg_catalog.pg_stat_database WHERE datname=current_database();
 RETURN pg_catalog.jsonb_build_object(
  'observedAt', pg_catalog.clock_timestamp(),
  'dbConnections',v_connections,
  'activeQueries',v_active,
  'dbMaxConnections',v_max,
  'deadlocksTotal',COALESCE(v_deadlocks,0),
  'studyActive',(SELECT count(*) FROM public.study_sessions WHERE status='active'),
  'studyNeedsReview',(SELECT count(*) FROM public.study_sessions WHERE status='needs_review' AND review_outcome IS NULL),
  'attempts24h',(SELECT count(*) FROM public.learning_attempts WHERE submitted_at>=now()-interval '24 hours'),
  'helpMailFailed24h',(SELECT count(*) FROM public.help_completion_email_deliveries WHERE status='failed' AND created_at>=now()-interval '24 hours'),
  'studyMailFailed24h',(SELECT count(*) FROM public.study_email_logs WHERE status='failed' AND created_at>=now()-interval '24 hours'),
  'weeklyMailFailed24h',(SELECT count(*) FROM public.report_deliveries WHERE status='failed' AND created_at>=now()-interval '24 hours'),
  'aggregationFailed24h',(SELECT count(*) FROM public.learning_aggregation_jobs WHERE job_status='failed' AND started_at>=now()-interval '24 hours'),
  'studentStudyErrors24h',(SELECT count(*) FROM private.study_client_errors WHERE occurred_at>=now()-interval '24 hours')
 );
END;
$function$
;
