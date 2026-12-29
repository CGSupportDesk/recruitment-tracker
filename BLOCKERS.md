# truhyre Blockers

## Active blockers

### B-017 — Oracle private resume volume is below the 50 GB requirement

- Severity: High for the planned 50 GB+ resume library.
- Status: IN PROGRESS — current VM is healthy, but the required capacity is not provisioned.
- Evidence (read-only recheck, 29 Dec 2026): `lsblk` still shows only the 46.6 GB boot disk, with a 29.5 GB root logical volume and a separate 15 GB `/var/oled` logical volume; no additional resume block volume is mounted. The root filesystem has approximately 9.1 GB free and `/var/lib/truhyre/resumes` uses approximately 1.5 GB. Oracle API and worker services remain active.
- Risk: the current setup can continue serving the imported library, but it cannot safely meet the stated 50 GB minimum or future 10 GB growth requirement with the current root volume and same-volume backups.
- Constraint: no paid resource, billing change or unapproved cloud mutation will be created automatically.
- Next action: provision or attach an approved Always Free-compatible private volume of at least 50 GB, mount it as the resume storage root, migrate/verify the existing private files and re-run readiness plus backup/restore checks.
- Official Oracle Free Tier guidance rechecked 29 Dec 2026: the home region includes 200 GB total of combined Always Free boot and block-volume storage, and an attached block volume can expand a compute instance. The volume must be created in the tenancy home region to remain Always Free; creating it elsewhere can incur regular charges. Safe next action is therefore to confirm the tenancy home region and remaining block-volume quota in the OCI console, then create only an Always Free-eligible 50 GB+ block volume there. No cloud resource was created during this recheck.

### B-015 — Accessible Vercel account is connected to the wrong GitHub repository (resolved)

- Severity: High for live frontend promotion; resolved for the authoritative project.
- Status: RESOLVED — authoritative project and repository are accessible.
- Evidence: the authenticated Vercel CLI reports the authoritative `cgs-upport-desk-s-projects/recruitment-tracker` project and `https://truhyre.theclosinggap.net`; the separate `cgadmin24s-projects` browser project remains unrelated and was not modified. The current custom-domain bundle is `/assets/index-lz0pMMUb.js`, matching the current local build and containing the today-first attendance flow, team selector and approval queue.
- Authoritative CLI recheck: project inspection confirms GitHub repository `CGSupportDesk/recruitment-tracker`, production branch `main`, Vite framework settings and owner `CGSupportDesk's projects`; the unrelated browser project was not the deployment source.
- Attempted: direct production promotion was retried against the authoritative scope and reached the Vercel free-plan deployment quota before build. That quota is tracked under B-007; it is no longer a repository-scope blocker.
- Impact: resolved; the latest attendance UX is live on the authoritative custom domain and the maintained GitHub source is connected to the project.
- Required next action: retain hosted bundle verification in the release gate; no paid upgrade is authorized.

### B-014 — Vercel alias has not promoted the Oracle-routing fix

- Severity: High for internal login usability
- Status: RESOLVED — promoted and browser-verified
- Evidence: Vercel check for the latest `main` build succeeded; the live custom alias now serves `assets/index-j0FMOIrw.js` containing the alias-routing fix. Direct Playwright smoke logged in as Admin and opened the dashboard; direct Oracle admin login returns HTTP 200, while the retired Vercel API correctly returns HTTP 410.
- Attempted: automatic Git push and direct Vercel CLI promotion. The initial token was rejected, but the existing Git integration later promoted the `main` build without a billing or plan change.
- Impact: resolved; the live login flow now uses Oracle.
- Next action: retain the hosted login smoke as part of the release gate.

### B-013 — Hostinger careers security headers

- Severity: Medium
- Status: RESOLVED — published and verified on the careers subdomain only
- Evidence: Hostinger File Manager published the repository `public/.htaccess` into `/domains/theclosinggap.net/public_html/careers`. A live `Invoke-WebRequest` check on 25 December 2026 returned HTTP 200 with HSTS, the intended Content-Security-Policy, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` and `Permissions-Policy`. `/roles` also returns HTTP 200.
- Scope confirmation: `https://theclosinggap.net/` remains HTTP 200; the corporate document root was not modified.

### B-012 — Vercel project/repository and production alias are aligned

- Severity: Resolved for the current production project
- Status: RESOLVED — verified by Vercel CLI and live bundle hash
- Evidence: Vercel project `cgs-upport-desk-s-projects/recruitment-tracker` reports Git repository `CGSupportDesk/recruitment-tracker`, production branch `main`, Vite build settings, and production URL `https://truhyre.theclosinggap.net`. The current alias is Ready and `infra/verify-live-bundle.ps1` confirms an exact local/live bundle match after the latest promotion.
- Note: a separate browser session was logged into an unrelated Hobby project under `cgadmin24s-projects`; it was not modified. The authoritative project is the CGSupportDesk team project above.
- Verification date: 24 December 2026.

### B-007 — Vercel production deployment eligibility / quota history

