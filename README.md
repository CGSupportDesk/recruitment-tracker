# truhyre

## Oracle Cloud resume intelligence backend

The production migration path now includes a deployable FastAPI/PostgreSQL/Redis backend under `backend/`. It is designed for an Oracle Always Free ARM VM with private resume storage on an attached block volume. The Vercel frontend can target it by setting `VITE_API_BASE_URL` to the HTTPS API origin.

The Oracle backend provides queued PDF/DOCX extraction, SHA-256 resume fingerprints, duplicate review flags, PostgreSQL full-text/trigram indexes, ranked candidate search, bulk upload results, HR-editable profiles, and authenticated private resume previews. See [backend/README.md](backend/README.md) for the deployment path.

## Final hosting architecture

- `theclosinggap.net` remains on Hostinger unchanged.
- `careers.theclosinggap.net` serves the public career portal. When this hostname is used, the frontend sends public roles and applications to `https://api.theclosinggap.net`.
- `truhyre.theclosinggap.net` serves the authenticated internal application on Vercel.
- `api.theclosinggap.net` serves the Oracle VM API through Caddy over HTTPS. PostgreSQL, Redis, and resume storage stay private to the VM.

The career portal upload creates a candidate record before the application is submitted, queues the same PDF/DOCX extraction worker, and links the resulting application to that candidate. The Oracle API must use the same PostgreSQL database that powers the internal application before production cutover; do not operate the Vercel Neon database and Oracle PostgreSQL as two independent sources of truth.

### DNS and deployment checklist

1. On Hostinger, add only `careers` (A/AAAA or a static-hosting target) and leave the existing root site records unchanged.
2. Point `api` to the Oracle VM public IP. Open only 80/443 and SSH in the Oracle security list; PostgreSQL and Redis must not be public.
3. Run `backend/docker-compose.yml` on the VM with a real `POSTGRES_PASSWORD`, `JWT_SECRET`, `FRONTEND_ORIGINS=https://truhyre.theclosinggap.net,https://careers.theclosinggap.net`, and `API_PUBLIC_URL=https://api.theclosinggap.net`.
4. Run `python backend/scripts/apply_migrations.py` against the private Oracle PostgreSQL URL, then verify `/health`, `/ready` and `/api/health` over HTTPS.
5. Deploy the Vite `dist/` output for the career portal to Hostinger and configure SPA fallback to `index.html`.
6. Add `truhyre.theclosinggap.net` as a Vercel domain only after the Oracle API has passed the readiness and authenticated workflow checks. The hosted frontend routes to `api.theclosinggap.net`; localhost alone retains the legacy-compatible development fallback.

Vercel account eligibility was checked from the authenticated CLI: the available team is currently on the Hobby plan. That is not a verified commercial-production entitlement. Upgrade/use a Vercel Pro or Enterprise team, then add the custom domain and deploy production from that team. The existing corporate Hostinger site is not modified by this repository.

Internal recruitment operating system for Beyond ClosingGap Private Limited. Built with React, TypeScript, Vite, Tailwind CSS, Lucide React and Recharts. The approved production data plane is the Oracle FastAPI/PostgreSQL/Redis backend described above; the Vercel API/Neon path is retained only as a legacy migration surface until the controlled cutover is complete.

## What is included

- Protected username/password login with Admin, HR Lead and HR Executive roles through the Oracle API.
- Clients, roles, candidate profiles, applications, assignments, submissions, tasks, attendance, placements and audit history in the Oracle data plane.
- Private resume storage, queued PDF/DOCX extraction, indexed search, profile review, matching and PDF.js previews.
- Automatic role aging and completion-date freezing for Filled, Closed, and Cancelled roles.
- Candidate counts derived from candidate submissions, not manually entered.
- Dashboard KPIs, charts, oldest active roles, recent candidates, and recent roles.
- Role-specific dashboards, command centres, candidate history, client submissions and productivity reporting.
- Reports with client/date/status filters and CSV export.
- Vercel SPA fallback through `vercel.json`.

## Local frontend setup

1. Install dependencies.

```bash
npm install
```

2. For the Oracle-backed frontend, copy `.env.example` to `.env.local` and set the HTTPS API origin:

```bash
VITE_API_BASE_URL=https://api.theclosinggap.net
```

3. Start the Vite app:

```bash
npm run dev
```

For the full backend, follow [backend/README.md](backend/README.md) and [DEPLOYMENT.md](DEPLOYMENT.md). Apply all Oracle migrations in numeric order before using database-backed routes.

## Vercel deployment through Git

1. Push this repository to GitHub.
2. Import the repository in Vercel.
3. Add `VITE_API_BASE_URL` pointing to the approved HTTPS Oracle API origin. Do not add database credentials to the frontend project.
4. Use the default Vite build settings:
   - Build command: `npm run build`
   - Output directory: `dist`
5. Deploy.

## Legacy Neon notes

- The Vercel API routes and Neon migration remain for controlled migration/preflight work only.
- Do not operate Neon and Oracle as independent production sources of truth.
- Complete the cutover preflight, approved staff migration and end-to-end validation before retiring the legacy path.

## Validation checklist

After connecting the Oracle API in a staging environment, verify:

- Create a client with an onboarding date.
- Add multiple roles to the same client.
- Change role status from active to Filled, Closed, or Cancelled and confirm aging freezes.
- Reopen a role and confirm aging resumes from the original received date.
- Upload a resume, confirm extraction/review status, and open the private PDF preview.
- Create an application, assign it, submit it to a client once, and record the client response.
- Confirm role-specific dashboard and candidate visibility for all three roles.
- Export reports as CSV.
- Build with `npm run build`.
