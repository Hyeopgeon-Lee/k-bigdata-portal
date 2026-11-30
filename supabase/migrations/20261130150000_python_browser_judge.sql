-- Browser-side Python practice grading. These are untrusted self-study results, not exam grades.
-- Preserve all previous grade and RLS rules; only explicitly labelled Python practice expands automatic grading.
create or replace function private.validate_learning_attempt()
returns trigger language plpgsql set search_path to '' as $function$
begin
  new.submitted_at := now();
  new.created_at := now();
  if (new.result in ('correct','incorrect') and new.grading_method not in ('self','automatic'))
     or (new.grading_method='completion' and new.result <> 'completed')
     or (new.grading_method='none' and new.result not in ('ungraded','timeout'))
     or (new.grading_method='automatic' and new.bank not in ('ncp','practical','coding'))
     or (new.grading_method='self' and new.bank='ncp') then
    raise exception 'INVALID_LEARNING_GRADE' using errcode='23514';
  end if;
  if new.bank='coding' and new.grading_method='automatic' then
    if new.question_id !~ '^PY-(00[1-9]|0[1-9][0-9]|100)$'
       or new.result not in ('correct','incorrect')
       or new.metadata->>'assessment' is distinct from 'browser_python'
       or new.metadata->>'trust' is distinct from 'client'
       or new.metadata->>'language' is distinct from 'python'
       or coalesce(new.metadata->>'engine','') <> '314.0.8'
       or nullif(new.question_revision,'') is null
       or coalesce(new.metadata->>'judge_status','') not in ('correct','incorrect','syntax','runtime','timeout','condition','output_limit')
       or (new.result='correct') is distinct from (new.metadata->>'judge_status'='correct')
       or coalesce(new.metadata->>'passed_cases','') !~ '^[0-9]{1,2}$'
       or coalesce(new.metadata->>'total_cases','') !~ '^[1-9][0-9]?$'
       or coalesce(length(new.answer_text),0) not between 1 and 10000 then
      raise exception 'INVALID_PYTHON_GRADE' using errcode='23514';
    end if;
    if (new.metadata->>'passed_cases')::integer > (new.metadata->>'total_cases')::integer
       or (new.result='correct' and (new.metadata->>'passed_cases')::integer <> (new.metadata->>'total_cases')::integer) then
      raise exception 'INVALID_PYTHON_CASE_COUNTS' using errcode='23514';
    end if;
  end if;
  if new.answer_text is null then new.answer_text:=''; end if;
  return new;
end $function$;

-- A separate RPC avoids breaking older clients' admin_learning_answers result shape.
create or replace function public.admin_python_judge_answers(p_period text,p_start date,p_grade integer,p_wrong boolean,p_offset integer)
returns table(student text,submitted_at timestamptz,question_id text,result text,answer_text text,grading_method text,judge_status text,passed_cases text,total_cases text)
language plpgsql stable security definer set search_path to '' as $function$
declare
 today date := (now() at time zone 'Asia/Seoul')::date;
 current_start date;
 period_end date;
begin
 if public.portal_super_admin_allowed() is not true then raise exception 'ADMIN_REQUIRED' using errcode='42501'; end if;
 if p_period not in ('week','month') or p_grade not in (0,1,2) or p_offset < 0 or p_start is null then raise exception 'INVALID_FILTER'; end if;
 current_start := date_trunc(p_period,today::timestamp)::date;
 if p_start > current_start or date_trunc(p_period,p_start::timestamp)::date <> p_start then raise exception 'INVALID_PERIOD'; end if;
 period_end := case when p_period='week' then p_start+7 else (p_start+interval '1 month')::date end;
 return query
 select p.full_name,a.submitted_at,a.question_id,a.result,a.answer_text,a.grading_method,a.metadata->>'judge_status',a.metadata->>'passed_cases',a.metadata->>'total_cases'
 from public.learning_attempts a
 left join public.profiles p on p.user_id=a.user_id
 left join public.learning_period_members m on m.user_id=a.user_id and m.period_type=p_period and m.period_start=p_start
 where a.submitted_at >= (p_start::timestamp at time zone 'Asia/Seoul')
 and a.submitted_at < (period_end::timestamp at time zone 'Asia/Seoul')
 and (case when p_start=current_start then
   p.signup_type='student' and p.approval_status='approved' and p.enrollment_status='enrolled' and p.academic_year in (1,2) and (p_grade=0 or p.academic_year=p_grade)
 else m.user_id is not null and (p_grade=0 or m.grade=p_grade) end)
 and (not p_wrong or a.result='incorrect') and a.bank='coding' and a.question_id ~ '^PY-(00[1-9]|0[1-9][0-9]|100)$'
 order by a.submitted_at desc,a.id desc limit 26 offset p_offset;
end $function$;
revoke all on function public.admin_python_judge_answers(text,date,integer,boolean,integer) from public,anon;
grant execute on function public.admin_python_judge_answers(text,date,integer,boolean,integer) to authenticated;

create or replace function public.admin_python_judge_summary(p_period text,p_start date,p_grade integer)
returns jsonb language plpgsql stable security definer set search_path to '' as $function$
declare
 today date := (now() at time zone 'Asia/Seoul')::date;
 current_start date;
 period_end date;
 summary jsonb;
begin
 if public.portal_super_admin_allowed() is not true then raise exception 'ADMIN_REQUIRED' using errcode='42501'; end if;
 if p_period not in ('week','month') or p_grade not in (0,1,2) or p_start is null then raise exception 'INVALID_FILTER'; end if;
 current_start := date_trunc(p_period,today::timestamp)::date;
 if p_start > current_start or date_trunc(p_period,p_start::timestamp)::date <> p_start then raise exception 'INVALID_PERIOD'; end if;
 period_end := case when p_period='week' then p_start+7 else (p_start+interval '1 month')::date end;
 with scoped as (
  select a.user_id,a.result,a.grading_method,a.metadata
  from public.learning_attempts a
  left join public.profiles p on p.user_id=a.user_id
  left join public.learning_period_members m on m.user_id=a.user_id and m.period_type=p_period and m.period_start=p_start
  where a.submitted_at >= (p_start::timestamp at time zone 'Asia/Seoul') and a.submitted_at < (period_end::timestamp at time zone 'Asia/Seoul')
   and a.bank='coding' and a.question_id ~ '^PY-(00[1-9]|0[1-9][0-9]|100)$'
   and (case when p_start=current_start then
    p.signup_type='student' and p.approval_status='approved' and p.enrollment_status='enrolled' and p.academic_year in (1,2) and (p_grade=0 or p.academic_year=p_grade)
   else m.user_id is not null and (p_grade=0 or m.grade=p_grade) end)
 ), automatic as (select * from scoped where grading_method='automatic' and metadata->>'assessment'='browser_python')
 select jsonb_build_object('participants',(select count(distinct user_id) from automatic),'attempts',(select count(*) from automatic),
 'correct',(select count(*) from automatic where result='correct'),'legacySelf',(select count(*) from scoped where grading_method='self'),
 'statuses',coalesce((select jsonb_object_agg(status,n) from (select metadata->>'judge_status' status,count(*) n from automatic group by 1) s),'{}'::jsonb)) into summary;
 return summary;
end $function$;
revoke all on function public.admin_python_judge_summary(text,date,integer) from public,anon;
grant execute on function public.admin_python_judge_summary(text,date,integer) to authenticated;
