-- Derive a bounded question type automatically on insert or payload update.
-- The existing authenticated round RPC returns only the category, never source metadata or answers.
CREATE FUNCTION private.practice_round_question_kind(p_payload jsonb)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO '' AS $$
  select coalesce(
    (select upper(btrim(l.value))
       from jsonb_array_elements(p_payload) with ordinality p(value,ord)
       cross join lateral jsonb_array_elements_text(
         case when p.value->>'type'='text' then coalesce(p.value->'lines','[]'::jsonb) else '[]'::jsonb end
       ) with ordinality l(value,ord)
      where upper(btrim(l.value)) in ('C','JAVA','PYTHON','SQL')
      order by p.ord,l.ord limit 1),
    case when exists (select 1 from jsonb_array_elements(p_payload) p where p->>'type'='code')
         then 'OTHER_CODE' else 'THEORY' end
  )
$$;
REVOKE ALL ON FUNCTION private.practice_round_question_kind(jsonb) FROM public, anon, authenticated;
ALTER TABLE private.practice_round_questions
  ADD COLUMN question_kind text GENERATED ALWAYS AS (private.practice_round_question_kind(payload)) STORED;
CREATE OR REPLACE FUNCTION private.practice_round_questions(p_year integer, p_round integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if private.practice_round_access() is not true then raise exception 'ROUND_FORBIDDEN' using errcode='42501'; end if;
 if (select count(*) from private.practice_round_questions q where q.exam_year=p_year and q.round_number=p_round)<>20
   then raise exception 'ROUND_NOT_FOUND' using errcode='22023'; end if;
 return (select jsonb_agg(jsonb_build_object('number',question_number,'parts',payload,'hint',learning_hint,
   'question_kind',question_kind,
   'answer_format', case when source_metadata->>'answer_format' ~ '^(single|output|sql|code|formula|ddl-groups|test-groups-2|test-groups-2-full|test-groups-3|functional-groups-3|pairs-4|line-code|(comma|numbered|lines|space|order)-([2-9]|10))$' then source_metadata->>'answer_format' else 'single' end)
   order by question_number)
   from private.practice_round_questions where exam_year=p_year and round_number=p_round);
end $function$;
