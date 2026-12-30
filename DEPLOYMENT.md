# truhyre Deployment Guide

## Current publication note

- Vercel deployment `dpl_9Y7W7SJcKSZFo8t6vCSrf5SAMLEL` is `READY`, `Production (Current)` and aliased to `https://truhyre.theclosinggap.net`. Live bundle binding and the authenticated Chrome UI matrix pass, including the corrected Team Chat side rail, clickable bubble, responsive routes and zero internal console/page errors. Oracle readiness remains capacity-gated only by the documented resume-volume requirement.
- Source commit `b778f9e` synchronizes the chat dialog and desktop side-rail state and is pushed to `main`. Local focused QA and the release gate are green, but Vercel rejected the controlled promotion with `api-deployments-free-per-day`; do not claim this correction live until a subsequent Ready/Production deployment and live UI verification pass.
- Source commit `54631b5` fixes the Team Chat bubble layering above the opened side rail and passes focused QA, TypeScript, lint and production build. Vercel rejected the controlled production promotion at the free-tier daily quota, so the fix is not claimed live; rerun bundle/UI verification only after a Ready/Production deployment is accepted.
- Source commit `ce130d7` is pushed to `main` and contains the corrected Team Chat side rail that prevents the opened panel from covering page content. Local QA passes 27/27 focused and 274/274 frontend tests, TypeScript, lint and production build. The controlled production promotion was rejected by Vercel's free-tier daily deployment quota (`api-deployments-free-per-day`); the new source is not claimed live until a Ready/Production deployment is accepted and bundle-verified.
- Current GitHub `main` source is `55c9fac` and includes the `1178e75` Team Chat polling-stability patch plus the corrected live UI verifier. Vercel deployment `dpl_J5gsycmsGgXWdCsMYDaYzmzwyDm7` is `READY`, `Production (Current)`, and aliased to `https://truhyre.theclosinggap.net`; live bundle verification passes with no runtime drift. Focused TeamChat/AppShell QA passes 27/27, the full frontend suite passes 274 tests across 35 files, and lint/build/docs checks pass.
- A prior controlled `vercel deploy --prod` attempt was rejected by the daily deployment limit, but the connected Git deployment subsequently completed successfully without a paid upgrade or billing change.
- Latest source adds existing Smart Resume profile reuse in role intake. The local release gate is green (19/19; 270 frontend and 354 backend tests). This source change is pushed to GitHub below; Vercel production status must be checked separately before treating the feature as live.
- Latest verified source is `2421338` (`ux: restore full-width desktop tables`). Vercel deployment `dpl_FNiDDLcMzAhFzjfsZ4WdsoBCC7Ka` is `READY`, `Production`, `Current`, aliased to `https://truhyre.theclosinggap.net`, and source-bound to that commit. Focused UI QA passed 44/44; production build and lint passed.
- Source commit `9064cd1` (`a11y: announce notification counts`) is pushed to `main` and has passed focused AppShell QA (18/18), lint, production build and documentation checks. It is not yet claimed as live; the Vercel dashboard must show a Ready/Production deployment source-bound to `9064cd1` before updating the verified-release line above.
- Latest source commit `25bac7d` persists Team Chat incoming-message alerts until opened or dismissed; the complete 19-check release gate passes with 273 frontend and 354 backend tests. Vercel still shows `2421338` as Production Current, so this source is not claimed live.
- Live verification after the source push: Vercel deployment `dpl_AR9Hh3SJ73LNHs5VBUBwbWDxXqk5` is `READY`, `Production`, `Current`, aliased to `https://truhyre.theclosinggap.net`, and source-bound to commit `7d8a8cc`. A hard-reloaded Chrome session confirmed the live shell now renders the non-overlapping Team Chat bubble; opening it produces the popup with no persistent chat column.

- Source commit `ce258df` adds baseline API security response headers and passes the complete local release gate (19/19; 268 frontend and 353 backend tests). It is not yet promoted: Vercel's free-tier daily deployment limit rejected the controlled promotion, so the verified live runtime remains unchanged and no paid upgrade or retry loop was used.
Current verified publication (30 December 2026): source commit `dc4c932` is pushed to `main` and promoted as Vercel deployment `dpl_H51jZz6ntDQRPULAM9GVjTwdcfTb`, READY/Production and aliased to `https://truhyre.theclosinggap.net`. `infra/verify-live-bundle.ps1` passed release-marker binding and content verification; hosted continuity passed with the documented capacity-only readiness exception. The release contains the queued multi-message Team Chat alerts and the emitted-bundle sensitive-marker guard. No billing, DNS, production-data or infrastructure change was made.

