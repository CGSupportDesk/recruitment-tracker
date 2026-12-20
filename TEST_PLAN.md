# truhyre Test Plan

## Current checks

- Latest backend run: 176 tests passed, including reviewed-field preservation during uncertain resume reprocessing, security-header, placement pagination and streamed top-match retention coverage.
- Latest full regression run: 187 backend tests and 86 frontend tests passed; application queue default and paginated paths, bounded candidate search filters, enrolled-name user validation, staff ownership deletion protection, role/client and core ownership foreign-key migrations, Candidates screen, Client Submissions, Placements pagination, Clients, Roles/matching, App route authorization, accessible auth/admin feedback, session-scoped token storage, resume reprocessing integrity, duplicate resume upload races, completed-extraction career application timing, application assignment transitions, task context authorization, serialized migration execution and Daily HR Command Centre workflow contracts are covered.
- Candidates screen, Client Submissions and Placements pagination, Clients, Roles/matching, role/candidate creation, App route authorization and Daily HR Command Centre workflows, status filtering and navigation build/lint verification pass; authenticated browser execution remains pending.

- `npm run lint`
- `npm run build`
- Dependency audit: the exact CI commands (`npm audit --audit-level=high` and `python -m pip_audit -r backend/requirements-dev.txt`) currently report no known vulnerabilities.
- `npm test` (Vitest/jsdom App route authorization, API-client session-scoped storage and persistent-token rejection, direct Oracle application lookup contract, legacy Vercel production fail-closed guard, startup API-unavailable retry state, DashboardPage chart-label rendering, role-specific navigation policy and unauthenticated policy, header-search navigation interaction, same-route candidate search refresh, legacy Neon schema/privacy compatibility and aggregate scope, role payload preservation for skills/qualifications, recoverable client-form API errors, Executive command-centre task completion, authenticated PDF preview URL/range contract and expired-session recovery, protected resume retry contract, Oracle readiness routing, legacy JWT mapping, LoginPage, role-dashboard failure-state, provider-aware setup including local provider-neutral copy, placement-control accessibility, client/role keyboard interaction, inline candidate-control accessibility, admin settings role-isolation, read-only retention audit panel and retention-service failure resilience, HR Lead command-centre partial-outage resilience, placement-workspace partial-outage resilience, Reports stale-data clearing and unavailable productivity state, attendance leave-validation/save workflow, communication history load/target validation/save workflow, bounded communication-history API query and offset pagination contracts, communication history Load more workflow, protected retention-audit API-client contract, career application submission/error/reset, Oracle career upload path, placement create/update workflow, placement pagination navigation, Clients screen detail/filter/create/delete/error workflow, Roles status/explainable matching and role/candidate creation workflow, Daily HR Command Centre metrics/task completion/interview/error workflow, ReportsPage control/date-filter/CSV-export behavior, client-submission creation/duplicate/response, candidate pipeline update including HR team-directory failure resilience, global notification failure-state, and resume database review/retry/preview coverage; 86 tests passing)
- `python -m compileall -q backend/app backend/scripts`
- `python backend/scripts/apply_migrations.py --help`
- `pytest backend/tests` (182 passing; includes uncertain resume reprocessing preservation of reviewed profile fields, completed-extraction career application timing, concurrent duplicate resume upload conflict and artifact cleanup, application unassignment state transition, task candidate/role/client context authorization, default and paginated application queue paths, serialized resume retry transitions, serialized migration execution, security-header configuration checks, concurrent public and HR manual application duplicate-conflict rollback, PostgreSQL-aggregated retention audit counts, bounded public career-role listing, bounded primary list reads for staff, clients, roles, submissions, placements, notifications and command-centre data, backup archive rejection of traversal, links and special filesystem entries, bounded task/team-command-centre reads with complete workload counts, storage-failure transaction rollback, unexpected per-file bulk resume failure continuation, database-failure resume artifact cleanup and storage path containment, an unauthenticated matrix for every protected GET surface, active-staff JWT existence/role validation, password-reset session revocation, HR Executive client/role/communication/task/submission/placement scope, private-field redaction, password-hash response redaction, placement client-scope enforcement and role-lifecycle integrity including null-client clearing, role-client inheritance for submissions and placements, shared-date migration/manual-intake parity, task-status, public email/phone duplicate warning and role-create/application-status/public-career contract validation, expiring-token/auth rate limiting, migration/readiness validation, indexed applied-role search, weighted profile-field ranking, search/bulk benchmark safety, bulk-upload count enforcement, PDF/DOCX content-signature validation, candidate profile duplicate-identity checks, worker identity/path/queue-failure safety and failure-state handling, HR resume retry and duplicate-queue prevention, search filter normalization, manual-application candidate deduplication, client-submission relationship validation, public career listing rate-limit enforcement, invalid/expired/candidate-bound application-token authorization, identity-mismatch duplicate application rejection, team-list scope coverage, private resume byte-range responses, anonymous private-endpoint rejection, storage cleanup, labeled and section-heading structured-field extraction, an expanded role-isolation matrix including team views and Admin deletion safeguards, communication persistence/audit/target validation, bounded communication-history validation, Admin retention success-path metrics and disabled-deletion behavior, and cutover confirmation/target policy coverage)
- `git diff --check`
- Accessibility spot check: global, client and role search controls have explicit accessible names.
- Vercel deployment-header JSON parse validation; production response-header verification remains pending on an accessible staging deployment.
- Vercel header configuration now includes HSTS; production response-header verification remains pending on an accessible staging deployment.
- `npm audit --omit=dev --audit-level=high` and `pip-audit -r backend/requirements.txt` (plus the CI development-dependency audit)
- Playwright CLI smoke: local Vite app loads `/` and renders the configured/setup or API-unavailable state without application console errors; latest desktop and mobile smoke at 375x812 pass, while authenticated staging journeys remain pending for a configured staging environment.
- `python backend/scripts/load_search.py` provides an explicit-token staging benchmark and enforces the p95 indexed-search target.
- Local CLI validation confirms both `load_search.py --help` and `load_bulk.py --help` are executable; no staging credentials or production endpoint were used.
- Operational guard smoke: `bash -n` passes for all Oracle backup/verification/restore scripts; backup refuses missing credentials, restore refuses non-`STAGING_ONLY`, the verifier refuses missing backup artifacts, and the search benchmark refuses a non-staging host without explicit approval. No staging restore or benchmark was executed.
- Live local API smoke: Uvicorn started successfully, `/health` returned `status=ok`, and `/ready` returned HTTP 503 with explicit database/migration/Redis `unavailable` checks because no local dependencies were provisioned.
- Latest operational guard run verified all four Oracle shell scripts with `bash -n`; refusal paths for missing backup credentials, invalid restore confirmation and missing backup directory passed. No staging restore or benchmark was executed.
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
- Pending: authenticated Admin, HR Lead and HR Executive journeys against a running Oracle API.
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
