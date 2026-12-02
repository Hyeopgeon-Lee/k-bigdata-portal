-- Keep major quizzes separate from certification/mock exams and coding events.
create table private.major_quiz_questions (
 subject text not null check(subject ~ '^[a-z][a-z0-9_-]{0,39}$'),
 question_id text not null check(question_id ~ '^[A-Za-z0-9_-]{1,90}$'),
 correct_index smallint not null check(correct_index between 0 and 3),
 primary key(subject,question_id)
);
revoke all on private.major_quiz_questions from public,anon,authenticated;
insert into private.major_quiz_questions(subject,question_id,correct_index) values
('spring','SPRING-001',1),
('spring','SPRING-002',0),
('spring','SPRING-003',2),
('spring','SPRING-004',2),
('spring','SPRING-005',3),
('spring','SPRING-006',2),
('spring','SPRING-007',3),
('spring','SPRING-008',0),
('spring','SPRING-009',2),
('spring','SPRING-010',1),
('spring','SPRING-011',1),
('spring','SPRING-012',1),
('spring','SPRING-013',0),
('spring','SPRING-014',2),
('spring','SPRING-015',2),
('spring','SPRING-016',2),
('spring','SPRING-017',3),
('spring','SPRING-018',1),
('spring','SPRING-019',3),
('spring','SPRING-020',3),
('spring','SPRING-021',1),
('spring','SPRING-022',0),
('spring','SPRING-023',0),
('spring','SPRING-024',1),
('spring','SPRING-025',3),
('spring','SPRING-026',0),
('spring','SPRING-027',0),
('spring','SPRING-028',3),
('spring','SPRING-029',0),
('spring','SPRING-030',1),
('spring','SPRING-031',3),
('spring','SPRING-032',2),
('spring','SPRING-034',0),
('spring','SPRING-035',1),
('spring','SPRING-036',2),
('spring','SPRING-037',1),
('spring','SPRING-038',3),
('spring','SPRING-039',2),
('spring','SPRING-040',0),
('spring','SPRING-041',1),
('spring','SPRING-042',2);
create table public.major_quiz_attempts (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(user_id) on delete cascade,
 subject text not null,
 question_id text not null,
 selected_index smallint not null check(selected_index between 0 and 3),
 correct boolean not null,
 elapsed_seconds integer not null check(elapsed_seconds between 0 and 86400),
 attempted_at timestamptz not null default now(),
 client_attempt_id uuid not null,
 foreign key(subject,question_id) references private.major_quiz_questions(subject,question_id),
 unique(user_id,client_attempt_id)
);
create index major_quiz_attempts_user_subject on public.major_quiz_attempts(user_id,subject,question_id,attempted_at desc,id desc);
create index major_quiz_attempts_subject_date on public.major_quiz_attempts(subject,attempted_at,user_id);
alter table public.major_quiz_attempts enable row level security;
revoke all on public.major_quiz_attempts from public,anon,authenticated;
grant select on public.major_quiz_attempts to authenticated;
create policy major_quiz_read on public.major_quiz_attempts for select to authenticated using (
 (select public.portal_super_admin_allowed()) or (user_id=(select auth.uid()) and (select private.portal_read_allowed()))
);

create function private.major_quiz_submit(p_subject text,p_question_id text,p_selected integer,p_elapsed integer,p_attempt_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); answer smallint; saved public.major_quiz_attempts%rowtype;
begin
 if uid is null or private.portal_write_allowed() is not true or not exists(
   select 1 from public.profiles p where p.user_id=uid and p.signup_type='student'
   and p.approval_status='approved' and p.academic_year in (1,2) and p.enrollment_status='enrolled'
 ) then raise exception 'MAJOR_QUIZ_FORBIDDEN' using errcode='42501'; end if;
 if p_selected is null or p_selected not between 0 and 3 or p_elapsed is null or p_elapsed not between 0 and 86400 or p_attempt_id is null
 then raise exception 'INVALID_ATTEMPT' using errcode='22023'; end if;
 select q.correct_index into answer from private.major_quiz_questions q where q.subject=p_subject and q.question_id=p_question_id;
 if not found then raise exception 'QUESTION_NOT_FOUND' using errcode='22023'; end if;
 insert into public.major_quiz_attempts(user_id,subject,question_id,selected_index,correct,elapsed_seconds,client_attempt_id)
 values(uid,p_subject,p_question_id,p_selected,p_selected=answer,p_elapsed,p_attempt_id)
 on conflict(user_id,client_attempt_id) do nothing;
 select * into saved from public.major_quiz_attempts where user_id=uid and client_attempt_id=p_attempt_id;
 if saved.subject is distinct from p_subject or saved.question_id is distinct from p_question_id or saved.selected_index is distinct from p_selected
 then raise exception 'ATTEMPT_ID_CONFLICT' using errcode='22023'; end if;
 return jsonb_build_object('id',saved.id,'question_id',saved.question_id,'selected_index',saved.selected_index,'correct',saved.correct,'correct_index',answer,'attempted_at',saved.attempted_at);
