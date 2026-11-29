-- Keep legacy functions for rollback, but close the obsolete public RPC entry points.
revoke execute on function public.register_portal_member(text,text) from public, anon, authenticated;
revoke execute on function public.register_portal_member_v2(text,text,text,integer) from public, anon, authenticated;
revoke execute on function public.register_portal_member_v3(text,text,text,integer,smallint) from public, anon, authenticated;
-- The current v4 RPC retains its existing permissions and business rules.
do $$
declare old_def text; keep_def text;
begin
  if to_regclass('public.written_attempts_user_exam_time_idx') is not null then
    select replace(pg_get_indexdef('public.written_attempts_user_exam_time_idx'::regclass),'written_attempts_user_exam_time_idx','canonical_idx') into old_def;
    select replace(pg_get_indexdef(to_regclass('public.written_learning_attempts_user_date_idx')),'written_learning_attempts_user_date_idx','canonical_idx') into keep_def;
    if keep_def is null or old_def is distinct from keep_def
       or not exists (select 1 from pg_index where indexrelid=to_regclass('public.written_learning_attempts_user_date_idx') and indisvalid)
       or exists (select 1 from pg_constraint where conindid=to_regclass('public.written_attempts_user_exam_time_idx')) then
      raise exception 'Index dependency or definition differs; refusing duplicate removal';
    end if;
    drop index public.written_attempts_user_exam_time_idx;
  end if;
end $$;
