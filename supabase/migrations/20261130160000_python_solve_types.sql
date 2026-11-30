-- Preserve portal help exposure independently of attempts. Viewing help is not a submission.
create table if not exists private.python_practice_help (
 user_id uuid not null references auth.users(id) on delete cascade,
 question_id text not null check (question_id ~ '^PY-(00[1-9]|0[1-9][0-9]|100)$'),
 used_hint boolean not null default false,
 used_solution boolean not null default false,
 primary key(user_id,question_id)
);
alter table private.python_practice_help enable row level security;
revoke all on table private.python_practice_help from public,anon,authenticated;

-- Recover only positive, known exposure from existing automatic attempts, not unknown past views.
insert into private.python_practice_help(user_id,question_id,used_hint,used_solution)
select user_id,question_id,bool_or(coalesce(used_hint,false)),bool_or(coalesce(metadata->>'used_solution'='true',false))
from public.learning_attempts
where bank='coding' and grading_method='automatic' and metadata->>'assessment'='browser_python'
 and question_id ~ '^PY-(00[1-9]|0[1-9][0-9]|100)$'
group by 1,2
having bool_or(coalesce(used_hint,false) or coalesce(metadata->>'used_solution'='true',false))
on conflict(user_id,question_id) do update set
 used_hint=private.python_practice_help.used_hint or excluded.used_hint,
 used_solution=private.python_practice_help.used_solution or excluded.used_solution;

-- Only the signed-in account, subject to the existing portal read/write policy, can use this RPC.
create or replace function public.python_practice_help(p_question_id text,p_kind text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid uuid := auth.uid();
 h boolean := false;
 s boolean := false;
begin
 if uid is null or private.portal_read_allowed() is not true then raise exception 'LOGIN_REQUIRED' using errcode='42501'; end if;
 if p_question_id is null or p_question_id !~ '^PY-(00[1-9]|0[1-9][0-9]|100)$'
 or (p_kind is not null and p_kind not in ('hint','solution')) then raise exception 'INVALID_HELP' using errcode='22023'; end if;
 if p_kind is not null then
  if private.portal_write_allowed() is not true then raise exception 'READ_ONLY' using errcode='42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text||':'||p_question_id,0));
  insert into private.python_practice_help(user_id,question_id,used_hint,used_solution)
  values(uid,p_question_id,p_kind='hint',p_kind='solution')
  on conflict(user_id,question_id) do update set
   used_hint=private.python_practice_help.used_hint or excluded.used_hint,
   used_solution=private.python_practice_help.used_solution or excluded.used_solution;
 end if;
 select used_hint,used_solution into h,s from private.python_practice_help where user_id=uid and question_id=p_question_id;
 return jsonb_build_object('usedHint',coalesce(h,false),'usedSolution',coalesce(s,false));
end $$;
revoke all on function public.python_practice_help(text,text) from public,anon;
grant execute on function public.python_practice_help(text,text) to authenticated;

-- Classification is derived at insert time from monotonically increasing account help flags.
-- Previously recorded attempts stay immutable. Old clients may still submit with their known local flags.
create or replace function private.classify_python_practice_attempt()
returns trigger language plpgsql security definer set search_path='' as $$
declare
 h boolean := false;
 s boolean := false;
begin
 if new.bank is distinct from 'coding' or new.grading_method is distinct from 'automatic'
 or new.question_id !~ '^PY-(00[1-9]|0[1-9][0-9]|100)$'
 or new.metadata->>'assessment' is distinct from 'browser_python' then return new; end if;
 if new.user_id is null then return new; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text||':'||new.question_id,0));
 select used_hint,used_solution into h,s from private.python_practice_help where user_id=new.user_id and question_id=new.question_id;
 h:=coalesce(h,false) or coalesce(new.used_hint,false);
 s:=coalesce(s,false) or coalesce(new.metadata->>'used_solution'='true',false);
 if h or s then
  insert into private.python_practice_help(user_id,question_id,used_hint,used_solution)
  values(new.user_id,new.question_id,h,s)
  on conflict(user_id,question_id) do update set
   used_hint=private.python_practice_help.used_hint or excluded.used_hint,
   used_solution=private.python_practice_help.used_solution or excluded.used_solution;
 end if;
 new.used_hint:=h;
 new.metadata:=new.metadata||jsonb_build_object('used_solution',s,'help_tracking',case when new.metadata->>'help_tracking'='account_v1' then 'account_v1' else 'legacy' end,
 'solve_type',case when new.result<>'correct' then 'not_solved' when s then 'solution' when h then 'hint' when new.metadata->>'help_tracking'='account_v1' then 'independent' else 'legacy' end,
 'hint_tracking',true);
 return new;
end $$;
revoke all on function private.classify_python_practice_attempt() from public,anon,authenticated;
create trigger classify_python_practice_attempt before insert on public.learning_attempts
for each row execute function private.classify_python_practice_attempt();

