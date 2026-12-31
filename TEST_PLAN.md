# truhyre Test Plan

- External verification for the current readiness-summary checkpoint: GitHub CI run `52868284269` and hosted-smoke run `52868284250` both passed.

- Latest hosted continuity recheck passed with the documented capacity exception: internal/Careers 200, Oracle health 200, 27 roles, protected search 401, retired legacy routes 410 and both CORS preflights 200.

- Latest Careers security-header smoke: live `/` and `/roles` both returned HTTP 200 with CSP, HSTS, `X-Frame-Options: DENY` and `X-Content-Type-Options: nosniff`. This is a read-only verification; no production files were changed.

- Latest release-gate evidence: `npm run check:release` passed all 19 checks in 162.0 seconds. Frontend regression passed 287 tests across 35 files; backend regression passed 359 tests. Lint, production build, API typing, tracked-secret scan, dependency audit, bundle budget and backup/restore/OCI safety checks passed. The only non-blocking output is intentional ErrorBoundary failure-path logging and the existing `pytest-asyncio` deprecation warning.
- Hosted CI evidence: GitHub `truhyre-ci` run `52866198809` and `truhyre-hosted-smoke` run `52866198760` completed successfully for the same source checkpoint.
- Latest guard refinement evidence: the full release gate passed 19/19 in 162.5 seconds with 289 frontend tests and 359 backend tests; the ambiguous Vercel-environment regression is included.
- Current Team Chat QA contract: the closed control is a fixed bubble with an unread badge; incoming messages remain visible as in-app alerts until opened or dismissed; opening uses a fixed, responsive popup above the bubble and does not change route margins or participate in the page grid. Focused TeamChat/AppShell tests pass 31/31.

- Hosted public-only smoke: `infra/verify-live-ui.ps1 -PublicOnly -Browser Chrome` passed against the live custom domains with public login/Careers accessibility, reduced-motion and responsive checks; Careers loaded and the result reported zero unexpected console/page errors. The authenticated matrix remains separate and still requires environment-only QA passwords.
- Current source UX improvement: shared workflow badges now use the truhyre semantic palette—sky for active/in-progress states, amber for pending/hold, teal for completed/selected, violet for screening/interview scheduling and rose for rejected/cancelled. Focused Badge QA passes 9/9; full frontend regression passes 284 tests across 35 files and the production build passes. Commit `b5d15bd` is pushed and its content hash is live through connected deployment `3d8d929`.
- Public-only browser matrix: Chrome, Firefox, WebKit and Microsoft Edge passed the live login/Careers/accessibility/responsive smoke with zero unexpected page errors. Firefox required the verifier's bounded retry after Hostinger's Cloudflare browser-check 403; only Careers-origin challenge responses are tolerated, and persistent failure remains fatal. Direct Careers HTTP/API continuity remains healthy.
- Current release-gate evidence: `npm run check:release` passed all 19 checks after a clean `npm ci`. Frontend regression passed 286 tests across 35 files; backend regression passed 359 tests. `npm audit --audit-level=high` reports zero vulnerabilities. Lint, production build, API typing, bundle/security checks, dependency audit and backup/restore/OCI safety checks all passed. Intentional ErrorBoundary failure-path logging and the existing `pytest-asyncio` deprecation warning remain non-blocking.
- Current live-bundle evidence: `infra/verify-live-bundle.ps1 -BaseUrl https://truhyre.theclosinggap.net` passed. The hosted shell is commit-bound to `3d8d929`; Vercel's hashed asset differs by build environment, but its content hash matches the locally verified runtime from `b5d15bd`. The live runtime includes semantic workflow badges, the floating Team Chat bubble, unread badge and persistent incoming-message alerts.

- Latest Team Chat popup correction: focused AppShell/TeamChat QA passes 29/29, including the invariant that the closed bubble is fixed while the opened panel reserves a desktop side column and never overlaps route content; narrow screens stack the panel below the route.
- Hosted UI verifier contract is synchronized with the no-cover release: syntax passes and the geometry assertions require a fixed bubble, an in-flow opened panel, a desktop side column, no main/panel intersection and no horizontal overflow.
- Latest complete release-gate rerun after this QA-harness change passed all 19 checks in 289.1 seconds: 279 frontend tests and 355 backend tests, with lint, build, API typing, bundle/security, dependency and recovery-safety checks green.
- Responsive Team Chat regression: the popup no longer has a hard minimum height and now remains bounded by `calc(100vh - 8rem)` on compact viewports; focused tests, lint and production build pass.
- CI/live evidence: GitHub Actions backend and frontend jobs plus hosted smoke passed for `7ebd882`; the custom-domain release marker and live bundle verifier now match that commit.
- Resume privacy coverage now includes both assigned-success and unassigned-denial cases for HR Executives; the full backend suite passes 356 tests.
- Hosted smoke diagnostic: the careers shell timeout was transient; three direct HTTPS checks and the immediate hosted-continuity rerun returned HTTP 200. The smoke workflow remains strict and was not weakened.
- Hosted continuity transport hardening: read-only HTTP and CORS probes now use IPv4 to avoid an unreachable Careers IPv6 route on the GitHub Windows runner. Full local continuity with Oracle checks passes, including Careers 200, Oracle health, capacity-only readiness handling and both CORS origins.
- Notification privacy coverage now asserts that HR Executive reminders are limited to their assigned tasks and interviews; the full backend suite passes 357 tests.
- Latest full release gate passed all 19 checks in 181.2 seconds: 279 frontend tests across 35 files and 355 backend tests, with lint, production build, API typing, bundle/security checks, dependency audit and backup/restore/OCI safety checks passing. Only intentional ErrorBoundary failure-path logging and the existing pytest-asyncio deprecation warning remain non-blocking.
- CI parity: the GitHub frontend job now runs the legacy build-dependency and legacy presence-heartbeat invariant checks in addition to the local release-gate coverage.
- Hosted continuity recheck passed: internal/careers shells 200, retired Vercel API routes 410 and unauthenticated Oracle candidate search 401, with only the approved resume-capacity readiness exception.
- Workflow security: CI and hosted smoke workflows explicitly grant only `contents: read` repository permissions.
- Retention safety remains review-only; the approval template documents the legal-hold, dry-run, backup and recovery gates required before any destructive implementation.

## Current continuation recheck — 30 December 2026

### Latest repository recheck — 31 December 2026

