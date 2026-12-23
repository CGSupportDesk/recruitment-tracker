# truhyre Blockers

## Active blockers

### B-001 — controlled Oracle source-of-truth cutover incomplete

- Severity: High
- Status: IN PROGRESS pending controlled migration/cutover
- Affected areas: internal API, Oracle API, career applications, candidate search, reporting
- Evidence: Oracle PostgreSQL is the approved production authority, but the legacy Vercel/Neon data plane still exists and is temporarily serving continuity traffic while the Oracle VM is recovered.
- Attempted: documented the Oracle-authoritative architecture, added hosted Oracle routing, cutover preflight and staff migration utilities, and completed local contract/role-isolation QA.
- Risk: independent databases can show different roles, candidates and applications.
- Next action: execute the approved backup-backed migration, migrate staff identities, switch the hosted frontend/API contract, and verify parity before retiring the legacy Neon path.

### B-002 — commercial Vercel eligibility

- Severity: High for commercial production
- Status: BLOCKED pending plan/account change
- Evidence: authenticated Vercel CLI reported the available team plan as Hobby.
- Attempted: verified account/team metadata without changing billing.
- Current free-state note: the user explicitly prohibited payment or upgrades. The existing Hobby project is serving `truhyre.theclosinggap.net` over HTTPS, but commercial eligibility for a business production workload remains unverified.
- Next action: obtain a business/commercial eligibility decision before treating this free Hobby deployment as the final commercial production arrangement; do not upgrade or incur cost automatically.

### B-003 — external infrastructure access

- Severity: High for live cutover
- Status: IN PROGRESS — Oracle guest deployment pending
- Affected areas: Hostinger careers hosting, Oracle VM, DNS, TLS and Vercel custom domain.
- Evidence update: the approved Oracle VM exists at `129.203.56.175` on the Always Free micro shape and SSH is available after recovery. The guest is a clean Oracle Linux host with no application checkout, Docker runtime or Caddy deployment. Three bounded package attempts (Docker CE, Podman, and PostgreSQL 16) each made the 1 GB guest unresponsive until force reboot; no package transaction completed. OCI NSG rules for 80/443 are present, but the API remains unreachable because no guest service is listening. The Vercel frontend and Hostinger careers shell remain HTTP 200. As a continuity measure, the existing Neon/Vercel API path has been re-enabled behind an explicit `DISABLE_LEGACY_VERCEL_API=1` retirement switch; Oracle remains the planned source of truth.
- Latest evidence: Oracle console shows `ERR_CONNECTION_CLOSED` and SSH to `129.203.56.175:22` times out. The hosted continuity path now persists client submissions, communications and placements in Neon and serves applications through the existing Vercel function; this does not remove the Oracle source-of-truth/cutover requirement.
- Fresh recheck: on 23 Dec 2026, SSH to `129.203.56.175:22` again timed out with exit 255. No deployment, reboot, package installation or paid-resource change was attempted.
- Next action: rebuild the Oracle deployment with a lighter runtime or a larger Always Free-compatible shape, then execute the guarded Oracle rollout, open guest 80/443, and complete database parity/readiness checks before setting `DISABLE_LEGACY_VERCEL_API=1`. No paid plan, upgrade, termination or data deletion was selected.

### B-004 — Oracle identity migration is incomplete

- Severity: High for Oracle internal-app cutover
- Status: IN PROGRESS pending controlled cutover
- Evidence: Oracle now owns a `staff_users` table and auth/user-management API; hosted routing supports Oracle, but existing Vercel profiles have not been migrated and the controlled cutover has not been verified.
- Attempted: added Oracle username/password login, `/api/auth/me`, admin CRUD and duplicate/last-admin safeguards.
- Next action: migrate existing staff accounts through an approved process, then switch the internal app/API contract as one tested cutover.

### B-005 — GitHub repository publication

- Severity: Medium for repository delivery
- Status: RESOLVED for the current development branch
- Evidence: `git push origin main` succeeded through commit `216b1a0`, including the latest hosted continuity dashboard fix. Vercel production is serving the resulting frontend deployment.
- Attempted: restored the repository push path and verified the resulting remote update.
- Current note: GitHub transport is currently responsive and the remote branch contains the verified continuity fixes. Oracle deployment and cutover remain covered by B-003/B-004.
- Next action: monitor CI and execute the guarded Oracle rollout after approved VM access is available.

### B-006 — Hostinger careers static bundle publication

- Severity: High for the public career portal
- Status: BLOCKED pending correct Hostinger subdomain directory access
- Evidence: `careers.theclosinggap.net` returns HTTP 200 but serves an older Vite bundle (`index-DuDJcyfN.js`) than the current repository. The authenticated Hostinger file-manager shortcut labeled for the careers subdomain resolves its browser to `/domains/theclosinggap.net` and displays the corporate `public_html` root (513.5 MB), not `/domains/careers.theclosinggap.net/public_html`.
- Risk: publishing into the visible directory could overwrite the unchanged corporate website; the latest continuity career-application fix is therefore not yet live on the public careers hostname.
- Attempted: prepared the current `dist` archive locally and inspected the authenticated Hostinger file manager. No upload, DNS edit, billing change or corporate-site mutation was made.
- Next action: obtain a Hostinger file-manager/FTP target that explicitly resolves to the careers subdomain directory, then publish the archive and verify the live bundle and career submission flow.

## Resolved security issue

The legacy Vercel career upload route was retired with `410 Gone`, and the unused Vercel Blob dependency was removed. The Oracle career path remains the intended private-storage path; signed preview verification is still part of the controlled cutover QA.
