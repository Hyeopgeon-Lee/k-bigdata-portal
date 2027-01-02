begin;
-- Separate aggregate only; preserve all prior chart/score fields, and no
-- snapshot rewrites. Existing closed JSON without roundStats stays unknown.
create function private.practice_round_admin_stats(
 p_from timestamptz,p_to timestamptz,p_grade smallint,p_roster_type text,p_roster_period text,p_roster_start date
) returns jsonb language sql stable security definer set search_path='' as $$
 with members as (
   select p.user_id,p.academic_year::smallint grade from public.profiles p
   where p_roster_type='live' and p.signup_type='student' and p.approval_status='approved'
     and p.enrollment_status='enrolled' and p.academic_year in (1,2)
   union all select m.user_id,m.grade from public.learning_period_members m
   where p_roster_type='snapshot' and m.period_type=p_roster_period and m.period_start=p_roster_start
 ), roster as materialized (
   select distinct user_id from members where p_grade=0 or grade=p_grade
 ), legacy_items as materialized (
   select a.user_id,a.bank,a.question_id from public.learning_attempts a join roster using(user_id)
   where a.submitted_at>=p_from and a.submitted_at<p_to
 ), items as materialized (
   select distinct on(a.user_id,a.attempt_id,(r->>'number')::integer) a.user_id,a.exam_year,a.round_number,(r->>'number')::integer number,r->>'matches'='true' correct
   from private.practice_round_attempts a join roster using(user_id) cross join lateral jsonb_array_elements(a.result->'items') r
   where a.submitted_at>=p_from and a.submitted_at<p_to and r->>'number' ~ '^(?:[1-9]|1[0-9]|20)$' and r->>'matches' in ('true','false')
   order by a.user_id,a.attempt_id,(r->>'number')::integer
 )
 select jsonb_build_object('cohortSize',(select count(*) from roster),'participants',count(distinct user_id),
  'attempts',count(*),'unique',count(distinct(user_id,exam_year,round_number,number)),
  'correct',count(*) filter(where correct),'incorrect',count(*) filter(where not correct),
  'combinedAttempts',count(*)+(select count(*) from legacy_items),
  'combinedUnique',count(distinct(user_id,exam_year,round_number,number))+(select count(distinct(user_id,bank,question_id)) from legacy_items),
  'combinedParticipants',(select count(*) from (select user_id from items union select user_id from legacy_items) u),
  'accuracy',case when count(*)>0 then round(100.0*count(*) filter(where correct)/count(*))::integer else null end)
 from items
