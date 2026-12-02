-- Annual academic-year window in Korea. Existing rows are unchanged.
create function private.job_apply_season(d date) returns integer
language sql immutable strict set search_path='' as $$
 select extract(year from d)::integer - case when extract(month from d)<=2 then 1 else 0 end
$$;
create function private.job_apply_in_season(d date, y integer) returns boolean
language sql immutable strict set search_path='' as $$
 select d>=make_date(y,7,1) and d<make_date(y+1,3,1)
$$;
create function private.job_apply_read_allowed() returns boolean
language sql stable security definer set search_path='' as $$
 select private.portal_read_allowed() and exists(
  select 1 from public.profiles p where p.user_id=(select auth.uid())
    and p.signup_type='student' and p.approval_status='approved' and p.academic_year=2
    and p.enrollment_status in ('enrolled','early_employment','leave'))
$$;
create function private.job_apply_write_allowed(d date) returns boolean
language sql stable security definer set search_path='' as $$
 select private.portal_write_allowed() and exists(
  select 1 from public.profiles p where p.user_id=(select auth.uid())
    and p.signup_type='student' and p.approval_status='approved' and p.academic_year=2
    and p.enrollment_status='enrolled')
  and private.job_apply_in_season((now() at time zone 'Asia/Seoul')::date,private.job_apply_season((now() at time zone 'Asia/Seoul')::date))
  and private.job_apply_in_season(d,private.job_apply_season((now() at time zone 'Asia/Seoul')::date))
  and d<=(now() at time zone 'Asia/Seoul')::date
$$;
revoke all on function private.job_apply_season(date),private.job_apply_in_season(date,integer),private.job_apply_read_allowed(),private.job_apply_write_allowed(date) from public,anon;
grant execute on function private.job_apply_read_allowed(),private.job_apply_write_allowed(date) to authenticated;
alter policy job_apply_read on public.job_applications using (
 (select public.portal_super_admin_allowed()) or (user_id=(select auth.uid()) and (select private.job_apply_read_allowed()))
);
alter policy job_apply_insert on public.job_applications with check (
 user_id=(select auth.uid()) and private.job_apply_write_allowed(applied_date) and deleted_at is null
);
alter policy job_apply_update on public.job_applications using (
 user_id=(select auth.uid()) and deleted_at is null and private.job_apply_write_allowed(applied_date)
) with check (user_id=(select auth.uid()) and private.job_apply_write_allowed(applied_date));
alter policy job_goal_read on public.job_application_settings using ((select public.portal_super_admin_allowed()) or (select private.job_apply_read_allowed()));
