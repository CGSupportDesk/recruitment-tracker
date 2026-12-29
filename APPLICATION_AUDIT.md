# Application Audit

## Current scope

truhyre is a Vite + React + TypeScript internal recruitment workspace backed by an Oracle-hosted Python API and PostgreSQL, with a public careers surface and Vercel frontend deployment. The UI currently exposes role-aware routes for dashboard, My Day, Work Hub, candidates, resume database, submissions, roles, clients, placements, attendance, reports and admin settings. Legacy `/communications` redirects into the candidate workflow because notes are intentionally merged into candidate details.

## Architecture evidence

- Frontend: `src/`, React Router, Tailwind CSS v4, Vitest, Lucide, Recharts.
- API: `backend/app/main.py`, schemas, authorization middleware, services and migrations.
- Data: PostgreSQL migrations in `backend/migrations/`, resume storage service and background worker.
- Quality: frontend tests in `src/**/*.test.*`; backend tests in `backend/tests/`; CI under `.github/`.
- Deployment: `vercel.json`, `DEPLOYMENT.md`, `infra/` and backend container configuration.

## Current risks

Production storage capacity and Oracle account/infrastructure limits require operational confirmation before a production-readiness claim. Formal UAT, beta, disaster recovery restore and representative-device testing are not claimed by this audit.