- Severity: Medium
- Status: IN PROGRESS — latest frontend is deployed and current; commercial eligibility remains tracked
- Affected areas: hosted internal app alias and Briefcase AI assist.
- Evidence: production deployment `dpl_E69XpuasFruM5TKqdbVWSRyCSjaq` is READY and aliased to `https://truhyre.theclosinggap.net` from the verified `main` branch. Live browser QA confirms the integrated Work Hub, Smart Resume Database, protected PDF preview, labeled dashboard charts, Clients module, and role-specific dashboards.
- Security posture: neither API key is committed to Git or browser code. The Oracle private environment was configured; Vercel keys remain unset until a valid deployment credential is available.
- Next action: keep the current production alias monitored; no billing upgrade is required or authorized.
- Latest controlled promotion attempt (29 Dec 2026): the Admin credential-control accessibility fix passed local tests, lint and build, but Vercel rejected production promotion before build with `api-deployments-free-per-day` / `more than 100`. The source is committed and pushed; the current live alias remains unchanged. No repeated retry or billing change was made.
- Latest resolution (28 Dec 2026): deployment `recruitment-tracker-r5ozdf3iy-cgs-upport-desk-s-projects.vercel.app` is Ready and Production (Current), with exact local/live bundle match for commit `ce05255`; the attendance release is live. Earlier quota-mismatch entries below are historical evidence and are superseded by this promotion.
- Code-side quota mitigation: the Vercel function surface was reduced from 14 files to exactly 12, the Hobby-plan function limit. The subsequent production deployment completed successfully after the quota window became available.
- Oracle update: the private environment contains both keys and the model `openai/gpt-oss-20b`; both providers were exercised through the authenticated Oracle route. Groq returned HTTP 403 with Cloudflare code `1010` from the Oracle VM for both keys, so the guarded fallback is functioning but the provider is rejecting the Oracle egress IP. The keys were not exposed in logs or committed to Git. This is an external provider/network restriction, not a frontend or authentication defect.
- Next action: keep AI optional and fail closed in the UI; use a valid Vercel deployment or another approved server-side egress for Groq if AI assistance is required in production. Do not expose the keys in browser code.
- Latest controlled promotion (29 Dec 2026): commit `477edba` contains the chronological dashboard chart-order fix and passes local tests/build/lint, but `vercel deploy . --prod --yes --scope cgs-upport-desk-s-projects` was rejected before build with `api-deployments-free-per-day` / more than 100 deployments. No retry loop, billing change or upgrade was made; the current Ready alias remains the prior verified chart release.
- Latest recovery (29 Dec 2026): Git-connected deployment `recruitment-tracker-8n5v9hkmw-cgs-upport-desk-s-projects.vercel.app` later reached Ready/Current without a billing change. The custom-domain bundle matches the latest local build and the chronological chart fix is browser-verified live; commercial Hobby eligibility remains the separate policy blocker.
- Current source-only follow-up resolution (29 Dec 2026): Git-connected deployment `recruitment-tracker-in9rja4ek-cgs-upport-desk-s-projects.vercel.app` reached Ready/Current automatically. The custom domain now serves `assets/index-mmCFfFvm.js`, exactly matching the local bundle SHA-256 `b0a278050fab3b0881362888124f3318fcd815dd33179eb9cd4fbccb0c1559df`; live Playwright QA verified March 2027 holiday labels. No manual quota retry or billing change was made.
- Latest controlled promotion attempt (29 Dec 2026): commit `57dd0ae` adds authenticated PDF.js byte-range loading for Oracle resume previews and passes local tests/build/lint, but `vercel deploy . --prod --yes --scope cgs-upport-desk-s-projects` was rejected before build with `api-deployments-free-per-day` / more than 100 deployments / retry in one day. Follow-up source-only session-expiry hardening and branded loading-state UX are also queued; the live bundle remains `assets/index-mmCFfFvm.js`; no paid upgrade or retry loop was used.
- Latest recovery (29 Dec 2026): Git-connected deployment `recruitment-tracker-mn14jt4la-cgs-upport-desk-s-projects.vercel.app` reached Ready/Current after the quota window recovered. The custom domain now serves `assets/index-kemr035o.js`, exactly matching the local build; live bundle inspection confirms the branded loading state and ranged PDF preview implementation, and hosted continuity passed. No billing change was made.
- Current source-only follow-up (29 Dec 2026): Careers outage empty-state fix is committed as `75189cd` and passes local focused/full QA, lint and build. The custom domain still serves the prior `assets/index-DTlUTdLJ.js` while the current local build is `assets/index-uhBQx3PW.js`; the visitor-facing fix is not claimed live until exact bundle parity returns. No billing change or repeated promotion attempt was made.
- Controlled promotion recheck (29 Dec 2026): `npx vercel deploy . --prod --yes --scope cgs-upport-desk-s-projects` was rejected before build with `api-deployments-free-per-day` / more than 100 deployments / retry in one day. No billing change was made and no further retry will be attempted in this execution window; the prior live bundle remains the verified production state.
- Continuity update: deterministic local assistance is deployed to Oracle; authenticated Oracle AI returns `local-fallback` when Groq is rejected by Cloudflare. The current Vercel production deployment is live; the remaining AI risk is the external Groq egress restriction.
- Browser evidence: production login, dashboard chart labels/numbers, integrated Work Hub, Smart Resume Database (5,581 records), Clients page and Admin/HR Lead/HR Executive surfaces all render correctly on the current alias. Work Hub AI safely reports the Groq provider restriction and applies the local fallback; the careers portal remains separately cut over and verified against the Oracle API.
- Current quota evidence (24 Dec 2026): the production deploy for commit `1933abe` was rejected by Vercel with `api-deployments-free-per-day` and a 24-hour retry window. The existing production alias remains healthy; the hidden-tab polling optimization is committed to GitHub and ready to deploy after quota reset. No billing change or upgrade was attempted.
- Latest quota recheck (25 Dec 2026): production promotion of the verified navigation-palette commit `a059561` was rejected again with `api-deployments-free-per-day` and a 24-hour retry window. The source change is pushed to GitHub; the existing production alias remains unchanged until Vercel permits the next deployment. No billing change or upgrade was attempted.
- Fresh deployment evidence (24 Dec 2026): deployment `dpl_E69XpuasFruM5TKqdbVWSRyCSjaq` reached READY and is aliased to `truhyre.theclosinggap.net`. The live JavaScript bundle contains `https://api.theclosinggap.net`, and the direct Oracle `/ready` and `/api/careers` checks return 200. No billing change or upgrade was made.
- Latest deployment attempt (24 Dec 2026): commit `cde11dd` was pushed to `CGSupportDesk/recruitment-tracker` and passed local tests/build, but `vercel deploy --prod` was rejected with `api-deployments-free-per-day` because the free team exceeded 100 deployments. The current production bundle remains healthy; the new client-side API timeout is ready in GitHub and will publish after the quota window resets. No paid upgrade was attempted.
- Fresh deployment verification (current): deployment `dpl_5SztVJM7ngprpDSYCjb5rNEeWzs7` is `READY`, target `production`, and marked `Production (Current)` with aliases including `truhyre.theclosinggap.net`. The custom domain and deployment URL return identical HTML and asset references. The quota condition cleared without billing or plan changes.
- Current deployment evidence (25 Dec 2026): Vercel deployment `recruitment-tracker-hwgknt548-cgs-upport-desk-s-projects.vercel.app` is Ready and Production (Current). `truhyre.theclosinggap.net` serves `/assets/index-D2La-xXR.js`; its SHA-256 exactly matches the local production build, and the live bundle contains the bounded API-timeout message. The quota window has recovered without billing changes.
- Latest controlled promotion attempt (28 Dec 2026): the Admin resume-volume warning commit `31b85de` passed local focused tests, build and lint, but `vercel deploy --prod --yes --scope cgs-upport-desk-s-projects` was rejected before promotion with `api-deployments-free-per-day` / more than 100 deployments / retry in 24 hours. Live bundle verification correctly reports the existing production hash rather than claiming the warning is live. No billing change or retry loop was attempted.
- Latest GitHub status evidence (25 Dec 2026): the Vercel check for commits `aada857` and `241c780` is `failure` with target `upgradeToPro=build-rate-limit`. Oracle/backend deployment is healthy, but these latest frontend/docs pushes have not been promoted by the Vercel integration. No paid upgrade was attempted; the previously Ready production alias remains the last verified frontend release.
- Fresh CLI recheck (24 Dec 2026): `npx vercel deploy . --prod -y` was rejected before build with `api-deployments-free-per-day` because the free team exceeded 100 deployments for the day. Vercel reports retrying after one day; no paid upgrade or repeated retry was attempted.
- Pagination fix release attempt (24 Dec 2026): commit `861bc9e` fixes the Oracle `?`/`&` query separator bug that emptied the live Candidates table, with targeted tests and build passing. Vercel rejected both the integration check and a direct production deploy with the same `api-deployments-free-per-day` limit; the fix is in GitHub but is not claimed live until the quota resets.
- Latest visual-system release check (25 Dec 2026): commit `1e2aa08` is pushed with the unified icon/accent palette and passes frontend QA, but the Vercel check still reports `upgradeToPro=build-rate-limit`. No billing change or upgrade was attempted; the current production alias and Oracle compatibility bridge remain the safe live state.
- Direct release recheck after the latest QA turn: `npx vercel deploy . --prod -y` was rejected before promotion with `api-deployments-free-per-day` (more than 100 deployments; retry in 24 hours). No paid upgrade or repeated retry loop was used.
- Current release verification (25 Dec 2026): GitHub commit `62eec97` was accepted by the Vercel integration; deployment `recruitment-tracker-9sz8ea35x-cgs-upport-desk-s-projects.vercel.app` is `Ready / Production (Current)`. The custom internal domain returns HTTP 200. No billing change or upgrade was made. Commercial-eligibility policy review remains the only open item for this blocker.
- Current recheck (28 Dec 2026): GitHub checks for the later commits `d5b6029`, `eb2e054` and `45cb65f` report `failure` with target `upgradeToPro=build-rate-limit`; the current production alias remains the last verified frontend release and continues to return HTTP 200. No paid upgrade, quota retry loop or billing change was attempted. The Oracle API deployment is independent and remains healthy.
- Attendance UX rework (28 Dec 2026): commit `7335a5c` is pushed and all local QA passes, but a single controlled `vercel --prod` attempt was rejected with `api-deployments-free-per-day` (more than 100 deployments; retry in 24 hours). The custom domain remains on the prior healthy bundle; no paid upgrade or retry loop was used.
- Current bundle evidence (28 Dec 2026): `infra/verify-live-bundle.ps1` confirms local `assets/index-CPGrcZaz.js` and live `assets/index-DNBVHzxB.js` differ. The mismatch is expected until Vercel accepts a new production promotion.
- Latest promotion evidence (28 Dec 2026): Vercel deployment `dpl_6cvpMowe6ZBpUniUpqGd2NCrxfSs` is Ready and current on `truhyre.theclosinggap.net`; it serves the bundle from the prior attendance UX release (`assets/index-CPGrcZaz.js`). The newer local bundle (`assets/index-BopCxDzS.js`) contains the follow-up feedback-state refinement and remains queued behind the quota.
- Team-wide deployment inventory (28 Dec 2026): Vercel's current deployment metadata points to GitHub commit `c71b93d`; no Ready deployment for the newer commits through `3916390` exists to promote. This confirms the remaining gap is a missing accepted deployment, not an unpromoted preview.
- Latest frontend promotion attempt (28 Dec 2026): explicit `vercel deploy . --prod --yes --scope cgs-upport-desk-s-projects` for the current repository was rejected before build with `api-deployments-free-per-day` / `Resource is limited - try again in 1 day`. The source accessibility fix is pushed in Git, but the existing Ready alias still serves the prior bundle; no paid upgrade or repeated retry was attempted.
- Latest attendance promotion attempt (28 Dec 2026): explicit `vercel --prod --yes --scope cgs-upport-desk-s-projects` from the current checkout was rejected with `api-deployments-free-per-day` / `more than 100`. Local attendance tests, lint and build pass; GitHub contains the source, but the existing alias still serves `/assets/index-CYISKtqZ.js`.
- Latest attendance UX follow-up (28 Dec 2026): commit `23442f6` is pushed with the duplicate team-member selector removed, but direct promotion was again rejected with `api-deployments-free-per-day` / `Resource is limited - try again in 24 hours`. No paid upgrade or retry loop was attempted; the change remains safely queued in GitHub.
- Latest accessibility follow-up (28 Dec 2026): commit `5be1130` is pushed with semantic attendance grid cells and passes the full frontend suite; no new Vercel promotion was attempted while the same quota condition remains active.
- Oracle startup resilience (28 Dec 2026): intermittent public `/ready` latency was confirmed while the VM-local readiness checks remained healthy. The frontend now fails open to authenticated login on a hosted Oracle readiness timeout; the API remains protected and the underlying public-latency observation is retained for monitoring.
- Promotion follow-up (28 Dec 2026): direct Vercel promotion of `dac871a` returned `fetch failed` twice from the Vercel control plane; no billing change or repeated retry loop was used. GitHub remains current and the last verified production deployment is `375e5fd`.
- Latest promotion attempt (28 Dec 2026): direct Vercel promotion of the startup-health latency fix `6d48f1f` was rejected with `api-deployments-free-per-day` / more than 100 deployments and a one-day retry window. No paid upgrade or billing change was made; the existing production alias remains healthy.
- Latest backup recheck (28 Dec 2026): database and resume archives at `/srv/truhyre/backups/20261228T024933Z` verified successfully and are fresh; storage capacity remains the unresolved 30 GB-root limitation.
- Recovery verification (28 Dec 2026): Vercel automatically promoted deployment `dpl_C64netcDRWv5cg4obR8kQWCZgS3k` after the quota window recovered. The custom domain now serves `/assets/index-lz0pMMUb.js`; live bundle inspection found the today-first check-in, `Who are you reviewing?`, `Approval queue` and `Submit for approval` markers. No billing change was made.
- Latest source promotion attempt (28 Dec 2026): commit `3fbed69` adds the login `Retry-After` hint and passes local QA, but explicit production promotion was rejected before build with `api-deployments-free-per-day` / more than 100. The custom domain still serves `/assets/index-lz0pMMUb.js`, so the login hint is not claimed live. No paid upgrade or billing change was made.
- Oracle backend recovery: guarded deployment advanced the API/worker to commit `8a77b84` and live isolated login probing verified the retry-window response. The remaining promotion gap applies only to the Vercel frontend bundle.
- Follow-up release verification (28 Dec 2026): the next current Ready deployment automatically promoted after the quota window recovered; the live bundle contains `Username for password change for`, and fresh authenticated Settings QA reported zero console errors/warnings. The earlier promotion blocker is resolved without billing changes.
- Latest safe promotion attempt (28 Dec 2026): commit `0badc81` is pushed to `main`, but an explicit production deploy was rejected before build with `api-deployments-free-per-day` / `Resource is limited - try again in 1 day`. No paid upgrade or retry loop was used; the existing Ready alias remains unchanged while the shared Briefcase-token refactor waits for a permitted promotion.
- Current recheck (28 Dec 2026): Vercel shows a newer Ready production deployment and the live CSS contains the shared Briefcase tokens, but the latest explicit promotion attempt was again rejected before build with `api-deployments-free-per-day`. The current alias does not yet contain the later JavaScript bulk-upload limit fix; no billing change or repeated retry loop was made.
- Current recheck (28 Dec 2026, latest): the authoritative Vercel project is accessible through the CLI, but an explicit `vercel deploy --prod` was rejected before build with `api-deployments-free-per-day`. Independently, the live `assets/index-D_Hnt90T.js` SHA-256 exactly matches the local production build from the current checkout and contains the attendance `Viewing period`/status-label UI, so the attendance redesign is verified live. The login-throttle fix is backend-only and is live on Oracle; no paid upgrade or quota retry loop was made.
- Current recheck (28 Dec 2026, latest): the authoritative Vercel project is accessible through the CLI, but an explicit `vercel deploy --prod --yes --scope cgs-upport-desk-s-projects` for the current checkout was rejected before build with `api-deployments-free-per-day` / `Resource is limited - try again in 1 day`. The live `assets/index-D_Hnt90T.js` bundle does not contain the newer attendance markers (`Pending cells have`, semantic status colors) from commits `3e76939`/later, so the latest attendance UX is not claimed live. No paid upgrade or retry loop was made.
- Current recheck (28 Dec 2026, latest): Vercel automatically promoted the GitHub release after the quota window recovered. The custom domain now serves `/assets/index-B-EloxxW.js` and the matching CSS bundle; live bundle inspection found the attendance `Pending cells have` marker and approved brand-token status styles, with non-brand semantic utilities absent. Internal root, `/attendance`, `/settings`, careers root and Oracle `/ready` all returned HTTP 200. No billing change was made.
- Latest source rework attempt (28 Dec 2026): commit `5df0989` adds the refined attendance workspace UI and passes local frontend QA. `vercel --prod --yes --scope cgs-upport-desk-s-projects` was rejected before build with `api-deployments-free-per-day` / `more than 100`; the current alias remains the previous Ready deployment. No paid upgrade or retry loop was used.
- Recovery verification (28 Dec 2026): deployment `dpl_4zeSErc3SsF89AbteHEX3GvJwMMd` reached `Ready` and the custom domain now serves the exact current local bundle `assets/index-GHCAOlHM.js`; the refined attendance source, including the legacy-bundle cleanup, is live. No billing or plan change was made.
- Latest promotion attempt (28 Dec 2026): the year-aware attendance copy correction in commit `e89bd75` is locally verified, but `vercel --prod --yes --scope cgs-upport-desk-s-projects` was rejected before build with `api-deployments-free-per-day` / `more than 100`. The live alias remains on `assets/index-GHCAOlHM.js`; no paid upgrade or retry loop was used.
- Recovery after commit `840fd30` (28 Dec 2026): the Git-connected production build `dpl_s7nvQjm9J1AwELYbjBT3AasNxCLn` reached `Ready` and automatically promoted the attendance review navigation polish. `infra/verify-live-bundle.ps1` and hosted endpoint preflight both passed; the prior local/live mismatch is resolved.
- Promotion attempt after commit `da23c7b` (28 Dec 2026): Vercel rejected the client/role empty-state release before build with `api-deployments-free-per-day` / more than 100 deployments. No paid upgrade or retry loop was used; the existing Ready alias remains healthy but does not yet include this UI change.
- Current release follow-up (28 Dec 2026): commit `5152998` contains the Smart Resume Database empty-warning display fix and is pushed to `main`. Vercel reports a newer Ready production deployment, but `infra/verify-live-bundle.ps1` still sees the prior `assets/index-hEsAe1pM.js` on the custom alias while the local build is `assets/index-Cd3z_sET.js`. The source fix is not claimed live until an exact bundle match is observed; no paid upgrade or repeated promotion attempt was made.
- Resolution recheck (28 Dec 2026): Vercel deployment `recruitment-tracker-3cwtevezw-cgs-upport-desk-s-projects.vercel.app` reached Ready/Production Current and `infra/verify-live-bundle.ps1` passed with the exact local/live `assets/index-BWRA1q8r.js` hash. Oracle was fast-forwarded to `e7bf1a7`; `/ready`, hosted continuity and authenticated resume search passed, and the live API now returns `null` for empty legacy warning arrays. The earlier pending-promotion note is superseded.
- The follow-up delete-error UX fix is in commit `5cd51f8`; it is pushed to GitHub and locally verified, but is also waiting behind the same Vercel promotion quota. No second manual retry was made.
- Candidate inline-edit error handling is in commit `8de6041`; it is pushed and locally verified, and remains pending the same quota-gated frontend promotion.
- Public careers skip-link accessibility fix is in commit `3fa9549`; focused test, full frontend suite, lint and build pass. Direct production promotion was rejected on 28 Dec 2026 by the same free deployment quota, so it is not claimed live until the Git-connected deployment succeeds.
- The follow-up authenticated-shell skip link is in commit `af52425`; focused tests, lint and build pass. A fresh promotion check still returned `api-deployments-free-per-day` / more than 100, so both accessibility changes remain queued in GitHub only.
- Latest controlled promotion (29 December 2026): deployment `dpl_A8mrsZLutq3kcN48pqsVkDnzuuNW` reached `READY`, target `production`, and is aliased to `https://truhyre.theclosinggap.net` for commit `2cb45fd`. The capability-aware Admin presence UI is deployed; no billing or plan change was made. Commercial eligibility remains a separate policy blocker.
- Current release check (29 December 2026): the review-status filter release is committed as `cf1941a` and passes repository CI, but the public Vercel check reports `Deployment rate limited — retry in 24 hours` (`upgradeToPro=build-rate-limit`). `infra/verify-live-bundle.ps1` confirms the custom domain still serves the prior frontend bundle, so the filter is not claimed live yet. Oracle backend commit `3e0ed41` is live and independently verified. No paid upgrade or repeated deployment loop was attempted.
- Resolution recheck: Vercel later promoted the Git-connected release without a billing change. `infra/verify-live-bundle.ps1` now reports an exact local/live hash for `assets/index-DdlCGsGz.js`; live bundle markers and rendered browser QA confirm the profile-status filter is live and functional. The prior rate-limit note is retained as historical evidence.