The GitHub source of truth is `CGSupportDesk/recruitment-tracker`. The authoritative Vercel project is `cgs-upport-desk-s-projects/recruitment-tracker`, connected to `CGSupportDesk/recruitment-tracker` on `main`. Its current production URL is `https://truhyre.theclosinggap.net`; the alias is Ready and healthy. `infra/verify-live-bundle.ps1` binds the hosted HTML to the current Git commit through the `truhyre-release` marker and reports exact JavaScript hash parity when the build environments produce identical bytes. A separate `cgadmin24s-projects` browser session showed an unrelated project and was not modified.

The current frontend production deployment is `dpl_3WJRrfYbCvbk3cLhahDF3akpKVWb`, Ready and aliased to the custom domain. It includes the tested responsive-layout changes, widened desktop shell (`max-w-[2200px]`), tighter Team Chat dock, 1320px labelled-card breakpoint, global workspace-grid overflow protection and login form native `name` attributes. The latest repository release gate passes all 18 checks with 270 frontend tests and 348 backend tests; `infra/verify-live-bundle.ps1` confirms the live shell is commit-bound to `45f15b0` and no runtime drift exists. Read-only browser verification confirms the Candidate page renders all operational fields in the available workspace and falls back to readable labelled cards in a narrow viewport.

The latest source commit `cfbc523` additionally labels the Clients and Roles action columns as `Actions` for accessible table navigation. The connected production deployment now includes this change and the later Admin presence/Settings responsive hardening.

The current source also extends the container-aware responsive fallback to Admin presence, Settings user management and retention review. Focused QA and the full release gate pass; deployment `dpl_GoqjUSLTHAv8SgUdZU7Rc4mT6sNN` is the verified live promotion.

The hosted frontend deployment is `dpl_CLHAdcYvcuB55CnwgTjKBS7gRfME`; Vercel inspection confirms it is Ready with the custom domain alias. The Oracle API/worker remains on the separately verified guarded release `7b028a1`.

The candidate-table margin correction, Roles/Reports/Clients responsive fallback, desktop shell-width correction and nested grid overflow protection are included in the current Ready production deployment. No billing change was made.

Latest verified Oracle API/worker release: `7b028a1`; migration `029_client_submission_sharing_checklist.sql` is current, the API and worker are active, and local readiness plus configured-origin Range-CORS verification pass. The live API contract passed 35/35 checks and role isolation passed immediately afterward.

## Environments

- Local: Vite frontend and Vercel-compatible API routes; Oracle backend may run through Docker Compose.
- Internal production: Vercel Hobby project mapped to `truhyre.theclosinggap.net`; the user has prohibited paid upgrades. The domain currently serves the production frontend over HTTPS, while commercial eligibility remains a separate governance check.
- Careers production: static Vite output on Hostinger at `careers.theclosinggap.net`, configured with the Oracle API origin.

Latest verified Careers publication: the current repository `dist/` was extracted with replacement into `/domains/theclosinggap.net/public_html/careers` on 2026-12-29. The corporate `/public_html` root was not modified; live HTML serves `/assets/index-DNDwYbPW.js`.
- API production: Oracle VM with private PostgreSQL, Redis, resume volume, FastAPI and Caddy at `api.theclosinggap.net`.

The frontend routes both approved hosted domains directly to `api.theclosinggap.net` even if the Vercel build variable is accidentally omitted. Localhost retains the legacy-compatible fallback for development only; production must still set `VITE_API_BASE_URL` explicitly and verify it in the release checklist. Legacy Vercel API handlers fail closed with `410 Gone` when `VERCEL_ENV=production`, unless `ALLOW_LEGACY_VERCEL_API=1` is explicitly set for an approved compatibility exception.

