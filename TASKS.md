# truhyre Prioritized Task Backlog

Status values: TODO, IN PROGRESS, DONE, BLOCKED.

## ACTIVE DELIVERY DIRECTIVE — HIGHEST PRIORITY

- Make the complete website functional end-to-end across `truhyre.theclosinggap.net`, `careers.theclosinggap.net` and `api.theclosinggap.net`.
- Treat live usability, API reachability, role workflows, data persistence and verified QA as higher priority than adding new features.
- Continue autonomously for the active execution window, making routine technical decisions without repeatedly requesting confirmation. Do not incur costs, expose secrets, delete data or make irreversible production changes.

## P0 — security and data integrity

- [DONE] Admin-managed username/password authentication and role enum.
- [DONE] Admin user creation, full identity/role/password editing, user deletion safeguards and case-insensitive username uniqueness.
- [DONE] Retire the legacy Vercel career-upload/application path; new career intake goes through the private Oracle API.
- [DONE] Add server-side authorization tests for Admin, HR Lead and HR Executive scopes.
- [DONE] Add Redis-backed rate limiting and fail-closed behavior to public career endpoints.
- [DONE] Add Redis-backed rate limiting and fail-closed behavior to staff login.
- [DONE] Add expiring staff sessions with server-side JWT expiry validation.
- [DONE] Add audit events for user, candidate, assignment, attendance and submission changes.
- [IN PROGRESS] Verify retention, deletion and recovery policies for candidate personal data; configurable read-only retention audit is implemented, while deletion/anonymization awaits an approved policy and legal-hold process. `RETENTION_POLICY_TEMPLATE.md` is ready for business/legal completion; it is non-enforcing.
- [IN PROGRESS] Provision an approved private Oracle resume volume of at least 50 GB and migrate/verify the existing resume files before the library grows; the latest read-only host check reports a 30 GB root filesystem with approximately 6.5 GB free and no dedicated resume mount.

## P1 — role-first product experience

- [DONE] Generate role-specific navigation and direct-route guards.
- [DONE] Build role-specific Admin, HR Lead and HR Executive dashboard surfaces.
- [DONE] Enforce HR Executive restrictions on client/role writes and candidate deletion.
- [DONE] Build HR Lead team task/reassignment dashboard API and dashboard view.
- [DONE] Add Oracle aggregate recruitment-data read contract and cutover-aware frontend data loading.
- [DONE] Bound the Oracle recruitment bootstrap payload and return exact grouped client rollups so Clients totals remain correct when high-volume compatibility rows are truncated.
- [DONE] Route Oracle-configured role and candidate mutations through Oracle APIs.
- [DONE] Bound and index candidate timeline retrieval for large histories.
- [DONE] Add workload indexes for application queues, interviews, role status, client submissions and dashboard ordering.
- [DONE] Normalize empty resume-search filters and index dedicated skill/role/company substring filters.
- [IN PROGRESS] Enforce HR Lead team scope and HR Executive assigned-candidate scope in every endpoint; the current reusable live matrix covers 19 read-only surfaces per role (57/57 passed), mutation boundaries pass 36/36 safe checks (12 per role, including user safeguards), and backend regressions cover populated-scope logic. The live populated-scope verifier currently cannot exercise production relationships because `kris` has no assigned applications/tasks; no synthetic production data will be created solely for QA.
- [DONE] Add task completion and reassignment actions with assignee role validation.

## P1 — unified recruitment platform

- [IN PROGRESS] Choose and execute one PostgreSQL source of truth for Vercel and Oracle; Oracle is documented as the approved production authority, while controlled data migration/cutover remains outstanding.
- [DONE] Complete Oracle equivalents for clients, roles, candidates, authentication and attendance or implement a secure API gateway.
- [DONE] Add Oracle staff-account/role registry and username/password auth surface; the four active identities (`admin`, `kris`, `sach`, `sarath`) and their Admin/HR Lead/HR Executive roles are live and login-verified. Broader legacy-data retirement remains tracked separately.
- [DONE] Add Oracle daily HR attendance API with leave validation and audit events.
- [DONE] Add Oracle client master API with role-linked deletion protection.
- [DONE] Protect client-linked submissions, placements, recruiter tasks and communications with database foreign keys and deletion guards.
- [DONE] Protect staff attendance ownership and historical attribution during account deletion.
- [DONE] Prevent role deletion from cascading away client-submission or placement history.
- [DONE] Validate task and communication linked references before database inserts.
- [DONE] Add Oracle role lifecycle API with full recruitment fields and linked-history deletion protection.
- [DONE] Add Oracle application queue, interview updates, manual assignment and attendance/workload-based auto-assignment.
- [DONE] Add Oracle client submission response workflow with role protection and timestamps.
- [DONE] Add lightweight candidate/client contact notes inside record details, with channel/date capture and role-scoped persistence; the former standalone Communications screen is retired from navigation.
- [DONE] Add read-only Neon/Oracle cutover preflight and explicit staff migration utility.
- [DONE] Link career applications, candidate profiles, resume records and application history transactionally.
- [DONE] Add multipart public career resume intake with bounded validation, fingerprint deduplication, background processing and compatibility fallback for older API deployments; Oracle rollout and no-data route verification passed.
- [DONE] Prevent duplicate candidate applications for the same role at API and database levels.
- [DONE] Add paginated search, authenticated PDF.js preview and HR profile review/edit workflow.
- [DONE] Add matching UI with score components, matched skills, missing skills and reasons.
- [DONE] Add client submission workspace with duplicate prevention, candidate summaries and role-protected response tracking.

