# Desktop readability audit (2026-11-30)

Baseline: main `fea580ecab500e30b543794bdbea9a4b3cafe810`.
Scope: all 50 tracked root/admin/alumni/Notion HTML routes (26 + 10 + 13 + 1).
This is a **source-level review** and implementation record. The actual browser
evidence is a separate, mandatory release gate; not yet verified at authoring time.

| Route family | Source review / action |
| --- | --- |
| mypage | Full-width profile, contact and transfer wastes space; email paired with tall academic panel. Compact profile grid; independent contact/qualification and transfer/mail rows; academic options beside reason; aligned password and event actions. |
| study, my-learning | Dashboard body capped at 1120px while shell is 1280px; use common width on desktop only. |
| recruit | List width narrower than shell, dense metadata/controls; align desktop width and increase metadata readability; allow button/title wrapping. |
| weekly-report | 11–13px detail labels and dense report rows; increase desktop detail text and wrap subject labels. |
| index, services, k-bigdata-hub, schedule, jobs, resume, project-guide | Existing shell/container, dashboard layouts and content-specific grids; no speculative CSS changes. |
| coding, practical, engineer-written, industrial-written, interview, ncp, docs, certifications, ready, room, help | Existing dedicated layouts and responsive rules; preserve shared navigation, question/answer split, reserved widgets and intentional form limits. |
| my-certifications, study-absence | Account/form-focused pages; preserve purposeful input width and mobile structure. |
| teacher-learning, alumni/admin | Redirect routes to admin learning and alumni; validate target rendering. |
| admin/index, accounts, alumni, certifications, events, help, learning, mock-exam, ready, rooms | Existing shared admin shell, KPI/chart layouts, scrollable tables and responsive action controls; unchanged pending actual rendering. |
| alumni/contact, alumni/detail | Actual PC screenshots showed an unnecessarily wide message form and an unused half-row after the recipient field; group first two inputs and limit width to 960px. Single-card alumni profile detail now occupies available width with compact label columns. |
| alumni/index, alumni, events, job-detail, job-submit, jobs, news-detail, news-submit, news, event-unsubscribe | Existing alumni responsive cards, directory/detail/short forms and unsubscribe state; no layout changes. |
| notion/callback | Single-purpose OAuth callback/error shell; intentionally narrow. |

## UI evidence and release gate

| Item | Status / required evidence |
| --- | --- |
| Existing mobile (360/390/768px) | NOT TESTED in local browser; comparison script captures before/after screenshots and asserts visible headings, controls, bounding boxes, font sizes and line heights for all 7 changed routes. |
| Desktop (1280/1440px) | NOT TESTED in local browser; capture all 50 routes and check document overflow, runtime error regression; verify My Page aligned pairs and reason-column position. |
| Account variants | NOT TESTED in local browser; fixtures include student, registered graduate and admin; hidden panels and notices must remain correct. |
| 1024px breakpoint | NOT TESTED in local browser; include My Page at the breakpoint. |
| Actual visual review | BLOCKED locally: live portal requires approved login, isolated local Chromium binary unavailable. GitHub Actions job produces before/after screenshots and JSON evidence; review these before production release. |
| Static checks | PASS: my-page, portal-auth, university-transfer, generated shared shell, JS syntax and diff whitespace. |
| Data / security | No production backend/auth/permission/API changes, no live test submissions; fixture-only requests and screenshots. |

All layout CSS additions are limited to `min-width:1024px`; the new grouping
wrappers use `display:contents` below that threshold to preserve original grid
items and DOM order. Do not merge until the actual rendering evidence is reviewed.

First Chromium run: all 100 desktop route/width comparisons passed. The 17 mobile screenshot pairs from the first five changed routes were also pixel-identical, including graduate and admin My Page at 390px. The geometry gate initially failed on the newly added class name of the event card, not its position or size; the key now excludes that desktop-only hook. Additional alumni improvements and normal Ready data fixtures require a fresh run.
