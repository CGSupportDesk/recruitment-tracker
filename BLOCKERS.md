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
- Current free-state note: the user explicitly prohibited payment or upgrades. The existing Hobby project is serving `truhyre.theclosinggap.net` over HTTPS, but commercial eligibility for a business production workload remains unverified.
- Next action: obtain a business/commercial eligibility decision before treating this free Hobby deployment as the final commercial production arrangement; do not upgrade or incur cost automatically.

### B-003 — external infrastructure access

- Severity: High for live cutover
- Status: BLOCKED pending access
- Affected areas: Hostinger careers hosting, Oracle VM, DNS, TLS and Vercel custom domain.
- Evidence update: the approved Oracle VM exists at `129.203.56.175` on the Always Free micro shape. The subnet-to-internet quick action has been applied, and `ig-quick-action-truhyreNSG` visibly contains inbound TCP 80 and 443 rules from `0.0.0.0/0` plus the default egress rule. External checks still show ports 80/443 closed; SSH establishes a TCP connection but times out during banner exchange. A controlled OCI graceful reboot was initiated without force power-off; OCI is currently in its documented `Stopping` phase. Until it returns to `Running`, API `/health` and `/ready` remain unreachable. The frontend and careers shells remain HTTP 200. The remaining fault is inside the VM (OS firewall, listener, Docker/Caddy deployment or an unhealthy guest), not the OCI NSG. Hostinger access is available: `careers.theclosinggap.net` maps to `/public_html/careers`, and the truhyre shell plus seven compiled assets are published there without touching `/public_html`. The Vercel custom domain is attached and serving HTTP 200; its required TXT verification record is publicly resolvable.
- Next action: wait for the graceful reboot to complete, verify ports 80/443 and `/health`/`/ready`, then inspect `sshd`, Docker/Compose and Caddy through SSH if access returns. Execute the guarded Oracle rollout only after service readiness passes. Hostinger careers and Vercel internal frontend publication are complete; no paid plan, upgrade, forced reboot or billable resource was selected.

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