## P2 — operations and analytics

- [DONE] Add Excel/CSV import and export with validation and dry-run preview.
- [DONE] Add CSV candidate import with validation, duplicate detection and dry-run preview; reporting already provides CSV export.
- [DONE] Add offer, joining, placement, replacement and revenue records.
- [DONE] Add invoice/payment tracking data and APIs.
- [DONE] Add responsive placement and revenue management UI.
- [DONE] Add Oracle-backed team productivity report with date range, task, candidate and submission metrics.
- [DONE] Add in-app notifications and reminders for overdue/due-today tasks and scheduled interviews; external messaging remains intentionally unconfigured.
- [DONE] Add authenticated internal team chat with persistent messages, unread/read state and chat notifications for Admin, HR Lead and HR Executive users.

## P3 — quality and operations

Current QA count: 289 frontend tests across 35 files and 359 backend tests pass in the latest complete release gate. The longer test-coverage entry below retains historical wording for traceability.

- [DONE] Bound independent internal list reads and public career-role listings to protect response size and database/API performance; aggregate recruitment data remains complete and high-volume application/placement/submission screens now have opt-in pagination.
- [DONE] Add a scoped single-application read so candidate updates do not download the complete application queue.
- [DONE] Stream job matching and retain only top recommendations to reduce candidate-table memory pressure.
- [DONE] Add an opt-in paginated application-queue API contract with total counts for high-volume consumers.
- [DONE] Wire application-queue pagination into the Oracle Candidates screen with status filtering and navigation controls.
- [DONE] Wire client-submission pagination into the Oracle Submissions screen with total counts and navigation controls.
- [DONE] Wire placement pagination into the Oracle Placements screen with total counts and navigation controls.
- [IN PROGRESS] Expand frontend component and API integration tests; API-client contracts, LoginPage success/throttle states, Work Hub landmark coverage, Work Hub task-creation and linked-timeline success/failure handling—including client-link selection behavior—Settings admin controls—including duplicate-username, creation, deletion, branded confirmation failure handling, conservative storage-capacity status, read-only retention CSV export and recoverable load failure—attendance return-for-update/2027-holiday invariants, compact Attendance selection/focus-state coverage, HR Lead/HR Executive attendance approval scope, personal task/interview notification scope, one-action HR Lead pending-queue approval and batch-failure queue preservation, pre-database approval validation and HR Executive authorization, client-side empty/duplicate/oversized approval validation, the retired Communications-route redirect, Oracle PDF.js range-preview contract including unassigned-resume denial and expired-session handling, Roles workflow coverage (including resume-upload retry preservation and existing resume profile reuse), role-specific navigation, shared status/aging badge behavior, automatic candidate assignment, endpoint authentication, public Careers failure-state coverage, multipart career upload/fallback coverage, role-first resume-backed candidate intake, friendly unsupported-resume validation, conservative resume-label extraction coverage, Admin presence-table accessibility semantics including automatic Away versus manual override, auditable Admin presence overrides, active-workspace semantic column-header coverage, placement lifecycle failure handling, client-response failure handling, client-sharing checklist enforcement, floating Team Chat bubble/popup behavior with unread counts, persistent incoming-message alerts including cold-load unread previews, duplicate-notification prevention, stale-refresh protection, hidden-tab polling pause, immediate foreground refresh, visibility-aware and near-bottom-aware refresh, older-message scroll preservation, visible-tab presence-heartbeat recovery, candidate-page/dashboard/attendance/notification load-retry recovery, whitespace-only Team Chat message rejection, keyboard-safe popup focus behavior, client keyboard row selection/edit success, client role-creation retry preservation, fixed popup no-margin-shift behavior, keyboard-only focus styling and the shared route-aware page-heading contract are implemented, with broader mutation-heavy workflow coverage outstanding (289 frontend tests currently pass across 35 files); latest backend regression coverage stands at 359 tests after the explicit resume-label regression.
- [IN PROGRESS] Add Playwright smoke and role-isolation suites; `infra/verify-live-ui.ps1` provides a repeatable environment-secret-based verifier with explicit Chrome/Firefox/WebKit/Edge selection, covering the authenticated Dashboard landing page plus all eleven secondary internal routes, mobile overflow, role guards, Careers loading and floating non-overlapping Team Chat bubble/popup geometry. Its explicit `-PublicOnly` mode covers public login/Careers/accessibility/responsive checks without bypassing the authenticated matrix. `infra/verify-live-api.ps1` adds 35 read-only Oracle response-contract checks across all three roles and now requires both resume-storage readiness gates. The corrected Chrome run passes 12 internal routes, 3 mobile routes, 49 responsive checks, 2 role checks, 3 destructive-dialog checks, storage-capacity handling and Careers loading with zero internal console/page errors; expected Oracle capacity 503 and Careers protection 403 responses are filtered explicitly. Fresh live API contracts pass 35/35 and role isolation passes 57/57; mobile overflow and heading audits pass, attendance QA passes at desktop and 390×844, mutation boundaries pass 36/36, and live public Careers smoke confirms 27 roles, filtering and the application form.
- [IN PROGRESS] Add load tests for search and bulk resume intake; `infra/benchmark-search.py` provides a repeatable read-only authenticated burst and `infra/benchmark-bulk-upload.py` now provides an explicitly acknowledged, synthetic staging-only multipart burst. The bulk harness refuses the live `theclosinggap.net` and `vercel.app` hosts, requires `--allow-staging`, uses environment-only credentials, reports request/file counts and latency percentiles, and never runs against production by default. Candidate search pages now reuse a role/user-scoped in-memory result for 10 seconds and invalidate after candidate/resume/application writes; intermittent cold-start variance remains tracked and warm search meets the 500 ms p95 target. A real bulk-upload run remains gated to an approved disposable staging database.
- [IN PROGRESS] Add backup/restore verification and health monitoring; Oracle backup creation, checksum/archive-safety validation, timer freshness and a disposable staging restore rehearsal pass, while off-host replication remains outstanding.
- [DONE] Add Oracle PostgreSQL/private-resume backup script, self-verifying daily timer and restore runbook; disposable restore rehearsal passed, while off-host storage remains outstanding.
- [IN PROGRESS] Verify mobile, accessibility and cross-browser behavior; authenticated Chrome/Firefox/WebKit/Edge route smoke, live attendance QA at desktop and 390×844, public careers smoke, route overflow/heading audits, one-main-landmark/accessible-name/image-alt checks, reduced-motion preference verification, authenticated skip-link/Team chat keyboard focus, public careers skip link, labelled team-chat dialog/log, keyboard close behavior, resume modal focus/dismissal, shared client/role/candidate modal focus trapping, custom-overlay focus trapping, semantic column scopes across active data tables and the Admin availability table caption/name/busy-state contract, and the Admin Settings storage-capacity state contract now pass. The shared route-aware heading fix and conservative storage-capacity Settings state are live on `c840e3a`; broader keyboard/accessibility certification remains outstanding.
- [DONE] Run automated hosted continuity smoke on every `main` push, with scheduled and manual triggers retained; the release workflow verifies Vercel, Hostinger, Oracle readiness, legacy API retirement, protected-route authentication and CORS boundaries.
- [DONE] Re-run the current production regression gate: frontend 35 test files / 266 tests and backend 352 tests pass across the 19-check release gate; the only test output is the known ErrorBoundary failure-path logging and one existing pytest-asyncio deprecation warning. Hosted continuity, live API contracts, role isolation and mutation boundaries pass without production mutations. The current Vercel deployment is Ready/Production Current and aliased to `truhyre.theclosinggap.net`.
- [DONE] Re-run the live 19-surface role-isolation matrix after the Admin credential reset: 57/57 assertions passed with no production mutations.
- [DONE] Extend and run the live mutation-boundary verifier for user-management safeguards: 36/36 safe assertions passed with no production mutations.
- [DONE] Re-run the read-only Oracle backup freshness gate: checksum, PostgreSQL dump readability, resume-archive safety and 36-hour freshness all passed; off-host replication remains intentionally open.
- [DONE] Run production dependency security audits: JavaScript production dependencies and Python backend requirements both report no known vulnerabilities.
- [DONE] Ensure dashboard charts expose numeric context: monthly activity now has a visible totals summary in addition to chart labels; chart regression and full frontend suite pass.
- [DONE] Verify the dashboard chart release on the custom Vercel domain: current deployment is Ready and the local/live bundle hashes match.
- [DONE] Re-run hosted continuity after the dashboard release: all DNS, shell, Oracle readiness, CORS, protected-route and legacy-retirement checks passed.
- [DONE] Perform a rendered live dashboard smoke after the chart release: Admin login, chart labels, numeric totals, navigation shell and branded layout all verified.
- [DONE] Fix and test monthly chart chronology so trends read oldest-to-newest regardless of API result ordering; focused and full frontend QA pass.
- [DONE] Promote and verify the chronological chart-order and monthly aggregation fixes: Vercel deployment is Ready/Current, local/live bundle hashes match, and rendered month labels are chronological.
- [DONE] Optimize dashboard monthly aggregation to a single pass and include completion-only months; focused/full frontend QA, lint and build pass.