### B-001 — controlled Oracle source-of-truth cutover incomplete

- Severity: High
- Status: IN PROGRESS — hosted cutover verified; legacy retirement remains
- Affected areas: internal API, Oracle API, career applications, candidate search, reporting
- Evidence: Oracle PostgreSQL is the approved production authority, and the current hosted internal bundle plus Hostinger careers portal route to the Oracle API origin. The legacy Vercel/Neon data plane still exists as a continuity path and has not yet been retired; the internal `/api/health` compatibility endpoint still reports `provider: neon` but now explicitly marks itself `legacy: true` and identifies Oracle as authoritative, so it is not evidence of the active frontend data plane.
- Attempted: documented the Oracle-authoritative architecture, added hosted Oracle routing, cutover preflight and staff migration utilities, and completed local contract/role-isolation QA.
- Risk: independent databases can show different roles, candidates and applications.
- Next action: complete a read-only table-level parity audit where source credentials are available, then schedule the legacy Neon path retirement as a controlled change with backup and rollback evidence. Both hosted frontend contracts are already switched and live.
- Resume-import note: validation found 5,641 source files, 5,549 unique supported PDF/DOCX files, 92 exact duplicates and approximately 1.56 GB. Profile extraction/import tooling is ready; binary ingestion is held for Oracle private storage so the free Neon PostgreSQL project is not exceeded.
- Historical parity evidence (25 Dec 2026) is retained above for audit context. Current live evidence (28 Dec 2026) supersedes its staff-account finding: Oracle now returns the four intended active identities (`admin`, `kris`, `sach`, `sarath`) with the requested roles, and all four logins have been verified. Remaining B-001 work is controlled legacy-data retirement, not staff identity creation.
- Latest parity attempt (29 Dec 2026): Vercel CLI authentication succeeded, but `vercel env run -e production` refused to inject the 19 secret values into the local child process and supplied no `DATABASE_URL`. The read-only parity preflight therefore could not connect to Neon; no credentials were printed or stored and no database was changed.
- Fresh parity recheck: Vercel production environment listing confirms the legacy `DATABASE_URL` exists but is secret-protected; `vercel env run --environment=production` again refused to inject secret values into a local process. The parity audit remains safely unrun, with no secret output or data mutation.
- Latest read-only attempt (29 Dec 2026): installed the declared local `asyncpg` dependency and ran the preflight against the checked-out production environment and Oracle service configuration. The checked-out source value is the literal redacted placeholder `[SENSITIVE]`, so the utility rejected it as a non-PostgreSQL URL before opening a connection. No credentials were printed, stored or changed, and no database was mutated.

