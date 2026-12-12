-- Preserve original finish intent; deploy before updated browser assets.
-- Existing transition and historical records remain unchanged.
ALTER TABLE public.study_sessions
 ADD COLUMN IF NOT EXISTS finish_request_id uuid,
 ADD COLUMN IF NOT EXISTS finish_client_at timestamptz,
 ADD COLUMN IF NOT EXISTS finish_received_at timestamptz,
 ADD COLUMN IF NOT EXISTS finish_candidate_seconds integer;

CREATE OR REPLACE FUNCTION public.study_finish_recover(
 p_session_id uuid,p_request_id uuid,p_clicked_at timestamptz,
 p_started_at timestamptz,p_paused_at timestamptz,p_break_seconds integer
) RETURNS public.study_sessions LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $$
DECLARE
 v_uid uuid:=auth.uid(); v_row public.study_sessions;
 v_now timestamptz; v_end timestamptz; v_seconds integer;
BEGIN
 IF v_uid IS NULL OR private.portal_study_write_allowed() IS NOT TRUE THEN
  RAISE EXCEPTION 'STUDY_NOT_ELIGIBLE' USING ERRCODE='42501';
 END IF;
 IF p_session_id IS NULL OR p_request_id IS NULL OR p_clicked_at IS NULL OR p_started_at IS NULL
    OR p_break_seconds IS NULL OR p_break_seconds<0 THEN
  RAISE EXCEPTION 'STUDY_FINISH_INVALID' USING ERRCODE='22023';
 END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text,221));
 v_now:=clock_timestamp();
 SELECT * INTO v_row FROM public.study_sessions WHERE id=p_session_id AND user_id=v_uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'STUDY_NO_ACTIVE_SESSION'; END IF;
 -- All retries of finalized rows return the same result and never touch a newer session.
 IF v_row.status='completed' OR v_row.review_outcome IS NOT NULL OR v_row.finish_request_id IS NOT NULL THEN RETURN v_row; END IF;
 IF p_started_at IS DISTINCT FROM v_row.started_at OR p_clicked_at<v_row.started_at
    OR p_clicked_at>v_now+interval '30 seconds' THEN
  RAISE EXCEPTION 'STUDY_FINISH_INVALID' USING ERRCODE='22023';
 END IF;
 IF v_row.status='needs_review' THEN
  -- Cron may have closed the row while offline. Keep claimed click time as evidence only.
  UPDATE public.study_sessions SET finish_request_id=p_request_id,finish_client_at=p_clicked_at,
   finish_received_at=v_now WHERE id=v_row.id RETURNING * INTO v_row;
  RETURN v_row;
 END IF;
 IF v_row.status<>'active' THEN RETURN v_row; END IF;
 IF p_paused_at IS DISTINCT FROM v_row.paused_at OR p_break_seconds IS DISTINCT FROM v_row.break_seconds
    OR (v_row.paused_at IS NOT NULL AND p_clicked_at<v_row.paused_at) THEN
  RAISE EXCEPTION 'STUDY_FINISH_CONFLICT' USING ERRCODE='22023';
 END IF;
 v_end:=least(p_clicked_at,v_now,coalesce(v_row.paused_at,v_now));
 -- Never accept client-supplied duration. A long delay or stale session is reviewed.
 v_seconds:=greatest(0,floor(extract(epoch FROM least(v_end,v_row.started_at+interval '12 hours')-v_row.started_at))::integer-v_row.break_seconds);
 IF (v_now-p_clicked_at>interval '5 minutes' OR v_now-v_row.started_at>=interval '12 hours')
    AND NOT (v_row.paused_at IS NOT NULL AND v_row.paused_at-v_row.started_at<interval '12 hours') THEN
  UPDATE public.study_sessions SET status='needs_review',ended_at=v_end,duration_seconds=0,
   paused_at=NULL,review_reason='finish_delayed',finish_request_id=p_request_id,
   finish_client_at=p_clicked_at,finish_received_at=v_now,finish_candidate_seconds=v_seconds
   WHERE id=v_row.id RETURNING * INTO v_row;
 ELSE
  UPDATE public.study_sessions SET status='completed',ended_at=v_end,duration_seconds=v_seconds,
   paused_at=NULL,review_reason=CASE WHEN private.study_session_disposition(v_row.started_at,v_row.paused_at,v_now)='close_pause' THEN 'midnight_pause_auto_closed' ELSE NULL END,finish_request_id=p_request_id,
   finish_client_at=p_clicked_at,finish_received_at=v_now,finish_candidate_seconds=v_seconds
   WHERE id=v_row.id RETURNING * INTO v_row;
 END IF;
 RETURN v_row;
