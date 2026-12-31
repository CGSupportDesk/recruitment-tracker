# truhyre Oracle backend

This service is designed to run on an Oracle Always Free ARM VM. PostgreSQL and Redis run privately on the VM; the API is the only public application service. Resumes are stored under `RESUME_STORAGE_ROOT` on an attached block volume and are served only through authenticated API requests. The Docker Compose deployment bind-mounts `RESUME_STORAGE_HOST_PATH` into the API and worker containers; set it to the mounted resume volume in production so the files never silently land on the boot disk.

## Local run

```bash
cp .env.example .env
docker compose up -d --build
```

The production image installs `requirements.txt` only. Install `requirements-dev.txt` in a development or CI environment to add pytest, pytest-asyncio and httpx without shipping test tooling in the API image.

Apply migrations explicitly before using the API. The repository includes a transaction-safe runner with a `schema_migrations` ledger:

```bash
python backend/scripts/apply_migrations.py
```

It applies pending `backend/migrations/*.sql` files in numeric filename order and records each completed file. Use `--dry-run` to inspect pending work; do not rely on API startup to mutate the schema. The current repository contains migrations through `029`; operators should always use the runner's pending list rather than assuming a fixed historical endpoint.

The database engine is initialized lazily on the first database-backed request, allowing `/health` and authentication/authorization checks to start independently while PostgreSQL connectivity is being established.

Run the complete backend regression suite from either the repository root or this `backend` directory:

```bash
python -m pytest -q
```

The repository-level `pytest.ini` supplies the root import path so the command is not dependent on the caller's working directory.

## Resume processing

`POST /api/v1/resumes` accepts PDF and DOCX uploads up to the configured size limit. The API stores the original file, fingerprints it with SHA-256, creates a queued candidate record, and sends a Celery job to Redis. The worker extracts text with PyMuPDF or python-docx, fills only fields it can identify, and marks the profile for HR review when extraction is uncertain.

`POST /api/v1/resumes/bulk` processes a batch with per-file results; one invalid file does not abort the rest. The API enforces `MAX_BULK_RESUME_COUNT` (default 25) as a server-side batch-size guard.

Role-first intake is available at `POST /api/v1/applications/with-resume` as a multipart request with `role_id` and a PDF/DOCX `file`, plus optional candidate contact fields, status, remarks and date. It stores the resume in private storage, reuses an existing candidate when the resume fingerprint is already known, queues extraction when needed, and creates the role application link. This keeps every sourced profile in the searchable candidate database for future roles; selection is tracked separately through the application status.

For a large archive, use `python backend/scripts/import_resume_archive.py <folder> --dry-run` first. The importer scans recursively, removes exact duplicate files, and writes no data during validation. To upload, set `API_BASE_URL`, `API_TOKEN`, and `ALLOW_NONSTAGING_BENCHMARK=1` explicitly, then add `--upload`; it checkpoints successful fingerprints in `.truhyre-resume-import.json` so interrupted runs can resume. Use this only after the Oracle API and private resume volume are healthy.

Public career application and resume-upload endpoints are rate-limited through private Redis. The careers portal uses `POST /api/careers/upload-multipart` with a bounded multipart request so browser uploads do not incur base64 data-URL overhead; the older `POST /api/careers/upload` data-URL contract remains available for compatibility. Configure `PUBLIC_CAREER_RATE_LIMIT` and `PUBLIC_CAREER_RATE_WINDOW_SECONDS`; staff login has independent `STAFF_LOGIN_RATE_LIMIT` and `STAFF_LOGIN_RATE_WINDOW_SECONDS` controls, and authenticated Team Chat has a generous source-based `INTERNAL_CHAT_RATE_LIMIT` / `INTERNAL_CHAT_RATE_WINDOW_SECONDS` burst budget. If Redis is unavailable, public intake, login and chat writes fail closed rather than silently bypassing abuse controls.

Daily HR attendance is available through the self-service executive calendar and HR Lead review endpoints. HR Executives submit Present, Absent, either half-day, or Leave for their own date; Leave requires a remark and submissions remain pending until approved or returned by an HR Lead. Admins retain a controlled direct-override path, while the review endpoint returns an Absent default for team members without a record for the requested date.

Client master records are available at `GET/POST/PATCH/DELETE /api/v1/clients`. Admins and HR Leads can manage clients; deletion is rejected when any roles, submissions, placements, tasks or communications are linked, protecting recruitment history.

The internal aggregate read contract is `GET /api/v1/recruitment-data`; it maps Oracle clients, roles and visible applications into the existing dashboard data shape. The frontend selects it automatically when `VITE_API_BASE_URL` is configured.

Oracle roles are available at `GET/POST/PATCH/DELETE /api/v1/roles`; role creation also returns explainable matching recommendations. Roles with applications, client submissions or placements cannot be deleted, and database constraints prevent direct deletion from cascading history.

Career applications are available at `GET /api/v1/applications`, with status/interview updates through `PATCH /api/v1/applications/{id}` and manual or availability/workload-based assignment through `POST /api/v1/applications/{id}/assign`. High-volume consumers can opt into `page` and `page_size` query parameters to receive `{ applications, total, page, page_size }`; the Candidates screen uses 50-row pages.

Client submissions support response tracking through `PATCH /api/v1/client-submissions/{id}`. Only Admins and HR Leads can record client responses; non-awaiting statuses automatically receive a response timestamp when one is not supplied. The list endpoint accepts optional `page` and `page_size` parameters and returns total metadata when pagination is requested.

