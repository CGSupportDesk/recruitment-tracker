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
- Evidence update: the approved Oracle VM exists at `129.203.56.175` on the Always Free micro shape and SSH is available after recovery. The guest is a clean Oracle Linux host with no application checkout, Docker runtime or Caddy deployment. Two bounded package attempts showed that installing Docker CE (and then Podman) on the 1 GB shape makes the guest unresponsive; both attempts were stopped by controlled force reboots. OCI NSG rules for 80/443 are present, but the API remains unreachable because no guest service is listening. The Vercel frontend and Hostinger careers shell remain HTTP 200. As a continuity measure, the existing Neon/Vercel API path has been re-enabled behind an explicit `DISABLE_LEGACY_VERCEL_API=1` retirement switch; Oracle remains the planned source of truth.
- Next action: rebuild the Oracle deployment with a lighter runtime or a larger Always Free-compatible shape, then execute the guarded Oracle rollout, open guest 80/443, and complete database parity/readiness checks before setting `DISABLE_LEGACY_VERCEL_API=1`. No paid plan, upgrade, termination or data deletion was selected.

### B-004 — Oracle identity migration is incomplete

- Severity: High for Oracle internal-app cutover
- Status: IN PROGRESS pending controlled cutover
- Evidence: Oracle now owns a `staff_users` table and auth/user-management API; hosted routing supports Oracle, but existing Vercel profiles have not been migrated and the controlled cutover has not been verified.
- Attempted: added Oracle username/password login, `/api/auth/me`, admin CRUD and duplicate/last-admin safeguards.
- Next action: migrate existing staff accounts through an approved process, then switch the internal app/API contract as one tested cutover.

### B-005 — GitHub repository publication

- Severity: Medium for repository delivery
- Status: IN PROGRESS
- Evidence: `git push origin main` succeeded through commit `5028b1c`, and the Vercel production deployment completed from the verified frontend commit `08b9d83`.
- Attempted: restored the repository push path and verified the resulting remote update.
- Current note: the local documentation commits through the current deployment record are verified, but subsequent `git push origin main` attempts are hanging without server output; `git ls-remote` still reports remote `main` at `3117fee`. The connected GitHub writer can read the repository but its contents writer returns HTTP 403 `Resource not accessible by integration`, so the remote was not falsely reported as updated.
- Risk: the verified documentation delta is local-only until GitHub transport recovers; Oracle deployment remains covered by B-003.
- Next action: retry the normal Git push when GitHub transport is responsive, then monitor CI and execute the guarded Oracle rollout after approved VM access is available.

## Resolved security issue

The legacy Vercel career upload route was retired with `410 Gone`, and the unused Vercel Blob dependency was removed. The Oracle career path remains the intended private-storage path; signed preview verification is still part of the controlled cutover QA.