- Fresh release-gate rerun passed all 19 checks in 179.9 seconds: 276 frontend tests across 35 files, 355 backend tests, lint, production build, API typing, bundle/security checks, dependency audit, and backup/restore/OCI safety checks. Team Chat cold-load unread-message alert coverage passes. Intentional ErrorBoundary failure-path logging and the existing `pytest-asyncio` deprecation warning are non-blocking; no production data or infrastructure changed.
- Fresh read-only search benchmark: ranked `engineer` returned 50/50 HTTP 200 with p95 1,529.3 ms cold and 331.5 ms warm; default no-query returned 50/50 with p95 324.4 ms. This preserves the documented B-010 cold/concurrent variance while confirming warm indexed performance.
- Cross-browser hosted smoke passed in Chrome, Edge, Firefox and WebKit with the same matrix: 12 internal routes, 3 mobile routes, 49 responsive checks, 2 role checks, 3 destructive-dialog checks, capacity-only readiness handling and zero internal console/page errors.
- Hosted Chrome release gate passed on Vercel deployment `dpl_9Y7W7SJcKSZFo8t6vCSrf5SAMLEL`: 12 internal routes, 3 mobile routes, 49 responsive checks, 2 role checks, 3 destructive-dialog checks, capacity-only readiness handling and zero internal console/page errors. The floating Team Chat bubble, side rail and non-overlap geometry passed.
- Current full release gate passed 19/19 in 180.4 seconds: 275 frontend tests across 35 files and 354 backend tests, plus lint, build, API typing, bundle/security and recovery-safety checks.
- Fresh hosted API QA passed 35/35 contract checks and 57/57 role-isolation assertions for Admin, HR Lead and HR Executive; no production mutations were made.
- Hosted UI verifier now waits for the desktop Team Chat rail to settle before geometry measurement and remains strict on rail presence, non-overlap and overflow; `node --check infra/verify-live-ui.browser.js` passes.
- Focused TeamChat/AppShell QA now passes 28/28, including a same-render desktop side-rail assertion for the opened dialog.
- Complete release gate rerun passed all 19 checks in 181.0 seconds: 274 frontend tests across 35 files, 354 backend tests, lint, production build, API typing, bundle/security checks and backup/restore/OCI safety. The ErrorBoundary failure-path logs and pytest-asyncio deprecation warning are intentional/non-blocking.
- Team Chat no-overlap regression: the opened panel is now required to participate in layout rather than use fixed positioning; desktop reserves a 320–380px side rail and narrow screens stack the panel below the main content. Source-level focused QA passes 27/27, full frontend regression passes 274/274, and the browser verifier syntax check passes. The new source is not yet hosted because Vercel rejected the controlled promotion at its free-tier daily deployment limit.
- Final read-only search sample: 50/50 ranked `engineer` requests and 50/50 default requests returned HTTP 200 at concurrency 4. Ranked p95 was 482.8 ms with a 290.7 ms median; default p95 was 295.9 ms. The isolated 602.6 ms maximum remains consistent with the documented cold-start variance, while the steady-state p95 target is met.
- Focused TeamChat/AppShell/Candidates regression passed 36/36. Coverage confirms the fixed floating bubble, non-overlapping popup geometry, unread count, persistent incoming-message toast and direct open-chat action.
- Existing-profile role intake coverage: RolesPage passes 9/9 focused tests, including database search, profile reuse and action delegation; the backend route regression passes for successful linking and existing-resume response semantics.
- Latest release gate after the reduced-motion QA update passed all 19 checks in 214.5 seconds: 274 frontend tests across 35 files, 354 backend tests, lint, production build, API typing, bundle security, dependency scans and backup/restore/OCI safety checks. The hosted UI matrix also executes the reduced-motion preference and passes its normalized duration assertion. The only non-blocking output remains intentional ErrorBoundary test logging and the existing pytest-asyncio deprecation warning.
- Fresh read-only hosted QA passes 35/35 Oracle API contract assertions and 57/57 role-isolation assertions. Oracle readiness is accepted only with the documented `resume_storage_capacity: unavailable` exception; database, migrations, Redis and private resume storage remain healthy.

- Full release gate passed all 19 checks in 99.9 seconds: 269 frontend tests across 35 files, 353 backend tests, lint, production build, API typing, bundle security, dependency scans and backup/restore/OCI safety checks.
- The emitted initial bundle now has a focused sensitive-marker scan; the current production build passes with no database URL, provider host, private-key header or credential prefix in the entry bundle. The tracked-secret scan also passes across 286 tracked files.
- Floating Team Chat verification now covers the fixed bubble, unread state, popup geometry, no reserved layout column and in-app incoming-message toast; the live verifier is lint-clean and syntax-valid.
- Focused TeamChat/AppShell regression now passes 21/21, including preservation of separate alerts when multiple incoming messages arrive in one polling cycle. This is an incremental focused result; the last complete release-gate run remains recorded separately above.
- Current Vercel deployment `dpl_H51jZz6ntDQRPULAM9GVjTwdcfTb` is Ready/Production Current and aliased to `truhyre.theclosinggap.net`. Oracle `/health` and both portals return HTTP 200; `/ready` remains 503 only for the known 50 GiB resume-capacity gate.
- Hosted continuity recheck with the new CI capacity-gate mode passed: the 503 is accepted only when every dependency check is `ok` and `resume_storage_capacity` alone is `unavailable`; shells, retired-route guards, Oracle provider, public careers data and both CORS preflights passed.
- Authenticated API verifier syntax/contract update: the same exact capacity-only response is accepted before the Admin, HR Lead and HR Executive API matrix; strict failures remain fatal.

## Current production UI gate — 31 December 2026

- Repaired the browser verifier's internal navigation to use authenticated SPA links/history, because full-page navigation discarded the session token in the runner and produced false route failures.
- Fresh Chrome run passed 12 internal routes (Dashboard plus 11 secondary routes), 3 mobile checks, 49 responsive checks, 2 role guards, 3 destructive-dialog checks, Careers loading and zero console/page errors.
- The gate records the known `resume_storage_capacity_unavailable` readiness state explicitly; it does not treat that single capacity condition as a route failure. Other readiness/API failures remain fatal.

- Hardened the Team Chat API boundary so leading/trailing whitespace is normalized and whitespace-only messages are rejected before persistence. Focused chat schema/API tests and the complete backend regression pass; no production message was created.
- Added `infra/benchmark-bulk-upload.py`, a synthetic multipart load harness for the bulk resume endpoint. It requires `--allow-staging`, rejects the live Oracle, Vercel and Careers hostnames, reads the QA password only from the environment, and reports HTTP success, files accepted and latency percentiles. No staging or production data was created during this implementation check; Python compilation and the production-host safety refusal both passed.
- The prior 18-check/270-test statement is historical; the latest local release gate is recorded above as 19/19 with 267 frontend and 352 backend tests.