Placement lifecycle records are available at `GET/POST/PATCH /api/v1/placements`, covering offers, joining, placement, replacement windows, fees, invoices and payments. HR Executives remain limited to candidates in their ownership/assignment scope. The list endpoint accepts optional `page` and `page_size` parameters and returns total metadata; the Placements screen uses 50-row pages.

Candidate CSV import is available at `POST /api/v1/import/candidates?dry_run=true|false`. Preview mode validates up to 1,000 rows without writing; apply mode requires Admin or HR Lead access and detects existing email, phone and row fingerprints.

Candidate timelines are available at `GET /api/v1/candidates/{id}/history?limit=100`; application, assignment, profile, client-submission and candidate communication events are recorded transactionally and visibility-scoped. The limit is bounded to 500 and indexed by candidate/date.

Admins can call `GET /api/v1/retention/audit` for a read-only report of candidate inactivity and resume storage volume using `CANDIDATE_RETENTION_DAYS` (730 days by default). It never deletes or anonymizes data; any retention action requires an approved policy, legal-hold review and a separately authorized implementation.

Admin user management supports creating, editing and deleting staff accounts through `/api/users`. Admin edits can change the enrolled full name, normalized username, role and password; username uniqueness, last-admin, self-access and ownership safeguards are enforced server-side, and identity/password changes revoke existing sessions.

When `VITE_API_BASE_URL` is configured, role and candidate mutations use Oracle endpoints as well as Oracle reads. Manual candidate creation uses `/api/v1/applications/manual`; applications are retained for audit history instead of being deleted.

## Search

The migration creates a generated PostgreSQL `tsvector`, a GIN full-text index, trigram name search, and normalized email/phone indexes. Search is executed in PostgreSQL and returns at most 100 candidates per request.

## Matching, submissions, tasks, and communication history

- `POST /api/v1/roles` creates a role and returns up to 50 explainable recommendations. Each result includes a score broken into skills, experience, job title, location, and qualifications, plus matched skills, missing skills, availability, and review warnings. It never submits a candidate automatically.
- `GET /api/v1/roles/{role_id}/matches` recomputes ranked recommendations for a role.
- `POST /api/v1/client-submissions` records the candidate, role, client, recruiter, summary, resume and the required `jd_shared`/`interview_tips_shared` confirmations. The API rejects a submission unless both are `true`; a database unique constraint returns `409` for a repeated candidate-role submission. Existing records default to false until HR verifies their history.
- `GET/POST/PATCH /api/v1/tasks` supports daily recruiter task lists, due dates, status, and HR Lead reassignment.
- `GET/POST /api/v1/communications` stores call, WhatsApp, email, meeting, and internal note history with direction, summary, and last-contact timestamps.
- `GET /api/v1/reports/productivity` returns role-protected team productivity metrics for a selected date range, including completed/open/overdue tasks, active candidates and client submissions.

These APIs are intentionally separate from automatic sending. Communication records are stored now; WhatsApp and email delivery can be added later behind explicit provider integrations.

## Production requirements

- Put PostgreSQL, Redis, and the resume volume on private VM storage; expose only the reverse proxy.
- If Docker is unavailable on the small Oracle VM, use `infra/deploy-oracle-native.sh` with `DEPLOY_CONFIRM=APPROVED_MAINTENANCE`; it installs the same services directly under systemd and keeps the API/worker bound to localhost.
- Create and mount a dedicated Oracle Block Volume for resumes, for example at `/mnt/truhyre-resumes`, then set `RESUME_STORAGE_HOST_PATH=/mnt/truhyre-resumes` in `backend/.env`. Keep `RESUME_STORAGE_ROOT=/var/lib/truhyre/resumes` inside the containers. The deployment script refuses to roll out when the path is missing or, when `RESUME_STORAGE_MOUNTPOINT` is set, not mounted.
- To move an existing boot-disk library after the volume is mounted, run `infra/migrate-resume-volume-oracle.sh` with `SOURCE_RESUME_ROOT` and `TARGET_RESUME_ROOT`. It performs a read-only preflight by default, reports target free space, refuses the copy when capacity is insufficient, and checksum-verifies the copied tree. Only after reviewing its totals should an operator repeat it with `MIGRATION_CONFIRM=APPROVED_RESUME_VOLUME_MIGRATION APPLY_RESUME_MIGRATION=1`; it retains the source tree for rollback. Stop the API/worker and change the configured storage path only during an approved maintenance window.
- Set `REQUIRE_RESUME_STORAGE_READY=true` and `MIN_RESUME_FREE_BYTES=10737418240` in production. The `/ready` endpoint then fails closed if the private resume directory is absent, unwritable, or has less than 10 GB free, and Caddy will wait for the API to become ready.
- Set a long random `JWT_SECRET`, a non-default PostgreSQL password, and a restricted `FRONTEND_ORIGINS` value.
- Set `JWT_EXPIRY_MINUTES` to the approved staff-session lifetime (default 480 minutes); staff tokens expire server-side.
- Put the API behind HTTPS (Caddy is included as the intended reverse-proxy pattern).
- Back up the PostgreSQL data volume and resume directory separately. The Always Free VM is not a backup strategy by itself.
- Set the Vercel project variable `VITE_API_BASE_URL` to the HTTPS API origin only after the Oracle API is healthy.
