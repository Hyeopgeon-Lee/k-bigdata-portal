# Portal maintenance, 2026-11-29

- Revoke authenticated execution on obsolete registration RPCs v1–v3; leave v4 validation unchanged and retain legacy definitions for an explicit rollback. Stale cached clients must reload newest portal code rather than call legacy methods.
- Keep canonical written-attempt index; remove only an identical valid unconstrained duplicate. Rollback may recreate the non-unique index, though not recommended.
- Move old scanned-source manifest table into private schema using SET SCHEMA; data, relation identity, constraints and indexes remain intact. Rollback: ALTER TABLE private.written_exam_scanned_sources SET SCHEMA public. No source metadata or student records removed.
- Keep the 14 other unused-index candidates pending representative academic cycles; an idx_scan count of zero is not proof an index is unnecessary. FK indexes are evaluated by query plan/row count and cascading delete costs instead of automatically adding 17.
- Source/fixture files are not runtime content. GitHub Pages branch/root configuration excludes development files and raw generator inputs while retaining indexed data and production modules.
- Coalesce same draft values and recent-service writes; prevent pending writes crossing account boundaries. Keep access rechecks and server authorization intact.
- Full 50-real-user test requires the separate staging instance and credentials; never use production students or send real mail.
