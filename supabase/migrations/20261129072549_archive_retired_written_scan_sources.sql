-- The retired image-based exam source is provenance-only; preserve every row
-- and its indexes/constraints by moving the existing relation, not copying or deleting it.
-- Rollback: ALTER TABLE private.written_exam_scanned_sources SET SCHEMA public;
do $$
declare before_count bigint; after_count bigint;
begin
  if to_regclass('public.written_exam_scanned_sources') is not null then
    if to_regclass('private.written_exam_scanned_sources') is not null then
      raise exception 'Archive relation already exists';
    end if;
    if exists (select 1 from pg_constraint where contype='f' and
      (conrelid=to_regclass('public.written_exam_scanned_sources') or confrelid=to_regclass('public.written_exam_scanned_sources'))) then
      raise exception 'Source relation has foreign key dependencies';
    end if;
    lock table public.written_exam_scanned_sources in access exclusive mode;
    select count(*) into before_count from public.written_exam_scanned_sources;
    alter table public.written_exam_scanned_sources set schema private;
    select count(*) into after_count from private.written_exam_scanned_sources;
    if before_count is distinct from after_count then raise exception 'Archive count mismatch'; end if;
  end if;
end $$;
