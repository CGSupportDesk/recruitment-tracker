# truhyre Blockers

## Active blockers

### B-007 — Vercel production deployment quota / stale alias

- Severity: Medium
- Status: BLOCKED TODAY — code is pushed; production deployment quota exhausted
- Affected areas: hosted internal app alias and Briefcase AI assist.
- Evidence: authenticated Vercel CLI access is working for the existing `recruitment-tracker` project. The current custom-domain alias points to a ready deployment built from older commit `d2c4543`; browser QA shows Briefcase calls `https://truhyre.theclosinggap.net/api/v1/ai/assist` and receives HTTP 405. A deployment from the current source built successfully, but Vercel rejected promotion/deployment with `api-deployments-free-per-day` after more than 100 deployments.
- Security posture: neither API key is committed to Git or browser code. The Oracle private environment was configured; Vercel keys remain unset until a valid deployment credential is available.
- Next action: after the free deployment quota resets, deploy/promote the current `main` build and re-run the browser Briefcase smoke. No billing upgrade is required or authorized.
- Code-side quota mitigation: the Vercel function surface was reduced from 14 files to exactly 12, the Hobby-plan function limit. A retry after this change was accepted through upload but stopped at the already-exhausted `api-deployments-free-per-day` gate before build evaluation. Retry once that 24-hour window resets.
- Oracle update: the private environment contains both keys and the model `openai/gpt-oss-20b`; both providers were exercised through the authenticated Oracle route. Groq returned HTTP 403 with Cloudflare code `1010` from the Oracle VM for both keys, so the guarded fallback is functioning but the provider is rejecting the Oracle egress IP. The keys were not exposed in logs or committed to Git. This is an external provider/network restriction, not a frontend or authentication defect.
- Next action: keep AI optional and fail closed in the UI; use a valid Vercel deployment or another approved server-side egress for Groq if AI assistance is required in production. Do not expose the keys in browser code.
- Continuity update: deterministic local assistance is deployed to Oracle; authenticated Oracle AI returns `local-fallback` when Groq is rejected by Cloudflare. The Vercel CLI is authenticated as the existing team, but the free deployment quota is the current external limit.
- Browser evidence: dashboard login, chart labels/numbers and Briefcase page render correctly on the current alias; the Briefcase AI action still shows `Request failed.` because the internal alias has not advanced to the Oracle-routing bundle. The careers portal is separately cut over and verified against the Oracle API.

### B-001 — controlled Oracle source-of-truth cutover incomplete

- Severity: High
- Status: IN PROGRESS pending controlled migration/cutover
- Affected areas: internal API, Oracle API, career applications, candidate search, reporting
- Evidence: Oracle PostgreSQL is the approved production authority, but the legacy Vercel/Neon data plane still exists and is temporarily serving continuity traffic while the hosted internal frontend cutover remains incomplete. The Hostinger careers portal has now been cut over to Oracle.
- Attempted: documented the Oracle-authoritative architecture, added hosted Oracle routing, cutover preflight and staff migration utilities, and completed local contract/role-isolation QA.
- Risk: independent databases can show different roles, candidates and applications.
- Next action: migrate staff identities, switch the hosted internal frontend/API contract, and verify parity before retiring the legacy Neon path. The careers portal contract is already switched and live.
- Resume-import note: validation found 5,641 source files, 5,549 unique supported PDF/DOCX files, 92 exact duplicates and approximately 1.56 GB. Profile extraction/import tooling is ready; binary ingestion is held for Oracle private storage so the free Neon PostgreSQL project is not exceeded.
- Live parity evidence: Oracle now contains 7 clients, 28 roles and all 42 legacy applications. Oracle currently reports 44 applications because two clearly labelled QA records were created during live-write and duplicate-protection verification; one is marked rejected with a QA note. Oracle `/api/careers` exposes 27 roles whose source status is `Open`; the one `On Hold` role remains internal. Resume binaries, staff identity parity and final hosted frontend/API cutover remain outstanding.

### B-002 — commercial Vercel eligibility

- Severity: High for commercial production
- Status: BLOCKED pending plan/account change
- Evidence: authenticated Vercel CLI reported the available team plan as Hobby.
- Attempted: verified account/team metadata without changing billing.
- Current free-state note: the user explicitly prohibited payment or upgrades. The existing Hobby project is serving `truhyre.theclosinggap.net` over HTTPS, but commercial eligibility for a business production workload remains unverified.
- Next action: obtain a business/commercial eligibility decision before treating this free Hobby deployment as the final commercial production arrangement; do not upgrade or incur cost automatically.

### B-003 — external infrastructure access

