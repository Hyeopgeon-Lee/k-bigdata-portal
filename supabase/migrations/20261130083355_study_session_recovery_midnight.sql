-- Preserve verified study time when a paused session crosses KST midnight.
-- Leave historical completed/reviewed records unchanged; maintain the one-active-session index.
ALTER TABLE public.study_sessions ADD COLUMN IF NOT EXISTS overnight_confirmed_at timestamptz;

CREATE OR REPLACE FUNCTION private.study_session_is_stale(p_started_at timestamptz)
RETURNS boolean LANGUAGE sql STABLE SET search_path TO ''
AS $$ SELECT p_started_at IS NOT NULL AND now()-p_started_at >= interval '12 hours' $$;

-- Pure disposition; the clock is provided by the server, not by the client.
CREATE OR REPLACE FUNCTION private.study_session_disposition(
 p_started timestamptz,p_paused timestamptz,p_now timestamptz
) RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO ''
AS $$
 SELECT CASE
 WHEN p_paused IS NOT NULL AND p_paused>=p_started AND p_paused<=p_now
  AND p_paused-p_started<interval '12 hours'
  AND ((p_paused AT TIME ZONE 'Asia/Seoul')::date<(p_now AT TIME ZONE 'Asia/Seoul')::date
       OR p_now-p_started>=interval '12 hours') THEN 'close_pause'
 WHEN p_now-p_started>=interval '12 hours' THEN 'review'
 ELSE 'active' END
$$;
REVOKE ALL ON FUNCTION private.study_session_disposition(timestamptz,timestamptz,timestamptz) FROM PUBLIC,anon,authenticated;

-- Caller holds the same per-student advisory lock and row lock as the other RPCs.
CREATE OR REPLACE FUNCTION private.study_reconcile_locked(p_row public.study_sessions,p_now timestamptz)
RETURNS public.study_sessions LANGUAGE plpgsql SET search_path TO ''
AS $$
DECLARE v_disposition text;
BEGIN
 IF p_row.id IS NULL OR p_row.status<>'active' THEN RETURN p_row; END IF;
 v_disposition:=private.study_session_disposition(p_row.started_at,p_row.paused_at,p_now);
 IF v_disposition='close_pause' THEN
  UPDATE public.study_sessions SET status='completed',ended_at=p_row.paused_at,
   duration_seconds=greatest(0,floor(extract(epoch FROM p_row.paused_at-p_row.started_at))::integer-p_row.break_seconds),
   paused_at=NULL,review_reason='midnight_pause_auto_closed'
  WHERE id=p_row.id AND status='active' RETURNING * INTO p_row;
 ELSIF v_disposition='review' THEN
  UPDATE public.study_sessions SET status='needs_review',ended_at=p_now,duration_seconds=0,
   paused_at=NULL,review_reason='over_12_hours',
   break_seconds=p_row.break_seconds+CASE WHEN p_row.paused_at IS NOT NULL
    THEN greatest(0,floor(extract(epoch FROM p_now-p_row.paused_at))::integer) ELSE 0 END
  WHERE id=p_row.id AND status='active' RETURNING * INTO p_row;
 END IF;
 RETURN p_row;
END $$;
REVOKE ALL ON FUNCTION private.study_reconcile_locked(public.study_sessions,timestamptz) FROM PUBLIC,anon,authenticated;

