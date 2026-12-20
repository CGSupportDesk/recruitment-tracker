# truhyre Blockers

## Active blockers

### B-001 — controlled Oracle source-of-truth cutover incomplete

- Severity: High
- Status: IN PROGRESS pending controlled migration/cutover
- Affected areas: internal API, Oracle API, career applications, candidate search, reporting
- Evidence: Oracle PostgreSQL is the approved production authority, but the legacy Vercel/Neon data plane still exists and has not been migrated or retired.
- Attempted: documented the Oracle-authoritative architecture, added hosted Oracle routing, cutover preflight and staff migration utilities, and completed local contract/role-isolation QA.
- Risk: independent databases can show different roles, candidates and applications.
- Next action: execute the approved backup-backed migration, migrate staff identities, switch the hosted frontend/API contract, and verify parity before retiring the legacy Neon path.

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

### B-004 — Oracle identity migration is incomplete

- Severity: High for Oracle internal-app cutover
- Status: IN PROGRESS pending controlled cutover
- Evidence: Oracle now owns a `staff_users` table and auth/user-management API; hosted routing supports Oracle, but existing Vercel profiles have not been migrated and the controlled cutover has not been verified.
- Attempted: added Oracle username/password login, `/api/auth/me`, admin CRUD and duplicate/last-admin safeguards.
- Next action: migrate existing staff accounts through an approved process, then switch the internal app/API contract as one tested cutover.

### B-005 — GitHub HTTPS push transport unavailable

- Severity: Medium for repository delivery
- Status: BLOCKED pending GitHub transport/connection recovery
- Evidence: local commits are clean, but `git push origin main` stalled without receiving a remote response; `origin/main` remains at `aea638dd342d25d50ba92c47d988d05fd56a25ac` while local `main` is ahead. The connected GitHub reader can inspect the repository but its tree-write operation returned `403 Resource not accessible by integration`.
- Attempted: one bounded push attempt, read-only remote verification, and one connector-based draft-tree attempt; no repeated hanging or unauthorized retries.
- Risk: verified local changes are not yet published to the repository or available to Vercel’s Git integration.
- Next action: restore the GitHub HTTPS/connector path, then push the clean local branch and verify the remote commit and CI result.

## Resolved security issue

The legacy Vercel career upload route was retired with `410 Gone`, and the unused Vercel Blob dependency was removed. The Oracle career path remains the intended private-storage path; signed preview verification is still part of the controlled cutover QA.
