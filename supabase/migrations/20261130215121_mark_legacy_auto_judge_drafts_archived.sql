-- Reversible logical archive: keep original draft text, primary keys, RLS,
-- and auth.users ON DELETE CASCADE intact. No student data is deleted.
alter table public.learning_drafts add column if not exists archived_at timestamptz;
update public.learning_drafts
set archived_at = now()
where bank='coding'
  and split_part(question_id,'-',1) in ('JAVA','C','PY','SQL')
  and archived_at is null;
comment on column public.learning_drafts.archived_at is
  'Former browser-judge draft retained for historical recovery; Ubuntu drafts remain active.';
-- Rollback: set archived_at = null for affected records; no data movement necessary.
