-- Isolated test DB only. This does not use real student records or Supabase secrets.
\set ON_ERROR_STOP on
BEGIN;
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE SCHEMA auth;
CREATE SCHEMA private;
CREATE SCHEMA cron;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
CREATE FUNCTION private.portal_study_write_allowed() RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT current_setting('test.allowed',true)='yes' $$;
CREATE FUNCTION public.portal_super_admin_allowed() RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT false $$;
CREATE TABLE public.study_sessions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL,
 started_at timestamptz NOT NULL DEFAULT now(), ended_at timestamptz,
 duration_seconds integer,status text NOT NULL DEFAULT 'active',
 paused_at timestamptz,break_seconds integer NOT NULL DEFAULT 0,
 review_reason text,review_outcome text,reviewed_at timestamptz,reviewed_by uuid,review_note text,
 CHECK(status IN ('active','completed','needs_review')),
 CHECK((status='active' AND ended_at IS NULL AND duration_seconds IS NULL) OR
       (status<>'active' AND ended_at IS NOT NULL AND duration_seconds IS NOT NULL AND duration_seconds>=0))
);
CREATE UNIQUE INDEX study_one_active_session ON public.study_sessions(user_id) WHERE status='active';
CREATE TABLE cron.test_jobs(name text PRIMARY KEY,schedule text,command text);
CREATE FUNCTION cron.schedule(p_name text,p_schedule text,p_command text) RETURNS bigint LANGUAGE plpgsql AS $$
BEGIN INSERT INTO cron.test_jobs VALUES(p_name,p_schedule,p_command)
 ON CONFLICT(name) DO UPDATE SET schedule=excluded.schedule,command=excluded.command; RETURN 1; END $$;
