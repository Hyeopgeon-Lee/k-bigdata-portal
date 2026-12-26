begin;
alter table private.practice_round_questions add column learning_hint text check (learning_hint is null or char_length(learning_hint) between 1 and 2000);
create or replace function private.practice_round_questions(p_year integer,p_round integer)
returns jsonb language plpgsql stable security definer set search_path=''
as $$
begin
 if private.practice_round_access() is not true then raise exception 'ROUND_FORBIDDEN' using errcode='42501'; end if;
 if (select count(*) from private.practice_round_questions q where q.exam_year=p_year and q.round_number=p_round)<>20
   then raise exception 'ROUND_NOT_FOUND' using errcode='22023'; end if;
 return (select jsonb_agg(jsonb_build_object('number',question_number,'parts',payload,'hint',learning_hint) order by question_number)
   from private.practice_round_questions where exam_year=p_year and round_number=p_round);
end $$;
create function private.practice_round_progress()
returns jsonb language plpgsql stable security definer set search_path=''
as $$
begin
 if private.practice_round_access() is not true then raise exception 'ROUND_FORBIDDEN' using errcode='42501'; end if;
 return coalesce((select jsonb_agg(to_jsonb(s)) from (
   select a.exam_year,a.round_number,(r->>'number')::integer as number,
     count(*)::integer as attempts,
     count(*) filter(where r->>'matches'='false')::integer as wrong,
     (array_agg(r->>'matches' order by a.submitted_at desc,a.attempt_id desc))[1]='true' as latest_match,
     max(a.submitted_at) as latest_at
   from private.practice_round_attempts a cross join lateral jsonb_array_elements(a.result->'items') r
   where a.user_id=auth.uid()
   group by a.exam_year,a.round_number,(r->>'number')::integer
 ) s),'[]'::jsonb);
end $$;
create function public.portal_practice_round_progress() returns jsonb language sql stable set search_path='' as $$ select private.practice_round_progress() $$;
revoke all on function private.practice_round_progress(),public.portal_practice_round_progress() from public,anon,authenticated;
grant execute on function private.practice_round_progress(),public.portal_practice_round_progress() to authenticated;
commit;
