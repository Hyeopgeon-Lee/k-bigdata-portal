-- Restrict self-registration to approved second-year students and graduates.
-- The second-year report includes early employment; existing transfer records and permissions remain unchanged.
create or replace function private.portal_transfer_eligible(p_type text,p_approval text,p_enrollment text,p_grade smallint)
returns boolean language sql immutable set search_path='' as $$
 select coalesce(p_approval='approved' and (
   (p_type='student' and ((p_enrollment in ('enrolled','early_employment') and p_grade=2) or p_enrollment='graduated'))
   or (p_type='alumni' and p_enrollment='graduated')
 ),false);
$$;

create or replace function public.admin_university_transfers(
 p_cohort text default 'all',p_status text default 'all',p_graduation_year integer default null,
 p_search text default '',p_page integer default 1,p_user_id uuid default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb; v_page integer:=least(greatest(coalesce(p_page,1),1),10000);
begin
 if auth.uid() is null or not public.portal_super_admin_allowed() then raise exception 'ADMIN_NOT_AUTHORIZED' using errcode='42501'; end if;
 if coalesce(p_cohort,'all') not in ('all','second','early','graduated')
   or coalesce(p_status,'all') not in ('all','unregistered','none','preparing','accepted','completed')
   or char_length(coalesce(p_search,''))>120 then raise exception 'INVALID_TRANSFER_FILTER' using errcode='22023'; end if;
 with eligible as materialized (
   select p.user_id,p.full_name,p.student_no,p.academic_year,p.graduation_year,p.enrollment_status,
      coalesce(t.transfer_status,'unregistered') transfer_status,t.university,t.department,t.updated_at
   from public.profiles p left join private.portal_university_transfers t on t.user_id=p.user_id
   where private.portal_transfer_eligible(p.signup_type,p.approval_status,p.enrollment_status,p.academic_year)
 ), matching as materialized (
   select e.* from eligible e
   where (coalesce(p_cohort,'all')='all' or
      (p_cohort='second' and e.enrollment_status in ('enrolled','early_employment') and e.academic_year=2) or
      (p_cohort='early' and e.enrollment_status='early_employment') or
      (p_cohort='graduated' and e.enrollment_status='graduated'))
     and (p_graduation_year is null or e.graduation_year=p_graduation_year)
     and (p_user_id is null or e.user_id=p_user_id)
     and (nullif(btrim(p_search),'') is null or strpos(lower(concat_ws(' ',e.full_name,e.student_no,e.university,e.department)),lower(btrim(p_search)))>0)
 ), filtered as materialized (
   select m.* from matching m where coalesce(p_status,'all')='all' or m.transfer_status=p_status
 ), counts as (
   select transfer_status,count(*) n from matching group by transfer_status
 ), schools as (
   select university,count(*) n from matching where transfer_status in ('accepted','completed') group by university order by n desc,university
 ), majors as (
   select department,count(*) n from matching where transfer_status in ('accepted','completed') group by department order by n desc,department
 )
 select jsonb_build_object(
  'counts',coalesce((select jsonb_object_agg(transfer_status,n) from counts),'{}'::jsonb),
  'schools',coalesce((select jsonb_agg(to_jsonb(s) order by s.n desc,s.university) from schools s),'[]'::jsonb),
  'majors',coalesce((select jsonb_agg(to_jsonb(d) order by d.n desc,d.department) from majors d),'[]'::jsonb),
  'years',coalesce((select jsonb_agg(y.graduation_year order by y.graduation_year desc) from
      (select distinct graduation_year from eligible where graduation_year is not null)y),'[]'::jsonb),
  'total',(select count(*) from filtered),
  'rows',coalesce((select jsonb_agg(to_jsonb(q) order by q.full_name,q.user_id) from
      (select * from filtered order by full_name,user_id limit 25 offset (v_page-1)*25)q),'[]'::jsonb)
 ) into result;
 return result;
end $$;
