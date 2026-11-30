-- Add SQL only; retain all prior judge validation and grading records.
-- Extend automatic grading to Java browser practice without changing existing banks.
-- Python, C and Java results are explicitly untrusted client-side practice results.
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
    if (
       (new.question_id ~ '^PY-(00[1-9]|0[1-9][0-9]|100)$' and new.metadata->>'assessment'='browser_python' and new.metadata->>'language'='python' and new.metadata->>'engine'='314.0.8')
       or (new.question_id ~ '^C-(00[1-9]|0[1-9][0-9]|100)$' and new.metadata->>'assessment'='browser_c' and new.metadata->>'language'='c' and new.metadata->>'engine'='wasm-clang-runtime-0.1.0-clang-22.1.8')
       or (new.question_id ~ '^JAVA-(00[1-9]|0[1-9][0-9]|100)$' and new.metadata->>'assessment'='browser_java' and new.metadata->>'language'='java' and new.metadata->>'engine'='wasm-oj-teavm-0.13.1-p1')
       or (new.question_id ~ '^SQL-(00[1-9]|0[1-9][0-9]|100)$' and new.metadata->>'assessment'='browser_sql' and new.metadata->>'language'='sql' and new.metadata->>'engine'='sql.js-1.17.0')
       ) is not true
       or new.result not in ('correct','incorrect')
       or new.metadata->>'trust' is distinct from 'client'
       or nullif(new.question_revision,'') is null
       or coalesce(new.metadata->>'judge_status','') not in ('correct','incorrect','syntax','runtime','timeout','condition','output_limit')
       or (new.result='correct') is distinct from (new.metadata->>'judge_status'='correct')
       or coalesce(new.metadata->>'passed_cases','') !~ '^[0-9]{1,2}$'
       or coalesce(new.metadata->>'total_cases','') !~ '^[1-9][0-9]?$'
       or coalesce(length(new.answer_text),0) not between 1 and 10000 then
      raise exception 'INVALID_BROWSER_GRADE' using errcode='23514';
    end if;
    if (new.metadata->>'passed_cases')::integer > (new.metadata->>'total_cases')::integer
       or (new.result='correct' and (new.metadata->>'passed_cases')::integer <> (new.metadata->>'total_cases')::integer) then
      raise exception 'INVALID_BROWSER_CASE_COUNTS' using errcode='23514';
    end if;
  end if;
  if new.answer_text is null then new.answer_text:=''; end if;
  return new;
end $function$;


-- Preserve portal help exposure independently of attempts. Viewing help is not a submission.
create table if not exists private.sql_practice_help (
 user_id uuid not null references auth.users(id) on delete cascade,
 question_id text not null check (question_id ~ '^SQL-(00[1-9]|0[1-9][0-9]|100)$'),
 used_hint boolean not null default false,
 used_solution boolean not null default false,
 primary key(user_id,question_id)
);
alter table private.sql_practice_help enable row level security;
revoke all on table private.sql_practice_help from public,anon,authenticated;

-- Recover only positive, known exposure from existing automatic attempts, not unknown past views.
insert into private.sql_practice_help(user_id,question_id,used_hint,used_solution)
select user_id,question_id,bool_or(coalesce(used_hint,false)),bool_or(coalesce(metadata->>'used_solution'='true',false))
from public.learning_attempts
where bank='coding' and grading_method='automatic' and metadata->>'assessment'='browser_sql'
 and question_id ~ '^SQL-(00[1-9]|0[1-9][0-9]|100)$'
group by 1,2
having bool_or(coalesce(used_hint,false) or coalesce(metadata->>'used_solution'='true',false))
on conflict(user_id,question_id) do update set
 used_hint=private.sql_practice_help.used_hint or excluded.used_hint,
 used_solution=private.sql_practice_help.used_solution or excluded.used_solution;