\ir ../supabase/migrations/20261130083355_study_session_recovery_midnight.sql
DO $$
DECLARE r public.study_sessions; old_id uuid; new_id uuid; uid uuid:='11111111-1111-4111-8111-111111111111'; other_id uuid:='22222222-2222-4222-8222-222222222222';
BEGIN
 ASSERT private.study_session_disposition('2026-11-30 18:00+09','2026-11-30 21:30+09','2026-11-30 23:59:59+09')='active';
 ASSERT private.study_session_disposition('2026-11-30 18:00+09','2026-11-30 21:30+09','2026-12-01 00:00+09')='close_pause';
 ASSERT private.study_session_disposition('2026-11-30 19:00+09',NULL,'2026-12-01 01:00+09')='active';
 ASSERT private.study_session_disposition('2026-11-30 19:00+09',NULL,'2026-12-01 07:00+09')='review';
 ASSERT private.study_effective_seconds('active','2026-11-30 18:00+09','2026-11-30 21:30+09',1800,NULL,'2026-12-01 08:00+09')=10800;
 ASSERT private.study_effective_seconds('active','2026-11-30 19:00+09',NULL,0,NULL,'2026-12-01 01:00+09')=21600;
 ASSERT private.study_effective_seconds('active','2026-11-30 19:00+09',NULL,0,NULL,'2026-12-01 07:00+09')=0;
 INSERT INTO public.study_sessions(user_id,started_at,paused_at,break_seconds)
 VALUES(uid,'2026-11-30 18:00+09','2026-11-30 21:30+09',1800) RETURNING * INTO r;
 r:=private.study_reconcile_locked(r,'2026-12-01 00:00+09');
 ASSERT r.status='completed' AND r.duration_seconds=10800 AND r.ended_at='2026-11-30 21:30+09'::timestamptz;
 ASSERT (private.study_reconcile_locked(r,'2026-12-01 01:00+09')).duration_seconds=10800;
 old_id:=r.id;
 PERFORM set_config('test.uid',uid::text,true);
 PERFORM set_config('test.allowed','yes',true);
 r:=public.study_session_transition('start',NULL);new_id:=r.id;
 ASSERT r.status='active';
 ASSERT (public.study_start_session()).id=new_id;
 ASSERT (public.study_session_transition('finish',old_id)).id=old_id;
 ASSERT (SELECT status='active' FROM public.study_sessions WHERE id=new_id);
 r:=public.study_session_transition('pause',new_id);
 ASSERT r.paused_at IS NOT NULL;
 ASSERT (public.study_session_transition('pause',new_id)).paused_at=r.paused_at;
 r:=public.study_session_transition('resume',new_id);
 ASSERT r.paused_at IS NULL;
 r:=public.study_session_transition('finish',new_id);
 ASSERT r.status='completed';
 INSERT INTO public.study_sessions(user_id,started_at,paused_at)
 VALUES(other_id,clock_timestamp()-interval '25 hours',clock_timestamp()-interval '23 hours') RETURNING * INTO r;
 BEGIN
  PERFORM public.study_session_transition('finish',r.id);
  RAISE EXCEPTION 'foreign owner should not be writable';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM<>'STUDY_NO_ACTIVE_SESSION' THEN RAISE; END IF;
 END;
 ASSERT private.study_reconcile_expired_sessions()=1;
 ASSERT (SELECT status='completed' AND duration_seconds BETWEEN 7199 AND 7200 FROM public.study_sessions WHERE id=r.id);
 ASSERT private.study_reconcile_expired_sessions()=0;
 INSERT INTO public.study_sessions(user_id,started_at) VALUES(other_id,clock_timestamp()-interval '13 hours') RETURNING * INTO r;
 ASSERT private.study_reconcile_expired_sessions()=1;
 ASSERT (SELECT status='needs_review' AND duration_seconds=0 FROM public.study_sessions WHERE id=r.id);
 PERFORM set_config('test.allowed','no',true);
 BEGIN
  PERFORM public.study_session_transition('start',NULL);
  RAISE EXCEPTION 'ineligible user should not be writable';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 ASSERT NOT has_function_privilege('anon','public.study_session_transition(text,uuid)','EXECUTE');
 ASSERT has_function_privilege('authenticated','public.study_session_transition(text,uuid)','EXECUTE');
 ASSERT NOT has_function_privilege('authenticated','private.study_reconcile_expired_sessions()','EXECUTE');
 ASSERT (SELECT schedule='*/5 * * * *' FROM cron.test_jobs WHERE name='kbigdata-study-midnight-reconcile');
 RAISE NOTICE 'PASS: midnight, automatic closure, overnight time, authorization, idempotence, concurrent-session guards, cron worker';
END $$;
-- Recovery migration exercised in the same disposable PostgreSQL database.
CREATE TABLE public.profiles(user_id uuid PRIMARY KEY,full_name text);
CREATE TABLE private.study_client_errors(user_id uuid,action text,code text,http_status integer,occurred_at timestamptz);
\ir ../supabase/migrations/20261212030000_study_finish_outbox.sql
DO $recovery$
DECLARE u uuid:='33333333-3333-4333-8333-333333333333';
 v uuid:='44444444-4444-4444-8444-444444444444';
 r public.study_sessions; a public.study_sessions; newer public.study_sessions;
 t timestamptz:=clock_timestamp(); request uuid:=gen_random_uuid();