### B-002 — commercial Vercel eligibility

- Severity: High for commercial production
- Status: BLOCKED pending plan/account change
- Evidence: authenticated Vercel CLI reported the available team plan as Hobby.
- Official policy recheck (28 December 2026): Vercel's [Terms of Service](https://vercel.com/legal/terms) state that Hobby is for personal or non-commercial use, and Vercel's [pricing page](https://vercel.com/pricing) repeats that Hobby is not for business workloads. truhyre is an internal recruitment system for a company, so the current Hobby deployment cannot be treated as commercially eligible even though it is technically live.
- Attempted: verified account/team metadata without changing billing.
- Current free-state note: the user explicitly prohibited payment or upgrades. The existing Hobby project is serving `truhyre.theclosinggap.net` over HTTPS, but commercial eligibility for a business production workload remains unverified.
- Next action: obtain a business/commercial eligibility decision before treating this free Hobby deployment as the final commercial production arrangement; do not upgrade or incur cost automatically.

### B-003 — external infrastructure access

- Severity: High for live cutover
- Status: IN PROGRESS — Oracle deployment and hosted frontend cutover are healthy; final legacy retirement remains
- Current verified state (25 Dec 2026): the existing VM is responsive; Oracle checkout is `c9bd953`, `truhyre-api` and `truhyre-worker` are active, and local `/ready` returns database, migrations, Redis and resume-storage `ok`. The older timeout/freeze entries below are historical recovery attempts, not the current service state.
- Affected areas: Hostinger careers hosting, Oracle VM, DNS, TLS and Vercel custom domain.
- Evidence update: the approved Oracle VM exists at `129.203.56.175` on the Always Free micro shape and the API is healthy at `https://api.theclosinggap.net`. The Hostinger careers portal and Vercel internal alias both serve Oracle-routed bundles; the internal alias now matches the current verified checkout. The legacy Neon/Vercel API path remains only as a continuity path pending controlled retirement.
- Historical recovery evidence: Oracle console previously showed `ERR_CONNECTION_CLOSED` and SSH to `129.203.56.175:22` timed out. The hosted continuity path persists client submissions, communications and placements in Neon and serves applications through the existing Vercel function; this does not remove the Oracle source-of-truth/cutover requirement.
- Fresh recheck: on 23 Dec 2026, SSH to `129.203.56.175:22` again timed out during banner exchange. The Oracle console still reported `Stopping` after the authorized normal reboot; no deployment or package installation was attempted against the unresponsive guest.
- Latest Oracle capacity check: the console offered `VM.Standard.A1.Flex` at 1 OCPU/6 GB and marked it Always Free-eligible, but its cost estimator displayed `$2.76/month` with the default 50 GB boot volume. Reducing the boot-volume field to 20 GB produced a validation error because the selected image requires at least 50 GB, while the estimator still displayed `$1.17/month`. The creation form was cancelled; the instances list confirms that only the original `truhyre-api` VM remains. Because the project is constrained to zero-cost resources, no paid plan, upgrade, new VM, termination, reboot, or data deletion was selected.
- Fresh network recheck: TCP probing reached port 22, but SSH did not complete its protocol banner within 10 seconds. Ports 80, 443 and 5432 were not reachable, and `https://api.theclosinggap.net/ready` timed out. This is not sufficient evidence that the guest is healthy or safe to deploy to; the guarded native deployment path is prepared but has not been executed.
- Deployment attempt update: the native installer was started after the VM returned to `Running`. The combined DNF transaction was killed by the 1 GB memory limit; a single `postgresql-server` retry with weak dependencies disabled also stalled DNF and made SSH stop completing its banner. At the time of the retry, the guest had approximately 500 MiB RAM, 944 MiB swap and 24 GiB free root disk; Python 3.9 was already present, but PostgreSQL, Redis and Caddy were not. The Oracle console was used to initiate another normal reboot. No PostgreSQL, Redis, API service or resume data was successfully installed on the guest.
- Latest recovery attempt after SSH returned: the guarded installer reached the guest, but DNF spent the full bounded timeout loading Oracle repository metadata and installed nothing. A direct exact-RPM transaction then caused another temporary guest freeze; SSH recovered afterward. A 2 GiB swap file (`/swapfile-truhyre`) was added on the existing boot volume to reduce memory pressure. No PostgreSQL, Redis, API service or resume data was successfully installed, and no paid resource or shape change was made.
- Recovery follow-up: the normal reboot remained in `Stopping`; the Oracle console then returned `Too many requests for the tenant` when a force-reboot request was attempted. The instance remains the single existing `VM.Standard.E2.1.Micro` resource and SSH still fails during banner exchange. No further OCI mutation will be attempted until the tenant operation state clears.
- Resumed recovery attempt: the console later showed the same VM as `Running` and SSH succeeded. A reduced prerequisite install (`git`, `python3-pip`, `python3-devel`, `libmagic`, weak dependencies disabled) was started, but the 1 GB guest stopped responding during the DNF transaction and SSH again timed out. The console still reports `Running`, but the guest is not responsive. No application, database, paid resource, or production cutover change was completed.
- Latest recovery attempt: after the guest became unresponsive again, the logged-in OCI console accepted a normal reboot with force reboot unchecked. The instance has remained `Stopping`; OCI now disables both Stop and Reboot actions while the operation is in progress, and SSH still times out. No package installation, data migration, paid resource, or destructive action was performed.
- Next action: complete the remaining read-only parity audit and only then set `DISABLE_LEGACY_VERCEL_API=1` during an approved maintenance window. No new VM, paid resource, or shape change is required for the current ready guest.
- Latest recovery evidence: the existing VM is responsive with API, worker and Caddy services running. Guest `firewalld` allows only HTTP/HTTPS in addition to SSH; Caddy has a valid Let's Encrypt certificate for `api.theclosinggap.net`. Public `/ready` returns 200 with PostgreSQL, migrations, Redis and resume storage healthy. Oracle `/api/health` reports provider `oracle`.
- Admin bootstrap evidence: the new Oracle database had zero staff rows. The explicitly requested `admin` account was inserted with a bcrypt hash, and public login plus authenticated `/api/auth/me` and protected clients access now succeed. The four active Oracle staff identities are now verified; broader Neon-to-Oracle data parity and legacy retirement remain outstanding.
- Latest deployment evidence (25 Dec 2026): the guarded systemd rollout fast-forwarded Oracle to `c9bd953`; migrations were already current, both services restarted successfully, public `/api/health` returned `provider: oracle`, and the hosted continuity preflight passed with Oracle readiness enabled.
- Current recheck (29 Dec 2026): SSH access is responsive, `truhyre-api` and `truhyre-worker` are active, `/ready` reports database, migrations, Redis and resume storage `ok`, and the guarded rate-limit rollout completed successfully. Earlier guest-freeze and `Stopping` entries above are historical recovery notes.
- Capacity safeguard (29 Dec 2026): `REQUIRE_RESUME_STORAGE_READY=true` and `MIN_RESUME_FREE_BYTES=2147483648` are now active on the Oracle service environment. This is a safety floor only; it does not resolve the separate 50 GB private-volume requirement.

### B-004 — Oracle identity migration is complete

- Severity: High for Oracle internal-app cutover
- Status: RESOLVED — current Oracle staff registry verified
- Evidence (live Oracle recheck, 28 Dec 2026): `/api/users` returns the four intended identities (`admin`, `kris`, `sach`, `sarath`) with roles Admin, HR Executive and HR Lead; protected login returned HTTP 200 for all four accounts. No password values were logged or changed during verification.
- Attempted: added Oracle username/password login, `/api/auth/me`, Admin CRUD, duplicate/last-admin safeguards and recreated the three non-admin accounts through the approved Admin workflow.
- Impact: the Oracle staff registry now has the required identity and role parity for the active user set. Historical legacy identities remain a separate cutover/data-retirement concern under B-001, not an unresolved Oracle account-creation blocker.
- Next action: retain live role-isolation checks and complete the broader controlled Neon retirement under B-001.

### B-005 — GitHub repository publication

- Severity: Medium for repository delivery
- Status: RESOLVED for the current development branch
- Evidence: `git push origin main` remains healthy through the latest verified commit, including the palette consistency correction, continuity preflight hardening, Oracle migration, resume-processing fixes, integrated Work Hub and AI endpoint failure containment. Oracle and the exact Vercel production bundle are synchronized to the same branch.
- Attempted: restored the repository push path and verified the resulting remote update.
- Current note: GitHub transport is currently responsive and the remote branch contains the verified Oracle and frontend fixes. Oracle remains the API authority and Vercel serves the current verified internal frontend bundle.
- Next action: monitor CI and keep the guarded Oracle rollout available for approved backend changes; the current Oracle API deployment is healthy and synchronized with `main`.

### B-006 — Hostinger careers static bundle publication

- Severity: High for the public career portal
- Status: RESOLVED after verified publication
- Evidence: Hostinger extraction confirmed 8 items replaced in `/domains/theclosinggap.net/public_html/careers`; `careers.theclosinggap.net` returns HTTP 200 and the frontend routes API calls to `truhyre.theclosinggap.net`. The target is separate from the corporate root.
- Risk: none identified after target verification; the corporate root was not changed.
- Completed: uploaded and extracted `truhyre-careers-dist-live-20261223.zip` with explicit replacement approval; live page/API-boundary checks passed. No DNS, billing change or corporate-site mutation was made.
- Next action: keep the careers publication verified during future releases; focus remaining cutover work on B-001 and the documented storage/backup constraints.

## Resolved security issue

The legacy Vercel career upload route was retired with `410 Gone`, and the unused Vercel Blob dependency was removed. The Oracle career path remains the intended private-storage path; signed preview verification is still part of the controlled cutover QA.

## B-008 — 2 encrypted source resumes remain unrecoverable

- Severity: Low for the valid archive; the remaining two files cannot be safely parsed without replacing the source binaries.
- Status: BLOCKED pending clean copies from the source archive.
- Evidence: nine PDF files had a recoverable multipart boundary wrapper and one DOCX had a recoverable nonstandard `document2.xml` package reference. Those ten resumes were repaired in memory, uploaded to Oracle, and all reached `complete` extraction status. The two remaining DOCX files begin with `MSMAMARPCRYPT` and are encrypted/non-DOCX payloads, so no safe content recovery is possible without a password or clean source copy: `180003000002050948_Nityanand Resume1 (1) (1).docx` and `180003000002223027_Maaz Shaikh sap r1.docx`.
- Current import state: 5,547 originally valid profiles plus 10 recovered profiles are stored in Oracle; exact duplicates remain excluded separately. The two encrypted files are the only known source resumes not represented by a safely parsed profile.
- Next action: obtain clean source copies or the decryption password only if these two candidates are required. Do not attempt cryptographic bypass or invent candidate details.

### OCR note

The Oracle Always Free runtime does not currently include Tesseract or Python OCR packages. Empty/scanned documents are therefore explicitly marked for HR review instead of being processed through an unverified or resource-heavy OCR installation.

## B-009 — Resume extraction worker failed while committing JSONB events (resolved)

- Severity: High for smart search and automatic profile generation.
- Cause: the deployed worker serialized `candidate_events.payload` to a string even though PostgreSQL stores that column as `jsonb`; after extraction, the transaction rolled back and candidates remained queued/processing. The worker also created a new asyncio loop for every Celery task while reusing an asyncpg pool, causing cross-loop failures on subsequent tasks.
- Fix applied: worker events now pass a native dictionary to the JSONB column, the Celery process reuses one event loop, extracted text is sanitized for PostgreSQL NUL bytes, overlong locations are bounded, and out-of-range experience values are discarded rather than violating the database constraint. The corrected worker was installed on the Oracle VM and restarted successfully.
- Additional fix: one imported DOCX set contained corrupt embedded-image CRCs even though `word/document.xml` was readable. The extractor now falls back to text-only XML extraction for that case, preserving searchable resume content while clearly leaving any uncertain fields for HR review.
- Search API hardening: extracted email values are treated as untrusted text in the read/search response model, so one malformed legacy address cannot turn an entire paginated search page into HTTP 500. New candidate edits and application inputs remain strict email validation.
- Final verification on 24 Dec 2026: all 5,581 Oracle candidate records were audited across 56 pages with no API page errors: 5,537 complete and 44 manual-review; no queued, processing or failed records remain. Oracle `/ready` is HTTP 200 and the worker service is active on the corrected Celery/Redis dependency set. The malformed source files listed in B-008 remain the only records excluded from import.

## B-010 — Search cold-start latency on the Always Free micro

- Status: IN PROGRESS — response correctness is stable, but the public concurrent-latency target remains open.
- Severity: Medium — the API is usable and local execution is fast, but public edge-path latency is above the target in some bursts.
- Evidence: before compression, the first fresh authenticated benchmark against `api.theclosinggap.net` completed 100/100 requests with HTTP 200 at concurrency 10 and measured p95 2,879.7 ms; the immediate repeat measured p95 667.0 ms. After the JSON-only gzip deployment, two separate post-idle 10-request bursts completed 10/10 with p95 368.5 ms and 405.2 ms. The response remained correct and HTTP 200 in every request.
- Root cause: the single-OCPU Oracle Always Free micro experiences cold-cache and concurrent PostgreSQL/API CPU contention during broad searches over 5,581 profiles. The API remains correct and search fallback behavior is covered: exact `engineer` returned 2,763 matches and partial `eng` returned 29 matches.
- Mitigation applied: full-text GIN and structured trigram indexes are live in migration `024_candidate_search_trigram_indexes.sql`; the compact structured search document is live in migration `025_compact_candidate_search_document.sql`; repeated role-scoped searches are cached for three seconds and concurrent identical requests are coalesced; full resume text is not selected into search cards; exact `COUNT(*) OVER()` was replaced with `page_size + 1` pagination and `has_more`.
- Latest read-only plan/API recheck (28 December 2026): the default PostgreSQL plan initially took 2,841.9 ms with a sequential scan. After the reloadable planner tuning (`effective_cache_size=256MB`, `random_page_cost=1.1`), the same default plan uses the existing GIN index. Three live 10-request samples returned 30/30 HTTP 200 with p95 values of 495.6 ms, 226.6 ms and 166.0 ms; the later compressed post-idle samples are below the target as recorded above.
- Fresh post-idle recheck (28 December 2026): a 10-request burst returned 10/10 HTTP 200 with p50 1,782.8 ms and p95 1,825.1 ms; a single subsequent request completed in 215.0 ms. This confirms the remaining gap is concurrent cold-cache/connection contention, not an incorrect search result or index. The 500 ms cold-burst target remains open.
- Layer profile (28 December 2026): the live indexed PostgreSQL query completed in 21.1 ms with 6,182 shared-buffer hits; the excess latency is therefore outside PostgreSQL execution, likely cold API connection/TLS/pool serialization on the single-worker micro. No further index change is justified by the evidence.
- Mitigation recheck after commit `b9c1c56` (28 December 2026): bounded the async API pool to two fixed connections with no overflow on the 512 MiB guest. The next 10-request live burst returned 10/10 HTTP 200 with p50 707.6 ms and p95 807.0 ms, a material improvement over the prior 1,825.1 ms post-idle p95. The API is more stable under the constrained memory budget, but the cold-burst target remains open and no paid capacity change was made.
- Layer isolation recheck (28 December 2026): a fresh public 10-request burst returned 10/10 HTTP 200 with p50 757.4 ms and p95 777.4 ms; the same burst directly against `127.0.0.1:8000` returned p50 133.5 ms and p95 171.6 ms. Local Caddy HTTPS readiness completed in 167 ms. This isolates the remaining gap to public network/edge path overhead rather than PostgreSQL or API execution; no further application query or VM tuning is justified on the current evidence.
- Latest recheck (29 December 2026): 20/20 public authenticated requests returned HTTP 200, with warm-sample p95 values of approximately 1,102 ms, 1,014 ms and 979 ms; the direct Oracle VM sample remained at approximately 67 ms p95. This reinforces that the remaining variance is outside the database/API process.
- Latest read-only benchmark recheck (29 December 2026): 20/20 requests returned HTTP 200, but the concurrent public path measured p50 1,429.6 ms and p95 2,670.9 ms (min 195.2 ms). The target remains variable and open; no production tuning or data mutation was performed.
- Fresh live benchmark recheck: 20/20 requests returned HTTP 200, with p50 1,205.1 ms, p95 2,223.2 ms and minimum 189.1 ms. Search correctness remains intact; the public latency target is still open and no production tuning or data mutation was performed.
- Fresh live benchmark recheck: 20/20 authenticated `engineer` searches returned HTTP 200, with median 1,246.6 ms, p95 2,010.4 ms and minimum 196.8 ms. Correctness remains intact; public cold/concurrent latency variance remains open and no production tuning or data mutation was performed.
- Next action: retain the bounded API pool and JSON-only compression, monitor hosted smoke checks, and revisit only with an approved edge/network change. No paid resource or shape change was made.

## B-011 — Backup is verified locally; off-host storage remains outstanding

- Status: IN PROGRESS — local backup and restore verification pass; off-host replication is not configured.
- Severity: High for disaster recovery readiness; live operation is unaffected.
- Evidence: Oracle backup `/srv/truhyre/backups/20261224T111144Z` was created by the enabled daily timer and self-verified before systemd reported success. It contains a 12.1MB PostgreSQL custom-format dump, a 1.38GB resume archive and a valid SHA-256 manifest; checksum validation, PostgreSQL dump readability and safe resume-archive member checks passed. The disposable restore rehearsal also restored 5,581 candidates and 5,537 resume files into temporary targets and removed those targets successfully.
- Latest scheduled verification (28 December 2026): `truhyre-backup.timer` is active and the run at `/srv/truhyre/backups/20261228T024933Z` completed with status 0. A fresh verifier pass reported the PostgreSQL dump and resume archive as `OK`, passed archive-safety checks and confirmed the approximately 1.3 GB artifact is readable.
- Fresh live verifier recheck: `/srv/truhyre/backups/20261228T024933Z` again passed checksum, PostgreSQL dump readability and resume-archive safety. The artifact contains a 12,268,616-byte database dump, a 1,380,389,383-byte resume archive and a 161-byte checksum manifest.
- Risk: the verified artifact currently resides on the same Oracle boot volume as production, so it does not protect against VM or volume loss. No off-host destination has been authorized/configured.
- Fresh infrastructure check: the VM has no OCI CLI installation and no `OCI_*`/`OFFSITE_*` configuration in `/etc/truhyre/backend.env`; `truhyre-api`, `truhyre-worker` and `truhyre-backup.timer` are active. The guarded uploader therefore remains safely unused, and no bucket or candidate-data copy was created.
- Next action: place future backups on an approved separate/off-host destination. OCI Always Free Object Storage is a viable no-billing option, but its documented allowance is 20 GB combined across Object Storage tiers. The optional uploader now counts the target bucket and refuses any projected usage above 20 GiB; it still requires an existing private bucket plus explicit confirmation. Configure a lifecycle/retention policy before uploading candidate data. No bucket was created and no production restore was attempted.

## B-018 — Resume field completeness requires HR review

- Status: IN PROGRESS — the system correctly preserves uncertainty, but the live dataset still contains profiles without explicit source evidence for several structured fields.
- Severity: Medium — Smart Resume search remains available, while incomplete fields reduce filtering and matching coverage for affected candidates.
- Evidence: the latest read-only audit covered 5,591 live profiles: full name missing 877, email missing 543, phone missing 498, location missing 4,778, skills missing 2,326, experience missing 2,178, latest job title missing 4,911, previous companies missing 5,586, education missing 1,926, certifications missing 3,834, and keywords missing 224. The audit reported 5,547 extraction-complete profiles and 1,823 profiles requiring review.
- Safeguard: extraction only accepts explicit labels or a narrow role-like header heuristic; it does not infer location, job title, employer or education from arbitrary prose, filenames or unrelated address text. Missing facts are shown to HR as review-needed rather than fabricated.
- Next action: continue adding only conservative, evidence-backed extraction patterns with regression tests; provide HR review/edit workflows for unresolved fields. Do not bulk-generate missing facts with AI or mutate the live dataset without source evidence and auditability.
### Latest source verification — role inline edits

- 28 Dec 2026: role inline-edit failure handling is implemented and verified after 27 frontend files / 158 tests, lint and build passed.
- It remains pending on the current production alias until Vercel permits the next free-plan deployment; no paid upgrade or repeated retry was attempted.

### Latest backend QA — team chat

- 28 Dec 2026: corrected the team-chat audit call and verified the complete backend suite at 273 passing tests.
- Frontend failure-state coverage now passes in the 159-test suite; no known chat-send defect remains in source.

### Latest accessibility QA — attendance calendar

- 28 Dec 2026: calendar cells now expose full date/status labels plus today and selected state; attendance and full frontend tests pass.
- The live-bundle verifier currently reports local `assets/index-BHbXBdvr.js` versus live `assets/index-CCeKggN6.js`; source is verified but not yet promoted.
- CI run `52292234979` for `000b5ba` completed successfully. Hosted continuity preflight passed independently; the remaining gap is deployment promotion only.

### Release resolution — live alias aligned

- 28 Dec 2026: Vercel deployment `dpl_8UAZ8Qmpb3e8MmCxQW9P3VdJHvcw` reached Ready and is aliased to `truhyre.theclosinggap.net`.
- `infra/verify-live-bundle.ps1` now passes with identical local/live asset `assets/index-BHbXBdvr.js` and matching SHA-256 hashes.
- Hosted continuity preflight with Oracle enabled also passes. The previous free-plan deployment-quota blocker is resolved without a billing change.
- Command Centre error-state coverage is now complete for the initial-load path; no remaining known defect was found in this audit.
- A single direct promotion attempt after commit `98b2bcc` was rejected before build with Vercel `api-deployments-free-per-day` (more than 100). No repeated retry or billing change was made; the current live alias remains healthy on the previously verified bundle.
- Role-specific dashboard error accessibility is covered for both executive and lead branches; focused suite passes 5/5.

### Deployment promotion rechecked — quota cleared and live bundle verified

- 28 Dec 2026: Vercel later promoted the current Git source automatically to a Ready production deployment. The live alias now serves `assets/index-bVtm6BDw.js`.
- `pwsh -NoProfile -File infra/verify-live-bundle.ps1` passed with identical local/live SHA-256 `91003a94d1df89cf4bd6feff01f0b0f8493f68a70fa954d76f29472ad09db195`.
- No paid upgrade or billing change was made. The prior free-plan quota error is resolved for this release; future quota errors should remain bounded and documented.

### 2026-12-28 follow-up — latest source promoted and verified

- Commit `263370e` adds accessible error alerts for Communications, Submissions, Placements and Resume Database profile editing; local frontend/backend gates pass.
- Vercel later promoted the current source automatically to the Ready production deployment `recruitment-tracker-pp4jm48w3-cgs-upport-desk-s-projects.vercel.app`.
- `pwsh -NoProfile -File infra/verify-live-bundle.ps1` passed with local/live `assets/index-Daw3G1BT.js` and matching SHA-256 `09be58fa0156989ad62317b985972985bfe8ae1e6e60e98b8690b79f565be70e`.
- Hosted continuity preflight with Oracle enabled passed: internal/careers shells 200, retired legacy routes 410, protected search 401, Oracle readiness/careers 200, 27 roles and both CORS origins.
- GitHub Actions run 600 for commit `7ba8995` completed successfully. No paid upgrade or billing change was made.