Before hosted smoke testing, publish the approved DNS records for `api.theclosinggap.net` (Oracle VM public IP), `careers.theclosinggap.net` (Hostinger careers site or its approved hosting target) and `_vercel.theclosinggap.net` (the Vercel ownership TXT record when required). Verify the careers and internal frontend names resolve publicly and return HTTPS. Do not treat the full Vercel/frontend/API integration as live until the Oracle API is reachable and ready.

The guarded Oracle backup timer can be checked without changing data:

```bash
sudo -n env BACKUP_ROOT=/srv/truhyre/backups MAX_AGE_HOURS=36 \
  bash /srv/truhyre/repository/infra/verify-backup-freshness-oracle.sh
```

This verifies that `truhyre-backup.timer` is enabled and active, then runs the full artifact/checksum/archive-safety verifier against the newest backup and fails if it is stale. It is intentionally read-only.

Run the read-only hosted preflight from a PowerShell workstation:

```powershell
powershell -ExecutionPolicy Bypass -File infra/verify-hosted-endpoints.ps1
```

It validates public DNS, TCP 443 and HTTPS responses for the API, careers portal and internal portal, and fails with the exact endpoint that is not ready.

The internal frontend keeps the staff bearer token in browser `sessionStorage`, so closing the browser clears the client-side session. Persistent `localStorage` tokens are intentionally ignored; server-side JWT expiry and session-version checks remain authoritative.

## Oracle Always Free private resume volume

The current VM still uses its boot disk for private resumes. A read-only host check reports a 46.6 GB physical boot disk, a 30 GB root filesystem and about 6.5 GB free; no separate resume volume is mounted. To meet the 50 GB+ capacity target without creating a billable resource, attach a block volume only in the tenancy home region and only when the OCI Console marks it **Always Free-eligible** and the cost estimate remains zero. Oracle documents 200 GB of combined Always Free boot/block-volume storage in the home region, including the boot volume; the official limits and region requirement are documented at <https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm>. The plan is therefore technically feasible with a new 50 GiB+ attached volume, but it remains an operator-approved infrastructure change and has not been performed.

After the volume is mounted and migrated, set `REQUIRE_RESUME_STORAGE_READY=1`, `MIN_RESUME_FREE_BYTES` to the reviewed safety floor and verify `MIN_RESUME_TOTAL_BYTES=53687091200` in the restricted Oracle environment. Both the backend configuration and native deployment script default that total-capacity gate to 50 GiB, while the checked-in `backend/.env.example` carries the same target as a discoverable placeholder. Do not copy it into an active environment until the mounted volume has been verified. `/ready` reports free-space health as `resume_storage` and total-capacity compliance as `resume_storage_capacity`; both must be `ok` before treating the storage requirement as satisfied. Existing installations are not changed by this source-only default correction; the next guarded rollout will refuse an undersized volume rather than presenting it as capacity-compliant.

After any guarded Oracle backend rollout, run `powershell -ExecutionPolicy Bypass -File infra/verify-oracle-range-cors.ps1` to verify that authenticated PDF.js range requests are accepted from the internal Vercel origin. This check is intentionally separate from the routine hosted shell smoke until the backend change is promoted.

Use this guarded sequence during an approved maintenance window:

1. In OCI Console, open **Storage → Block Storage → Block Volumes**, choose the VM's home region, and create a 50 GiB or larger block volume in the same compartment. Stop if the volume is not labelled Always Free-eligible or the estimate is non-zero. Attach it to the existing VM using the default Linux/paravirtualized attachment.
2. SSH to the VM and identify the new device; never assume its device name:

   ```bash
   lsblk -o NAME,SIZE,FSTYPE,MOUNTPOINT
   sudo wipefs -n /dev/<new-device>
   ```

   Continue only when the device is the newly attached, empty volume. Do not run `mkfs` against an existing disk.
3. Format and mount the empty volume, then persist the mount by UUID:

   ```bash
   sudo mkfs.xfs /dev/<new-device>
   sudo install -d -o truhyre -g truhyre -m 0750 /var/lib/truhyre/resume-volume
   sudo mount /dev/<new-device> /var/lib/truhyre/resume-volume
   sudo blkid /dev/<new-device>
   # Add `UUID=<reported-uuid> /var/lib/truhyre/resume-volume xfs defaults,nofail 0 2`
   # to /etc/fstab, then verify with:
   sudo mount -a
   findmnt /var/lib/truhyre/resume-volume
   ```
