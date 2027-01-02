begin;
-- Additive read-only metadata aggregation; no legacy attempt migration/rewrite.
-- One result row per recorded question, including blank items in a completed
-- mock; daily learning goal only counts nonblank actual submissions.
create function private.practice_round_activity_own()
returns table(question_id text,result text,submitted_at timestamptz,attempt_id uuid,answered boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 if private.portal_read_allowed() is not true or auth.uid() is null then
  raise exception 'ROUND_FORBIDDEN' using errcode='42501';
 end if;
 return query
 select distinct on (a.attempt_id,(r->>'number')::integer)
  'IND-P-'||a.exam_year||'-R'||a.round_number||'-Q'||lpad(r->>'number',3,'0'),
  case when r->>'matches'='true' then 'correct' else 'incorrect' end,a.submitted_at,a.attempt_id,
  nullif(btrim(coalesce(r->>'submitted','')),'') is not null
 from private.practice_round_attempts a cross join lateral jsonb_array_elements(a.result->'items') r
 where a.user_id=auth.uid() and r->>'number' ~ '^(?:[1-9]|1[0-9]|20)$' and r->>'matches' in ('true','false')
 order by a.attempt_id,(r->>'number')::integer;
end $$;
create function private.practice_round_daily_summary() returns jsonb
language sql stable security definer set search_path='' as $$
 with a as materialized (select * from private.practice_round_activity_own())
 select jsonb_build_object('day',to_char(current_timestamp at time zone 'Asia/Seoul','YYYY-MM-DD'),
 'count',(select count(distinct question_id) from a where answered and submitted_at >= date_trunc('day',current_timestamp at time zone 'Asia/Seoul') at time zone 'Asia/Seoul' and submitted_at < (date_trunc('day',current_timestamp at time zone 'Asia/Seoul')+interval '1 day') at time zone 'Asia/Seoul'),
 'latest_id',(select question_id from a order by submitted_at desc,attempt_id desc,question_id desc limit 1))
$$;
create function private.practice_round_learning_summary(p_week_start timestamptz) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if p_week_start is null or p_week_start<now()-interval '14 days' or p_week_start>now()+interval '1 day' then raise exception 'INVALID_PERIOD' using errcode='22023'; end if;
 return (with attempts as materialized (
   select 'practical_round'::text as bank,a.question_id,a.result,'server_round'::text as grading_method,a.submitted_at,a.attempt_id
   from private.practice_round_activity_own() a
 ), latest as (
   select distinct on(bank,question_id) bank,question_id,result from attempts order by bank,question_id,submitted_at desc,attempt_id desc
 ), progress as (
   select bank,question_id,count(*)::integer as attempts_count,count(*) filter(where result='correct')::integer as correct_count,count(*) filter(where result='incorrect')::integer as incorrect_count from attempts group by bank,question_id
 ), period as (select bank,question_id,result,grading_method,submitted_at from attempts where submitted_at>=p_week_start-interval '7 days' and submitted_at<=now()),
 recent as (select bank,question_id,result,grading_method,submitted_at from attempts order by submitted_at desc,attempt_id desc,question_id desc limit 35),
 review as (select p.* from progress p join latest l using(bank,question_id) where l.result='incorrect')
 select jsonb_build_object('count',(select count(*) from attempts),
  'question_count',(select 20*count(*) from (select exam_year,round_number from private.practice_round_questions group by exam_year,round_number having count(*)=20) ready_rounds),
  'period',coalesce((select jsonb_agg(to_jsonb(p) order by submitted_at desc) from period p),'[]'::jsonb),
  'recent',coalesce((select jsonb_agg(to_jsonb(r) order by submitted_at desc) from recent r),'[]'::jsonb),
  'progress',coalesce((select jsonb_agg(to_jsonb(p)) from progress p),'[]'::jsonb),
  'review',coalesce((select jsonb_agg(to_jsonb(r)) from review r),'[]'::jsonb),
  'recovered',(select count(*) from progress p join latest l using(bank,question_id) where l.result='correct' and p.incorrect_count>0)));
end $$;
create function public.portal_practice_round_daily() returns jsonb language sql stable set search_path='' as $$ select private.practice_round_daily_summary() $$;
create function public.portal_practice_round_learning_summary(p_week_start timestamptz) returns jsonb language sql stable set search_path='' as $$ select private.practice_round_learning_summary(p_week_start) $$;
-- Narrow backend-only reporting function. Current enrolled cohort only; never
-- return question payload, raw result, answer, note, or attempt identifier.
create function private.practice_round_report_items(p_start timestamptz,p_end timestamptz,p_user_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if p_start is null or p_end is null or p_end<=p_start or p_end-p_start>interval '32 days' then raise exception 'INVALID_PERIOD' using errcode='22023'; end if;
 return coalesce((select jsonb_agg(to_jsonb(x)) from (
 select distinct on (a.user_id,a.attempt_id,(r->>'number')::integer)
 a.user_id,'practical_round'::text as bank,'IND-P-'||a.exam_year||'-R'||a.round_number||'-Q'||lpad(r->>'number',3,'0') as question_id,
 case when r->>'matches'='true' then 'correct' else 'incorrect' end as result,'server_round'::text as grading_method,a.submitted_at
 from private.practice_round_attempts a join public.profiles p on p.user_id=a.user_id
 cross join lateral jsonb_array_elements(a.result->'items') r
 where p.signup_type='student' and p.approval_status='approved' and p.enrollment_status='enrolled' and p.academic_year in (1,2)
 and (p_user_id is null or a.user_id=p_user_id) and a.submitted_at>=p_start and a.submitted_at<p_end and r->>'number' ~ '^(?:[1-9]|1[0-9]|20)$' and r->>'matches' in ('true','false')
 order by a.user_id,a.attempt_id,(r->>'number')::integer
 ) x),'[]'::jsonb);
end $$;
create function public.portal_practice_round_report_items(p_start timestamptz,p_end timestamptz) returns jsonb language sql stable set search_path='' as $$ select private.practice_round_report_items(p_start,p_end,null) $$;
create function public.portal_practice_round_student_report_items(p_user_id uuid,p_start timestamptz,p_end timestamptz) returns jsonb language plpgsql stable set search_path='' as $$ begin if p_user_id is null then raise exception 'INVALID_USER' using errcode='22023'; end if; return private.practice_round_report_items(p_start,p_end,p_user_id); end $$;
revoke all on function private.practice_round_activity_own(),private.practice_round_daily_summary(),private.practice_round_learning_summary(timestamptz),public.portal_practice_round_daily(),public.portal_practice_round_learning_summary(timestamptz),private.practice_round_report_items(timestamptz,timestamptz,uuid),public.portal_practice_round_report_items(timestamptz,timestamptz),public.portal_practice_round_student_report_items(uuid,timestamptz,timestamptz) from public,anon,authenticated,service_role;
grant execute on function private.practice_round_daily_summary(),private.practice_round_learning_summary(timestamptz),public.portal_practice_round_daily(),public.portal_practice_round_learning_summary(timestamptz) to authenticated;
grant execute on function private.practice_round_report_items(timestamptz,timestamptz,uuid),public.portal_practice_round_report_items(timestamptz,timestamptz),public.portal_practice_round_student_report_items(uuid,timestamptz,timestamptz) to service_role;
commit;
