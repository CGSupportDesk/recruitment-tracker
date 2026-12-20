# truhyre Progress

## Current baseline

Last verified in this session:

- React/Vite frontend builds successfully.
- ESLint passes.
- Python backend modules compile.
- Existing internal Vercel API routes cover Neon-backed clients, roles, candidates, attendance, auth and user administration.
- Oracle backend contains queued PDF/DOCX extraction, full-text/trigram search, matching, submissions, tasks and communications.
- Career hostname routing and Oracle public career endpoints have been added.
- Admin password update, deletion safeguards and username uniqueness have been added.
- Admin username uniqueness is now race-safe: database insert conflicts are mapped to a clear `409` response and covered by regression tests.
- Resume previews now honor single HTTP byte-range requests while retaining private, no-store headers; the range path is covered by an API regression test.
- Public careers role listing now shares the fail-closed rate-limit dependency used by public upload and application submission.
- Manual application intake now reuses matching candidate profiles and blocks duplicate role applications, with a regression test for normalized email matching.
- Client submission intake now rejects unknown or mismatched role/client/resume references before creating history records.
- Candidate search now supports an indexed applied-role filter in addition to full-text name, skills, companies, education, certifications and keywords.
- Internal PDF previews now use PDF.js range loading against the private authenticated endpoint, reducing initial transfer for supported documents.
- Resume intake now validates PDF magic bytes and DOCX ZIP structure before creating/storage-linking candidate resumes.
- Candidate profile review edits now enforce duplicate email/phone conflict checks in the Oracle API.
- Resume extraction duplicate checks now build predicates only for non-empty extracted identifiers, and the worker test module now supplies its own required environment.
- Backend CI now installs and runs `pip-audit` against development dependencies; local execution was not completed because the package-index lookup stalled.
- Role-specific navigation and dashboards have been added for Admin, HR Lead and HR Executive.
- HR Executive client/role writes and unassigned candidate deletion are now blocked server-side.
- The legacy Vercel career POST/upload path now returns `410 Gone` so confidential resumes are not stored in public Blob storage.
- Oracle HR Executive scope now limits candidate search/profile/resume preview to owned or assigned candidates and limits related submissions/tasks/communications.
- Oracle resume uploads now record an owner for HR Executive uploads; migration `003_candidate_owner_scope.sql` is idempotent for existing databases.
- Vercel candidate assignment now accepts only HR Executive targets, attendance accepts only HR team targets, and HR Executives cannot reassign their own Oracle tasks.
- Resume Database now exposes authenticated PDF.js previews with page navigation; resume bytes are fetched with the signed-in bearer token and rendered locally.
- Resume Database search now supports bounded pagination and HR review/edit of extracted candidate profile fields.
- Removed the unused Vercel Blob dependency and updated runtime dependencies; production dependency audit reports zero vulnerabilities.

## Current risks

