# Portal cleanup — 2026-12-01 (KST)
Baseline a979e31. Scope: remove low-use personal task and configurable goal UI, shared code cleanup and cache consistency. No student learning attempts are removed.

- Home: three grade recommendations remain; only two unique submitted practical problems count as progress. Initial task reads 3 → 1. Old manual checks and personal tasks are retained in DB; no new UI writes.
- Coding/practical dashboard: configurable goal card and goal query/write removed; four automatic-judge solve-type cards retain the same labels and counts through a shared function.
- Keep favorites/recent, events, additional help messages, interview records, weekly reports, exam reminders, authentication, mail safeguards, and all five coding banks.
- Teacher legacy route: simple redirect preserving query/hash; guard and actual management code stay at admin/learning.html. Existing email links remain valid.
- All shared assets with differing version references are aligned via scripts/asset-versions.json; version updates can be verified with node scripts/asset-versioning.mjs and normalized with --fix. Parent modules are bumped when child imports change. Build-only SQL source and navigation model stay in Git but not Pages.
- Browser QA setup shared in a pinned composite action; existing engine matrices, extra dependencies and test coverage are preserved.
- DB review: 13 unused-index advisories, 17 unindexed FK advisories, no exact duplicate index definitions (catalog query 2026-12-01). Indexes are kept: no workload/EXPLAIN evidence for dropping or adding them. Legacy autosave drafts are logically archived, not deleted (migration preserves ownership, RLS, FK and original text). Ubuntu drafts stay active. Existing personal tables kept for retention/rollback; no new automatic draft storage. READY checks were enabled, weekly mail disabled at review; setting not changed because a separate operating-policy decision is required.
- No production load test or live email sends. Run the preflight before release; compare PC/mobile screenshots and record results. If browser verification is blocked, do not publish to main.
- Rollback via Git revert. Archived data can be unmarked; source code changes have no schema dependency.

## Verified implementation and database

- 176 Node tests passed; rebuilt indexes: coding 450, practical 386, SQL stages 100/300; portal shell: 25 pages. All 45 YAML files parsed.
- Production migration 20261130215121 applied. All 415 original drafts retained; 408 legacy browser-judge drafts marked archived; all 7 Ubuntu drafts active. A before/after digest of the original fields was equal. No DELETE, no index changes.
- Browser [preflight run 46520904409](https://github.com/Hyeopgeon-Lee/k-bigdata-portal/actions/runs/46520904409) passed. Reviewed 30 actual Chromium before/after screenshots (home engagement, coding dashboard, practical dashboard; 360, 390, 768, 1280, 1440 px). No horizontal overflow or uncaught page errors; heading and button computed styles unchanged. Home manual controls removed, recommendation links kept; both dashboards preserved learning counts and cards with the retired goal card omitted. Browser checks used local fixtures rather than student accounts.
- The mail URLs in repository source now prefer the canonical admin learning path; existing deployed mail links still resolve through the compatibility redirect, without a live mail send.
