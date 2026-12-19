# truhyre Blockers

## Active blockers

### B-001 — authoritative database not selected for production

- Severity: High
- Status: BLOCKED pending architecture decision/credentials
- Affected areas: internal API, Oracle API, career applications, candidate search, reporting
- Evidence: Vercel routes use Neon while Oracle backend has its own PostgreSQL compose service and schema.
- Attempted: documented a safe split-host architecture and added career-host Oracle endpoints.
- Risk: independent databases can show different roles, candidates and applications.
- Next action: select Oracle PostgreSQL as the authoritative production database and migrate/proxy all internal operations, or explicitly authorize Neon as the authoritative database with Oracle as compute/storage.

### B-002 — commercial Vercel eligibility

- Severity: High for commercial production
- Status: BLOCKED pending plan/account change
- Evidence: authenticated Vercel CLI reported the available team plan as Hobby.
- Attempted: verified account/team metadata without changing billing.
- Next action: upgrade/use an eligible commercial team before production custom-domain deployment.

### B-003 — external infrastructure access

- Severity: High for live cutover
- Status: BLOCKED pending access
- Affected areas: Hostinger careers hosting, Oracle VM, DNS, TLS and Vercel custom domain.
- Next action: receive approved access or have an authorised operator execute the documented DNS/deployment checklist.

### B-004 — Oracle identity registry is incomplete

- Severity: High for Oracle internal-app cutover
- Status: BLOCKED pending identity/data-plane decision
- Evidence: Oracle verifies JWTs but does not currently own staff accounts or expose a login/user registry; task assignee validation cannot prove that an arbitrary UUID belongs to an HR team member.
- Attempted: enforced HR Executive self-assignment and moved candidate ownership into Oracle; Vercel routes validate team target roles where its profiles table exists.
- Next action: migrate username/password profiles and role checks to Oracle, or keep Vercel as the authenticated API gateway and proxy Oracle operations through it.

## Parked security issue

The legacy Vercel career upload sets Vercel Blob access to public. It must be removed or restricted before that route is used for real candidate resumes. The Oracle career path is designed around private storage.
