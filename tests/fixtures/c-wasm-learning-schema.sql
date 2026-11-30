-- Local QA fixture for the learning schema as verified against production catalog.

-- Schema only, no production rows. Synthetic auth/session identities are supplied by the test.

create role anon; create role authenticated; create schema auth; create schema private;

create table auth.users(id uuid primary key);

create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('qa.uid',true),'')::uuid$$;

create function auth.jwt() returns jsonb language sql stable as $$select jsonb_build_object('session_id',current_setting('qa.sid',true))$$;

-- Minimal profile and session columns used by the actual portal permission predicates.

create table public.profiles(user_id uuid primary key references auth.users(id), approval_status text, enrollment_status text, signup_type text);

create table private.portal_sessions(user_id uuid references auth.users(id), session_id uuid primary key, revoked_at timestamptz, expires_at timestamptz);

create table public.learning_attempts (
 id uuid not null default gen_random_uuid(),
 user_id uuid not null,
 bank text not null,
 question_id text not null,
 client_attempt_id text not null,
 result text not null,
 grading_method text not null,
 answer_text text not null default ''::text,
 elapsed_seconds integer,
 used_hint boolean not null default false,
 question_revision text,
 submitted_at timestamp with time zone not null default now(),
 created_at timestamp with time zone not null default now(),
 metadata jsonb not null default '{}'::jsonb,
 constraint learning_attempts_answer_text_check CHECK ((char_length(answer_text) <= 10000)),
 constraint learning_attempts_bank_check CHECK ((bank = ANY (ARRAY['coding'::text, 'ncp'::text, 'practical'::text]))),
 constraint learning_attempts_client_attempt_id_check CHECK (((char_length(client_attempt_id) >= 1) AND (char_length(client_attempt_id) <= 160))),
 constraint learning_attempts_elapsed_seconds_check CHECK (((elapsed_seconds >= 0) AND (elapsed_seconds <= 86400))),
 constraint learning_attempts_grading_method_check CHECK ((grading_method = ANY (ARRAY['automatic'::text, 'self'::text, 'completion'::text, 'none'::text]))),
 constraint learning_attempts_pkey PRIMARY KEY (id),
 constraint learning_attempts_question_id_check CHECK ((question_id ~ '^[A-Za-z0-9_-]{1,90}$'::text)),
 constraint learning_attempts_result_check CHECK ((result = ANY (ARRAY['correct'::text, 'incorrect'::text, 'completed'::text, 'ungraded'::text, 'timeout'::text]))),
 constraint learning_attempts_user_id_client_attempt_id_key UNIQUE (user_id, client_attempt_id),
 constraint learning_attempts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

alter table public.learning_attempts enable row level security;

create table public.learning_progress (
 user_id uuid not null,
 bank text not null,
 question_id text not null,
 first_attempt_at timestamp with time zone,
 last_attempt_at timestamp with time zone,
 last_result text,
 attempts_count integer not null default 0,
 correct_count integer not null default 0,
 incorrect_count integer not null default 0,
 constraint learning_progress_bank_check CHECK ((bank = ANY (ARRAY['coding'::text, 'ncp'::text, 'practical'::text]))),
 constraint learning_progress_pkey PRIMARY KEY (user_id, bank, question_id),
 constraint learning_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

alter table public.learning_progress enable row level security;

create table public.written_learning_attempts (
 user_id uuid not null,
 exam_type text not null,
 question_id text not null,
 attempted_at bigint not null,
 answer smallint not null,
 correct boolean not null,
 elapsed_seconds integer not null,
 used_hint boolean not null default false,
 constraint written_learning_attempts_answer_check CHECK (((answer >= 1) AND (answer <= 4))),
 constraint written_learning_attempts_attempted_at_check CHECK ((attempted_at > 0)),
 constraint written_learning_attempts_elapsed_seconds_check CHECK ((elapsed_seconds >= 0)),
 constraint written_learning_attempts_exam_type_check CHECK ((exam_type = ANY (ARRAY['industrial'::text, 'engineer'::text]))),
 constraint written_learning_attempts_pkey PRIMARY KEY (user_id, exam_type, question_id, attempted_at, answer),
 constraint written_learning_attempts_question_id_check CHECK ((question_id ~ '^[A-Za-z0-9_-]{1,80}$'::text)),
 constraint written_learning_attempts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

alter table public.written_learning_attempts enable row level security;

CREATE OR REPLACE FUNCTION private.apply_attempt_to_progress()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 insert into public.learning_progress(user_id,bank,question_id,first_attempt_at,last_attempt_at,last_result,
                                     attempts_count,correct_count,incorrect_count)
 values(new.user_id,new.bank,new.question_id,new.submitted_at,new.submitted_at,new.result,1,
        case when new.result='correct' then 1 else 0 end,
        case when new.result='incorrect' then 1 else 0 end)
 on conflict (user_id,bank,question_id) do update
 set first_attempt_at=least(public.learning_progress.first_attempt_at,excluded.first_attempt_at),
 last_attempt_at=greatest(public.learning_progress.last_attempt_at,excluded.last_attempt_at),
 last_result=case when excluded.last_attempt_at>=public.learning_progress.last_attempt_at
                  then excluded.last_result else public.learning_progress.last_result end,
 attempts_count=public.learning_progress.attempts_count+1,
 correct_count=public.learning_progress.correct_count+excluded.correct_count,
 incorrect_count=public.learning_progress.incorrect_count+excluded.incorrect_count;
 return new;
end $function$;

CREATE OR REPLACE FUNCTION private.portal_read_allowed()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select exists(
  select 1 from private.portal_sessions s
  join public.profiles p on p.user_id=s.user_id
  where s.user_id=(select auth.uid())
   and s.session_id=nullif((select auth.jwt()->>'session_id'),'')::uuid
   and s.revoked_at is null and s.expires_at>now()
   and p.approval_status='approved'
   and (p.enrollment_status in ('enrolled','leave','early_employment')
     or (p.signup_type in ('student','alumni') and p.enrollment_status='graduated'))
 )
$function$;

CREATE OR REPLACE FUNCTION private.portal_write_allowed()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select private.portal_read_allowed() and exists(
  select 1 from public.profiles p where p.user_id=(select auth.uid())
   and (p.enrollment_status in ('enrolled','early_employment')
     or (p.signup_type in ('student','alumni') and p.enrollment_status='graduated'))
 )
$function$;

CREATE OR REPLACE FUNCTION private.validate_learning_attempt()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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

CREATE OR REPLACE FUNCTION private.sync_corrected_coding_grade()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  update public.learning_progress p
  set correct_count = p.correct_count + (new.result='correct')::int - (old.result='correct')::int,
      incorrect_count = p.incorrect_count + (new.result='incorrect')::int - (old.result='incorrect')::int,
      last_result = case when p.last_attempt_at = old.submitted_at and p.last_result = old.result
                         then new.result else p.last_result end
  where p.user_id = old.user_id and p.bank = old.bank and p.question_id = old.question_id;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION private.sync_coding_grade_metadata()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  new.metadata := coalesce(old.metadata, '{}'::jsonb) || jsonb_build_object('evaluation',new.result);
  return new;
end;
$function$;

CREATE TRIGGER learning_attempt_progress AFTER INSERT ON public.learning_attempts FOR EACH ROW EXECUTE FUNCTION private.apply_attempt_to_progress();

CREATE TRIGGER learning_attempt_validate BEFORE INSERT ON public.learning_attempts FOR EACH ROW EXECUTE FUNCTION private.validate_learning_attempt();

CREATE TRIGGER learning_coding_grade_metadata BEFORE UPDATE OF result ON public.learning_attempts FOR EACH ROW WHEN (((old.bank = 'coding'::text) AND (old.grading_method = 'self'::text) AND (old.result IS DISTINCT FROM new.result))) EXECUTE FUNCTION private.sync_coding_grade_metadata();

CREATE TRIGGER learning_coding_grade_progress AFTER UPDATE OF result ON public.learning_attempts FOR EACH ROW WHEN (((old.bank = 'coding'::text) AND (old.grading_method = 'self'::text) AND (old.result IS DISTINCT FROM new.result))) EXECUTE FUNCTION private.sync_corrected_coding_grade();

create policy attempts_self_correct_coding on public.learning_attempts for UPDATE to authenticated using (((user_id = ( SELECT auth.uid() AS uid)) AND (bank = 'coding'::text) AND (grading_method = 'self'::text) AND (result = ANY (ARRAY['correct'::text, 'incorrect'::text, 'ungraded'::text])) AND ( SELECT private.portal_write_allowed() AS portal_write_allowed))) with check (((user_id = ( SELECT auth.uid() AS uid)) AND (bank = 'coding'::text) AND (grading_method = 'self'::text) AND (result = ANY (ARRAY['correct'::text, 'incorrect'::text, 'ungraded'::text])) AND ( SELECT private.portal_write_allowed() AS portal_write_allowed)));

create policy attempts_self_insert on public.learning_attempts for INSERT to authenticated with check (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT private.portal_write_allowed() AS portal_write_allowed)));

create policy attempts_self_read on public.learning_attempts for SELECT to authenticated using (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT private.portal_read_allowed() AS portal_read_allowed)));

create policy progress_self_read on public.learning_progress for SELECT to authenticated using (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT private.portal_read_allowed() AS portal_read_allowed)));

create policy written_attempts_delete on public.written_learning_attempts for DELETE to authenticated using (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT private.portal_write_allowed() AS portal_write_allowed)));

create policy written_attempts_insert on public.written_learning_attempts for INSERT to authenticated with check (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT private.portal_write_allowed() AS portal_write_allowed)));

create policy written_attempts_read on public.written_learning_attempts for SELECT to authenticated using (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT private.portal_read_allowed() AS portal_read_allowed)));

grant usage on schema auth,private to authenticated;

grant select,insert on public.learning_attempts to authenticated;

grant update(result) on public.learning_attempts to authenticated;

grant select on public.learning_progress,public.written_learning_attempts to authenticated;
