begin;
alter table private.practice_round_questions
  add column reviewed_answer text check (reviewed_answer is null or char_length(reviewed_answer) between 1 and 10000),
  add column grading_mode text not null default 'literal' check (grading_mode in ('literal','concept','form','sql')),
  add column answer_variants jsonb not null default '[]'::jsonb check (jsonb_typeof(answer_variants)='array' and jsonb_array_length(answer_variants)<=300),
  add column review_basis text,
  add column review_note text;

-- Each normalization is deliberately limited to its explicitly selected answer class.
-- Do not execute or interpret a submitted SQL or program string.
create function private.practice_round_answer_key(p_value text,p_mode text)
returns text language sql immutable strict set search_path=''
as $$
select case p_mode
 when 'concept' then
  trim(both ',' from regexp_replace(
    regexp_replace(
      regexp_replace(
        translate(lower(normalize(p_value,NFC)),
          '㉠㉡㉢㉣㉤㉥㉦㉧㉨㉩㉪㉫㉬㉭ⓐⓑⓒⓓ',
          'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎabcd'),
        E'\\r?\\n|→|->|/|;|，',',','g'),
      '[[:space:]]+','','g'),
    ',+',',','g'))
 when 'sql' then
  regexp_replace(regexp_replace(regexp_replace(lower(btrim(p_value)), '[[:space:]]+', ' ', 'g'),
   '[[:space:]]*([<>=,();])[[:space:]]*', '\1','g'), ';$','')
 when 'form' then regexp_replace(normalize(p_value,NFC),'[[:space:]]+','','g')
 else regexp_replace(p_value,'^[[:space:]]+|[[:space:]]+$','','g')
end
$$;
create function private.practice_round_answer_matches(p_value text,p_source text,p_reviewed text,p_variants jsonb,p_mode text)
returns boolean language sql immutable set search_path=''
as $$
 select coalesce(nullif(private.practice_round_answer_key(p_value,p_mode),'') is not null and (
   private.practice_round_answer_key(p_value,p_mode)=private.practice_round_answer_key(p_source,p_mode)
   or private.practice_round_answer_key(p_value,p_mode)=private.practice_round_answer_key(p_reviewed,p_mode)
   or exists(select 1 from jsonb_array_elements_text(p_variants) a(answer)
       where private.practice_round_answer_key(p_value,p_mode)=private.practice_round_answer_key(a.answer,p_mode))
 ),false)
$$;
revoke all on function private.practice_round_answer_key(text,text),private.practice_round_answer_matches(text,text,text,jsonb,text) from public,anon,authenticated;

create or replace function private.practice_round_submit(p_year integer,p_round integer,p_mode text,p_attempt_id uuid,p_answers jsonb)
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
 -- An already-submitted attempt is returned unchanged, even if review rules later change.
 select * into saved from private.practice_round_attempts a where a.user_id=uid and a.attempt_id=p_attempt_id;
 if found then
   if saved.exam_year<>p_year or saved.round_number<>p_round or saved.mode<>p_mode or saved.submitted_answers<>p_answers
     then raise exception 'ATTEMPT_ID_CONFLICT' using errcode='22023'; end if;
   return saved.result;
 end if;
 select jsonb_build_object('items',jsonb_agg(jsonb_build_object('number',q.question_number,
   'answer',coalesce(q.reviewed_answer,q.original_answer)
     ||case when q.reviewed_answer is not null and q.reviewed_answer<>q.original_answer then E'\n\n원문 정답표: '||q.original_answer else '' end
     ||case when nullif(q.review_note,'') is not null then E'\n\n검토: '||q.review_note else '' end,
   'original_answer',q.original_answer,'reviewed_answer',coalesce(q.reviewed_answer,q.original_answer),
   'submitted',x.value,'matches',grade.matches) order by q.question_number),
   'matched',count(*) filter(where grade.matches), 'total',count(*))
 into out_result from private.practice_round_questions q
 join jsonb_each_text(p_answers) x on x.key=q.question_number::text
 cross join lateral (select private.practice_round_answer_matches(x.value,q.original_answer,q.reviewed_answer,q.answer_variants,q.grading_mode) as matches) grade
 where q.exam_year=p_year and q.round_number=p_round;
 insert into private.practice_round_attempts(user_id,attempt_id,exam_year,round_number,mode,submitted_answers,result)
 values(uid,p_attempt_id,p_year,p_round,p_mode,p_answers,out_result)
 on conflict(user_id,attempt_id) do nothing;
 select * into saved from private.practice_round_attempts a where a.user_id=uid and a.attempt_id=p_attempt_id;
 if saved.exam_year<>p_year or saved.round_number<>p_round or saved.mode<>p_mode or saved.submitted_answers<>p_answers then
   raise exception 'ATTEMPT_ID_CONFLICT' using errcode='22023'; end if;
 return saved.result;
end $$;
commit;