-- All writes use server time and a per-user lock. Expected session IDs prevent
-- delayed clicks/retries on a second device from mutating a newly started session.
CREATE OR REPLACE FUNCTION private.study_transition_locked(p_action text,p_session_id uuid)
RETURNS public.study_sessions LANGUAGE plpgsql SET search_path TO ''
AS $$
DECLARE v_uid uuid:=auth.uid(); v_row public.study_sessions; v_now timestamptz;
BEGIN
 IF v_uid IS NULL OR private.portal_study_write_allowed() IS NOT TRUE THEN
  RAISE EXCEPTION 'STUDY_NOT_ELIGIBLE' USING ERRCODE='42501';
 END IF;
 IF p_action NOT IN ('start','restart','pause','resume','finish','confirm','sync') THEN
  RAISE EXCEPTION 'STUDY_UNKNOWN_ACTION';
 END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text,221));
 v_now:=clock_timestamp();
 SELECT * INTO v_row FROM public.study_sessions WHERE user_id=v_uid AND status='active' FOR UPDATE;
 IF p_session_id IS NOT NULL AND v_row.id IS DISTINCT FROM p_session_id THEN
  SELECT * INTO v_row FROM public.study_sessions WHERE id=p_session_id AND user_id=v_uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'STUDY_NO_ACTIVE_SESSION'; END IF;
  -- Return the previously finalized record without touching another active row.
  RETURN v_row;
 END IF;
 v_row:=private.study_reconcile_locked(v_row,v_now);
 IF p_action='sync' THEN RETURN v_row; END IF;
 IF p_action IN ('start','restart') THEN
  IF v_row.id IS NOT NULL AND v_row.status='active' THEN RETURN v_row; END IF;
  -- A retry of an old restart must not create a second session after it was closed.
  INSERT INTO public.study_sessions(user_id,started_at) VALUES(v_uid,v_now) RETURNING * INTO v_row;
  RETURN v_row;
 END IF;
 IF v_row.id IS NULL THEN RAISE EXCEPTION 'STUDY_NO_ACTIVE_SESSION'; END IF;
 IF v_row.status<>'active' THEN RETURN v_row; END IF;
 CASE p_action
 WHEN 'pause' THEN
  IF v_row.paused_at IS NULL THEN
   UPDATE public.study_sessions SET paused_at=v_now WHERE id=v_row.id RETURNING * INTO v_row;
  END IF;
 WHEN 'resume' THEN
  IF v_row.paused_at IS NOT NULL THEN
   UPDATE public.study_sessions SET break_seconds=v_row.break_seconds+
    greatest(0,floor(extract(epoch FROM v_now-v_row.paused_at))::integer),paused_at=NULL
   WHERE id=v_row.id RETURNING * INTO v_row;
  END IF;
 WHEN 'confirm' THEN
  IF v_row.paused_at IS NULL AND (v_row.started_at AT TIME ZONE 'Asia/Seoul')::date<(v_now AT TIME ZONE 'Asia/Seoul')::date THEN
   UPDATE public.study_sessions SET overnight_confirmed_at=coalesce(overnight_confirmed_at,v_now)
   WHERE id=v_row.id RETURNING * INTO v_row;
  END IF;
 WHEN 'finish' THEN
  UPDATE public.study_sessions SET status='completed',ended_at=coalesce(v_row.paused_at,v_now),
   duration_seconds=greatest(0,floor(extract(epoch FROM coalesce(v_row.paused_at,v_now)-v_row.started_at))::integer-v_row.break_seconds),
   paused_at=NULL,review_reason=NULL WHERE id=v_row.id RETURNING * INTO v_row;
 ELSE NULL;
 END CASE;
 RETURN v_row;
END $$;
REVOKE ALL ON FUNCTION private.study_transition_locked(text,uuid) FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.study_session_transition(p_action text,p_session_id uuid DEFAULT NULL)
RETURNS public.study_sessions LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $$
BEGIN
 IF p_action IS NULL OR (p_action<>'start' AND p_session_id IS NULL) THEN
  RAISE EXCEPTION 'STUDY_NO_ACTIVE_SESSION';
 END IF;
 RETURN private.study_transition_locked(p_action,p_session_id);