## Current release verification — 30 December 2026 (latest local recheck)

- Frontend regression: 35 test files / 267 tests passed, including the Admin retention-review CSV download, failed resume-intake retry preservation, stale-refresh protection, hidden-tab Team Chat polling pause, immediate foreground chat refresh and immediate presence heartbeat recovery when a visible tab returns. The repository test command uses a 15-second Vitest per-test timeout to avoid false failures from parallel jsdom startup on slower runners.
- Backend regression: 346 tests passed with one existing `pytest-asyncio` deprecation warning. The latest tests cover the admin-only read-only retention CSV export and non-admin denial, role-scoped candidate-search cache reuse/invalidation, failed-login quota isolation by source, role-first resume-backed intake, Smart Resume cache invalidation, separate resume-capacity readiness reporting, the 50 GiB configuration default, canonical PostgreSQL URL endpoint safety for cutover, the client-sharing submission gate and attendance approval authorization/prevalidation.
- Local release checks passed: ESLint, TypeScript/Vite production build, brand consistency, tracked-secret scan, documentation artifacts, named landmarks and initial bundle budget.
- Infrastructure safety checks passed: Python compilation, backup cleanup, resume-volume migration/capacity guards, restore rehearsal safety and OCI backup-uploader safety.
- Hosted continuity passed and the live frontend release is `0b507b1`; `infra/verify-live-bundle.ps1` confirms release-marker binding, lazy-chunk presence and no runtime source drift. The separately deployed Oracle backend release `7b028a1` has 35/35 API contracts and role isolation passing. Hosted Clients QA confirms the bounded-bootstrap rollups render correctly at 390×844.
- The authenticated OCI Console was not open in the available browser session, so quota/home-region capacity remains unverified in this pass. No production data or cloud resource was changed.
- Fresh post-release live QA: Oracle API contracts passed 35/35, role isolation passed 57/57 and mutation-boundary checks passed 36/36 with no production mutations; the Chrome UI matrix passed the authenticated Dashboard landing page plus 11 secondary internal routes, 3 mobile routes, 49 responsive checks, 2 role guards, 3 destructive-dialog checks and zero console/page errors.
- Live Chrome Team Chat check: Admin dashboard rendered the always-open chat with no close button; measured main/chat rectangle overlap was 0 at the default stacked viewport and at 1440×900 desktop layout.
- Live Chrome Attendance check: HR Executive calendar selected today’s day and “Present” without the former rectangular ring utility classes; no attendance submission was made.
- Fresh read-only performance sample: ranked `engineer` search returned 20/20 HTTP 200 at concurrency 4 with 244.2ms median and 6,379.0ms p95 due to one cold/concurrent outlier; default no-query search returned 20/20 with 223.3ms median and 259.4ms p95. B-010 remains open conservatively.
- Server-Timing isolation sample: the next 20 ranked requests completed in 212.8–331.9ms wall time while API application timings were 3.6–51.3ms, supporting an edge/network variance diagnosis rather than a database/query regression.
- Consolidated local release gate passed all 17 checks: frontend 267 tests, backend 346 tests, legacy API guard coverage, ESLint, TypeScript/Vite production build, brand consistency, tracked-secret scan, documentation/landmark checks, dependency audit and backup/restore safety regressions.
- Latest backend regression: 331 tests passed with one existing `pytest-asyncio` deprecation warning.
- ESLint, TypeScript/Vite production build, brand consistency and tracked-secret scans passed.
- Live runtime checks passed: internal portal, careers portal, Oracle `/health` and Oracle `/ready` returned HTTP 200; readiness reported database, migrations, Redis and resume storage `ok`.
- GitHub CI and hosted smoke completed successfully for the current application release `3625652`; the latest documentation synchronization is tracked in commit `39fe950`.
- No production data was mutated during this verification pass. The pre-existing untracked `output/` QA artifacts remain outside the release commit.
- Populated HR Executive assignment coverage is verified for the application queue: assigned candidate, role and assignee context are returned while the SQL remains constrained to the executive's assignment.
- HR Executive private PDF preview coverage is also verified for an assigned candidate, including the owner/assigned-application predicates and authenticated byte-range response.
- HR Executive candidate-detail coverage is verified for an assigned profile, including the owner/assigned-application predicate before profile serialization.
- Smart Resume Database search coverage is verified for a populated HR Executive profile, including the owner/assigned-application predicate before profile serialization.
- Candidate history coverage is verified for an assigned HR Executive profile, including visibility gating and bounded event retrieval.
- Candidate profile update coverage is verified for an assigned HR Executive profile, including the same visibility predicate before mutation and audit/event persistence hooks.
- The negative candidate-update case is verified: an unassigned profile is hidden with 404 before any mutation path is reached.
- Client-submission list coverage is verified for an assigned HR Executive submission, including candidate and assigned-role scope predicates.
- Placement list coverage is verified for an assigned HR Executive placement, including candidate and assigned-role scope predicates.
- Task-feed coverage is verified for a populated assigned HR Executive task, including assignee and linked candidate/role/client scope predicates.
- Personal command-centre coverage is verified for an assigned task and scheduled interview, including assignee-scoped work and performance queries.
- HR Lead team command-centre coverage is verified with populated task ownership and workload counts for the team.
- Endpoint authentication coverage verifies that every business route declares an authentication or public rate-limit dependency.
- Attendance scope coverage verifies that HR Leads can review only HR Executive submissions, while Admin can review the full HR team.

The entries below are historical verification snapshots retained for traceability.

## Current release verification — 28 December 2026

- Backend regression: 278 tests passed with one existing Python 3.16 deprecation warning.
- Live Oracle role isolation: 60 checks passed across Admin, HR Lead and HR Executive after the Admin credential update, including clients, roles, applications, submissions, placements, tasks, communications, notifications, chat and command-centre/report surfaces.
- Frontend regression for the merged record-notes change: 29 files / 176 tests passed; production build, lint, brand consistency, tracked-secret scan and live bundle hash verification passed.
- Hosted smoke: Oracle readiness, internal shell/routes and public careers routes returned HTTP 200; selected client details visibly contain the compact Client notes workflow, and `/communications` safely redirects to Candidates.