- Severity: High for live cutover
- Status: IN PROGRESS — Oracle deployment is healthy; hosted frontend cutover remains pending
- Affected areas: Hostinger careers hosting, Oracle VM, DNS, TLS and Vercel custom domain.
- Evidence update: the approved Oracle VM exists at `129.203.56.175` on the Always Free micro shape and the API is healthy at `https://api.theclosinggap.net`. The Hostinger careers portal now serves the current Oracle-routed bundle from its verified careers directory; the Vercel internal alias remains on an older deployment. As a continuity measure, the existing Neon/Vercel API path remains active for the internal alias while Vercel quota is recovered; Oracle remains the planned source of truth.
- Latest evidence: Oracle console shows `ERR_CONNECTION_CLOSED` and SSH to `129.203.56.175:22` times out. The hosted continuity path now persists client submissions, communications and placements in Neon and serves applications through the existing Vercel function; this does not remove the Oracle source-of-truth/cutover requirement.
- Fresh recheck: on 23 Dec 2026, SSH to `129.203.56.175:22` again timed out during banner exchange. The Oracle console still reported `Stopping` after the authorized normal reboot; no deployment or package installation was attempted against the unresponsive guest.
- Latest Oracle capacity check: the console offered `VM.Standard.A1.Flex` at 1 OCPU/6 GB and marked it Always Free-eligible, but its cost estimator displayed `$2.76/month` with the default 50 GB boot volume. Reducing the boot-volume field to 20 GB produced a validation error because the selected image requires at least 50 GB, while the estimator still displayed `$1.17/month`. The creation form was cancelled; the instances list confirms that only the original `truhyre-api` VM remains. Because the project is constrained to zero-cost resources, no paid plan, upgrade, new VM, termination, reboot, or data deletion was selected.
- Fresh network recheck: TCP probing reached port 22, but SSH did not complete its protocol banner within 10 seconds. Ports 80, 443 and 5432 were not reachable, and `https://api.theclosinggap.net/ready` timed out. This is not sufficient evidence that the guest is healthy or safe to deploy to; the guarded native deployment path is prepared but has not been executed.
- Deployment attempt update: the native installer was started after the VM returned to `Running`. The combined DNF transaction was killed by the 1 GB memory limit; a single `postgresql-server` retry with weak dependencies disabled also stalled DNF and made SSH stop completing its banner. At the time of the retry, the guest had approximately 500 MiB RAM, 944 MiB swap and 24 GiB free root disk; Python 3.9 was already present, but PostgreSQL, Redis and Caddy were not. The Oracle console was used to initiate another normal reboot. No PostgreSQL, Redis, API service or resume data was successfully installed on the guest.
- Latest recovery attempt after SSH returned: the guarded installer reached the guest, but DNF spent the full bounded timeout loading Oracle repository metadata and installed nothing. A direct exact-RPM transaction then caused another temporary guest freeze; SSH recovered afterward. A 2 GiB swap file (`/swapfile-truhyre`) was added on the existing boot volume to reduce memory pressure. No PostgreSQL, Redis, API service or resume data was successfully installed, and no paid resource or shape change was made.
- Recovery follow-up: the normal reboot remained in `Stopping`; the Oracle console then returned `Too many requests for the tenant` when a force-reboot request was attempted. The instance remains the single existing `VM.Standard.E2.1.Micro` resource and SSH still fails during banner exchange. No further OCI mutation will be attempted until the tenant operation state clears.
- Resumed recovery attempt: the console later showed the same VM as `Running` and SSH succeeded. A reduced prerequisite install (`git`, `python3-pip`, `python3-devel`, `libmagic`, weak dependencies disabled) was started, but the 1 GB guest stopped responding during the DNF transaction and SSH again timed out. The console still reports `Running`, but the guest is not responsive. No application, database, paid resource, or production cutover change was completed.
- Latest recovery attempt: after the guest became unresponsive again, the logged-in OCI console accepted a normal reboot with force reboot unchecked. The instance has remained `Stopping`; OCI now disables both Stop and Reboot actions while the operation is in progress, and SSH still times out. No package installation, data migration, paid resource, or destructive action was performed.
- Next action: finish staff identity parity, deploy the current frontend after Vercel quota reset, verify hosted workflows against Oracle, and only then set `DISABLE_LEGACY_VERCEL_API=1`. No new VM, paid resource, or shape change is required for the current ready guest.
- Latest recovery evidence: the existing VM is responsive with API, worker and Caddy services running. Guest `firewalld` allows only HTTP/HTTPS in addition to SSH; Caddy has a valid Let's Encrypt certificate for `api.theclosinggap.net`. Public `/ready` returns 200 with PostgreSQL, migrations, Redis and resume storage healthy. Oracle `/api/health` reports provider `oracle`.
- Admin bootstrap evidence: the new Oracle database had zero staff rows. The explicitly requested `admin` account was inserted with a bcrypt hash, and public login plus authenticated `/api/auth/me` and protected clients access now succeed. Full Neon-to-Oracle staff/data parity migration is still outstanding.

### B-004 — Oracle identity migration is incomplete

