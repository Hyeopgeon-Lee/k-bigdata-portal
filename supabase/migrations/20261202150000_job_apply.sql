-- Job applications: portal identity and server-enforced access.
create table public.job_applications (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references public.profiles(user_id) on delete restrict,
 legacy_id text unique,
 company text not null check (length(trim(company)) between 1 and 200),
 position text not null check (length(trim(position)) between 1 and 300),
 site text not null check (length(trim(site)) between 1 and 100),
 job_url text not null check (job_url ~* '^https?://[^[:space:]]+$' and length(job_url)<=2048),
 applied_date date not null,
 application_status text not null default 'applied' check (application_status in ('applied','document_pass','interview','accepted','rejected','withdrawn')),
 recruitment_id text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 deleted_at timestamptz
);
create unique index job_apply_active_url on public.job_applications(user_id,lower(regexp_replace(trim(job_url),'/$',''))) where deleted_at is null;
create index job_apply_user_date on public.job_applications(user_id,applied_date desc);
alter table public.job_applications enable row level security;
revoke all on public.job_applications from public,anon,authenticated;
grant select on public.job_applications to authenticated;
grant insert(company,position,site,job_url,applied_date,application_status,recruitment_id) on public.job_applications to authenticated;
grant update(company,position,site,job_url,applied_date,application_status,recruitment_id,deleted_at) on public.job_applications to authenticated;
create policy job_apply_read on public.job_applications for select to authenticated using (
 (select public.portal_super_admin_allowed()) or (user_id=(select auth.uid()) and (select private.portal_read_allowed()))
);
create policy job_apply_insert on public.job_applications for insert to authenticated with check (
 user_id=(select auth.uid()) and (select private.portal_write_allowed()) and
 exists(select 1 from public.profiles p where p.user_id=(select auth.uid()) and p.signup_type='student' and p.enrollment_status='enrolled')
 and applied_date <= (now() at time zone 'Asia/Seoul')::date and deleted_at is null
);
create policy job_apply_update on public.job_applications for update to authenticated using (
 user_id=(select auth.uid()) and deleted_at is null and (select private.portal_write_allowed()) and
 exists(select 1 from public.profiles p where p.user_id=(select auth.uid()) and p.signup_type='student' and p.enrollment_status='enrolled')
) with check (
 user_id=(select auth.uid()) and (select private.portal_write_allowed()) and
 exists(select 1 from public.profiles p where p.user_id=(select auth.uid()) and p.signup_type='student' and p.enrollment_status='enrolled')
 and applied_date <= (now() at time zone 'Asia/Seoul')::date
);
create function private.job_apply_touch() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at=now(); if new.deleted_at is not null then new.deleted_at=now(); end if; return new; end $$;
create trigger job_apply_touch before update on public.job_applications for each row execute function private.job_apply_touch();
create table public.job_application_settings (id integer primary key check(id=1), weekly_goal integer not null check(weekly_goal between 1 and 100));
insert into public.job_application_settings values(1,5);
alter table public.job_application_settings enable row level security;
revoke all on public.job_application_settings from public,anon,authenticated;
grant select on public.job_application_settings to authenticated;
grant update(weekly_goal) on public.job_application_settings to authenticated;
create policy job_goal_read on public.job_application_settings for select to authenticated using ((select private.portal_read_allowed()) or (select public.portal_super_admin_allowed()));
create policy job_goal_update on public.job_application_settings for update to authenticated using ((select public.portal_super_admin_allowed())) with check ((select public.portal_super_admin_allowed()));