## Live role-isolation smoke verifier

Run `infra/verify-role-isolation.ps1` with `TRUHYRE_QA_ADMIN_PASSWORD`, `TRUHYRE_QA_LEAD_PASSWORD` and `TRUHYRE_QA_EXECUTIVE_PASSWORD` supplied through the environment. The script checks authentication, admin-only surfaces, operational records, team command-centre/report boundaries and scoped presence visibility for all three roles without storing credentials in the repository.

Run `infra/verify-live-ui.ps1` with the same environment-only password variables for a repeatable, read-only browser gate covering the authenticated Dashboard landing page plus all eleven secondary Admin routes, the 390px Attendance/Resume DB/Work Hub overflow checks, HR Lead and HR Executive route guards, and the public Careers listing/form. The script creates a temporary runtime file, deletes it in `finally`, and never writes credential values to the repository. Example (PowerShell):

```powershell
$env:TRUHYRE_QA_ADMIN_PASSWORD = '<admin-password>'
$env:TRUHYRE_QA_LEAD_PASSWORD = '<lead-password>'
$env:TRUHYRE_QA_EXECUTIVE_PASSWORD = '<executive-password>'
powershell -ExecutionPolicy Bypass -File infra/verify-live-ui.ps1
```

Run `infra/verify-live-api.ps1` with the same environment variables for a read-only Oracle contract gate. It validates health/readiness, authentication/profile payloads, aggregate recruitment data, candidate search, applications, tasks, chat, notifications, command centre, attendance, productivity reports and the HR Lead team command centre without mutating production data.

Latest live recheck: all 35 Oracle API contract checks passed, followed by passing role-isolation and mutation-boundary verification for Admin, HR Lead and HR Executive. The hosted Chrome UI verifier covers the authenticated Dashboard landing page plus 11 secondary internal routes, 3 mobile checks, 2 role guards and Careers with zero console/page errors. No production data was mutated.

Hosted continuity recheck also passed with Oracle enabled: DNS, portal shells, retired legacy boundaries, protected search, provider/readiness, public career roles and CORS all returned their expected results.

Use `infra/verify-live-bundle.ps1` after `npm run build` to compare the local production JavaScript asset and SHA-256 with the authoritative internal custom domain. The gate requires a matching commit-bound `truhyre-release` marker; it reports exact JavaScript hash parity when available and rejects a missing or mismatched hosted release.

## Smart Resume Database identity-safety verification — 2026-12-28

- Live read-only search found a completed extraction whose hidden/unusable name was not flagged for review; the serializer fix was deployed and verified directly through `GET /api/v1/candidates/{id}`.
- The affected record now returns `full_name: null`, `extraction_review_required: true`, `extraction_status: complete`, and its original resume filename. No candidate or resume data was changed.
- Focused API regression: 130 passed. Oracle `/ready`: database, migrations and Redis all `ok`.

## Frontend promotion status — 2026-12-28

- The attendance rework is covered by local tests, lint and production build, and is pushed to `main`.
- At the time of the prior check, the custom domain still served the previous Vercel bundle because the free-plan daily deployment limit rejected promotion; that state was superseded by the successful automatic promotion recorded below.

## Frontend promotion recheck — 2026-12-28

- Vercel automatically promoted the current GitHub release after the quota window recovered.
- Live bundle inspection confirmed the attendance rework marker, the approved brand-token status styles and absence of the rejected non-brand semantic utilities. The internal root, `/attendance` and `/settings` routes returned HTTP 200.
- Authenticated live browser smoke rendered Admin attendance with the 3-member matrix, status legend, pending review queue and month controls; console error/warning logs were empty.

## Smart Resume Database ranking recheck — 2026-12-28

- Read-only live checks confirmed broad search and `engineer` keyword search now begin with displayable candidate names; legacy phone/date/address/title artifacts are no longer shown as identity fields in the first page.
- Focused extractor/search regression: 31 passed. Oracle readiness remained healthy after deployment.

## Role-isolation regression — 2026-12-28

- Live Oracle matrix passed for Admin, HR Lead and HR Executive across user administration, audit, retention, candidate search, clients, roles, communications, tasks, attendance review and presence.
- Expected authorization outcomes held: Admin full access; HR Lead team/operational/review access but no Admin/audit/retention/presence; HR Executive operational access only, with Admin/team/audit/retention/review/presence denied.

## Current release verification — 2026-12-28

- Frontend regression: 27 test files / 144 tests passed; backend regression: 272 tests passed with one existing pytest-asyncio deprecation warning.
- `npm audit --audit-level=high` reports 0 vulnerabilities; ESLint, TypeScript/Vite build, `git diff --check`, tracked-secret scan and brand consistency scan pass.
- Hosted continuity passed: internal and careers shells return HTTP 200, retired Vercel compatibility routes return HTTP 410, protected Oracle search returns HTTP 401, and Oracle `/ready` reports database, migrations, Redis and resume storage `ok`.
- Live role QA passed for Admin, HR Lead and HR Executive. The live Oracle authorization matrix matches the role policy, and authenticated production route sweeps found no browser console errors or route failures.
- Attendance QA passed in production at desktop and 390×844: Admin team review, HR Executive self-check-in, Today selection, January 2027 view, status choices and mandatory Leave remark behavior were verified without mutating records.
- Public careers direct HTTPS/API checks return HTTP 200 with 27 roles and privacy-safe `Confidential client` labels. Hostinger HCDN may present an automated browser-check 403; direct shell/API health remains good.
- Oracle backup `/srv/truhyre/backups/20261228T024933Z` passed dump, archive and freshness verification. Off-host backup and mutation-heavy staging workflows remain intentionally pending.

## Current release verification — 2026-12-24

- Full frontend regression: 27 test files / 131 tests passed. Expected ErrorBoundary console output is contained by its regression tests.
- Full backend regression: 224 tests passed with the existing pytest-asyncio deprecation warning only.
- Oracle backend commit `6622a6c` is deployed; local and public `/ready` checks are healthy.
- Hosted continuity preflight passed for the internal app, careers portal and Oracle API. A fresh Vercel production deployment is now Ready and Current; no paid upgrade was used.
- Resume processing QA: Oracle API, Celery worker and backup timer are active; 5,537 private resume files are present. Live indexed searches returned complete profiles and five warm requests completed in 291–437 ms, while the first idle request measured about 1.9 seconds.
- Resume queue recovery QA: the two failed DOCX records were requeued through the protected Admin endpoint and both reached `complete`; the one uncertain filename-derived name remains correctly flagged for HR review.
- Live pagination recovery QA: the current production bundle initially produced malformed Oracle list paths; authenticated Oracle compatibility routes now return HTTP 200 for all four affected resources, and the browser Candidates page renders 44 visible candidates with real rows.