$$;
revoke all on function private.practice_round_admin_stats(timestamptz,timestamptz,smallint,text,text,date) from public,anon,authenticated,service_role;
grant execute on function private.practice_round_admin_stats(timestamptz,timestamptz,smallint,text,text,date) to service_role;
CREATE OR REPLACE FUNCTION public.learning_compute_interval(p_from timestamp with time zone, p_to timestamp with time zone, p_grade smallint, p_roster_type text, p_roster_period text, p_roster_start date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_result jsonb;
begin
 if p_from is null or p_to is null or p_to<=p_from
   or p_to-p_from>interval '32 days' or p_grade not in (0,1,2)
   or p_roster_type not in ('live','snapshot') then
   raise exception 'INVALID_AGGREGATION_PARAMETERS';
 end if;
 with members as materialized (
   select p.user_id,p.academic_year::smallint as grade
     from public.profiles p
     where p_roster_type='live' and p.signup_type='student'
       and p.approval_status='approved' and p.enrollment_status='enrolled'
       and p.academic_year in (1,2)
   union all
   select m.user_id,m.grade
     from public.learning_period_members m
     where p_roster_type='snapshot' and m.period_type=p_roster_period
       and m.period_start=p_roster_start
 ),
 roster as materialized (
   select user_id from members where p_grade=0 or grade=p_grade
 ),
 attempts as materialized (
   select a.user_id,a.bank,a.question_id,a.result,a.grading_method,
     case when a.bank='coding' then case split_part(a.question_id,'-',1) when 'PY' then 'PYTHON' else split_part(a.question_id,'-',1) end
       when a.bank='ncp' then 'NCP' else 'PRACTICAL' end as subject
   from public.learning_attempts a join roster r on r.user_id=a.user_id
   where a.submitted_at>=p_from and a.submitted_at<p_to
 ),
 base as (
  select count(*)::integer as attempts,
    count(distinct user_id)::integer as active_students,
    count(distinct (user_id,bank,question_id))::integer as unique_problems,
    count(*) filter(where grading_method='self' and result='correct')::integer as self_correct,
    count(*) filter(where grading_method='self' and result in ('correct','incorrect'))::integer as self_total,
    count(*) filter(where grading_method='automatic' and result='correct')::integer as auto_correct,
    count(*) filter(where grading_method='automatic' and result in ('correct','incorrect'))::integer as auto_total,
    count(*) filter(where result in ('ungraded','timeout'))::integer as pending
  from attempts
 ),
 by_subject as (
  select subject, count(*)::integer as attempts,
    count(distinct (user_id,question_id))::integer as unique_problems,
    count(*) filter(where result='incorrect')::integer as wrong
  from attempts group by subject
 ),
 subjects as (
  select coalesce(jsonb_object_agg(k.subject,jsonb_build_object(
   'attempts',coalesce(s.attempts,0),'unique',coalesce(s.unique_problems,0),'wrong',coalesce(s.wrong,0)
  )),'{}'::jsonb) as data
  from (values ('JAVA'),('C'),('PYTHON'),('SQL'),('LINUX'),('NCP'),('PRACTICAL')) k(subject)
  left join by_subject s on s.subject=k.subject
 ),
 wrong_questions as (
  select bank||':'||question_id as question,count(*)::integer as tally
  from attempts where result='incorrect' group by bank,question_id
  order by tally desc,question limit 12
 ),
 study_sessions as materialized (
  select s.user_id,(s.started_at at time zone 'Asia/Seoul')::date as study_date,
   private.study_effective_seconds(s.status,s.started_at,s.paused_at,s.break_seconds,s.duration_seconds,now()) as seconds
  from public.study_sessions s join roster r on r.user_id=s.user_id
  where s.started_at>=p_from and s.started_at<p_to
 ),
 study_days as (select distinct user_id,study_date from study_sessions where seconds>0),
 study_plans as materialized (
  select w.user_id,w.week_start,w.weekdays
  from public.study_weekly_plans w join roster r on r.user_id=w.user_id
  where w.week_start >= (p_from at time zone 'Asia/Seoul')::date-6
    and w.week_start < (p_to at time zone 'Asia/Seoul')::date+1
 ),
 scheduled_days as (
  select distinct w.user_id,(w.week_start+(d.day-1))::date as study_date
  from study_plans w cross join lateral unnest(w.weekdays) as d(day)
  where d.day between 1 and 7
    and (w.week_start+(d.day-1))::date >= (p_from at time zone 'Asia/Seoul')::date
    and (w.week_start+(d.day-1))::date < (p_to at time zone 'Asia/Seoul')::date
    and (w.week_start+(d.day-1))::date < (now() at time zone 'Asia/Seoul')::date
 ),
 study as (
  select (select count(distinct user_id) from study_plans)::integer as plan_students,
    (select count(distinct user_id) from study_plans where cardinality(weekdays)=0)::integer as zero_plan_students,
    (select count(*) from scheduled_days)::integer as due_days,
    (select count(*) from scheduled_days d join study_days s on s.user_id=d.user_id and s.study_date=d.study_date)::integer as attended_planned_days,
    (select count(*) from study_days)::integer as attended_days,
    (select coalesce(sum(seconds),0) from study_sessions)::bigint as study_seconds
 )
 select jsonb_build_object(
  'cohortSize',(select count(*) from roster),
  'current',jsonb_build_object(
   'attempts',b.attempts,'unique',b.unique_problems,'activeStudents',b.active_students,
   'participationRate',case when (select count(*) from roster)>0
     then round(b.active_students*100.0/(select count(*) from roster))::integer else null end,
   'selfCorrect',b.self_correct,'selfTotal',b.self_total,
   'selfAccuracy',case when b.self_total>0 then round(b.self_correct*100.0/b.self_total)::integer else null end,
   'autoCorrect',b.auto_correct,'autoTotal',b.auto_total,
   'autoAccuracy',case when b.auto_total>0 then round(b.auto_correct*100.0/b.auto_total)::integer else null end,
   'pending',b.pending,'subjects',subjects.data,
   'roundStats',private.practice_round_admin_stats(p_from,p_to,p_grade,p_roster_type,p_roster_period,p_roster_start),
   'chartStats',private.learning_chart_metrics(p_from,p_to,p_grade,p_roster_type,p_roster_period,p_roster_start)
  ),
  'topWrong',case when (select count(*) from roster) between 1 and 4 then '[]'::jsonb
    else coalesce((select jsonb_agg(jsonb_build_object('question',question,'count',tally))
       from wrong_questions),'[]'::jsonb) end,
  'smallCohortHidden',(select count(*) from roster) between 1 and 4,
  'study',jsonb_build_object(
    'plannedStudents',study.plan_students,'zeroPlanStudents',study.zero_plan_students,
    'dueDays',study.due_days,'attendedPlannedDays',study.attended_planned_days,
    'missedDays',study.due_days-study.attended_planned_days,
    'attendedDays',study.attended_days,'studySeconds',study.study_seconds
  )
 ) into v_result
 from base b cross join subjects cross join study;
 return v_result;
end;
$function$
;

-- Existing service-only function ACL stays unchanged; explicitly reassert it.
revoke all on function public.learning_compute_interval(timestamptz,timestamptz,smallint,text,text,date) from public,anon,authenticated;
grant execute on function public.learning_compute_interval(timestamptz,timestamptz,smallint,text,text,date) to service_role;
commit;
