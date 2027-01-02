begin;
-- Exact retired bank only. Own archived backup is never exposed through API.
lock table public.learning_attempts,public.learning_progress in share row exclusive mode;
create table private.retired_practical_attempts_20270102 as
 select * from public.learning_attempts where bank='practical';
create table private.retired_practical_progress_20270102 as
 select * from public.learning_progress where bank='practical';
alter table private.retired_practical_attempts_20270102 enable row level security;
alter table private.retired_practical_progress_20270102 enable row level security;
revoke all on private.retired_practical_attempts_20270102,private.retired_practical_progress_20270102 from public,anon,authenticated,service_role;
do $$
declare a bigint; p bigint; other_a bigint; other_p bigint; deleted_a bigint; deleted_p bigint;
begin
 select count(*) into a from private.retired_practical_attempts_20270102;
 select count(*) into p from private.retired_practical_progress_20270102;
 select count(*) into other_a from public.learning_attempts where bank<>'practical';
 select count(*) into other_p from public.learning_progress where bank<>'practical';
 delete from public.learning_attempts where bank='practical'; get diagnostics deleted_a=row_count;
 delete from public.learning_progress where bank='practical'; get diagnostics deleted_p=row_count;
 if deleted_a<>a or deleted_p<>p or exists(select 1 from public.learning_attempts where bank='practical')
  or exists(select 1 from public.learning_progress where bank='practical')
  or other_a<>(select count(*) from public.learning_attempts where bank<>'practical')
  or other_p<>(select count(*) from public.learning_progress where bank<>'practical') then
  raise exception 'LEGACY_PRACTICAL_RETIREMENT_INVARIANT';
 end if;
end $$;
-- Prevent old cached clients or privileged batch tasks from repopulating it.
alter table public.learning_attempts add constraint learning_attempts_retired_practical_check check (bank<>'practical') not valid;
alter table public.learning_attempts validate constraint learning_attempts_retired_practical_check;
alter table public.learning_progress add constraint learning_progress_retired_practical_check check (bank<>'practical') not valid;
alter table public.learning_progress validate constraint learning_progress_retired_practical_check;
commit;