end $$;
create function public.portal_major_quiz_submit(p_subject text,p_question_id text,p_selected integer,p_elapsed integer,p_attempt_id uuid)
returns jsonb language sql security invoker set search_path='' as $$
 select private.major_quiz_submit(p_subject,p_question_id,p_selected,p_elapsed,p_attempt_id)
$$;
revoke all on function private.major_quiz_submit(text,text,integer,integer,uuid),public.portal_major_quiz_submit(text,text,integer,integer,uuid) from public,anon;
grant execute on function private.major_quiz_submit(text,text,integer,integer,uuid),public.portal_major_quiz_submit(text,text,integer,integer,uuid) to authenticated;

-- Latest confirmed answer per question for the signed-in student.
create function public.portal_major_quiz_progress(p_subject text)
returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (
  select distinct on(question_id) question_id,selected_index,correct,attempted_at
  from public.major_quiz_attempts where user_id=(select auth.uid()) and subject=p_subject
  order by question_id,attempted_at desc,id desc
 ) r
$$;
revoke all on function public.portal_major_quiz_progress(text) from public,anon;
grant execute on function public.portal_major_quiz_progress(text) to authenticated;

-- Aggregate on the server, including enrolled students who have no attempts.
create function private.major_quiz_summary(p_subject text,p_start timestamptz,p_end timestamptz,p_grade integer)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare output jsonb;
begin
 if public.portal_super_admin_allowed() is not true then raise exception 'ADMIN_NOT_AUTHORIZED' using errcode='42501'; end if;
 if p_end is null or (p_start is not null and p_start>=p_end) or (p_grade is not null and p_grade not in (1,2))
  or not exists(select 1 from private.major_quiz_questions where subject=p_subject)
 then raise exception 'INVALID_FILTER' using errcode='22023'; end if;
 with students as (
  select user_id,full_name,academic_year from public.profiles where signup_type='student' and approval_status='approved'
   and enrollment_status='enrolled' and academic_year in (1,2) and (p_grade is null or academic_year=p_grade)
 ), attempts as (
  select a.* from public.major_quiz_attempts a join students s using(user_id)
  where a.subject=p_subject and a.attempted_at<p_end
 ), period as (
  select * from attempts where p_start is null or attempted_at>=p_start
 ), latest as (
  select distinct on(user_id,question_id) * from attempts order by user_id,question_id,attempted_at desc,id desc
 ), period_latest as (
  select distinct on(user_id,question_id) * from period order by user_id,question_id,attempted_at desc,id desc
 ), student_stats as (
  select s.user_id,s.full_name,s.academic_year,
   (select count(*) from period p where p.user_id=s.user_id) attempts,
   (select count(*) from period p where p.user_id=s.user_id and p.correct) correct,
   (select coalesce(sum(p.elapsed_seconds),0) from period p where p.user_id=s.user_id) seconds,
   (select count(*) from latest l where l.user_id=s.user_id) solved,
   (select count(*) from latest l where l.user_id=s.user_id and not l.correct) wrong,
   (select max(p.attempted_at) from period p where p.user_id=s.user_id) last_at
  from students s
 ), question_stats as (
  select q.question_id,count(p.id) attempts,count(p.id) filter(where p.correct) correct,
   (select count(*) from period_latest l where l.question_id=q.question_id and not l.correct) wrong_students,
   count(distinct p.user_id) participants
  from private.major_quiz_questions q left join period p on p.question_id=q.question_id
  where q.subject=p_subject group by q.question_id
 ), daily as (
  select ((attempted_at at time zone 'Asia/Seoul')::date)::text as "day",count(*) attempts
  from period group by 1
 )
 select jsonb_build_object(
  'questionCount',(select count(*) from private.major_quiz_questions where subject=p_subject),
  'cohortSize',(select count(*) from students),
  'participants',(select count(distinct user_id) from period),
  'attempts',(select count(*) from period),
  'correct',(select count(*) from period where correct),
  'seconds',(select coalesce(sum(elapsed_seconds),0) from period),
  'students',coalesce((select jsonb_agg(to_jsonb(s) order by academic_year,full_name,user_id) from student_stats s),'[]'::jsonb),
  'questions',coalesce((select jsonb_agg(to_jsonb(q) order by question_id) from question_stats q),'[]'::jsonb),
  'daily',coalesce((select jsonb_agg(to_jsonb(d) order by day) from daily d),'[]'::jsonb)
 ) into output;
 return output;
end $$;
create function public.portal_major_quiz_summary(p_subject text,p_start timestamptz,p_end timestamptz,p_grade integer default null)
returns jsonb language sql stable security invoker set search_path='' as $$
 select private.major_quiz_summary(p_subject,p_start,p_end,p_grade)
$$;
revoke all on function private.major_quiz_summary(text,timestamptz,timestamptz,integer),public.portal_major_quiz_summary(text,timestamptz,timestamptz,integer) from public,anon;
grant execute on function private.major_quiz_summary(text,timestamptz,timestamptz,integer),public.portal_major_quiz_summary(text,timestamptz,timestamptz,integer) to authenticated;