END $$;
REVOKE ALL ON FUNCTION public.study_session_transition(text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.study_session_transition(text,uuid) TO authenticated;

-- Old cached clients remain supported and use the same server rules.
CREATE OR REPLACE FUNCTION public.study_start_session()
RETURNS public.study_sessions LANGUAGE sql SECURITY DEFINER SET search_path TO ''
AS $$ SELECT private.study_transition_locked('start',NULL) $$;
CREATE OR REPLACE FUNCTION public.study_restart_stale_session()
RETURNS public.study_sessions LANGUAGE sql SECURITY DEFINER SET search_path TO ''
AS $$ SELECT private.study_transition_locked('restart',NULL) $$;
CREATE OR REPLACE FUNCTION public.study_pause_session()
RETURNS public.study_sessions LANGUAGE sql SECURITY DEFINER SET search_path TO ''
AS $$ SELECT private.study_transition_locked('pause',NULL) $$;
CREATE OR REPLACE FUNCTION public.study_resume_session()
RETURNS public.study_sessions LANGUAGE sql SECURITY DEFINER SET search_path TO ''
AS $$ SELECT private.study_transition_locked('resume',NULL) $$;
CREATE OR REPLACE FUNCTION public.study_finish_session()
RETURNS public.study_sessions LANGUAGE sql SECURITY DEFINER SET search_path TO ''
AS $$ SELECT private.study_transition_locked('finish',NULL) $$;
REVOKE ALL ON FUNCTION public.study_start_session(),public.study_restart_stale_session(),public.study_pause_session(),public.study_resume_session(),public.study_finish_session() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.study_start_session(),public.study_restart_stale_session(),public.study_pause_session(),public.study_resume_session(),public.study_finish_session() TO authenticated;

CREATE OR REPLACE FUNCTION public.study_admin_flag_stale_session(p_session_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $$
DECLARE v_row public.study_sessions;v_now timestamptz;
BEGIN
 IF public.portal_super_admin_allowed() IS NOT TRUE THEN RAISE EXCEPTION 'STUDY_ADMIN_REQUIRED' USING ERRCODE='42501'; END IF;
 SELECT * INTO v_row FROM public.study_sessions WHERE id=p_session_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'STUDY_NOT_ACTIVE'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_row.user_id::text,221));
 SELECT * INTO v_row FROM public.study_sessions WHERE id=p_session_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'STUDY_NOT_ACTIVE'; END IF;
 IF v_row.status<>'active' THEN RETURN jsonb_build_object('ok',true,'id',p_session_id,'status',v_row.status); END IF;
 v_now:=clock_timestamp();
 v_row:=private.study_reconcile_locked(v_row,v_now);
 IF v_row.status='active' THEN RAISE EXCEPTION 'STUDY_STILL_RECENT'; END IF;
 RETURN jsonb_build_object('ok',true,'id',p_session_id,'status',v_row.status);
END $$;
REVOKE ALL ON FUNCTION public.study_admin_flag_stale_session(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.study_admin_flag_stale_session(uuid) TO authenticated;

-- Cron and action-time recovery both use the same lock order; skip busy users and
-- retry them on the next run. An indexed scan of active sessions is sufficient.
CREATE OR REPLACE FUNCTION private.study_reconcile_expired_sessions()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $$
DECLARE candidate record; v_row public.study_sessions; v_now timestamptz; v_count integer:=0;
BEGIN
 FOR candidate IN
  SELECT id,user_id FROM public.study_sessions WHERE status='active'
   AND private.study_session_disposition(started_at,paused_at,now())<>'active'
  ORDER BY user_id
 LOOP
  IF NOT pg_catalog.pg_try_advisory_xact_lock(pg_catalog.hashtextextended(candidate.user_id::text,221)) THEN CONTINUE; END IF;
  SELECT * INTO v_row FROM public.study_sessions WHERE id=candidate.id AND status='active' FOR UPDATE SKIP LOCKED;
  IF NOT FOUND THEN CONTINUE; END IF;
  v_now:=clock_timestamp();
  v_row:=private.study_reconcile_locked(v_row,v_now);
  IF v_row.status<>'active' THEN v_count:=v_count+1; END IF;
 END LOOP;
 RETURN v_count;
END $$;
REVOKE ALL ON FUNCTION private.study_reconcile_expired_sessions() FROM PUBLIC,anon,authenticated;
-- GMT scheduler: every five minutes includes 15:00 UTC / 00:00 KST.
-- Repeated execution is idempotent and recovers from a temporarily missed run.
SELECT cron.schedule('kbigdata-study-midnight-reconcile','*/5 * * * *',
 'select private.study_reconcile_expired_sessions()');

-- The live weekly/monthly aggregate shares the same rules as the student timer.
CREATE OR REPLACE FUNCTION private.study_effective_seconds(p_status text,p_started timestamptz,p_paused timestamptz,p_break integer,p_duration integer,p_now timestamptz)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path TO ''
AS $$
 SELECT greatest(0,CASE WHEN p_status='needs_review' THEN 0
  WHEN p_status='active' THEN CASE WHEN private.study_session_disposition(p_started,p_paused,p_now)='review' THEN 0
   ELSE floor(extract(epoch FROM coalesce(p_paused,p_now)-p_started))::integer-coalesce(p_break,0) END
  ELSE coalesce(p_duration,0) END)
$$;
REVOKE ALL ON FUNCTION private.study_effective_seconds(text,timestamptz,timestamptz,integer,integer,timestamptz) FROM PUBLIC,anon,authenticated;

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
  from (values ('JAVA'),('C'),('PYTHON'),('LINUX'),('NCP'),('PRACTICAL')) k(subject)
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
