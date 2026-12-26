begin;
create table private.practice_round_questions (
  exam_year smallint not null check (exam_year between 2000 and 2100),
  round_number smallint not null check (round_number between 1 and 4),
  question_number smallint not null check (question_number between 1 and 20),
  payload jsonb not null check (jsonb_typeof(payload) = 'array'),
  original_answer text not null check (length(original_answer) > 0),
  source_metadata jsonb not null check (jsonb_typeof(source_metadata) = 'object'),
  primary key (exam_year, round_number, question_number)
);
create table private.practice_round_attempts (
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_id uuid not null,
  exam_year smallint not null,
  round_number smallint not null,
  mode text not null check (mode in ('study','mock')),
  submitted_answers jsonb not null,
  result jsonb not null,
  submitted_at timestamptz not null default now(),
  primary key (user_id, attempt_id)
);
create index practice_round_attempts_lookup on private.practice_round_attempts (user_id, exam_year, round_number, submitted_at desc);
alter table private.practice_round_questions enable row level security;
alter table private.practice_round_attempts enable row level security;
revoke all on private.practice_round_questions, private.practice_round_attempts from public, anon, authenticated;

create function private.practice_round_access()
returns boolean language sql stable security definer set search_path = ''
as $$
 select auth.uid() is not null and private.portal_read_allowed() and exists (
   select 1 from public.profiles p where p.user_id = auth.uid() and p.approval_status = 'approved'
   and ((p.signup_type = 'student' and p.enrollment_status = 'enrolled' and p.academic_year in (1,2))
     or (p.signup_type = 'staff' and public.portal_super_admin_allowed()))
 )
$$;

create function private.practice_round_list()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
 if private.practice_round_access() is not true then raise exception 'ROUND_FORBIDDEN' using errcode='42501'; end if;
 return coalesce((select jsonb_agg(row_to_json(s) order by s.exam_year desc,s.round_number desc) from (
   select q.exam_year,q.round_number,count(*)::integer as question_count,
     (select count(distinct ((r->>'number')::integer))::integer
        from private.practice_round_attempts a cross join lateral jsonb_array_elements(a.result->'items') r
        where a.user_id=auth.uid() and a.exam_year=q.exam_year and a.round_number=q.round_number) as solved_count
     from private.practice_round_questions q
     group by q.exam_year,q.round_number having count(*)=20
 ) s),'[]'::jsonb);
end $$;
create function private.practice_round_questions(p_year integer,p_round integer)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
 if private.practice_round_access() is not true then raise exception 'ROUND_FORBIDDEN' using errcode='42501'; end if;
 if (select count(*) from private.practice_round_questions q where q.exam_year=p_year and q.round_number=p_round)<>20
   then raise exception 'ROUND_NOT_FOUND' using errcode='22023'; end if;
 return (select jsonb_agg(jsonb_build_object('number',question_number,'parts',payload) order by question_number)
   from private.practice_round_questions where exam_year=p_year and round_number=p_round);
end $$;
create function private.practice_round_submit(p_year integer,p_round integer,p_mode text,p_attempt_id uuid,p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare uid uuid:=auth.uid(); expected integer; out_result jsonb; saved private.practice_round_attempts%rowtype;
begin
 if private.practice_round_access() is not true then raise exception 'ROUND_FORBIDDEN' using errcode='42501'; end if;
 if p_attempt_id is null or p_mode is null or p_mode not in ('study','mock') or p_answers is null or jsonb_typeof(p_answers)<>'object'
   then raise exception 'INVALID_ATTEMPT' using errcode='22023'; end if;
 expected:=case when p_mode='study' then 1 else 20 end;
 if (select count(*) from jsonb_each(p_answers))<>expected or exists(
   select 1 from jsonb_each(p_answers) as x where x.key !~ '^(?:[1-9]|1[0-9]|20)$' or jsonb_typeof(x.value)<>'string' or length(x.value#>>'{}')>10000
 ) then raise exception 'INVALID_ANSWERS' using errcode='22023'; end if;
 if (select count(*) from private.practice_round_questions q where q.exam_year=p_year and q.round_number=p_round)<>20
   then raise exception 'ROUND_NOT_FOUND' using errcode='22023'; end if;
 select jsonb_build_object('items',jsonb_agg(jsonb_build_object('number',q.question_number,
   'answer',q.original_answer,'submitted',x.value,'matches',btrim(x.value)=btrim(q.original_answer)) order by q.question_number),
   'matched',count(*) filter(where btrim(x.value)=btrim(q.original_answer)), 'total',count(*))
 into out_result from private.practice_round_questions q
 join jsonb_each_text(p_answers) x on x.key=q.question_number::text
 where q.exam_year=p_year and q.round_number=p_round;
 insert into private.practice_round_attempts(user_id,attempt_id,exam_year,round_number,mode,submitted_answers,result)
 values(uid,p_attempt_id,p_year,p_round,p_mode,p_answers,out_result)
 on conflict(user_id,attempt_id) do nothing;
 select * into saved from private.practice_round_attempts a where a.user_id=uid and a.attempt_id=p_attempt_id;
 if saved.exam_year<>p_year or saved.round_number<>p_round or saved.mode<>p_mode or saved.submitted_answers<>p_answers then
   raise exception 'ATTEMPT_ID_CONFLICT' using errcode='22023'; end if;
 return saved.result;
end $$;

create function public.portal_practice_round_list() returns jsonb language sql stable set search_path='' as $$ select private.practice_round_list() $$;
create function public.portal_practice_round_questions(p_year integer,p_round integer) returns jsonb language sql stable set search_path='' as $$ select private.practice_round_questions(p_year,p_round) $$;
create function public.portal_practice_round_submit(p_year integer,p_round integer,p_mode text,p_attempt_id uuid,p_answers jsonb) returns jsonb language sql set search_path='' as $$ select private.practice_round_submit(p_year,p_round,p_mode,p_attempt_id,p_answers) $$;
revoke all on function private.practice_round_access(),private.practice_round_list(),private.practice_round_questions(integer,integer),private.practice_round_submit(integer,integer,text,uuid,jsonb),public.portal_practice_round_list(),public.portal_practice_round_questions(integer,integer),public.portal_practice_round_submit(integer,integer,text,uuid,jsonb) from public, anon, authenticated;
grant execute on function private.practice_round_list(),private.practice_round_questions(integer,integer),private.practice_round_submit(integer,integer,text,uuid,jsonb),public.portal_practice_round_list(),public.portal_practice_round_questions(integer,integer),public.portal_practice_round_submit(integer,integer,text,uuid,jsonb) to authenticated;
commit;