END $$;
REVOKE ALL ON FUNCTION public.study_finish_recover(uuid,uuid,timestamptz,timestamptz,timestamptz,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.study_finish_recover(uuid,uuid,timestamptz,timestamptz,timestamptz,integer) TO authenticated;

-- Existing faculty diagnostics, extended with received evidence (never unreceived device data).
CREATE OR REPLACE FUNCTION public.study_admin_diagnostics(p_limit integer DEFAULT 40)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
BEGIN
 IF public.portal_super_admin_allowed() IS NOT TRUE THEN
  RAISE EXCEPTION 'STUDY_ADMIN_REQUIRED' USING ERRCODE='42501';
 END IF;
 RETURN jsonb_build_object(
  'stale',(
   SELECT coalesce(jsonb_agg(x.item),'[]'::jsonb) FROM (
    SELECT jsonb_build_object('id',s.id,'name',p.full_name,
      'started_at',s.started_at,'paused_at',s.paused_at,'review_reason',s.review_reason) AS item
    FROM public.study_sessions s JOIN public.profiles p ON p.user_id=s.user_id
    WHERE s.status='active' AND private.study_session_is_stale(s.started_at)
    ORDER BY s.started_at LIMIT 100
   ) x
  ),
  'reviews',(
   SELECT coalesce(jsonb_agg(x.item),'[]'::jsonb) FROM (
    SELECT jsonb_build_object('id',s.id,'name',p.full_name,
      'started_at',s.started_at,'ended_at',s.ended_at,
      'review_reason',s.review_reason,'review_outcome',s.review_outcome,
      'reviewed_at',s.reviewed_at,'review_note',s.review_note,
      'finish_client_at',s.finish_client_at,'finish_received_at',s.finish_received_at,'finish_candidate_seconds',s.finish_candidate_seconds) AS item
    FROM public.study_sessions s JOIN public.profiles p ON p.user_id=s.user_id
    WHERE s.status='needs_review'
    ORDER BY (s.review_outcome IS NULL) DESC,s.started_at DESC LIMIT 100
   ) x
  ),
  'finish_summary',(
   SELECT jsonb_build_object('completed',count(*) FILTER (WHERE status='completed'),
    'recovered',count(*) FILTER (WHERE status='completed' AND finish_received_at-finish_client_at>interval '12 seconds'),
    'review',count(*) FILTER (WHERE status='needs_review' AND review_outcome IS NULL))
   FROM public.study_sessions WHERE finish_received_at>=now()-interval '14 days'
  ),
  'errors',(
   SELECT coalesce(jsonb_agg(x.item),'[]'::jsonb) FROM (
    SELECT jsonb_build_object('name',p.full_name,'action',e.action,'code',e.code,
      'http_status',e.http_status,'occurred_at',e.occurred_at) AS item
    FROM private.study_client_errors e LEFT JOIN public.profiles p ON p.user_id=e.user_id
    WHERE e.occurred_at>=now()-interval '14 days'
    ORDER BY e.occurred_at DESC LIMIT least(greatest(coalesce(p_limit,40),1),100)
   ) x
  )
 );
END $fn$;
REVOKE ALL ON FUNCTION public.study_admin_diagnostics(integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.study_admin_diagnostics(integer) TO authenticated;