- Severity: High for Oracle internal-app cutover
- Status: IN PROGRESS pending controlled cutover
- Evidence: the legacy Vercel user API reports four staff identities (`admin`, `exec`, `lead`, `sarath`), while Oracle currently contains only the explicitly bootstrapped `admin` account. The legacy API does not expose password hashes, and no password reset or credential change is authorized implicitly.
- Attempted: added Oracle username/password login, `/api/auth/me`, admin CRUD and duplicate/last-admin safeguards.
- Next action: migrate the existing password hashes through a protected database-level procedure if available, or have Admin recreate the three non-admin accounts with chosen passwords; then switch the internal app/API contract as one tested cutover.

### B-005 — GitHub repository publication

- Severity: Medium for repository delivery
- Status: RESOLVED for the current development branch
- Evidence: `git push origin main` remains healthy through commit `b2f06b8`, including the latest Oracle migration and duplicate-protection fixes. Vercel production is currently serving an older ready deployment; the new frontend cutover is blocked by the free deployment quota in B-007.
- Attempted: restored the repository push path and verified the resulting remote update.
- Current note: GitHub transport is currently responsive and the remote branch contains the verified Oracle fixes. Oracle is deployed at `b2f06b8`; hosted frontend cutover remains covered by B-003/B-007.
- Next action: monitor CI and execute the guarded Oracle rollout after approved VM access is available.

### B-006 — Hostinger careers static bundle publication

- Severity: High for the public career portal
- Status: RESOLVED after verified publication
- Evidence: Hostinger extraction confirmed 8 items replaced in `/domains/theclosinggap.net/public_html/careers`; `careers.theclosinggap.net` returns HTTP 200 and the frontend routes API calls to `truhyre.theclosinggap.net`. The target is separate from the corporate root.
- Risk: none identified after target verification; the corporate root was not changed.
- Completed: uploaded and extracted `truhyre-careers-dist-live-20261223.zip` with explicit replacement approval; live page/API-boundary checks passed. No DNS, billing change or corporate-site mutation was made.
- Next action: keep the careers publication verified during future releases; focus remaining cutover work on B-001/B-003/B-004.

## Resolved security issue

The legacy Vercel career upload route was retired with `410 Gone`, and the unused Vercel Blob dependency was removed. The Oracle career path remains the intended private-storage path; signed preview verification is still part of the controlled cutover QA.

## B-008 — 12 malformed source resumes rejected during archive import

- Severity: Low for the valid archive; the affected files cannot be safely parsed without replacing the source binaries.
- Status: BLOCKED pending clean copies from the source archive.
- Evidence: 5,537 of 5,549 unique supported PDF/DOCX files were accepted by Oracle private resume storage. Twelve files were rejected by the backend's binary validation as invalid PDF/DOCX documents. Exact duplicates were excluded separately (92 files).
- Affected source files: `180003000001980456_Arun Raj CV Resume.pdf`, `180003000002050948_Nityanand Resume1 (1) (1).docx`, `180003000002223027_Maaz Shaikh sap r1.docx`, `Ajay_Narendra_Kulkarni_new_cv_update[1].pdf`, `cs zaheer basha5.pdf`, `Divya Rajendran.pdf`, `Libin_Sam_CV.pdf`, `R.Vaitheeswari_Resume.docx`, `Ranjith KM QA Resume.pdf`, `REKHA.CV (5)-1.pdf`, `Resume - Akshay Chavan.pdf`, and `ResumeVinayS.pdf`.
- Next action: obtain clean source copies only if these twelve candidates are required. The valid 5,537-resume import is complete and resumable checkpoint state is stored locally.

## B-009 — Resume extraction worker failed while committing JSONB events (resolved)

- Severity: High for smart search and automatic profile generation.
- Cause: the deployed worker serialized `candidate_events.payload` to a string even though PostgreSQL stores that column as `jsonb`; after extraction, the transaction rolled back and candidates remained queued/processing. The worker also created a new asyncio loop for every Celery task while reusing an asyncpg pool, causing cross-loop failures on subsequent tasks.
- Fix applied: worker events now pass a native dictionary to the JSONB column, the Celery process reuses one event loop, extracted text is sanitized for PostgreSQL NUL bytes, overlong locations are bounded, and out-of-range experience values are discarded rather than violating the database constraint. The corrected worker was installed on the Oracle VM and restarted successfully.
- Additional fix: one imported DOCX set contained corrupt embedded-image CRCs even though `word/document.xml` was readable. The extractor now falls back to text-only XML extraction for that case, preserving searchable resume content while clearly leaving any uncertain fields for HR review.
- Search API hardening: extracted email values are treated as untrusted text in the read/search response model, so one malformed legacy address cannot turn an entire paginated search page into HTTP 500. New candidate edits and application inputs remain strict email validation.
- Final verification on 24 Dec 2026: all 5,581 Oracle candidate records were audited across 56 pages with no API page errors: 5,537 complete and 44 manual-review; no queued, processing or failed records remain. Oracle `/ready` is HTTP 200 and the worker service is active. The malformed source files listed in B-008 remain the only records excluded from import.
