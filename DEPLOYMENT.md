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

Never put `DATABASE_URL`, JWT secrets, storage credentials or private resume URLs in frontend bundles. Never expose PostgreSQL or Redis ports publicly.