## Current visual-system verification — 2026-12-25

- All React modules use Lucide icons and shared truhyre brand/slate tokens for icon color, status accents and gradients.
- The brand guard rejects legacy accent utilities outside `src/index.css`; `npm run check:brand`, `npm run lint`, `npm run build` and the 27-file / 131-test frontend suite pass.
- Oracle readiness, the careers shell and the internal shell return HTTP 200. The latest GitHub-backed Vercel production deployment is Ready and aliased to `truhyre.theclosinggap.net`; its HTML hash matches the deployment URL exactly.
- Recheck: `python -m pytest backend/tests -q` passed 224 tests, and the CI workflow includes `npm run check:brand` before frontend tests and build.
- Playwright smoke: the internal portal renders the truhyre sign-in form with no console errors; the careers host returned a Cloudflare browser-check page with HTTP 403 in automated Chromium. Direct PowerShell checks still return the careers shell at HTTP 200 and the public careers API at HTTP 200 with 27 roles, so this is recorded as an edge-protection behavior rather than an application-rendering failure.

## Current dependency-security verification — 2026-12-25

- Tracked-secret scan passed across 202 files.
- `npm audit --omit=dev --audit-level=moderate` reported 0 vulnerabilities.
- `pip_audit` was started against `backend/requirements.txt` but produced no output and was stopped after hanging; this is recorded as an environment/network check limitation, not a clean Python-audit result.

## Daily Command Centre and attendance QA

- Live Oracle read-only checks returned HTTP 200 for Admin attendance, personal Command Centre and team Command Centre, with the expected response scopes.
- `AttendancePage` regression coverage confirms one batch save for the whole team and blocks Leave without a remark.
- The batch API now rejects duplicate employee records before mutation and creates an audit event per saved attendance record; full backend regression passes 224 tests.

## AI endpoint failure containment QA

- API regression forces an unexpected provider exception on `/api/v1/ai/assist` and verifies HTTP 200 with `provider: local-fallback` rather than an unhandled 500.
- Complete backend suite: 219 tests passed; `python -m compileall -q backend/app backend/scripts` passed; `git diff --check` passed.

## Briefcase live QA repair

- Browser production smoke authenticated as Admin, opened Work Hub, generated a JD guidebook, opened CV Match, matched a sample CV and verified the explainable score/gap output.
- Oracle endpoint trace and service journal were checked for the failed AI request; after backend synchronization and service restart the same browser flow completed with no console errors.
- Regression coverage now includes complete candidate-profile clearing and whole-word skill matching (`java` does not match `javascript`).

## Briefcase source rework QA

