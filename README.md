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
4. Apply `backend/migrations/001_resume_search.sql` and `backend/migrations/002_matching_submissions_tasks_communications.sql`, then verify `/health` and `/api/health` over HTTPS.
5. Deploy the Vite `dist/` output for the career portal to Hostinger and configure SPA fallback to `index.html`.
6. Add `truhyre.theclosinggap.net` as a Vercel domain and keep the internal app's same-origin `/api` routes until the Oracle API has the complete legacy clients/roles/auth surface. This avoids a partial cutover.

Vercel account eligibility was checked from the authenticated CLI: the available team is currently on the Hobby plan. That is not a verified commercial-production entitlement. Upgrade/use a Vercel Pro or Enterprise team, then add the custom domain and deploy production from that team. The existing corporate Hostinger site is not modified by this repository.

Internal recruitment tracker for Beyond ClosingGap Private Limited. Built with React, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts, Neon Postgres, and Vercel serverless API routes.

## What is included

- Protected username/password login through the app's Vercel API.
- Clients, roles, and candidate submissions stored in Neon Postgres.
- Server-side database access through `DATABASE_URL`; the browser never receives the Neon connection string.
- Automatic role aging and completion-date freezing for Filled, Closed, and Cancelled roles.
- Candidate counts derived from candidate submissions, not manually entered.
- Dashboard KPIs, charts, oldest active roles, recent candidates, and recent roles.
- Client search/filter, role search/filter, inline role status changes, candidate inline status/remarks edits.
- Reports with client/date/status filters and CSV export.
- Vercel SPA fallback through `vercel.json`.

## Local setup

1. Install dependencies.

```bash
npm install
```

2. Create a Neon project and copy its pooled or direct connection string.

3. Run the SQL migration in `neon/migrations/202610120001_closing_gap_recruitment.sql` from the Neon SQL editor.

4. Generate a password hash for the first staff user.

```bash
node scripts/hash-password.mjs "your-secure-password"
```

5. Insert the first admin user in Neon SQL editor, using the generated hash.

```sql
insert into public.profiles (email, full_name, password_hash, role)
values ('admin@closinggap.in', 'Closing Gap Admin', '<generated-hash>', 'admin');
```

6. Copy `.env.example` to `.env.local` and fill in:

```bash
DATABASE_URL=postgresql://user:password@host.neon.tech/dbname?sslmode=require
JWT_SECRET=replace-with-a-long-random-secret
```

7. Start the app with Vercel's local dev server so the `/api` functions are available.

```bash
npx vercel dev
```

## Vercel deployment through Git

1. Push this repository to GitHub.
2. Import the repository in Vercel.
3. Add the environment variables from `.env.example`.
4. Use the default Vite build settings:
   - Build command: `npm run build`
   - Output directory: `dist`
5. Deploy.

## Neon notes

- The app uses Vercel API routes in `api/` for all database reads and writes.
- `DATABASE_URL` and `JWT_SECRET` must be Vercel environment variables.
- Auth is app-managed with bcrypt password hashes in the `profiles` table and signed 12-hour JWT sessions.
- Admins create users with an assigned username, password, full name, and role (`admin`, `hr_lead`, or `hr_executive`).
- The app never displays internal role IDs or candidate IDs.

## Validation checklist

After connecting Neon, verify:

- Create a client with an onboarding date.
- Add multiple roles to the same client.
- Change role status from active to Filled, Closed, or Cancelled and confirm aging freezes.
- Reopen a role and confirm aging resumes from the original received date.
- Add candidates using only name, date shared, status, and remarks.
- Change candidate status directly in the role detail panel.
- Confirm dashboard, client, and role candidate counts update after add/edit/delete.
- Export reports as CSV.
- Build with `npm run build`.
