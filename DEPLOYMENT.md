# truhyre Deployment Guide

## Environments

- Local: Vite frontend and Vercel-compatible API routes; Oracle backend may run through Docker Compose.
- Internal production: Vercel project mapped to `truhyre.theclosinggap.net` after commercial eligibility is verified.
- Careers production: static Vite output on Hostinger at `careers.theclosinggap.net`, configured with the Oracle API origin.
- API production: Oracle VM with private PostgreSQL, Redis, resume volume, FastAPI and Caddy at `api.theclosinggap.net`.

## Safe release sequence

1. Apply and verify database migrations in a backup-backed environment.
2. Run lint, build, Python compile/tests and API integration tests.
3. Deploy Oracle API privately and verify health, CORS, authentication, storage and worker processing.
4. Verify public career application creates exactly one candidate/application transaction.
5. Verify internal role isolation and dashboard scopes.
6. Deploy Vercel preview and Hostinger staging/static output.
7. Run smoke and responsive QA.
8. Obtain explicit authorization for production DNS/custom-domain/cutover actions.

## Neon to Oracle cutover preflight

Run the read-only preflight from a secured operator machine after both database backups exist:

```bash
export SOURCE_DATABASE_URL='...Neon...'
export TARGET_DATABASE_URL='...Oracle...'
python backend/scripts/cutover_preflight.py
```

The default mode only reports source/target tables, row counts and duplicate usernames. `--apply-staff` is a separate, explicit write mode for migrating the existing username/password hashes into Oracle `staff_users`; it must only be run during an approved maintenance window. Client, role and candidate data still require the final Oracle data-model mapping before a full cutover.

Never put `DATABASE_URL`, JWT secrets, storage credentials or private resume URLs in frontend bundles. Never expose PostgreSQL or Redis ports publicly.