- `src/pages/BriefcasePage.test.tsx`: both AI note-polishing paths pass, including the provider-aware success/fallback messages.
- Full frontend regression: 26 test files / 129 tests passed (the Settings admin-control test requires the suite's 15-second timeout under parallel jsdom execution).
- `npm run lint`: passed.
- `npm run build`: passed.
- Manual acceptance points covered in the implementation: all seven source tabs render, JD-first generation drives downstream tools, profile fields update a live preview, scorecard picks are interactive, CV results show an explainable signal and gaps, chat and LinkedIn controls are editable, and Quick Capture retains timeline/task actions.

## Current checks

- Current regression baseline: 325 backend tests and 231 frontend tests pass across 34 frontend files. The shared brand guard, ESLint, TypeScript/Vite production build, tracked-secret scan and hosted Oracle continuity preflight also pass.
- Current authenticated route QA: all 11 verified internal Admin routes pass at desktop and 390×844 mobile widths with no horizontal overflow, API-unavailable state or console/page errors. Firefox and WebKit route smoke also pass; remaining cross-browser work is the broader keyboard/accessibility matrix.

- Latest live browser sweep: Admin login, dashboard KPI/chart labels, Smart Resume Database records, protected PDF preview dialog, Clients table/detail route and 390×844 responsive layout all passed in Chromium. The mobile navigation is intentionally horizontally scrollable to retain access to every module.
- Extended live smoke: Work Hub rendered all seven integrated tools in the authenticated Admin session; careers rendered 27 open roles, search filtered to 9 `network` matches, and empty required application submission was blocked by browser validation without creating data.
- Live role-isolation smoke: temporary HR Lead and HR Executive accounts were created and deleted through the Admin API. HR Lead allowed routes returned 200; HR Executive allowed routes returned 200 and restricted attendance/team/team-directory routes returned 403. Cleanup verification found zero temporary accounts.
- Backup readiness recheck: Oracle API/worker/timer are active; the latest local database dump and 1.38 GB resume archive pass `verify-backup-oracle.sh` and the systemd journal records successful completion. Off-host replication remains an explicit outstanding item.
- API auth-boundary regression: every FastAPI route is checked for an explicit public allowlist/rate limiter or HR/Admin dependency; authorization suite passes 20 tests and the full backend suite passes 224 tests.
- Live Admin CRUD smoke: temporary client and linked role creation, role update/delete, client update/delete and cleanup verification passed without touching existing recruitment records.
- Cross-browser startup smoke: internal login rendered in Firefox and WebKit; the careers portal rendered 27 roles and required application controls in WebKit.

- Latest backend run: 262 tests passed, including bounded readiness probes for slow PostgreSQL, migration-ledger and Redis dependencies, role-history referential integrity, staff attendance/history integrity, invalid task/communication reference validation, duplicate-username edit protection, full Admin user-edit coverage, HR Executive task ownership protection, compact candidate search-index coverage, JSON response compression/negotiation and production-image asset checks.
- Latest frontend run: 26 test files / 129 tests passed, including protected Oracle resume download from the candidate queue, navigation palette token coverage, the recoverable route error boundary, bounded API request timeout behavior and TeamChat load/read/send/error behavior.
- Latest full regression run: 262 backend tests and 134 frontend tests passed; application queue default and paginated paths, bounded candidate search filters, enrolled-name user validation, Admin full user edit/password/delete workflow, Oracle user mutation path contract, staff ownership/attendance deletion protection, role/client/core ownership/client-reference/staff-history/role-history foreign-key migrations, client and role history deletion protection, candidate/client/role reference validation for tasks and communications, Candidates screen, Client Submissions, Placements pagination, Clients, Roles/matching, App route authorization, accessible auth/admin feedback, session-scoped token storage, resume reprocessing integrity, duplicate resume upload races, completed-extraction career application timing, application assignment transitions, task context authorization and executive task ownership protection, serialized migration execution, production-image asset checks, JSON-only response compression and negotiation, and Daily HR Command Centre workflow contracts are covered.
- Authenticated production browser QA now covers Admin login/dashboard/Resume DB/Settings, HR Lead dashboard plus admin-route redirection, and HR Executive My Day plus client-route redirection. Full career-to-candidate and mutation-heavy workflow traversal remains a separate staging-safe exercise.
- Integrated Work Hub smoke passed in production: all seven tools render, Quick Capture accepts a note, and AI Polish fails closed to the labeled local fallback when the external Groq provider rejects Oracle egress.
- Public careers smoke passed after a transient browser-protection challenge: Hostinger returned the careers shell, 27 open roles rendered, search filtering and role-details expansion worked, and the application form exposed its required controls without submitting test data.
- Protected PDF preview smoke passed in production after the CSP fix: the Oracle resume-content request returned 200, PDF.js rendered a three-page document, and the browser console had no errors.
- Hosted continuity preflight passed with Oracle readiness enabled: DNS, internal/careers shells, continuity health, public career roles, protected-data rejection and Oracle `/ready` all passed.
- Latest Oracle rollout evidence: guarded `systemd` deployment fast-forwarded the existing VM to commit `aada857`; API and worker are active, local `/ready` is healthy, and public `https://api.theclosinggap.net/api/health` returns HTTP 200 with `provider: oracle`.
- Latest cold-start search benchmark after JSON-only response compression: two separate post-idle 10-request bursts completed 10/10 HTTP 200 with p95 368.5 ms and 405.2 ms, both within the 500 ms target. Bulk-upload load testing remains staging-only to avoid creating production candidate records.
- Historical Vercel release gate: earlier GitHub statuses for commits `aada857` and `241c780` reported `upgradeToPro=build-rate-limit`; that quota condition has since cleared without a paid upgrade.
- Fresh Vercel verification: deployment `dpl_5SztVJM7ngprpDSYCjb5rNEeWzs7` is `READY`, target `production`, and marked `Production (Current)` with aliases including `truhyre.theclosinggap.net`. Internal and deployment HTML both returned HTTP 200 and the same SHA-256 hash `c15036ce1e05e27bb95c479a03f33533da1d928b4e3d26e4413e0873c8554b40`.
- Latest Oracle resource profile: the 512 MiB guest had ~9 MiB free and ~695 MiB swap used before tuning; after the bounded four-connection API pool and Celery `solo` worker change, free memory was ~61 MiB and available memory ~230 MiB. Search benchmark after the final setting was 100/100 HTTP 200, first-burst p95 2,879.7 ms and repeat p95 667.0 ms.

- `npm run lint`
- `npm run check:brand`
- `npm run check:secrets`
- Tracked-secret scan: supplied credential markers, production `.env` files and private-key files must not be present in Git.
- `npm run build`
- Dependency audit: the exact CI commands (`npm audit --audit-level=high` and `python -m pip_audit -r backend/requirements-dev.txt`) currently report no known vulnerabilities.
- `npm test -- --testTimeout 15000` (Vitest/jsdom App route authorization, API-client session-scoped storage and persistent-token rejection, direct Oracle application lookup contract, legacy Vercel production fail-closed guard, startup API-unavailable retry state, DashboardPage chart-label rendering, role-specific navigation policy and unauthenticated policy, header-search navigation interaction, same-route candidate search refresh, legacy Neon schema/privacy compatibility and aggregate scope, role payload preservation for skills/qualifications, recoverable client-form API errors, Executive command-centre task completion, authenticated PDF preview URL/range contract and expired-session recovery, protected resume retry contract, Oracle readiness routing, legacy JWT mapping, LoginPage, role-dashboard failure-state, provider-aware setup including local provider-neutral copy, placement-control accessibility, client/role keyboard interaction, inline candidate-control accessibility, admin settings role-isolation, full Admin user edit/delete/password workflow, read-only retention audit panel and retention-service failure resilience, HR Lead command-centre partial-outage resilience, placement-workspace partial-outage resilience, Reports stale-data clearing and unavailable productivity state, attendance leave-validation/save workflow, communication history load/target validation/save workflow, bounded communication-history API query and offset pagination contracts, communication history Load more workflow, protected retention-audit API-client contract, career application submission/error/reset, Oracle career upload path, placement create/update workflow, placement pagination navigation, Clients screen detail/filter/create/delete/error workflow, Roles status/explainable matching and role/candidate creation workflow, Daily HR Command Centre metrics/task completion/interview/error workflow, ReportsPage control/date-filter/CSV-export behavior, client-submission creation/duplicate/response, candidate pipeline update including HR team-directory failure resilience, global notification failure-state, resume database review/retry/preview coverage, bounded API request timeout behavior and floating TeamChat bubble/unread/read/send/error plus AppShell incoming-message toast behavior; 265 tests passing across 35 files)
- `npm audit --omit=dev --audit-level=moderate`: zero frontend production dependency vulnerabilities reported. `python -m pip_audit -r backend/requirements.txt`: no known Python vulnerabilities reported.
- `python -m compileall -q backend/app backend/scripts`
- `python backend/scripts/apply_migrations.py --help`
- `pytest backend/tests` (221 passing; includes all listed API, authorization, extraction, storage, migration and operational guard coverage, plus migrations 019–021 client-reference, staff-history and role-history orphan preflights, migration 025 compact search-index coverage, deletion-integrity protection, task/communication reference validation, Admin username-edit uniqueness, executive task ownership protection and production-image script inclusion)
- `git diff --check`
- `powershell -ExecutionPolicy Bypass -File infra/verify-hosted-continuity.ps1 -CheckOracle` passed: all three hosts resolved, internal and careers shells returned HTTP 200, retired Vercel compatibility routes returned HTTP 410, Oracle provider health identified `oracle`, protected Oracle candidate search returned HTTP 401, Oracle `/ready` returned HTTP 200 and public Oracle careers returned 27 roles.
- GitHub Actions run `50607845622` passed both backend and frontend jobs on commit `39a670a`; frontend CI now runs on Node 22.
- Accessibility spot check: global, client and role search controls have explicit accessible names.
- Vercel deployment-header JSON parse validation; production response-header verification remains pending on an accessible staging deployment.
- Vercel header configuration now includes HSTS; production response-header verification remains pending on an accessible staging deployment.
- `npm audit --omit=dev --audit-level=high` and `pip-audit -r backend/requirements.txt` (plus the CI development-dependency audit)
- Playwright CLI smoke: local Vite app loads `/` and renders the configured/setup or API-unavailable state without application console errors; live authenticated Admin smoke passed in Chromium, Firefox and WebKit with dashboard navigation, KPI values and labeled charts rendered. Authenticated mobile smoke also passed at 390×844; mutation-heavy workflow coverage remains pending.
- `python backend/scripts/load_search.py` provides an explicit-token staging benchmark and enforces the p95 indexed-search target.
- Local CLI validation confirms both `load_search.py --help` and `load_bulk.py --help` are executable; no staging credentials or production endpoint were used.
- Operational guard smoke: `bash -n` passes for all Oracle backup/verification/restore/deploy scripts; backup refuses missing credentials, restore refuses non-`STAGING_ONLY`, the verifier refuses missing backup artifacts, the deploy script refuses missing maintenance confirmation, and the search benchmark refuses a non-staging host without explicit approval. No staging restore or benchmark was executed.
- Verified-backup selection guard: `infra/find-verified-backup-oracle.sh` orders candidates newest-first but returns only a directory that passes the full backup verifier, preventing incomplete historical directories from being selected for recovery.
- Backup freshness guard: `infra/verify-backup-freshness-oracle.sh` checks that the daily timer is enabled/active and that the newest checksum- and archive-safe backup is within the configured age threshold; the check is read-only.
- Off-host backup guard: `bash -n infra/*.sh` passes, including `infra/upload-backup-oci.sh`; the uploader re-verifies artifacts, refuses non-private buckets, enforces a hard projected 20 GiB Object Storage ceiling (lowerable through `OCI_MAX_BYTES`), defaults to no upload without `OFFSITE_BACKUP_CONFIRM=APPROVED_OFFSITE_BACKUP`, and supports a non-mutating `--dry-run`. The same shell-syntax gate now runs in CI. No OCI bucket was created and no candidate data was uploaded.
- The disposable `infra/test-upload-backup-oci.sh` mock-OCI regression passes locally and in CI coverage: it exercises public-bucket refusal, projected-capacity refusal, missing-confirmation refusal and the three-object upload command path without contacting OCI.
- CI evidence: GitHub Actions run `51662621621` for commit `16237c3` completed successfully after adding the infrastructure shell-syntax gate.
- Live local API smoke: Uvicorn started successfully, `/health` returned `status=ok`, and `/ready` returned HTTP 503 with explicit database/migration/Redis `unavailable` checks because no local dependencies were provisioned.
- Readiness resilience: slow dependency probes are bounded by `READINESS_TIMEOUT_SECONDS` (5 seconds by default) and return HTTP 503 with explicit unavailable checks instead of hanging.
- Latest operational guard run verified all five Oracle shell scripts with `bash -n`; refusal paths for missing backup credentials, invalid restore confirmation, missing backup directory and missing deployment confirmation passed. No staging restore or benchmark was executed.
- The native Oracle installer now uses one-package-at-a-time DNF transactions with a timeout and resource diagnostics; `bash -n infra/deploy-oracle-native.sh` passed. The installer was not executed while the Oracle guest remained unreachable.
- Frontend dependency security audit: `npm audit --audit-level=high` returned 0 vulnerabilities.
- Added `infra/verify-hosted-continuity.ps1` for repeatable hosted smoke checks: DNS, internal/careers shells, continuity health, public career data, unauthenticated protected-data rejection, and optional Oracle `/ready` validation.
- Added a manual `truhyre-hosted-smoke` GitHub Actions workflow; it runs the continuity preflight after a deployment and can optionally require Oracle readiness.
- GitHub Actions run 124 passed on main, confirming the committed frontend and backend CI gates are green.
- `bash -n infra/deploy-oracle-native.sh` passed after the bounded DNF and installed-package detection changes; the installer was not rerun after the guest freeze.
- The local Docker daemon was unavailable during this session, so `docker build -f backend/Dockerfile backend` could not execute; Dockerfile content and the image-script inclusion test passed, and no Oracle deployment was attempted.
- Operational path safety: backup and restore canonicalize configured paths before any cleanup/extraction and reject broad or redirected roots.
- Archive safety: backup verification rejects absolute, parent-directory, link and special filesystem resume archive members before a restore rehearsal can extract them.
- Archive safety also rejects symlink and hardlink members before extraction.
- Cutover safety: preflight dry-run does not require write confirmation; `--apply-staff` rejects missing/incorrect `CUTOVER_CONFIRM` before database connections and accepts only the explicit maintenance token.
- Cutover target safety: write mode rejects identical source/target endpoints and accepts distinct endpoints.

These checks are also defined in `.github/workflows/ci.yml` and run on pushes and pull requests targeting `main`. CI installs `backend/requirements-dev.txt`; the production image installs only `backend/requirements.txt`.

## Required automated suites

### Unit

- Resume extraction: names, emails, phones, experience, skills, missing fields and malformed documents.
- Resume storage: size-limit and interrupted-stream cleanup must remove partial private files and empty candidate directories.
- Matching: component scores, missing skills, location, experience and deterministic ranking.
- Domain utilities: role aging, counts, date handling and status transitions.

### API/integration

- Authentication success/failure and expiry.
- Admin-only user creation/password update/delete.
- Case-insensitive duplicate usernames.
- HR Lead assignment and attendance scope.
- HR Executive assigned-only candidate/task scope.
- Public career upload validation, duplicate fingerprint handling and application linking.
- Public application token expiry and candidate-binding validation.
- Private resume response and byte-range/PDF preview behavior.
- Transaction rollback on failed application/submission.

### End-to-end

- Completed: unauthenticated local startup smoke and setup-screen render.
- Completed: authenticated Admin, HR Lead and HR Executive role surfaces, read-only role isolation, 27 read-safe mutation-boundary assertions and assigned-record scope verification against the running Oracle API; pending: full mutation-heavy workflow traversal against disposable/staging data.
- Resume data-quality audit: `infra/audit-resume-field-completeness.ps1` paginates the live database and reports field completeness without inferring missing personal data; current live evidence is recorded in `PROGRESS.md`.
- Admin, HR Lead and HR Executive login journeys.
- Career application to candidate profile to assigned recruiter.
- Role creation to matching recommendations to client submission.
- Daily attendance and mandatory leave remark.
- Task creation, reassignment, completion and overdue display.

### Non-functional

- Search latency target: p95 under 500 ms for indexed queries on representative data.
- Load harness: 100 requests at concurrency 10 by default; run only with explicit `API_BASE_URL` and `API_TOKEN` against approved staging data.
- Dashboard initial data target: p95 under 1.5 s after API response availability.
- Bulk intake: asynchronous processing with per-file failure isolation.
- Responsive smoke at mobile, tablet and desktop widths.
- Keyboard navigation and accessible labels for all critical forms.
- Attendance and client-submission controls have explicit accessible names; authenticated keyboard traversal remains part of staging E2E QA.
- Presence, resume, careers and matching QA: frontend lint, production build, and the current 178-test frontend suite pass; backend suite passes 285 tests. PDF/DOCX profile extraction, conservative header designation inference, missing-field warnings, legacy warning normalization, continuity search/edit/retry, career-application linking and explainable resume matching have regression coverage; hosted endpoint, protected preview and role-mutation boundary smoke checks are recorded above.
- Presence live smoke: Vercel bundle contains the interaction-aware heartbeat; inactive and active heartbeat semantics were verified against the authenticated hosted API.
- Mobile smoke: authenticated dashboard rendered at 390×844 with role navigation, charts, numeric summaries and recruitment metrics visible; the live Work Hub also rendered all seven tools and quick-note controls at that viewport. Full mutation-heavy workflow coverage remains pending.
## Current verification snapshot — 28 December 2026

- Frontend regression: 29 test files / 173 tests passed with Vitest.
- Backend regression: 275 tests passed with one existing `pytest-asyncio` deprecation warning.
- `npm run lint`, `npm run build`, tracked-secret scan, brand-consistency scan, `git diff --check`, and `npm audit --audit-level=high` passed.
- Hosted continuity passed: internal shell 200, careers shell 200, Oracle `/health` and `/ready` 200, Oracle public careers 200 with 27 roles, protected search 401, retired Vercel API paths 410, and both approved CORS origins.
- `infra/verify-live-bundle.ps1` passed with an exact local/live bundle hash match on the current Vercel production alias.
- The legacy Vercel/Neon API guard is fail-closed by default in Vercel deployments; the latest diagnostic label refinement is pushed in `4123af9` and awaits the next automatic promotion.

## Current verification snapshot — 29 December 2026

- Live Chromium admin login with the reset credential passed against Oracle; the dashboard rendered populated KPI cards and numeric chart labels.
- Authenticated route sweep passed for Dashboard, My Day, Work Hub, Candidates, Resume DB, Submissions, Roles, Clients, Placements, Attendance, Reports and Settings; every route reported zero browser console errors.
- Live Settings responsive check at 390×844 reported document width equal to viewport width (390px), with no horizontal overflow; the page had one main landmark and no unnamed buttons, links, inputs or images.
- The password value is not recorded in repository documentation or test artifacts.

## Current verification snapshot — latest continuation QA

- Frontend regression: 32 test files / 216 tests passed; backend regression: 323 tests passed with one existing Python 3.16 deprecation warning.
- Vercel production is Ready/Current and exact local/live bundle parity passed for `assets/index-B7ts2rm_.js`.
- Hosted continuity passed for the internal shell, Careers shell, retired legacy routes, protected Oracle search and DNS boundaries.
- Live Admin role isolation passed 57/57 and safe mutation-boundary verification passed 36/36 without production mutations.
- Authenticated live smoke passed all eleven internal routes with HTTP 200, expected content and zero console/page errors. Attendance, Resume DB and Work Hub passed 390×844 horizontal-overflow checks.
- Public Careers smoke passed after the transient browser-protection challenge: 27 roles loaded, `network` filtering showed 9 roles, role details opened, and the application form rendered without submission.
- Smart Resume Database smoke loaded live candidate cards, opened profile review and opened a private PDF preview without edits or downloads.
- Live role dashboard smoke passed: HR Lead rendered the team dashboard and was redirected from Admin Settings; HR Executive rendered the personal dashboard and was redirected from Clients and Reports.
- Added and ran `infra/verify-live-ui.ps1` with credentials supplied only through environment variables. The repeatable verifier passed all eleven Admin routes, 390px overflow checks for Attendance/Resume DB/Work Hub, HR Lead and HR Executive role guards, and the public Careers listing/form smoke; result: 11 routes, 3 mobile routes, 2 role checks, zero unexpected console/page errors. The Careers transient 403 protection challenge is explicitly tolerated only when the portal subsequently loads successfully.
- Storage migration safety QA passed: `infra/test-resume-volume-migration.sh` correctly refuses an unmounted target before any copy, and Bash syntax validation passed for every `infra/*.sh` script. The migration helper remains ready for an explicitly provisioned Always Free volume and retains the source until count/byte verification succeeds.
- The live UI verifier’s role-login wait was hardened after a timing-only false negative; it now waits for the login form to detach and dashboard content to render. The rerun passed 11 Admin routes, 3 mobile routes, 2 role checks and Careers with zero console/page errors.
- Oracle capacity remains below the requested 50 GB private resume volume: the VM has only a 46.6 GB boot disk and approximately 7.8 GB free; no volume was created because OCI quota/home-region eligibility is not available for a safe read-only confirmation.

## Current verification snapshot — Work Hub landmark fix

- `BriefcasePage` now renders a labeled workspace section instead of a nested `main` landmark inside `AppShell`.
- Focused Work Hub coverage passes 5/5; the full frontend suite passes 179 tests.
- The live alias was checked in Chromium, Firefox and WebKit; all three report zero console errors and no mobile overflow. The promoted custom-domain bundle matches the local build and Work Hub reports exactly one `main` landmark with the labeled workspace section.

## Current verification snapshot — promoted release continuity

- Live role isolation: 57/57 expected status checks passed across Admin, HR Lead and HR Executive.
- Live mutation boundary verifier: 27/27 safe invalid-ID/body checks passed without changing production data.
- Internal, careers and Oracle readiness endpoints returned expected HTTP 200 responses; legacy Vercel API compatibility paths returned the expected HTTP 410; both CORS preflights passed.

## Current verification snapshot — heading hierarchy

- The authenticated production heading audit passed on all eleven internal routes: exactly one non-empty `h1` per route and zero empty headings.