- The application has two partially overlapping data planes: Vercel/Neon and Oracle/PostgreSQL. A production cutover must establish one source of truth.
- The legacy Vercel career upload is retired; the Oracle career path still needs authenticated/signed resume preview verification.
- Automated QA now includes extractor and explainable-matching tests, plus lint/build/compile checks.
- Vercel commercial eligibility is unresolved; the available team was observed on the Hobby plan.
- Oracle now includes `staff_users`, username/password login, `/api/auth/me`, and admin user CRUD with duplicate username and last-admin safeguards.
- Added `backend/scripts/cutover_preflight.py`; default mode is read-only and `--apply-staff` is an explicit, backup-gated staff-only migration.
- Added `infra/backup-oracle.sh` with PostgreSQL dump, private resume archive, SHA-256 manifest and retention controls; no production backup was run.
- Added Oracle `audit_events`, admin-only audit retrieval, and event recording for identity, resumes, candidates, roles, submissions, tasks and communications.
- Added configurable Redis-backed public career rate limiting with fail-closed behavior when Redis is unavailable.
- Added server-side authorization regression tests for staff role guards and HR Executive candidate ownership/assignment scope.
- Validated task assignees server-side so only existing HR Lead or HR Executive accounts can receive work.
- Added Oracle daily attendance persistence/API with absent defaults, half-day statuses, mandatory leave remarks, and Vercel-to-Oracle client routing when `VITE_API_BASE_URL` is configured.
- Added Oracle client master persistence/API with Admin/HR Lead write controls and protection against deleting clients linked to roles.
- Expanded Oracle roles with full lifecycle fields, list/update/delete APIs, client validation, and protection against deleting roles with applications or client submissions.
- Added Oracle application queue with role-scoped visibility, interview/status updates, manual assignment, and automatic assignment to present executives with the lightest active workload.
- Added Oracle client submission response/status updates with Admin/HR Lead controls and automatic response timestamps.
- Added an HR Lead team command-centre endpoint and dashboard task queue with validated executive reassignment.
- Added an Oracle aggregate recruitment-data endpoint and routed the frontend data loader to it when Oracle is configured, preventing stale/blank legacy `/api/data` reads during cutover.
- Added audited Oracle placement lifecycle records for offers, joining, placement, replacement windows, fees, invoices and payments.
- Added role-level matching UI with ranked scores, component labels, matched skills, missing skills and explainable reasons.
- Added responsive placement workspace for creating and updating offer, joining, replacement, invoice and payment records.
- Added bounded candidate CSV import parsing with validation, duplicate detection, dry-run preview and manual-review flags for imported profiles.
- Added candidate event timeline recording and scoped history retrieval for profile, application, assignment, submission and communication changes.
- Added a Candidates-page history modal using the Oracle candidate identifier from aggregate data.
- Routed Oracle-configured role and candidate mutations through the Oracle API, including manual applications and audit-preserving application retention.
- Bounded candidate history reads to 500 events and added a candidate/date composite index.
- Unified HR Executive visibility checks for candidate-linked tasks and communications, preserving unlinked client work items; added authorization regression coverage.
- Improved the shared frontend API error boundary to preserve Oracle `detail` messages and recognize both Neon and Oracle health providers.
- Added a non-destructive Oracle backup verifier for checksums, PostgreSQL dump readability and resume archive readability; no restore or production data was touched.
- Added a role-protected Oracle team productivity report and connected it to the Reports page with date filters and CSV export.
- Added configurable, admin-only read-only candidate retention auditing; no destructive deletion or anonymization was introduced.
- Added ASGI route contract tests and hardened FastAPI startup by lazily creating the database engine and serializing task/communication responses explicitly.
- Ran a Playwright CLI smoke against the local Vite app; the setup screen rendered successfully with no application console errors, and the dev server was stopped cleanly.
- Verified the setup screen at 375x812 and 1440x900; both viewports had equal `scrollWidth` and viewport width, with no horizontal overflow.
- Added Oracle Compose API readiness healthcheck and made Caddy wait for a healthy API before starting.
- Added an explicit-target, token-gated candidate search load harness with p95 threshold enforcement.
- Added the internal Client Submissions workspace with Oracle create/list/update integration, duplicate pre-checks and HR Lead/Admin response controls.
- Reordered role-filtered navigation so Dashboard/My Day, candidate intake, submissions, operational setup, placements, attendance and reporting follow the recruitment workflow hierarchy.
- Remediated dependency audit findings by upgrading FastAPI/Starlette transitively, python-multipart and PyJWT, and separating test-only Python packages from the production image.
- Re-ran frontend and backend dependency audits after remediation: npm reported zero high-severity production findings and pip-audit reported no known vulnerabilities.
- Added explicit accessible names to daily attendance and client-submission controls and updated QA/bug tracking for the remaining authenticated browser suite.
- Corrected the root README and example environment to make Oracle the production source-of-truth path and clearly label Neon/Vercel routes as legacy migration surfaces.
- Expanded the read-only cutover preflight to inventory every Oracle production table and report missing target tables explicitly.
- Added public resume upload regression coverage for pre-decode encoded-size rejection and filename/type validation; backend suite is now 29 passing.
- Added a bounded CSV import read and regression coverage so oversized imports return 413 instead of being silently truncated.
- Added short-lived signed resume-upload tokens and frontend integration so public applications cannot rely on an untrusted candidate ID alone; backend suite is now 32 passing.
- Added an 11-case API role-isolation matrix covering Admin, HR Lead and HR Executive boundaries; backend suite is now 43 passing.
- Added six frontend Vitest/jsdom tests for API-client and LoginPage contracts, wired `npm test` into CI, and verified npm audit reports zero findings.
- Aligned career resume file filtering with backend support and hardened the authenticated single-resume endpoint to return 400 for unsupported types.
- Added a personal Oracle notifications endpoint and header reminder popover for overdue/due-today tasks and scheduled interviews.
- Added `infra/restore-rehearsal-oracle.sh`; it verifies backup artifacts and restores only to explicitly confirmed staging-style database/storage targets. No restore was executed.
- Added `/ready` dependency checks with 200/503 semantics for PostgreSQL and Redis and updated Compose/Caddy startup gating to use it.
- Added and model-aligned workload indexes for application assignment/status/interview queries, role status ordering, submission history and dashboard recency.
- Hardened resume search so blank filters do not trigger broad wildcard scans; added trigram indexes for dedicated substring fields and unit coverage.
- Added and unit-tested `backend/scripts/apply_migrations.py`, which applies pending SQL migrations in order and records them durably; no live database was changed.
- Tightened migration readiness: `/ready` now requires a populated schema ledger, cutover preflight inventories it, and dry-run migration inspection remains non-mutating.
- Hardened the search benchmark against accidental production targeting and added target-validation tests.
- Added `backend/scripts/load_bulk.py` for safe staging bulk-resume validation and execution; no external upload was run.
- Added staff-login rate limiting with separate quota/window settings and regression coverage for quota enforcement.
- Added expiring staff JWT sessions with configurable lifetime and expired-token regression coverage.
- Connected API 401 responses to frontend session reset/login recovery and added client regression coverage.
- Covered the direct authenticated PDF-preview request with the same 401 session reset behavior.
- Re-ran local Playwright startup smoke at 375x812; setup screen rendered with zero browser errors, and the temporary Vite server was stopped cleanly.
- Added regression coverage for legacy API JWT error mapping and prevented expired-token details from leaking in responses.
- Hardened the HR Lead dashboard against partial/failed team API loads and reassignment failures.
- Added role-dashboard component tests for HR Lead and HR Executive API failure handling; frontend suite now has 13 passing tests.
- Added API-level bulk resume count enforcement and regression coverage before database access.
- Fixed the HR Lead team-list authorization mismatch and added Admin/Lead/Executive route coverage.
- Added automated dependency vulnerability gating to the frontend CI job.
- Made `truhyre.theclosinggap.net` and `careers.theclosinggap.net` route directly to the Oracle API origin, with legacy routing retained only for localhost development.
- Added routing regression coverage for both hosted domains and configured staging origins.
- Reconciled release documentation with the actual pre-cutover state; no staging restore, production cutover or deployment approval is being represented as complete.
- Corrected provider-aware setup guidance for hosted Oracle failures.
- Updated the visible Admin deployment panel to match the Oracle/Vercel/Hostinger boundary.
- Added worker failure-state handling and regression coverage for unexpected resume parser exceptions.
- Added provider-aware setup-screen regression coverage; frontend suite now has 15 tests.
- Switched Oracle-hosted frontend startup from liveness-only `/api/health` to dependency-aware `/ready` checks.
- Hardened backup retention cleanup against broad paths and invalid retention configuration.

## Latest commits

- `0f71a87` Validate recruiter task assignees.
- `f1b53cb` Add authorization regression coverage.
- `8ba630b` Add public career rate limiting.