-- Only the signed-in account, subject to the existing portal read/write policy, can use this RPC.
create or replace function public.sql_practice_help(p_question_id text,p_kind text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid uuid := auth.uid();
 h boolean := false;
 s boolean := false;
begin
 if uid is null or private.portal_read_allowed() is not true then raise exception 'LOGIN_REQUIRED' using errcode='42501'; end if;
 if p_question_id is null or p_question_id !~ '^SQL-(00[1-9]|0[1-9][0-9]|100)$'
 or (p_kind is not null and p_kind not in ('hint','solution')) then raise exception 'INVALID_HELP' using errcode='22023'; end if;
 if p_kind is not null then
  if private.portal_write_allowed() is not true then raise exception 'READ_ONLY' using errcode='42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text||':'||p_question_id,0));
  insert into private.sql_practice_help(user_id,question_id,used_hint,used_solution)
  values(uid,p_question_id,p_kind='hint',p_kind='solution')
  on conflict(user_id,question_id) do update set
   used_hint=private.sql_practice_help.used_hint or excluded.used_hint,
   used_solution=private.sql_practice_help.used_solution or excluded.used_solution;
 end if;
 select used_hint,used_solution into h,s from private.sql_practice_help where user_id=uid and question_id=p_question_id;
 return jsonb_build_object('usedHint',coalesce(h,false),'usedSolution',coalesce(s,false));
end $$;
revoke all on function public.sql_practice_help(text,text) from public,anon;
grant execute on function public.sql_practice_help(text,text) to authenticated;

-- Classification is derived at insert time from monotonically increasing account help flags.
-- Previously recorded attempts stay immutable. Old clients may still submit with their known local flags.
create or replace function private.classify_sql_practice_attempt()
returns trigger language plpgsql security definer set search_path='' as $$
declare
 h boolean := false;
 s boolean := false;
begin
 if new.bank is distinct from 'coding' or new.grading_method is distinct from 'automatic'
 or new.question_id !~ '^SQL-(00[1-9]|0[1-9][0-9]|100)$'
 or new.metadata->>'assessment' is distinct from 'browser_sql' then return new; end if;
 if new.user_id is null then return new; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text||':'||new.question_id,0));
 select used_hint,used_solution into h,s from private.sql_practice_help where user_id=new.user_id and question_id=new.question_id;
 h:=coalesce(h,false) or coalesce(new.used_hint,false);
 s:=coalesce(s,false) or coalesce(new.metadata->>'used_solution'='true',false);
 if h or s then
  insert into private.sql_practice_help(user_id,question_id,used_hint,used_solution)
  values(new.user_id,new.question_id,h,s)
  on conflict(user_id,question_id) do update set
   used_hint=private.sql_practice_help.used_hint or excluded.used_hint,
   used_solution=private.sql_practice_help.used_solution or excluded.used_solution;
 end if;
 new.used_hint:=h;
 new.metadata:=new.metadata||jsonb_build_object('used_solution',s,'help_tracking',case when new.metadata->>'help_tracking'='account_v1' then 'account_v1' else 'legacy' end,
 'solve_type',case when new.result<>'correct' then 'not_solved' when s then 'solution' when h then 'hint' when new.metadata->>'help_tracking'='account_v1' then 'independent' else 'legacy' end,
 'hint_tracking',true);
 return new;
end $$;
revoke all on function private.classify_sql_practice_attempt() from public,anon,authenticated;
create trigger classify_sql_practice_attempt before insert on public.learning_attempts
for each row execute function private.classify_sql_practice_attempt();


-- Extend own account overview without changing Python statistics.
create or replace function public.portal_my_learning_overview(p_week_start timestamptz)
returns jsonb language sql stable security invoker set search_path='' as $$
with attempts as materialized (
  select bank,question_id,result,grading_method,submitted_at,case when bank='coding' and question_id ~ '^PY-(00[1-9]|0[1-9][0-9]|100)$' and grading_method='automatic' then case when result<>'correct' then 'not_solved'
   when metadata->>'help_tracking'='account_v1' and metadata->>'solve_type' in ('independent','hint','solution') then metadata->>'solve_type'
   when metadata->>'used_solution'='true' then 'solution'
   when used_hint is true then 'hint'
   else 'legacy' end else null end as python_solve_type,
  case when bank='coding' and question_id ~ '^C-(00[1-9]|0[1-9][0-9]|100)$' and grading_method='automatic' then
   case when result<>'correct' then 'not_solved'
    when metadata->>'help_tracking'='account_v1' and metadata->>'solve_type' in ('independent','hint','solution') then metadata->>'solve_type'
    when metadata->>'used_solution'='true' then 'solution' when used_hint is true then 'hint' else 'legacy' end else null end as c_solve_type,
  case when bank='coding' and question_id ~ '^JAVA-(00[1-9]|0[1-9][0-9]|100)$' and grading_method='automatic' then
   case when result<>'correct' then 'not_solved'
    when metadata->>'help_tracking'='account_v1' and metadata->>'solve_type' in ('independent','hint','solution') then metadata->>'solve_type'
    when metadata->>'used_solution'='true' then 'solution' when used_hint is true then 'hint' else 'legacy' end else null end as java_solve_type,
  case when bank='coding' and question_id ~ '^SQL-(00[1-9]|0[1-9][0-9]|100)$' and grading_method='automatic' then
   case when result<>'correct' then 'not_solved'
    when metadata->>'help_tracking'='account_v1' and metadata->>'solve_type' in ('independent','hint','solution') then metadata->>'solve_type'
    when metadata->>'used_solution'='true' then 'solution' when used_hint is true then 'hint' else 'legacy' end else null end as sql_solve_type
  from public.learning_attempts where user_id=(select auth.uid())
  union all
  select 'written_'||exam_type,question_id,case when correct then 'correct' else 'incorrect' end,'automatic',to_timestamp(attempted_at/1000.0),null::text,null::text,null::text,null::text from public.written_learning_attempts where user_id=(select auth.uid())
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