BEGIN
 PERFORM set_config('test.uid',u::text,true);
 PERFORM set_config('test.allowed','yes',true);
 INSERT INTO public.study_sessions(user_id,started_at,break_seconds)
 VALUES(u,t-interval '3 hours',900) RETURNING * INTO a;
 r:=public.study_finish_recover(a.id,request,t-interval '60 seconds',a.started_at,NULL,900);
 ASSERT r.status='completed' AND r.duration_seconds=9840;
 ASSERT r.ended_at=t-interval '60 seconds';
 ASSERT r.finish_request_id=request AND r.finish_client_at=r.ended_at;
 newer:=public.study_session_transition('start',NULL);
 r:=public.study_finish_recover(a.id,gen_random_uuid(),t,a.started_at,NULL,900);
 ASSERT r.finish_request_id=request AND r.duration_seconds=9840;
 ASSERT (SELECT status='active' FROM public.study_sessions WHERE id=newer.id);
 r:=public.study_session_transition('finish',newer.id);
 INSERT INTO public.study_sessions(user_id,started_at) VALUES(u,t-interval '2 hours') RETURNING * INTO a;
 r:=public.study_finish_recover(a.id,gen_random_uuid(),t-interval '15 minutes',a.started_at,NULL,0);
 ASSERT r.status='needs_review' AND r.duration_seconds=0 AND r.finish_candidate_seconds=6300;
 INSERT INTO public.study_sessions(user_id,started_at,paused_at,break_seconds)
 VALUES(u,t-interval '4 hours',t-interval '2 hours',600) RETURNING * INTO a;
 r:=public.study_finish_recover(a.id,gen_random_uuid(),t-interval '10 minutes',a.started_at,a.paused_at,600);
 ASSERT r.status='completed' AND r.duration_seconds=6600 AND r.ended_at=a.paused_at;
 INSERT INTO public.study_sessions(user_id,started_at) VALUES(u,t-interval '13 hours') RETURNING * INTO a;
 r:=private.study_reconcile_locked(a,t);
 ASSERT r.status='needs_review';
 r:=public.study_finish_recover(a.id,gen_random_uuid(),t-interval '3 hours',a.started_at,NULL,0);
 ASSERT r.status='needs_review' AND r.duration_seconds=0 AND r.finish_client_at=t-interval '3 hours';
 INSERT INTO public.study_sessions(user_id,started_at) VALUES(v,t-interval '1 hour') RETURNING * INTO a;
 BEGIN
  PERFORM public.study_finish_recover(a.id,gen_random_uuid(),t,a.started_at,NULL,0);
  RAISE EXCEPTION 'foreign account must not be writable';
 EXCEPTION WHEN raise_exception THEN IF SQLERRM<>'STUDY_NO_ACTIVE_SESSION' THEN RAISE; END IF;
 END;
 INSERT INTO public.study_sessions(user_id,started_at) VALUES(u,t-interval '1 hour') RETURNING * INTO a;
 BEGIN
  PERFORM public.study_finish_recover(a.id,gen_random_uuid(),t+interval '1 hour',a.started_at,NULL,0);
  RAISE EXCEPTION 'future clock must be rejected';
 EXCEPTION WHEN invalid_parameter_value THEN ASSERT SQLERRM='STUDY_FINISH_INVALID';
 END;
 BEGIN
  PERFORM public.study_finish_recover(a.id,gen_random_uuid(),t,a.started_at,NULL,42);
  RAISE EXCEPTION 'different session snapshot must be rejected';
 EXCEPTION WHEN invalid_parameter_value THEN ASSERT SQLERRM='STUDY_FINISH_CONFLICT';
 END;
 ASSERT (SELECT status='active' FROM public.study_sessions WHERE id=a.id);
 PERFORM set_config('test.allowed','no',true);
 BEGIN
  PERFORM public.study_finish_recover(a.id,gen_random_uuid(),t,a.started_at,NULL,0);
  RAISE EXCEPTION 'ineligible account must be rejected';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 ASSERT NOT has_function_privilege('anon','public.study_finish_recover(uuid,uuid,timestamptz,timestamptz,timestamptz,integer)','EXECUTE');
 ASSERT has_function_privilege('authenticated','public.study_finish_recover(uuid,uuid,timestamptz,timestamptz,timestamptz,integer)','EXECUTE');
 BEGIN
  PERFORM public.study_admin_diagnostics(40);
  RAISE EXCEPTION 'diagnostics must reject non-admin';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 RAISE NOTICE 'PASS: finish recovery timing, idempotence, review, pause, cron, ownership, clock validation, stale snapshot, eligibility, privileges';
END $recovery$;
ROLLBACK;