create or replace function public.admin_python_judge_answers_v2(p_period text,p_start date,p_grade integer,p_wrong boolean,p_offset integer)
returns table(student text,submitted_at timestamptz,question_id text,result text,answer_text text,grading_method text,judge_status text,passed_cases text,total_cases text,solve_type text)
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
 select p.full_name,a.submitted_at,a.question_id,a.result,a.answer_text,a.grading_method,a.metadata->>'judge_status',a.metadata->>'passed_cases',a.metadata->>'total_cases',case when a.grading_method='automatic' then case when a.result<>'correct' then 'not_solved'
   when a.metadata->>'help_tracking'='account_v1' and a.metadata->>'solve_type' in ('independent','hint','solution') then a.metadata->>'solve_type'
   when a.metadata->>'used_solution'='true' then 'solution'
   when a.used_hint is true then 'hint'
   else 'legacy' end else null end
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
revoke all on function public.admin_python_judge_answers_v2(text,date,integer,boolean,integer) from public,anon;
grant execute on function public.admin_python_judge_answers_v2(text,date,integer,boolean,integer) to authenticated;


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
  select a.user_id,a.result,a.grading_method,a.metadata,a.used_hint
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
 'solveTypes',coalesce((select jsonb_object_agg(kind,n) from (select case when result<>'correct' then 'not_solved'
   when metadata->>'help_tracking'='account_v1' and metadata->>'solve_type' in ('independent','hint','solution') then metadata->>'solve_type'
   when metadata->>'used_solution'='true' then 'solution'
   when used_hint is true then 'hint'
   else 'legacy' end kind,count(*) n from automatic where result='correct' group by 1) t),'{}'::jsonb),
 'statuses',coalesce((select jsonb_object_agg(status,n) from (select coalesce(metadata->>'judge_status','unknown') status,count(*) n from automatic group by 1) s),'{}'::jsonb)) into summary;
 return summary;
end $function$;
revoke all on function public.admin_python_judge_summary(text,date,integer) from public,anon;
grant execute on function public.admin_python_judge_summary(text,date,integer) to authenticated;

-- Compact personal dashboard: raw answer text and past attempt rows never leave the database.
create or replace function public.portal_my_learning_overview(p_week_start timestamptz)
returns jsonb language sql stable security invoker set search_path='' as $$
with attempts as materialized (
  select bank,question_id,result,grading_method,submitted_at,case when bank='coding' and question_id ~ '^PY-(00[1-9]|0[1-9][0-9]|100)$' and grading_method='automatic' then case when result<>'correct' then 'not_solved'
   when metadata->>'help_tracking'='account_v1' and metadata->>'solve_type' in ('independent','hint','solution') then metadata->>'solve_type'
   when metadata->>'used_solution'='true' then 'solution'
   when used_hint is true then 'hint'
   else 'legacy' end else null end as python_solve_type from public.learning_attempts where user_id=(select auth.uid())
  union all
  select 'written_'||exam_type,question_id,case when correct then 'correct' else 'incorrect' end,'automatic',to_timestamp(attempted_at/1000.0),null::text from public.written_learning_attempts where user_id=(select auth.uid())
), latest as (
 select distinct on(bank,question_id) bank,question_id,result from attempts
 where result in ('correct','incorrect') or (result='ungraded' and grading_method='self')
 order by bank,question_id,submitted_at desc,result
), progress as (
 select bank,question_id,attempts_count,correct_count,incorrect_count from public.learning_progress where user_id=(select auth.uid())
 union all
 select bank,question_id,count(*)::integer,count(*) filter(where result='correct')::integer,count(*) filter(where result='incorrect')::integer from attempts where bank in ('written_industrial','written_engineer') group by 1,2
), period as (
 select * from attempts where submitted_at>=p_week_start-interval '7 days'
), recent as (
 select * from attempts order by submitted_at desc,bank,question_id limit 35
), review as (
 select p.* from progress p join latest l using(bank,question_id) where l.result in ('incorrect','ungraded')
)
select jsonb_build_object(
 'count',(select count(*) from attempts),
 'period',coalesce((select jsonb_agg(to_jsonb(p) order by submitted_at desc) from period p),'[]'),
 'recent',coalesce((select jsonb_agg(to_jsonb(r) order by submitted_at desc) from recent r),'[]'),
 'progress',coalesce((select jsonb_agg(to_jsonb(p)) from progress p),'[]'),
 'review',coalesce((select jsonb_agg(to_jsonb(r)) from review r),'[]'),
 'recovered',(select count(*) from progress p join latest l using(bank,question_id) where l.result='correct' and p.incorrect_count>0)
)
$$;
revoke all on function public.portal_my_learning_overview(timestamptz) from public,anon;
grant execute on function public.portal_my_learning_overview(timestamptz) to authenticated;
