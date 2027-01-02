-- Manual, separately authorized rollback only. Never run as a forward migration.
begin;
lock table public.learning_attempts,public.learning_progress in share row exclusive mode;
alter table public.learning_attempts drop constraint learning_attempts_retired_practical_check;
alter table public.learning_progress drop constraint learning_progress_retired_practical_check;
alter table public.learning_attempts disable trigger learning_attempt_validate;
alter table public.learning_attempts disable trigger learning_attempt_progress;
insert into public.learning_attempts select * from private.retired_practical_attempts_20270102 where bank='practical';
insert into public.learning_progress select * from private.retired_practical_progress_20270102 where bank='practical';
alter table public.learning_attempts enable trigger learning_attempt_validate;
alter table public.learning_attempts enable trigger learning_attempt_progress;
do $$
begin
 if exists((select * from public.learning_attempts where bank='practical') except (select * from private.retired_practical_attempts_20270102))
 or exists((select * from private.retired_practical_attempts_20270102) except (select * from public.learning_attempts where bank='practical'))
 or exists((select * from public.learning_progress where bank='practical') except (select * from private.retired_practical_progress_20270102))
 or exists((select * from private.retired_practical_progress_20270102) except (select * from public.learning_progress where bank='practical')) then
 raise exception 'LEGACY_PRACTICAL_RESTORE_INVARIANT';
 end if;
end $$;
commit;
