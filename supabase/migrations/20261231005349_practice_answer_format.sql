-- Return only a bounded input-format identifier. Keep answers and source metadata private.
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
   'answer_format', case when source_metadata->>'answer_format' ~ '^(single|output|sql|code|formula|ddl-groups|test-groups-2|test-groups-2-full|test-groups-3|functional-groups-3|pairs-4|line-code|(comma|numbered|lines|space|order)-([2-9]|10))$' then source_metadata->>'answer_format' else 'single' end)
   order by question_number)
   from private.practice_round_questions where exam_year=p_year and round_number=p_round);
end $function$;
