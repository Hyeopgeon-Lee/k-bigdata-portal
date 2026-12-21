-- Read-only drill-down for the existing problem-learning chart. Do not persist names
-- or change the anonymous snapshot format. Match the chart's roster and attempt rules.
create or replace function public.admin_learning_participant_roster(
 p_period text,p_start date,p_grade integer,p_cutoff timestamptz,
 p_target_grade integer,p_subject text,p_day date,p_question text,p_status text,p_expected integer
) returns jsonb language plpgsql stable security definer set search_path='' as $roster$
declare
 today date := (now() at time zone 'Asia/Seoul')::date;
 current_start date;
 end_day date;
 from_at timestamptz;
 to_at timestamptz;
 historic boolean;
 saved_size integer;
 actual_size integer;
 rows_json jsonb;
begin
 if public.portal_super_admin_allowed() is not true then
   raise exception 'ADMIN_REQUIRED' using errcode='42501';
 end if;
 if p_period is null or p_period not in ('week','month')
    or p_grade is null or p_grade not in (0,1,2)
    or p_target_grade is null or p_target_grade not in (0,1,2)
    or (p_grade<>0 and p_target_grade not in (0,p_grade))
    or p_start is null or p_expected is null or p_expected<0
    or p_status is null or p_status not in ('all','active','inactive','correct','incorrect','ungraded')
    or (p_subject is not null and p_subject not in ('JAVA','C','PYTHON','SQL','LINUX','NCP','PRACTICAL','INDUSTRIAL','ENGINEER'))
    or (p_question is not null and (p_subject is null or length(p_question) not between 1 and 200))
    or (p_status in ('correct','incorrect','ungraded') and p_question is null)
    or (p_question is not null and (p_target_grade<>0 or p_status not in ('active','correct','incorrect','ungraded')))
    or (p_day is not null and (p_subject is not null or p_question is not null))
    or (p_status in ('all','inactive') and (p_subject is not null or p_day is not null or p_question is not null))
 then raise exception 'INVALID_FILTER'; end if;
 current_start:=date_trunc(p_period,today::timestamp)::date;
 if p_start>current_start or date_trunc(p_period,p_start::timestamp)::date<>p_start
    or (p_period='week' and p_start<current_start-364)
    or (p_period='month' and p_start<(current_start-interval '24 months')::date)
 then raise exception 'INVALID_PERIOD'; end if;
 historic:=p_start<current_start;
 end_day:=case when p_period='week' then p_start+7 else (p_start+interval '1 month')::date end;
 from_at:=p_start::timestamp at time zone 'Asia/Seoul';
 to_at:=end_day::timestamp at time zone 'Asia/Seoul';
 if historic then
   select s.cohort_size into saved_size from public.learning_period_stats s
     where s.period_type=p_period and s.period_start=p_start and s.grade=p_grade;
   if not found then return jsonb_build_object('status','unavailable'); end if;
   select count(*) into actual_size from public.learning_period_members m
     where m.period_type=p_period and m.period_start=p_start and (p_grade=0 or m.grade=p_grade);
   if actual_size<>saved_size then return jsonb_build_object('status','unavailable'); end if;
 else
   if p_cutoff is null or p_cutoff<from_at or p_cutoff>now() or p_cutoff>to_at
   then raise exception 'INVALID_CUTOFF'; end if;
   to_at:=p_cutoff;
   select count(*) into actual_size from public.profiles p
     where p.signup_type='student' and p.approval_status='approved'
       and p.enrollment_status='enrolled' and p.academic_year in (1,2)
       and (p_grade=0 or p.academic_year=p_grade);
 end if;
 -- Preserve the chart's suppression of problem-level detail for small cohorts.
 if p_question is not null and actual_size between 1 and 4 then
   return jsonb_build_object('status','unavailable');
 end if;
 if p_day is not null then
   if p_day<p_start or p_day>=end_day then raise exception 'INVALID_DAY'; end if;
   from_at:=greatest(from_at,p_day::timestamp at time zone 'Asia/Seoul');
   to_at:=least(to_at,(p_day+1)::timestamp at time zone 'Asia/Seoul');
 end if;
 with members as materialized (
   select p.user_id,p.academic_year::smallint grade from public.profiles p
   where not historic and p.signup_type='student' and p.approval_status='approved'
     and p.enrollment_status='enrolled' and p.academic_year in (1,2)
   union all
   select m.user_id,m.grade from public.learning_period_members m
   where historic and m.period_type=p_period and m.period_start=p_start
 ), roster as materialized (
   select user_id,grade from members where (p_grade=0 or grade=p_grade)
     and (p_target_grade=0 or grade=p_target_grade)
 ), attempts as materialized (
   select a.user_id,case when a.bank='coding' then case split_part(a.question_id,'-',1)
     when 'PY' then 'PYTHON' else split_part(a.question_id,'-',1) end
     when a.bank='ncp' then 'NCP' else 'PRACTICAL' end subject,
     a.question_id,a.result,a.submitted_at as at,a.id::text tie
   from public.learning_attempts a join roster r on r.user_id=a.user_id
   where a.submitted_at>=from_at and a.submitted_at<to_at
   union all
   select a.user_id,case a.exam_type when 'industrial' then 'INDUSTRIAL' else 'ENGINEER' end,
     a.question_id,case when b.question_id is null or b.payload->>'answer' is null then 'ungraded'
       when a.answer::text=b.payload->>'answer' then 'correct' else 'incorrect' end,
     to_timestamp(a.attempted_at/1000.0),coalesce(a.answer::text,'')
   from public.written_learning_attempts a join roster r on r.user_id=a.user_id
   left join public.written_question_bank b on b.question_id=a.question_id and b.exam_type=a.exam_type
   where a.exam_type in ('industrial','engineer')
     and a.attempted_at>=extract(epoch from from_at)*1000 and a.attempted_at<extract(epoch from to_at)*1000
 ), selected as materialized (
   select * from attempts a where (p_subject is null or a.subject=p_subject)
     and (p_question is null or a.question_id=p_question)
 ), latest as (
   select distinct on (user_id,subject,question_id) user_id,subject,question_id,
     case when result in ('correct','incorrect') then result else 'ungraded' end result
   from selected
   order by user_id,subject,question_id,(result in ('correct','incorrect')) desc nulls last,at desc,tie desc
 ), totals as (
   select user_id,count(*) attempts,count(distinct (subject,question_id)) unique_problems,
     count(*) filter(where result='correct') correct,
     count(*) filter(where result in ('correct','incorrect')) judged,max(at) latest_at
   from selected group by user_id
 ), matching as (
   select r.user_id,r.grade,coalesce(nullif(btrim(p.full_name),''),'이름 미확인') student,
     coalesce(t.attempts,0) attempts,coalesce(t.unique_problems,0) unique_problems,
     coalesce(t.correct,0) correct,coalesce(t.judged,0) judged,t.latest_at,
     case when t.user_id is null then 'inactive' when p_question is not null then l.result else 'active' end result
   from roster r left join totals t on t.user_id=r.user_id
   left join latest l on l.user_id=r.user_id and p_question is not null
   left join public.profiles p on p.user_id=r.user_id
   where p_status='all' or (p_status='active' and t.user_id is not null)
     or (p_status='inactive' and t.user_id is null)
     or (p_status in ('correct','incorrect','ungraded') and l.result=p_status)
 )
 select coalesce(jsonb_agg(jsonb_build_object('student',student,'grade',grade,'attempts',attempts,
     'unique',unique_problems,'correct',correct,'judged',judged,'latestAt',latest_at,'result',result)
     order by student,grade,user_id),'[]'::jsonb) into rows_json from matching;
 if jsonb_array_length(rows_json)<>p_expected then
   return jsonb_build_object('status','mismatch','count',jsonb_array_length(rows_json));
 end if;
 return jsonb_build_object('status','ok','basis',case when historic then 'historical' else 'live' end,
   'rows',rows_json,'count',p_expected);
end $roster$;
revoke all on function public.admin_learning_participant_roster(text,date,integer,timestamptz,integer,text,date,text,text,integer) from public,anon,authenticated;
grant execute on function public.admin_learning_participant_roster(text,date,integer,timestamptz,integer,text,date,text,text,integer) to authenticated;