4. Point the API and worker `RESUME_STORAGE_ROOT` at `/var/lib/truhyre/resume-volume/resumes`, restart only after the mount is visible, and run the migration helper in preflight mode. The helper refuses an unmounted target, symlinks, broad paths and source/target collisions:

   ```bash
   sudo install -d -o truhyre -g truhyre -m 0750 /var/lib/truhyre/resume-volume/resumes
   TARGET_RESUME_ROOT=/var/lib/truhyre/resume-volume/resumes \
   bash /srv/truhyre/repository/infra/migrate-resume-volume-oracle.sh
   ```

5. After reviewing source/target file counts, target free space and the read-only preflight, run the copy only with the explicit confirmation required by the helper. The helper refuses insufficient capacity and performs checksum verification after the copy. Keep the source tree until the API, worker, `/ready`, PDF preview, backup checksum and restore rehearsal all pass. Never delete the source as part of the first migration.

## Safe release sequence

1. Run `python backend/scripts/apply_migrations.py --dry-run`, then apply and verify every pending migration in `backend/migrations/` (currently 001–029) in a backup-backed environment. Do not hard-code an older migration endpoint when new schema files have been added.
2. Run lint, build, Python compile/tests and API integration tests.
3. Deploy Oracle API privately and verify health, CORS, authentication, storage and worker processing.
4. Verify public career application creates exactly one candidate/application transaction.
5. Verify internal role isolation and dashboard scopes.

For populated assignment-scope evidence, use the non-mutating verifier against a disposable/staging dataset with `-RequirePopulatedScope`:

```powershell
$env:TRUHYRE_QA_EXECUTIVE_PASSWORD = '<staging-secret>'
pwsh -File infra/verify-assigned-scope.ps1 -ApiBaseUrl 'https://staging-api.example' -RequirePopulatedScope
```

The strict flag fails when the executive has no assigned applications or recruiter tasks, so an empty production dataset cannot be reported as populated scope coverage. Never create synthetic assignments in production solely for QA; record the result as an evidence gap until an approved staging fixture exists.
6. Deploy Vercel preview and Hostinger staging/static output.
7. Run smoke and responsive QA.
8. Obtain explicit authorization for production DNS/custom-domain/cutover actions.

### Manual Oracle API rollout

The repository includes a guarded rollout script at `infra/deploy-oracle.sh`. Copy the repository to the Oracle VM at `/srv/truhyre/repository`, provide restricted production configuration (`backend/.env` for Docker, or `/etc/truhyre/backend.env` for the systemd layout), and run this only during an approved maintenance window:

```bash
DEPLOY_CONFIRM=APPROVED_MAINTENANCE \
TRUHYRE_REPO_DIR=/srv/truhyre/repository \
bash infra/deploy-oracle.sh
```

It refuses dirty checkouts and missing production configuration, fast-forwards from `origin/main`, applies migrations, restarts the API services and checks local `/ready`. It supports the Docker Compose layout and the current systemd layout through `ORACLE_DEPLOY_MODE=auto|docker|systemd`; it does not run automatically from GitHub pushes.

## Release verification automation

Every push to `main` runs both `truhyre-ci` and `truhyre-hosted-smoke`. The hosted smoke workflow verifies the internal Vercel shell, Hostinger careers shell, Oracle `/health` and `/ready` including both resume-storage gates, public career-role availability, retired legacy Vercel API boundaries, protected-route authentication and both approved CORS origins. A six-hour scheduled smoke run remains enabled, and the workflow can also be started manually with the Oracle check selected.

The Compose stack uses `unless-stopped` restart policies, waits for PostgreSQL and Redis health before starting the API/worker, and health-checks `/ready` before starting Caddy. The reverse proxy therefore does not become the ready signal while PostgreSQL, Redis or the migration ledger is unavailable. `/ready` bounds each dependency probe with `READINESS_TIMEOUT_SECONDS` (5 seconds by default), so an unavailable dependency produces a prompt 503 instead of hanging. `/health` remains a lightweight process liveness check; authenticated workflow checks remain part of the release sequence.

## Neon to Oracle cutover preflight

Run the read-only preflight from a secured operator machine after both database backups exist:

```bash
export SOURCE_DATABASE_URL='...Neon...'
export TARGET_DATABASE_URL='...Oracle...'
python backend/scripts/cutover_preflight.py
```

The default mode reports the complete Oracle production table inventory, row counts and duplicate usernames, including attendance, submissions, tasks, communications, placements and audit events. `--apply-staff` is a separate, explicit write mode for migrating the existing username/password hashes into Oracle `staff_users`; it requires `CUTOVER_CONFIRM=APPROVED_MAINTENANCE`, rejects identical source/target database endpoints, and must only be run during an approved maintenance window. Client, role and candidate data still require the final Oracle data-model mapping before a full cutover.

Never put `DATABASE_URL`, JWT secrets, storage credentials or private resume URLs in frontend bundles. Never expose PostgreSQL or Redis ports publicly.

## Oracle backup and recovery

The Oracle VM must back up the database and the private resume volume independently. The repository includes `infra/backup-oracle.sh`; run it from a restricted service account after setting `DATABASE_URL`, `RESUME_STORAGE_ROOT`, `BACKUP_ROOT`, and an appropriate `RETENTION_DAYS` value. It creates a PostgreSQL custom-format dump, a compressed resume archive, and a SHA-256 manifest. Store the backup directory on a separate attached volume or approved off-host destination. OCI Always Free Object Storage has a documented 20 GB combined allowance across Object Storage tiers; if selected as the no-billing off-host destination, configure lifecycle/retention controls first and monitor usage. The current project has not created a bucket or uploaded candidate data automatically.

For repeatable local protection, install the guarded systemd timer after confirming the repository and resume volume paths:

```bash
BACKUP_TIMER_CONFIRM=APPROVED_BACKUP_TIMER \
TRUHYRE_REPO_DIR=/srv/truhyre/repository \
BACKUP_ROOT=/srv/truhyre/backups RETENTION_DAYS=30 \
/srv/truhyre/repository/infra/install-oracle-backup-timer.sh
```

The timer runs daily at 02:30 UTC with a randomized 30-minute delay and retains the configured number of days. The service loads the private application environment inside the `truhyre` process rather than making the environment file world-readable. Each run verifies the SHA-256 manifest, PostgreSQL dump readability and resume-archive safety before reporting success. It writes only to the dedicated local backup directory; it does not create cloud resources or upload data. Local backups still do not replace an approved off-host destination.

The backup script canonicalizes and rejects broad system paths for `BACKUP_ROOT`, requires an existing resume directory, and requires a positive integer retention value before running its cleanup step. The restore rehearsal canonicalizes `RESTORE_STORAGE_ROOT` before allowing extraction, so symlinks or `..` segments cannot redirect the cleanup outside the approved restore roots.

When selecting a recovery source, use `infra/find-verified-backup-oracle.sh` instead of assuming the newest directory is complete. It tests candidates newest-first and prints only the first directory that passes checksum, PostgreSQL dump readability and archive-safety verification:

```bash
BACKUP_ROOT=/srv/truhyre/backups \
/srv/truhyre/repository/infra/find-verified-backup-oracle.sh
```

### Optional OCI Object Storage off-host copy

`infra/upload-backup-oci.sh` copies one already-verified backup directory to an existing private OCI Object Storage bucket. It refuses non-private buckets, rejects unsafe object prefixes, never creates or deletes buckets/objects, counts all existing objects in the target bucket and enforces a hard 20 GiB projected-usage ceiling (`OCI_MAX_BYTES`, which may only be lowered), and requires `OFFSITE_BACKUP_CONFIRM=APPROVED_OFFSITE_BACKUP` for a real upload. Use `--dry-run` first:

```bash
OCI_NAMESPACE='...' OCI_BUCKET='truhyre-backups' \
OCI_AUTH=instance_principal \
/srv/truhyre/repository/infra/upload-backup-oci.sh \
  /srv/truhyre/backups/20261224T111144Z --dry-run
```

For an actual upload, add the explicit confirmation variable. The script uploads the database dump, resume archive and checksum manifest beneath a timestamped prefix and does not configure lifecycle deletion; apply a reviewed Object Storage lifecycle policy separately before enabling scheduled uploads.

Example scheduled command:

```bash
DATABASE_URL='...' RESUME_STORAGE_ROOT=/var/lib/truhyre/resumes \
BACKUP_ROOT=/srv/truhyre/backups RETENTION_DAYS=30 \
/srv/truhyre/repo/infra/backup-oracle.sh
```

Recovery must be rehearsed on a clean staging database and storage volume before production use:

```bash
sha256sum --check SHA256SUMS
pg_restore --clean --if-exists --no-owner --dbname="$DATABASE_URL" database.dump
mkdir -p /restore/resumes
tar --extract --gzip --file=resumes.tar.gz --directory=/restore/resumes
```

Do not run `pg_restore --clean` against production without an approved maintenance window and verified backups.

Before a restore rehearsal, run the non-destructive artifact verifier against the timestamped backup directory. It checks the manifest, PostgreSQL dump readability, and resume archive readability, and rejects absolute/parent-directory/link archive members, without changing either database or storage:

```bash
/srv/truhyre/repo/infra/verify-backup-oracle.sh /srv/truhyre/backups/20261012T120000Z
```

The repository also includes a guarded staging restore rehearsal. It requires `RESTORE_CONFIRM=STAGING_ONLY`, rejects production-like database URLs, and only permits storage roots under `/restore` or `/srv/truhyre/restore`:

```bash
RESTORE_CONFIRM=STAGING_ONLY \
RESTORE_DATABASE_URL='postgresql://truhyre:...@staging-postgres:5432/truhyre_restore' \
RESTORE_STORAGE_ROOT=/restore/resumes \
/srv/truhyre/repo/infra/restore-rehearsal-oracle.sh /srv/truhyre/backups/20261012T120000Z
```

Run this only against disposable staging resources. It restores the dump and resume archive after verifying both artifacts; it must not be pointed at production.

The Oracle audit history is available at `GET /api/v1/audit-events` for Admin users. It records action, entity, actor, metadata and timestamp; it intentionally excludes passwords, resume contents and other unnecessary personal data.

## Staging search benchmark

After loading representative anonymized candidate data in staging, run the bounded search benchmark with explicit staging credentials:

```bash
API_BASE_URL='https://staging-api.example.invalid' API_TOKEN='...' \
python backend/scripts/load_search.py --query engineer --requests 100 --concurrency 10
```

The script defaults to the documented 500 ms p95 target and exits non-zero when the target is missed. It refuses non-staging hosts unless `ALLOW_NONSTAGING_BENCHMARK=1` is set explicitly. Never place a token in source control or run this against production without approval.

For bulk resume intake, validate a bounded staging batch before upload, then run the same command without `--dry-run`:

```bash
API_BASE_URL='https://staging-api.example.invalid' \
API_TOKEN='...' \
python backend/scripts/load_bulk.py ./approved-anonymized-resumes --dry-run
```

The harness allows at most 25 PDF/DOCX files and 250 MB per request, and reports per-file API failures. It uses the same staging-target guard as the search benchmark.

## Candidate data retention

`CANDIDATE_RETENTION_DAYS` defaults to 730 days. Admins can review the read-only `GET /api/v1/retention/audit` report before proposing a retention action. The report does not delete or anonymize records. Legal holds, client obligations and the company-approved retention schedule must be reviewed before any destructive policy is implemented.
## Latest verified careers publication

- Date: 2026-12-23
- Host: Hostinger Premium
- Target: `/domains/theclosinggap.net/public_html/careers`
- Archive: `truhyre-careers-current-dc99ee6a-8c4a-477a-a28d-90387e98c8fe.zip`
- Result: uploaded and extracted successfully with explicit replacement approval; live asset is `assets/index-D1q2RpX_.js`.
- Smoke checks: `https://careers.theclosinggap.net/` returned HTTP 200, the compiled asset returned HTTP 200, and its runtime API origin is `https://api.theclosinggap.net` with Oracle mode enabled.
- Scope protection: the corporate root `theclosinggap.net` was not modified.

## Vercel commercial eligibility

The current Vercel Hobby project is technically healthy, but it must not be treated as the final commercial hosting arrangement for truhyre. Vercel's current [Terms of Service](https://vercel.com/legal/terms) and [pricing guidance](https://vercel.com/pricing) limit Hobby usage to personal or non-commercial projects. No billing change has been made; production commercial use requires an approved eligible plan or a hosting decision that satisfies the company's zero-cost constraint.

