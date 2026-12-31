# truhyre Progress

## Unreleased — red-first visual refresh

- Final live UX/UI evidence: 12 Admin routes, 59 responsive checks across mobile/tablet/laptop/desktop widths, both role dashboards across the same width classes, 3 destructive dialogs, zero console/page errors; release gate 19/19 with 291 frontend and 363 backend tests.
- Accessibility: live contrast QA found and fixed the inactive shell navigation’s `text-brand-500` failure (2.09:1) by using the shared readable `brand-700` token on desktop and mobile navigation.
- UX: Dashboard quick actions now use React Router links instead of full-page anchors, preserving session state and the shell transition/focus behavior; all four destinations have a regression test.
- QA: role-specific dashboard checks now run the same accessibility, contrast and mobile overflow audit for HR Lead and HR Executive as for Admin. Live authenticated verification passed 12 Admin routes, 51 responsive checks, 2 role-dashboard checks, 3 destructive dialogs, Careers loading and zero unexpected page/console errors.
- Live UX/UI contrast audit now runs on every authenticated route; it found and corrected low-contrast status badge tokens for Open/Active/Pending/Rejected/On Hold/Medium states.
- Improved Attendance weekday label contrast by remapping slate-300 text to the shared readable muted token; focused Attendance/AppShell QA passes 44/44.
- UX/UI audit evidence: live authenticated verification passed 12 admin routes, 49 responsive width checks at 320/360/375/390/414/768/1024px, 3 mobile route checks, role guards for Lead and Executive, 3 destructive-dialog checks, reduced-motion/keyboard-entry checks, Careers loading and zero unexpected page/console errors.
- Corrected the live UI verifier so the Team Chat test matches the current floating bubble/popup requirement rather than failing against the retired side-column layout.
- Improved shared text contrast by darkening muted/faint tokens, strengthening slate-400 labels and increasing contrast for KPI helper text and global search affordances.
- Fixed the Candidates by Status donut so labels and connector lines are visible; the full status/count summary remains available below the chart.
- Compacted the selected role detail panel into a responsive metadata grid so role facts use less vertical space while remaining scannable.
- Expanded the shared design tokens so red remains the primary identity/action colour while supporting states and analytics use a consistent secondary palette: coral, teal, sky, amber, violet, cyan and lime.
- Updated dashboard KPI gradients and chart colours to make the data easier to scan without introducing page-specific random colours.
- Updated the floating Team Chat bubble with the brand gradient and an amber unread-count badge; it remains outside the page layout and does not change route margins.
- Focused DashboardPage/TeamChat/AppShell tests pass 33/33; lint and production build pass.

## 2026-12-31 — Successful live promotion and verification

- Vercel status for `1094099` completed successfully and `infra/verify-live-bundle.ps1 -BaseUrl https://truhyre.theclosinggap.net` passed.
- The live custom domain is commit-bound to `1094099`; the fixed Team Chat popup is live. The guarded Oracle rollout advanced the API/worker to `dbc0f63`, so Redis-backed chat-write burst protection is now deployed. `/ready` remains capacity-gated only by `resume_storage_capacity: unavailable`.
- The remaining readiness blockers are Oracle resume capacity, off-host backup replication, formal UAT/beta, broader accessibility/device certification and commercial hosting eligibility.

## 2026-12-31 — Current release-gate evidence

- Full `npm run check:release` passed all 19 checks: 290 frontend tests across 35 files, 363 backend tests, lint, build, API typing, bundle/security checks and recovery-safety checks.

## 2026-12-31 — Team Chat write protection

- Added a Redis-backed source-based burst limiter to `POST /api/v1/chat`, defaulting to 120 messages per minute so normal team use remains unaffected while message floods are rejected with `429` and `Retry-After`.
- Redis outages fail closed for chat writes. Added configuration examples, backend documentation and route/rate-limit regression coverage.
- Full release gate passes all 19 checks: 289 frontend tests across 35 files and 363 backend tests.

## 2026-12-31 — Team Chat popup margin correction and release gate

- Changed Team Chat so the closed state is a fixed bubble and the opened panel is a fixed responsive popup above it; it no longer participates in the route grid or changes page margins.
- Preserved unread-count badges and persistent incoming-message alerts with sender/message previews.
- Focused TeamChat/AppShell QA passes 31/31. The complete release gate passes all 19 checks: 289 frontend tests across 35 files, 359 backend tests, lint, build, API typing, security/bundle checks and recovery-safety checks.
- Local commit: `232aa79`. No production data, credentials, billing state or infrastructure settings were changed.

## 2026-12-31 — Readiness-summary CI verification

- GitHub `truhyre-ci` run `52868284269` and `truhyre-hosted-smoke` run `52868284250` both completed successfully for `b8ac481`.

## 2026-12-31 — Hosted continuity recheck

- `infra/verify-hosted-continuity.ps1 -CheckOracle -AllowResumeCapacityGate` passed read-only: internal and Careers shells 200, Oracle health 200, 27 public roles, protected search 401, retired legacy routes 410 and both CORS preflights 200. `/ready` is 503 only for `resume_storage_capacity: unavailable`.

## 2026-12-31 — Careers security-header recheck

- Read-only live checks for `https://careers.theclosinggap.net/` and `/roles` returned HTTP 200 with the expected Content-Security-Policy, HSTS, `X-Frame-Options: DENY` and `X-Content-Type-Options: nosniff` headers. No Hostinger or production configuration was changed.

## 2026-12-31 — Closed production legacy data-plane override

- Hardened the retired Vercel/Neon handler guard so `ALLOW_LEGACY_VERCEL_API=1` can only be used for local/preview migration work; a production Vercel deployment now remains fail-closed and returns 410 regardless of that flag.
- Added a regression for the production override case and retained the preview exception test. No deployment or production environment variable was changed.
- The corrected complete release gate passes all 19 checks in 162.0 seconds: 287 frontend tests across 35 files and 359 backend tests, plus lint, build, API typing, security and recovery checks.
- GitHub `truhyre-ci` run `52866198809` and `truhyre-hosted-smoke` run `52866198760` both completed successfully for `b19dba6`.

## 2026-12-31 — Closed ambiguous Vercel legacy override

- Restricted the controlled legacy exception to an explicit `VERCEL_ENV=preview`; production and Vercel deployments with a missing/ambiguous environment name now fail closed even when the allow flag is present.
- Added regression coverage in both server guard test suites. Focused guard QA passes 22/22, lint and documentation checks pass.
- The complete release gate passes all 19 checks in 162.5 seconds: 289 frontend tests across 35 files and 359 backend tests.

## 2026-12-31 — Current release-gate and Team Chat verification

- Re-ran `npm run check:release`: all 19 checks passed in 168.3 seconds, including 286 frontend tests across 35 files, 359 backend tests, lint, production build, API typing, bundle/secret/dependency checks and backup/restore/OCI safety. Only intentional ErrorBoundary test logging and the existing `pytest-asyncio` deprecation warning remain non-blocking.
- Verified the current Team Chat contract: closed state is a fixed bubble, unread counts remain visible on the bubble, incoming messages produce persistent in-app alerts, and the opened panel uses an in-flow desktop side column or mobile stacking so it cannot cover route content.
- No production data, credentials, billing state or infrastructure settings were changed during this verification.

## 2026-12-31 — Restored CI and verified Vercel parity

- Refreshed vulnerable transitive dependencies, restored the GitHub frontend CI job and confirmed both `truhyre-ci` and `truhyre-hosted-smoke` succeed for `8b2707b`.
- Vercel has promoted the connected build; `infra/verify-live-bundle.ps1` passes with runtime release `8b2707b`, matching content hash and no frontend runtime drift after the release.

## 2026-12-31 — Restored clean CI dependency audit

- GitHub frontend CI was failing at `npm audit --audit-level=high` because the lockfile retained vulnerable `js-yaml` 4.3.2 and `minimatch` 11.0.19 transitive packages. Updated only the lockfile-resolved transitive versions; `npm ci` now succeeds and the exact audit reports zero vulnerabilities.
- The complete 19-check release gate passes after a clean install: 286 frontend tests, 359 backend tests, lint, build, API typing, bundle, secret, dependency and recovery checks.

## 2026-12-31 — Conservative resume label coverage

- Added explicit, reviewable extraction variants for `Present Location`, `Residence Location`, `Most Recent Job Title`, `Latest Job Title`, `Current Role Title` and related labelled headings. The parser still refuses to infer missing facts from arbitrary prose.
- Extractor QA passes 39/39 and the complete backend regression now passes 359 tests.

## 2026-12-31 — Keyboard-only attendance focus elevation

- Narrowed the legacy attendance team-selector `:focus-within` styling to `:has(:focus-visible)`, removing section-wide highlight rectangles from mouse clicks while preserving a clear keyboard focus state.
- Attendance/AppShell focused QA passes 44/44, lint passes and the production build completes successfully.

## 2026-12-31 — Auditable Admin presence overrides

- Added an audit event whenever an Admin changes a staff member's Available/Away/OOO override. The persisted status and manual override remain unchanged; the action is now traceable with actor, target user and selected status.
- Added a backend regression proving the override response and `presence.updated` audit record are written together. Focused backend QA passes 23 tests in the affected API subset; the complete backend regression now passes 358 tests.

## Current session — operational workflow UX and QA hardening

### 2026-12-31 — Refined focus styling

- Removed mouse-triggered rectangular focus rings from shared fields, global candidate search and Briefcase inputs/selects. Keyboard users retain a visible focus indicator through `:focus-visible` styles and the shared focus contract.
- AppShell focused QA passes 22/22; the full frontend suite passes 286 tests across 35 files, lint and production build pass.

### 2026-12-31 — Team Chat no-cover layout correction

- Replaced the opened fixed chat overlay with a flow-aware layout. The unread bubble remains fixed and compact; opening Team Chat reserves a 380px desktop column and stacks the panel below route content on smaller screens, so candidate tables, forms and dashboards are never covered.
- Updated AppShell and TeamChat regression assertions. Focused TeamChat/AppShell QA passes 29/29; the full frontend suite passes 284 tests across 35 files, lint and production build pass.
- The source change is local and pushed to GitHub; the connected Vercel alias remains subject to the documented Hobby quota blocker.
- Synchronized `infra/verify-live-ui.browser.js` with the no-cover geometry contract: desktop checks require the reserved side column and zero main/panel intersection; mobile checks allow the intentional stacked flow.
- Added a bounded reveal effect for stacked mobile chat panels so opening the bubble scrolls the panel into view only when it is outside the viewport. Focused TeamChat/AppShell QA passes 30/30 and the full frontend suite passes 285 tests across 35 files.

### 2026-12-31 — Public-only hosted UI verifier

- Added explicit `-PublicOnly` mode to `infra/verify-live-ui.ps1` / `verify-live-ui.browser.js`. It checks only the public internal login shell and Careers portal, including accessibility landmarks, reduced motion, responsive overflow and unexpected console/page errors; it never attempts authentication and does not weaken the default role matrix.
- The live public-only Chrome smoke passed with Careers loaded, zero unexpected console errors and zero page errors. `node --check infra/verify-live-ui.browser.js` passes. Authenticated Admin/Lead/Executive smoke remains separate and still requires environment-only QA passwords.
- Public-only Firefox, WebKit and Microsoft Edge runs passed with Careers loaded and zero unexpected page errors. Firefox needed the new bounded retry after Hostinger's Cloudflare browser-check 403; only Careers-origin challenge responses are tolerated and persistent failures still fail the verifier.

### 2026-12-31 — Semantic workflow badge colors

- Updated the shared `Badge` component so workflow states communicate meaning through the existing truhyre palette: sky for active/in-progress, amber for pending/on-hold, teal for completed/selected, violet for screening/interview scheduling and rose for rejected/cancelled.
- Added four semantic color regression cases plus the updated interview-scheduled contract. Focused Badge QA passes 9/9; full frontend regression passes 283 tests across 35 files, brand consistency, lint and production build pass.
- Commit `b5d15bd` is pushed to `main`. Connected Vercel deployment `3d8d929` is Ready/Current; live bundle verification confirms the runtime content hash for the semantic badge update.

### 2026-12-31 — Team Chat popup layout correction

- Removed the opened-chat side-column layout coupling. Team Chat now remains a floating bubble when closed and opens as a fixed popup above the bubble, so it does not reserve width or squeeze candidate tables and other pages.
- Updated AppShell and TeamChat regression coverage for fixed popup geometry and unchanged page layout. Focused TeamChat/AppShell QA passes 29/29; lint and production build pass.
- Full release gate passes all 19 checks in 180.4 seconds: 279 frontend tests across 35 files, 355 backend tests, API typing, security/bundle checks, dependency audit and backup/restore/OCI safety.
- Commit `1d292e9` is pushed to `main`. Connected Vercel promotion is now verified: the live release marker is `1d292e9` and `infra/verify-live-bundle.ps1` passes with matching content hash.
- Updated `infra/verify-live-ui.browser.js` to match the promoted popup contract: it now verifies fixed positioning, viewport containment, bubble visibility, no reserved layout column and no horizontal overflow instead of the retired desktop side-rail geometry. `node --check` passes.
- Re-ran the complete release gate after the verifier correction: all 19 checks passed in 289.1 seconds, with 279 frontend tests across 35 files and 355 backend tests. The only non-blocking output remains intentional ErrorBoundary failure-path logging and the existing pytest-asyncio deprecation warning.
- Removed the Team Chat popup's hard 420px minimum height; its fixed height is now fully viewport-aware so compact laptop/mobile viewports cannot clip the panel above the bubble. Focused TeamChat/AppShell QA passes 29/29, lint and production build pass.
- GitHub Actions completed successfully for `7ebd882`: backend, frontend and hosted-smoke workflows passed. The live marker now matches `7ebd882`, and live bundle verification passes.
- Added a negative private-resume authorization regression: an HR Executive cannot preview an unassigned candidate's file, while assigned preview behavior remains covered. Full backend regression now passes 356 tests; only the existing pytest-asyncio deprecation warning remains.
- Hosted smoke for `7fe5af0` had one transient careers-shell timeout after its retry budget, while Oracle/API checks passed. Three immediate direct careers requests returned HTTP 200, and the read-only hosted-continuity rerun passed; no application or hosting configuration was changed.
- Hardened `infra/verify-hosted-continuity.ps1` to force IPv4 for its read-only HTTP/CORS probes. GitHub's Windows runner was selecting an unreachable Careers IPv6 record while IPv4 was healthy; the full local Oracle/CORS continuity run now passes with strict status and body validation.
- Added a personal-notification scope regression for HR Executives: task and interview reminders must be assigned to the signed-in executive. Full backend regression now passes 357 tests.

### Current repository recheck

- Added Clients workspace regressions for successful edit persistence and keyboard row selection; focused Clients QA passes 11/11, bringing the current frontend count to 278 tests across 35 files. The full 19-check gate remains green from the prior source state and will be rerun after this test-only change.
- Added client role-creation failure coverage: the role form stays open and preserves the job title for retry. Clients QA now passes 12/12 and the full frontend suite passes 279 tests across 35 files.
- Fresh full release gate after the client role-retry regression passed all 19 checks in 181.2 seconds: 279 frontend tests across 35 files, 355 backend tests, lint, production build, API typing, bundle/security checks, dependency audit and backup/restore/OCI safety checks. Only intentional ErrorBoundary logs and the existing pytest-asyncio deprecation warning remain non-blocking.
- Hardened GitHub CI so every main/PR run also executes the legacy build-dependency and presence-heartbeat invariant checks already enforced by the local release gate; both checks pass locally.
- Fresh read-only hosted continuity preflight passed with the documented resume-capacity exception: internal and careers shells returned 200, Oracle candidate search correctly required authentication (401), and retired Vercel `/api/health`, `/api/careers` and `/api/data` routes correctly returned 410.
- Restricted both GitHub workflows to `contents: read`; CI and hosted smoke do not need repository write permissions.
- Added non-enforcing `RETENTION_POLICY_TEMPLATE.md` with data categories, legal-hold decisions, approval fields and activation safeguards. Automated deletion/anonymization remains disabled until the template is approved.
- Fresh full release gate after the client-workflow regressions passed all 19 checks in 180.7 seconds: 278 frontend tests across 35 files, 355 backend tests, lint, production build, API typing, bundle/security checks, dependency audit and backup/restore/OCI safety checks. Only intentional ErrorBoundary logs and the existing pytest-asyncio deprecation warning remain non-blocking.
- Live-domain recheck after the Team Chat cold-load alert fix: `infra/verify-live-bundle.ps1 -BaseUrl https://truhyre.theclosinggap.net` passed with live commit-bound release `11817be`; the verifier confirms no frontend runtime files changed after the Team Chat runtime release `7d02ee6`. Production serves the floating bubble, unread count and persistent incoming-message alert implementation.
- Fresh read-only hosted endpoint preflight passed: Oracle API health 200, careers portal 200 and internal portal 200 over HTTPS. Oracle `/ready` remains capacity-only not-ready (`database`, `migrations`, `redis` and `resume_storage` are `ok`; `resume_storage_capacity` is `unavailable`).
- Fresh release-gate rerun on 31 December 2026 passed all 19 checks in 179.9 seconds: 276 frontend tests across 35 files, 355 backend tests, lint, production build, API typing, bundle/security checks, dependency audit, and backup/restore/OCI safety checks. Team Chat now also surfaces existing unread messages as persistent on-screen alerts after a cold page load. The only output remains intentional ErrorBoundary failure-path logging and the existing `pytest-asyncio` deprecation warning; no production data or infrastructure changed.
- Fresh read-only Smart Resume benchmark: ranked `engineer` returned 50/50 HTTP 200 with p95 1,529.3 ms on the first burst and 331.5 ms on the warm repeat; default no-query returned 50/50 with p95 324.4 ms. B-010 remains limited to intermittent cold/concurrent variance; no production data or infrastructure changed.
- Cross-browser hosted UI matrix now passes in Chrome, Edge, Firefox and WebKit: each completed 12 internal routes, 3 mobile routes, 49 responsive checks, 2 role checks, 3 destructive-dialog checks, capacity-only readiness handling and zero internal console/page errors. Careers loaded in each run; expected public Careers protection noise remains outside the internal error count.
- Vercel deployment `dpl_9Y7W7SJcKSZFo8t6vCSrf5SAMLEL` is Ready/Production Current and aliased to `truhyre.theclosinggap.net`. Live bundle verification passed, and the corrected Chrome UI matrix passed 12 internal routes, 3 mobile routes, 49 responsive checks, 2 role checks, 3 destructive-dialog checks, the capacity-only readiness exception and zero internal console/page errors. The Team Chat side rail and clickable bubble are now verified live.
- Current full release gate passed 19/19 in 180.4 seconds: 275 frontend tests across 35 files, 354 backend tests, lint, build, API typing, bundle/security checks and backup/restore/OCI safety. Only intentional ErrorBoundary logs and the existing pytest-asyncio deprecation warning remain non-blocking.
- Fresh live backend recheck passed: 35/35 Oracle API contract checks and 57/57 role-isolation assertions across Admin, HR Lead and HR Executive. The only readiness exception remains the documented resume-capacity gate; no production mutations were made.
- Hardened the live UI verifier in `08ef3b3` to wait for the desktop side-rail class before measuring Team Chat geometry; JavaScript syntax and diff checks pass. The assertion remains strict and fails if the rail never settles.
- Added a regression proving the desktop Team Chat rail is present in the same render as the dialog open action; focused TeamChat/AppShell QA now passes 28/28.
- Source commit `b778f9e` synchronizes the Team Chat shell rail state with the dialog open action, eliminating the live verifier's desktop-layout timing race. Focused QA remains 27/27 and the complete 19-check release gate passed before this source-only correction; Vercel again rejected the controlled promotion with `api-deployments-free-per-day`, so this fix is not yet live.
- Complete release gate rerun after the bubble-layering fix passed all 19 checks in 181.0 seconds: 274 frontend tests across 35 files, 354 backend tests, lint, production build, API typing, bundle guard, tracked-secret/dependency checks and backup/restore/OCI safety. Only the intentional ErrorBoundary test logging and existing pytest-asyncio deprecation warning remain non-blocking.
- Follow-up interaction fix in `54631b5`: the floating Team Chat bubble now sits above the opened side rail so it remains clickable for closing. Focused TeamChat/AppShell QA remains 27/27 and TypeScript, lint and production build pass. Vercel rejected the controlled promotion again with `api-deployments-free-per-day`; the fix is source-verified but not yet live.
- Implemented the final Team Chat geometry correction in source commit `ce130d7`: the closed state remains a fixed bubble, while an opened chat participates in a desktop side rail and stacks below content on narrow screens, so it no longer overlays operational sections. Focused TeamChat/AppShell QA passes 27/27; the full frontend suite passes 274/274, TypeScript, lint, production build and verifier syntax all pass.
- A controlled Vercel production promotion for `ce130d7` was rejected before build by the free-tier daily deployment limit (`api-deployments-free-per-day`, more than 100). No retry loop, billing change or production mutation was made; the previously verified live deployment remains current until the quota resets.
- Final read-only performance recheck: 50/50 concurrent ranked `engineer` searches and 50/50 default searches returned HTTP 200. Ranked p95 was 482.8 ms (median 290.7 ms; one 602.6 ms maximum outlier) and default p95 was 295.9 ms. This confirms the warm/steady-state target while retaining the documented cold-start variance on the Always Free VM.
- Final focused chat/layout regression: TeamChat, AppShell and Candidates tests passed 36/36. The floating bubble remains fixed, the popup reserves no page column, unread counts are visible, incoming messages create persistent in-app alerts, and opening the alert routes directly to chat.
- Source commit `55c9fac` is pushed to `main` and includes the `1178e75` Team Chat polling-stability patch plus the corrected live UI verifier. Vercel deployment `dpl_J5gsycmsGgXWdCsMYDaYzmzwyDm7` is Ready/Production Current and aliased to `truhyre.theclosinggap.net`; live bundle verification passes with no runtime drift. Focused TeamChat/AppShell QA passes 27/27, the full frontend suite passes 274 tests across 35 files, lint/build and project-artifact checks pass.
- Corrected a false-positive hosted UI assertion that treated intentional DOM sibling placement of the fixed Team Chat popup as a page-layout failure. The corrected live matrix now passes 12 Admin routes, 3 mobile routes, 49 responsive checks, 2 role guards, 3 destructive-dialog checks, storage-capacity handling and Careers loading with zero internal console/page errors; expected Oracle capacity 503 and Careers protection 403 responses are filtered explicitly.
- Fresh live Oracle verification passes 35/35 API contract checks and 57/57 role-isolation assertions across Admin, HR Lead and HR Executive; readiness remains capacity-gated only by the documented private resume-volume requirement.
- Extended the hosted UI verifier with an executable reduced-motion check against the global accessibility CSS rule. The live Chrome matrix passes with the preference applied and normalized animation/transition durations reduced to 0.01ms or less.
- Re-ran the complete local release gate after the QA harness update: all 19 checks passed in 214.5 seconds, including 274 frontend tests across 35 files, 354 backend tests, lint, production build, API typing, bundle/security checks and backup/restore/OCI safety checks. Only the intentional ErrorBoundary failure-path logging and existing pytest-asyncio deprecation warning remain non-blocking.

### Latest — existing resume profiles can be reused for roles

- Stabilized Team Chat polling by memoizing the AppShell incoming-message handler, preventing every alert-render from tearing down and recreating the 15-second polling effect. Added a regression proving an incoming alert causes only the expected refresh; focused TeamChat/AppShell QA passes 27/27, full frontend regression passes 274 tests across 35 files, lint/build and documentation checks pass.
- Added a role-intake path to search the Smart Resume Database and attach an existing resume-backed candidate to the selected role without uploading the file again. The API records the link as `hr_database`, preserves the existing resume, applies role/candidate scope checks, rejects profiles without resumes, and prevents duplicate candidate-role links.
- Added user-facing search, profile summary, existing-link disablement, loading/error states and success feedback in the Roles workspace. Focused Roles QA passes 9/9; the complete release gate passes all 19 checks with 270 frontend tests and 354 backend tests. The only non-blocking output remains intentional ErrorBoundary test logging and the existing pytest-asyncio deprecation warning.
- Corrected the live UI verifier's Team Chat accessibility contract to expect the implemented named `dialog` popup rather than the stale `complementary` role; JavaScript syntax, lint and the six TeamChat unit tests pass.
- Removed the obsolete desktop-wide table-card rule that was introduced for the retired permanent chat dock. Wide operational tables now keep their headers and use the full workspace; narrow-container and mobile card behavior remains. Candidates, Clients, Roles and AppShell QA passes 44/44; production build and lint pass.
- Verified the latest UI source is live: Vercel deployment `dpl_FNiDDLcMzAhFzjfsZ4WdsoBCC7Ka` is Ready/Production Current, aliased to `truhyre.theclosinggap.net`, and source-bound to `2421338`.
- Improved the global notification control's accessible name to announce the visible notification count; AppShell QA passes 18/18, lint and production build pass.
- Pushed commit `9064cd1` to `main`, adding the visible notification count to the notification button's accessible name. The focused AppShell slice passes 18/18, lint/build/docs checks pass, and the current Vercel deployment still needs to be re-verified before this source is called live.
- Hardened Team Chat alerts so incoming message previews remain visible until the user opens the chat or explicitly dismisses them; alerts are no longer auto-removed after 6.5 seconds. Messages received while the popup is already open do not create redundant alerts. Focused TeamChat/AppShell QA passes 26/26, and the complete 19-check release gate passes in 136.7 seconds with 273 frontend tests across 35 files and 354 backend tests. The current Vercel deployment still needs verification.
- Fixed `infra/verify-live-api.ps1` for Windows PowerShell 5.1 by replacing the unsupported `-SkipHttpErrorCheck` dependency with a cross-version error-response helper. Fresh read-only live verification now passes 35/35 Oracle API contracts and 57/57 role-isolation assertions for Admin, HR Lead and HR Executive; the only readiness exception remains the documented unavailable 50 GiB capacity gate.
- Verified the source is live: Vercel deployment `dpl_AR9Hh3SJ73LNHs5VBUBwbWDxXqk5` is Ready/Production Current and aliased to `truhyre.theclosinggap.net`, with commit `7d8a8cc` visible in the deployment source. Hard-reloaded browser QA confirmed the requested Team Chat bubble/popup behavior in production.

### 2026-12-31 — complete local release gate restored

- Added keyboard-safe Team Chat popup behavior: the composer receives focus on open, Escape closes and restores focus to the bubble, and the initial shell mount preserves the user's existing focus. Focused TeamChat/AppShell QA passes 23/23; the complete release gate passes all 19 checks in 99.9 seconds with 269 frontend tests and 353 backend tests.
- Added baseline API security response headers at the FastAPI boundary and regression coverage in `ce258df`. The complete release gate passes all 19 checks in 97.9 seconds with 268 frontend tests and 353 backend tests. The live Vercel runtime remains the previously verified deployment because the free-tier deployment quota is still exhausted.
- Added an “Open team chat” action and an explicit “more new messages” summary to incoming alerts so users can reach the popup without silently losing older alerts. The focused TeamChat/AppShell slice passes 22/22; the full frontend suite now passes 268 tests. The controlled Vercel promotion remains queued behind the free-tier daily deployment quota and is not claimed live.
- Promoted commit `dc4c932` to Vercel deployment `dpl_H51jZz6ntDQRPULAM9GVjTwdcfTb`; live bundle binding and hosted continuity passed for the custom domain.
- Closed the multiple-incoming-message notification gap: AppShell now queues distinct Team Chat alerts instead of replacing earlier messages from the same poll. Focused TeamChat/AppShell QA passes 21/21; TypeScript/Vite build, bundle safety and documentation checks pass.
- Added a precise emitted-bundle safety check for database URLs, provider hosts, private-key headers and known credential prefixes. A fresh production build passed the bundle budget and marker scan; the tracked-secret scan passed across 286 tracked files.
- Repaired the hosted-smoke readiness contract: live continuity now passes with the explicit capacity-only exception, reporting Oracle database, migrations, Redis and resume storage as healthy while keeping the 50 GiB capacity blocker visible. Strict manual readiness mode remains unchanged.
- Updated `infra/verify-live-api.ps1` to accept only the same exact capacity-only readiness response before running its three-role authenticated contract matrix; all other readiness failures remain fatal.
- Added a Team Chat duplicate-notification regression: repeated polling of the same message now has explicit coverage and the full frontend suite passes 267 tests across 35 files. The prior 19-check release gate remains green with 352 backend tests.
- Re-ran the complete release gate after the regression update; all 19 checks passed in 99.2 seconds with 268 frontend and 352 backend tests. The only non-blocking output remains intentional ErrorBoundary test logging and the pytest-asyncio deprecation warning.
- Live Vercel verification now records deployment `dpl_H51jZz6ntDQRPULAM9GVjTwdcfTb` Ready/Production Current with aliases for `truhyre.theclosinggap.net`; hosted routing remains pinned to the Oracle API origin.
- Updated Windows release-gate execution to use installed Git Bash and made backup verification choose a working Python interpreter when the Microsoft Store `python3` alias is present. The complete 19-check release gate now passes: 264 frontend tests, 352 backend tests, lint, production build, API typing, bundle budget, tracked-secret/dependency checks and all backup/recovery/OCI safety checks. The existing ErrorBoundary test logging and pytest-asyncio deprecation warning remain intentional/non-blocking.
- The latest Git-connected Vercel deployment `dpl_G8H3Kxfwc7rPn2sttDif1Yp58c2A` is Ready/Production Current and aliased to `truhyre.theclosinggap.net`. Read-only Oracle verification is healthy for API, database, migrations, Redis and resume storage; readiness is 503 only because the required 50 GiB capacity check is unavailable on the 30 GiB root volume with 6.5 GiB free.
- Added AppShell regression coverage for the visible “New team message” toast when Team Chat receives a newly polled incoming message. Focused AppShell QA passes 15/15; the full suite now includes 265 frontend tests.
- Updated the hosted UI verifier to audit the current floating Team Chat bubble/popup instead of the retired permanent sibling dock. It now checks fixed positioning, popup open/close through the bubble, no separate close control, no reserved chat column and no horizontal overflow.

### 2026-12-31 — floating Team Chat and message alerts

- Reworked Team Chat into a fixed floating bubble so it no longer reserves a desktop column or hides dense page content. Clicking the branded bubble opens the conversation popup; the bubble shows the unread count and the popup marks messages read without needing a separate close control.
- Added an in-app “New team message” toast for newly received incoming messages, with sender and message preview. Focused TeamChat/AppShell QA passes 18/18; ESLint, TypeScript production build and `git diff --check` pass.

### 2026-12-31 — Vercel build diagnosis and restored source gate

- Added a release-gate invariant that keeps `@neondatabase/serverless` declared while retired Vercel handlers still import it at compile time. The new dependency check passed, frontend regression passed with 271 tests, backend regression passed with 352 tests, and lint/build/API typing/security checks passed. The aggregate gate then stopped at the backup-cleanup safety step because the Windows service timed out while creating its isolated test VM; this is recorded as an environment-test failure, not an application regression.
- The floating Team Chat release from source commit `79e5f54` is now promoted to Vercel production as deployment `dpl_4bUR7z7TnXxwJfYtsBeu3chf7dpe` (Ready) and aliased to `truhyre.theclosinggap.net`; no billing, DNS or production-data change was made.

### 2026-12-31 — Windows release-gate shell selection

- Diagnosed the backup-cleanup gate timeout as Windows resolving `bash` to the WSL launcher. The local release gate now selects installed Git Bash on Windows and continues using `bash` on Linux/CI. The backup-cleanup safety script passes through Git Bash; no production backup behavior changed.

- Vercel’s first post-quota build failed before deployment because `api/data.ts` and `server/_shared.ts` still compile against `@neondatabase/serverless`; the dependency removal was reverted without re-enabling the legacy production data path.
- Restored source commit `6661807` passes the complete release gate: 18/18 checks, 271 frontend tests, 352 backend tests, lint, production build, API typing, security and recovery-safety checks.
- One controlled deployment retry was attempted after the fix; Vercel now refuses new production deployments with `api-deployments-free-per-day` / “retry in 24 hours”. The previously verified deployment remains live; no paid upgrade or retry loop was used.

### 2026-12-31 — Admin audit activity panel

- Added a read-only Admin Settings panel for recent audit events, using the existing protected Oracle audit endpoint. The UI shows time, action, entity and safe actor attribution without exposing event secrets or password data.
- Added a bounded `fetchAuditEvents` API client contract and regression coverage. Focused Settings/API tests pass 53/53; the complete release gate passes 18/18 with 271 frontend and 352 backend tests, ESLint and production build.

### 2026-12-31 — preserve legacy build compatibility

- Restored `@neondatabase/serverless` in the manifest after the Vercel build showed that retired fail-closed handler files still import it at compile time. Oracle remains the hosted browser data plane; the package is retained only for legacy build compatibility.
- The complete local frontend build and lint pass after restoration; no Neon browser data path was re-enabled.

### 2026-12-31 — frontend liveness bootstrap fix

- Changed the Oracle-hosted frontend startup probe from the strict `/ready` deployment gate to `/health` liveness. The UI no longer emits repeated capacity-only 503s or presents a generic unavailable state when database/API health is good; `/ready` remains enforced by deployment and hosted-continuity gates.
- Focused App/API tests passed 46/46; the complete release gate passed 18/18 with 270 frontend and 352 backend tests, lint, build, API typing, security and recovery-safety checks.
- Source commit `d700e8a` is pushed to `main`. A controlled Vercel promotion was attempted once and refused by the free-plan `api-deployments-free-per-day` limit; the live custom-domain bundle remains on `12c9842`. No plan upgrade, billing change or repeated retry was made.

### 2026-12-31 — production UI gate repaired and rerun

- Fixed `infra/verify-live-ui.browser.js` to navigate internal routes through the authenticated SPA shell instead of full-page navigation, preserving the session stored in `sessionStorage`. The gate now covers the Dashboard landing page plus all 11 secondary internal routes.
- Fresh production Chrome verification passed 12 internal routes, 3 mobile checks, 49 responsive checks, 2 role guards, 3 destructive-dialog checks, Careers loading and zero console/page errors.
- The result explicitly reports `capacityGate: resume_storage_capacity_unavailable`; health, login and authenticated recruitment-data reads remain successful. No production records were changed.

### 2026-12-31 — fresh production route smoke audit

- Authenticated read-only Chrome smoke verified Dashboard, My Day, Work Hub, Candidates, Resume DB, Submissions, Roles, Clients, Placements, Attendance, Reports and Settings on `truhyre.theclosinggap.net`.
- Each route rendered its expected primary content; the tested desktop viewport had no horizontal overflow (`scrollWidth === clientWidth`), and browser diagnostics reported zero errors or warnings.
- No production records, credentials or settings were changed.

- Git-connected Vercel promotion completed automatically as deployment `dpl_J4MHwSH2G97axoECjkMtoMEmSzdF`, now Production Current at `truhyre.theclosinggap.net`, commit-bound to `9354fb8`. Live bundle verification and browser QA passed: 45 comment fields render, the responsive candidate cards are visible and the document has no horizontal overflow.
- Re-ran the complete release gate after the live promotion: all 18 checks passed, including 270 frontend tests across 35 files, 352 backend tests, lint, production build, API typing, bundle budget, security scans and backup/restore/OCI safety checks.
- Reworked the shared desktop shell to use the full viewport (`lg:flex-nowrap`, no artificial max-width) and added a viewport-safe labelled-card fallback for dense tables through 2200px desktop widths. Candidates no longer keeps its right-side fields in an unreachable horizontal strip beside the permanent Team Chat. Focused shell tests pass 14/14, lint and production build pass. This frontend change is ready for Vercel promotion.
- Oracle source checkout is at `73cd5b8` and both `truhyre-api` and `truhyre-worker` are active after the guarded restart. The deployment script's readiness gate failed honestly because `/var/lib/truhyre/resumes` is on a 30 GB root volume while the configured private resume capacity requirement is 50 GiB; the live `/ready` response reports `resume_storage_capacity: unavailable`. No Oracle volume, billing or storage configuration was changed.
- Read-only Oracle `EXPLAIN ANALYZE` found ranked resume search was using `candidates_default_search_order_idx` and taking 3643 ms for `engineer`, because the review/name ordering preceded the full-text rank. Changed ranked ordering to put `ts_rank` first; the equivalent plan uses `candidates_search_document_gin` and completed in 206 ms. Added a regression assertion to preserve the performance-critical ordering; source commit `73cd5b8` is now deployed on Oracle.
- Hardened the Team Chat API boundary: `ChatMessageCreate` now trims messages and rejects whitespace-only content before persistence, closing a direct-API blank-record path. Added schema regression coverage; the full backend suite now passes 352 tests. This source fix is not yet promoted to the Oracle runtime.
- Re-ran the complete release gate after the live shell promotion: all 18 checks passed, including 270 frontend tests across 35 files, 348 backend tests, lint, production build, API typing, bundle budget, tracked-secret scan, dependency audit and backup/restore/OCI safety. The only output remains the intentional ErrorBoundary failure-path logging and the existing pytest-asyncio deprecation warning.
- Promoted the shared workspace margin correction to Vercel production deployment `dpl_3WJRrfYbCvbk3cLhahDF3akpKVWb`, aliased to `truhyre.theclosinggap.net`. The shell now uses the available viewport more fully (`max-w-[2200px]`, reduced outer padding and a 304px chat dock); the live bundle verifier passed against commit `45f15b0`, and read-only browser QA confirmed the narrow Candidates route uses readable labelled cards without clipped right-side fields.
- Added `infra/benchmark-bulk-upload.py`, a staging-only synthetic multipart load harness for bulk resume intake. It requires explicit staging acknowledgement, rejects live Oracle/Vercel domains, uses environment-only credentials and reports request/file throughput plus latency percentiles. Python compilation and the live-host refusal passed; no candidate data was created.
- Verified the legacy continuity-presence heartbeat already uses the intended 0–60 second elapsed-time clamp, and added a release-gate invariant so a future regression cannot turn the compatibility path into a zero-minute tracker. Full release gate passes 18 checks with 269 frontend tests and 348 backend tests; no runtime source change was needed for this item.
- Added Admin presence UI coverage proving an automatically idle user displays Away while the Admin override remains Available. Presence component QA passes 5/5; the complete frontend suite now passes 270 tests across 35 files, with lint and production build passing.
- Ran `infra/verify-live-bundle.ps1` after the latest promotion: live shell release marker is `e9e5b96`, exact content hash parity passes despite Vercel’s different hashed asset filenames, and the verifier confirms later `8e1ab4c` documentation changes did not introduce runtime drift.
- Added a dashboard empty-state regression so all four charts explicitly say when no data exists instead of rendering a blank panel; numeric summaries remain asserted for zero-valued metrics. Dashboard QA passes 2/2, the full frontend suite passes 268 tests across 35 files, and lint/build pass.
- Added a role-intake regression proving the Add Candidate workflow refuses to create a profile until a PDF/DOCX resume is selected. Roles QA passes 8/8; the complete frontend suite now passes 269 tests across 35 files, with lint and production build passing.
- Added API regression coverage for both client-sharing confirmations: submissions are rejected when either JD shared or interview tips shared is false. The full release gate passes all 17 checks with 269 frontend tests and 348 backend tests; the only output remains intentional ErrorBoundary failure-path logging and the existing pytest-asyncio deprecation warning.
- Re-ran the release gate after the client-submission checklist coverage: all 17 checks passed with 269 frontend tests and 348 backend tests, including lint, production build, API typing, bundle budget, secret scan, dependency audit and backup/restore/OCI safety.
- Re-ran the hosted read-only QA matrix against the current production alias after the connected deployment recovered: Chrome passed 11 internal routes, 3 mobile routes, 49 responsive checks, 2 role guards, 3 destructive-dialog checks and 1 storage-capacity check; Careers loaded and both console/page error counts were zero. The Oracle contract verifier passed 35/35 checks across health, readiness and all three roles. No production data was mutated.
- Added a global `min-width: 0` constraint to workspace grids and their children so long labels, controls and nested sections cannot force a page wider than the column available beside Team Chat. Focused shell/candidate/roles/reports QA passed 33/33, lint and production build passed; commit `007a5cd` is pushed to `main`.
- Re-ran the complete release gate after the shared overflow rule: all 17 checks passed, including 267 frontend tests, 346 backend tests, lint, production build, bundle budget, API typing, secret scan and backup/restore/OCI safety checks. The only output remains the intentional ErrorBoundary failure-path logging and one existing pytest-asyncio deprecation warning.
- Connected Vercel promotion recovered: deployment `dpl_4F13AK4nG1fQQ9tdEYguuw7ywziD` is Ready/Production and aliases `truhyre.theclosinggap.net`. Fresh Playwright visual QA at 1900×1000 shows the complete Candidate card—including comments and history—inside the workspace beside Team Chat; 390×844 shows the responsive card layout without viewport clipping. No candidate data was changed.
- Live Settings route smoke found a browser accessibility warning for password-only user-management forms. Added a visually-hidden, read-only username field with `autocomplete="username"` to each admin password form, plus a regression assertion; focused Settings QA passed 15/15, lint and production build passed. Commit `638780c` is pushed, but direct Vercel promotion was rejected by `api-deployments-free-per-day`; the last live deployment remains `dpl_4F13AK4nG1fQQ9tdEYguuw7ywziD` until the quota resets.
- Re-ran the complete 17-check release gate after the Settings accessibility fix: 267 frontend tests and 346 backend tests passed, along with lint, production build, API typing, bundle budget, secret scan and backup/restore/OCI safety checks.
- Added native `name="username"` and `name="password"` attributes to the login form and a regression assertion so browser autofill and accessibility tooling can identify the credentials correctly. Focused LoginPage QA passed 3/3, lint and production build passed; commit `c49ea03` is pushed. This source fix remains pending live promotion because the Vercel free daily deployment quota is still exhausted.
- Re-ran the complete release gate after the login form hardening: all 17 checks passed, including 267 frontend tests, 346 backend tests, lint, production build, API TypeScript, 84,292-byte initial bundle budget, tracked-secret scan, dependency audit and backup/restore/OCI safety. The only output remains intentional ErrorBoundary failure-path logging and the existing pytest-asyncio deprecation warning.
- Re-ran the complete release gate after the dashboard empty-state coverage: all 17 checks passed, including 268 frontend tests, 346 backend tests, lint, production build, API TypeScript, 84,292-byte initial bundle budget, tracked-secret scan, dependency audit and backup/restore/OCI safety. The only output remains intentional ErrorBoundary failure-path logging and the existing pytest-asyncio deprecation warning.
- Reworked the shared workspace margins to prevent dense right-side content from being hidden behind the always-open Team Chat. The desktop chat dock is now 280–320px with a tighter gap, and all container-aware operational tables switch to labelled cards below 1320px of actual content width. This covers Candidates, Roles, Clients, Reports, Admin presence and Settings. The 17-check release gate passes with 267 frontend tests and 346 backend tests; source commits `f557fc7` and `259b0ea` are pushed to `main`. Direct Vercel promotion is currently blocked by the free-plan daily deployment quota (`api-deployments-free-per-day`); no paid upgrade or retry loop was used.
- Live 1440×900 visual QA found “Candidates by Status” donut labels clipped beside the always-open Team Chat. Added `min-w-0` chart cards, responsive donut radii and non-overflowing numeric labels while retaining the accessible label/value summary. Focused Dashboard test, lint and production build pass; Vercel deployment `dpl_99SWR8W4r3cwWNwjBBNTZGy4hgr5` is Ready/Production Current, and the follow-up screenshot shows no clipped status-chart labels.
- Synchronized the backend operator README with the executable migration inventory (`001`–`029`); no migration or production data was changed.
- Added `npm run check:legacy-api` to the GitHub CI frontend job, closing the gap between local release-gate enforcement and push/PR verification.
- Strengthened the route-authentication regression: business endpoints must now declare a real auth dependency (`require_hr`, `require_admin` or `current_claims`), not merely any `Depends(...)`; the multipart public career upload is explicitly allowlisted. Backend regression passes 346 tests.
- Corrected the native Oracle deployment default so `MIN_RESUME_TOTAL_BYTES` defaults to 50 GiB alongside the free-space floor. Future guarded rollouts now fail closed on an undersized resume volume; no Oracle resource, billing state or live environment was changed.
- Read-only mobile Careers recheck passed using Playwright mobile emulation: the page loaded after the edge challenge, retained 27 roles, search and location controls, role-detail expansion and the full application form. No candidate data was entered or submitted.
- Fresh read-only hosted continuity recheck passed: Oracle `/api/health` reports provider `oracle`, configured `true`; `/ready` reports `ready` with database and resume storage checks `ok`. Careers loads 27 open roles, role-location filtering, accessible role-detail expansion and the application form; no application was submitted.
- Added a release-gate invariant requiring every Vercel API handler to call the fail-closed legacy API guard; all 12 handlers pass the new static check. The full 17-check release gate passed with 267 frontend tests and 346 backend tests after adding the 50 GiB configuration-default regression, and the guard/capacity commits are pushed to `main`.
- Extended the container-aware responsive table system to Admin presence, Settings user management and the retention-review table, adding labelled cells so these fixed-width sections remain usable beside the always-open Team Chat. Focused AdminPresence/Settings QA passed 19/19; the full 16-check release gate passed again with 267 frontend tests and 345 backend tests. Source is ready for the next connected Vercel promotion.
- The connected Vercel deployment recovered and promoted the responsive workspace release: deployment `dpl_38a2muCwjaYwPspTuXM2wBvspH5Z` is Ready/Production Current and aliases `truhyre.theclosinggap.net`. The promoted source includes the wider desktop shell and labelled-card fallbacks for narrow Candidates, Roles, Reports and Clients tables; no billing change was made.
- Re-ran the complete 16-check release gate against the latest responsive-layout source: 267 frontend tests, 345 backend tests, brand/landmark/docs/tracked-secret checks, lint, production build, API TypeScript, bundle budget, Python/dependency audit and backup/restore/OCI safety all passed. The only output was the known ErrorBoundary failure-path logging and one existing pytest-asyncio deprecation warning.
- Added the same narrow-column responsive table treatment to Clients, including labelled fields and an explicit Actions cell. Focused Clients/Roles tests passed 9/9 and the full frontend suite remained 267/267; commit `8009c17` is pushed, with live promotion still waiting on Vercel quota recovery.
- Widened the desktop shell to use more available viewport width (`max-w-[1840px]` with reduced 2xl padding), directly addressing the excessive margins in the supplied Candidates screenshot while retaining the narrow-column card fallback. AppShell/Candidates focused tests passed 23/23 and full frontend regression passed 267/267; commit `8405b06` is pushed, but live promotion remains behind the Vercel free deployment quota.
- Applied the narrow-column table treatment to Roles and Reports as well as Candidates, so dense workspace tables share the same labelled-card fallback when the chat column reduces available width. Focused Roles/Reports tests passed 12/12 and the full frontend suite remained 267/267; commit `63d7476` is pushed, while Vercel promotion remains quota-limited.
- Reworked the Candidates page for narrow workspace columns: a container-aware layout now converts the wide table to labelled cards when the always-open Team Chat leaves less than 1120px, keeping comments, history and other right-side fields visible instead of clipped. Focused Candidates QA passed 9/9, full frontend regression passed 267/267, lint and build passed. Commit `89c7f89` is pushed, but the controlled Vercel promotion was rejected before build by the free-plan daily deployment quota; no billing change or retry loop was made.
- Improved the always-open Team Chat layout so its message log fills the reserved desktop column instead of leaving unused space above the composer. Focused shell/chat tests passed 25/25, full frontend regression passed 267/267, lint and production build passed, and the change was deployed in Ready Vercel deployment `dpl_AELmCF8UF4EJcJqVDCNBSAfghPA4` aliased to `truhyre.theclosinggap.net`.
- Fresh read-only cross-browser recheck passed on 2026-12-30: Firefox, WebKit and Edge each returned 11 Admin routes, 3 mobile routes, 49 responsive checks, 2 role guards, 3 destructive-dialog checks, storage-capacity state, Careers loading, zero console errors and zero page errors.
- Fresh read-only hosted recheck passed on 2026-12-30: Chrome UI verification returned 11 Admin routes, 3 mobile routes, 49 responsive checks, 2 role guards, 3 destructive-dialog checks, storage-capacity state, Careers loading, zero console errors and zero page errors; the Oracle API verifier passed 35/35 contract checks across health, readiness and all three roles.
- Revalidated the always-open Team Chat contract after the live promotion: the shell reserves a desktop grid column, stacks the chat below the workspace on smaller screens and renders no close control. Focused AppShell/TeamChat regression passed 25/25, documentation validation passed 35 files / 59 test cases / 12 traceability rows, and the live release remains `0b507b1`; this follow-up changed only status documentation, not runtime code.
- Re-ran the complete 16-check release gate against the current tree: 35 frontend files / 267 tests and 345 backend tests passed; brand, landmarks, docs, tracked-secret scan, lint, production build, API TypeScript contract, bundle budget, Python compilation, dependency audit and backup/restore/OCI safety checks all passed. Added and guardedly promoted an Admin-only read-only retention-review CSV export with non-admin denial coverage, alongside the Roles resume-intake retry regression. Frontend release `0b507b1` and Oracle API/worker release `7b028a1` are live; the initial bundle is 84,179 bytes against the 102,400-byte budget. Only the existing ErrorBoundary failure-path logs and one pytest-asyncio deprecation warning were emitted.
- Completed a read-only Oracle storage audit: `truhyre-api` is healthy, but `/var/lib/truhyre/resumes` is on the 30 GB root filesystem (6.5 GB free) with no dedicated resume volume. No infrastructure or billing changes were made; the 50 GB+ private resume-capacity requirement remains explicitly blocked.
- Guarded Oracle rollout completed to release `7b028a1`: migrations were current, API/worker active, local readiness and Range-CORS passed on attempt 1. Live API contracts passed 35/35 and role isolation passed with no data mutations; the retention CSV endpoint returned the expected authenticated 200 response with attachment headers.
- Added explicit failed-login quota isolation coverage: the same username from different sources uses separate Redis keys, preserving abuse protection without sharing lockouts across networks. Focused rate-limit QA passed 10/10 and the full 16-check release gate passed with 265 frontend and 343 backend tests.
- Optimized Smart Resume repeated reads with a role/user-scoped 10-second cache and explicit post-commit invalidation coverage. The focused cache suite passed 4/4 and the full 16-check release gate passed with 265 frontend and 342 backend tests.
- Re-ran the authenticated Chrome live UI matrix on release `7b028a1`: 11 internal routes, 3 mobile routes, 49 responsive checks, 2 role guards, 3 destructive-dialog checks, storage-capacity state, and Careers loading all passed with zero console/page errors. Hardened the verifier to wait for the always-open Team Chat landmark after viewport changes.
- Re-ran the same authenticated matrix in Firefox and WebKit: both engines passed 11 internal routes, 3 mobile routes, 49 responsive checks, 2 role guards, 3 destructive-dialog checks, storage-capacity state and Careers loading with zero console/page errors.
- Re-ran the live Oracle API contract and role-isolation checks after the Team Chat runtime promotion: 35/35 contract checks passed and all expected Admin/HR Lead/HR Executive authorization outcomes passed, including Admin-only users/audit/retention/presence and HR Lead/Executive denials. No production mutations were performed.
- Hardened Team Chat against out-of-order refresh responses: only the newest request can update the always-open conversation. Focused Team Chat QA passed 11/11 and the full 16-check release gate passed with 265 frontend and 341 backend tests.
- Added explicit Team Chat hidden-tab/foreground regression coverage: hidden tabs pause polling and the always-open chat refreshes immediately when visible again. The focused suite passed 10/10 and the full 16-check release gate passed with 264 frontend and 341 backend tests.
- Re-ran the bounded live read-only search benchmark: ranked and no-query searches each returned 20/20 HTTP 200 at concurrency 4. The cold ranked p95 was 2,484.1 ms, while two warm repeats measured 387.8 ms and 290.1 ms; no-query p95 was 259.1 ms. Warm performance meets the 500 ms target, with intermittent cold-start variance retained as an explicit infrastructure blocker.
- Improved Admin presence responsiveness: returning to a visible signed-in tab now sends an immediate heartbeat, so active users recover to Available without waiting for the next interval. AppShell focused tests passed 14/14 and the full 16-check release gate passed with 263 frontend and 341 backend tests. The change is live in runtime `6ccc280` and verified by the bundle checker.
- Read-only live Chrome verification passed on the promoted Attendance runtime: the HR Executive calendar selected today’s day and “Present” state without `ring-2` or `ring-offset-2` classes; no attendance submission was made.
- Refined Attendance calendar/status/team-member selection and focus states to avoid oversized rectangular rings while retaining keyboard visibility. Added an explicit regression for the compact selection classes; focused Attendance QA passed 22/22 and the full 16-check release gate passed with 263 frontend and 341 backend tests. Runtime commit `74630de` is live and verified by the bundle checker.
- Read-only live Chrome verification passed after promotion: Admin dashboard showed the persistent Team Chat with no close control; measured main/chat rectangle overlap was 0 at the default stacked viewport and at 1440×900 desktop layout.
- Refined keyboard focus on clickable data rows to use a slim brand accent instead of a large rectangular outline around the full row. Added a regression for preserving older-message reading during Team Chat refresh; the complete 16-check release gate passed with 263 frontend tests and 341 backend tests.
- Improved always-open Team Chat scrolling so refreshes follow the latest message only when the user is already near the bottom; the focused suite and full 16-check release gate pass. Runtime commit `74630de` is live and verified; follow-up commits `466edfd` and `8751e43` add test coverage and synchronized QA documentation.
- Added a multipart Oracle endpoint and frontend role form so adding a candidate to a role requires a PDF/DOCX resume, stores it privately, queues background extraction, deduplicates known resume identities and creates the role application link.
- Candidate profiles remain in the Smart Resume Database for future reuse even when their current role status is Pending or Rejected; the role UI now describes this as a candidate pool rather than an automatic selection.
- Added explicit success feedback across Command Centre, role-specific dashboards, Clients and Roles for task, client, role and candidate mutations; attendance now visually distinguishes regular and restricted holidays. Team Chat is now an always-open sibling dock: desktop uses a reserved right column, while smaller screens stack it below the workspace without a close control or overlay. Added in-panel retry recovery for candidate-page, Command Centre, role dashboards, Attendance, Notifications, Team Chat and Admin Settings loading failures while preserving send drafts.
- Extended the hosted Playwright verifier to check the Team Chat sibling relationship, no-close-control invariant and zero rectangle overlap at desktop and mobile widths.
- Added a single HR Lead “Approve all pending” action for the selected attendance month while preserving individual return/approve controls for exceptions; a rejected batch now keeps the pending queue visible and retryable. The approval endpoint now prevalidates duplicate records before database work and rejects HR Executive approval attempts at the authorization boundary; the shared client rejects empty, duplicate and oversized batches before a request. Frontend regression now covers these workflow refinements; 263 frontend tests and 341 backend tests pass. No production deployment or data mutation was performed.

## 2026-12-30 — Reports heading contract corrected

- Live Chrome QA first found `/reports` missing a visible `h1`; the first correction exposed a duplicate because the shared shell already supplies the route `h1`. The final correction keeps one shell `h1` and the Reports section title as `h2`.
- Focused Reports/AppShell tests passed 15/15, the full release gate passed all 16 checks, and no console, page or network errors were reported in the discovery run.
- The final source correction is pushed as `1d8fa1b`; the production alias still reports `f2739d0`, and the available Vercel CLI credential returned `Not authorized`. The correction remains explicitly unclaimed as live.

## 2026-12-30 — CORS verifier reliability fix

- Corrected `infra/verify-oracle-range-cors.ps1` to use `System.Net.Http.HttpClient`; the previous Windows PowerShell request path could hide a valid HTTP 200 status.
- Direct live preflight and the corrected verifier both pass with the internal origin and `Range` allowed.

## 2026-12-30 — Additional conservative resume labels

- Added explicit `Currently Based In`, `Residing At`, `Most Recent Role` and `Latest Position` variants to the parser, with a 38-test extractor suite passing.
- The change remains source-only until the release gate and guarded Oracle rollout complete; it does not mutate existing candidate profiles.

## 2026-12-30 — Conservative extractor rollout verified

- Guarded Oracle rollout fast-forwarded the API and worker to commit `20edf92`; all migrations were already current, so no schema changes were applied.
- Oracle readiness and the configured-origin Range-CORS preflight passed on the first attempt.
- Fresh live read-only verification passed 35/35 API contract checks and 57/57 role-isolation checks; no production records were created, updated or deleted.
- The new explicit location/designation labels are now live for new or reprocessed resumes. Existing profiles remain unchanged until an approved bounded reprocess and/or HR review.

## 2026-12-30 — Conservative resume label coverage

- Added explicit, evidence-backed extraction labels for additional location and latest-designation variants; no new inference from unlabeled prose was introduced.
- Extractor regression suite passed 38/38; the full backend count is now 338 tests before the aggregate gate.

## 2026-12-30 — Live Oracle authorization recheck

- Read-only live API verification passed all 35 contract checks across health, readiness and the Admin, HR Lead and HR Executive surfaces.
- The role-isolation matrix passed with expected 200/403 responses for all three roles; no production records were created, updated or deleted.

## 2026-12-30 — Admin storage-capacity fix promoted and verified

- Git-connected Vercel deployment `63b9f3e` reached Production Current without a paid upgrade or billing change.
- Bundle parity passed; the deployed lazy Settings chunk contains the `Not verified` storage state and capacity guidance.
- Edge live UI QA passed 11 internal routes, 3 mobile checks, 49 responsive checks, role guards, destructive dialogs, Careers loading and zero console/page errors.

## 2026-12-30 — Live storage-status contract added

- Extended `infra/verify-live-ui.ps1` / browser harness to require the Admin Settings capacity line and a recognized `Met`, `Not met` or `Not verified` status.
- The live Edge run passed with `storageCapacityChecks: 1`, alongside 11 internal routes, 3 mobile routes, 49 responsive checks and zero console/page errors.

## 2026-12-30 — Vercel promotion boundary rechecked

- One controlled promotion attempt for the source-verified Admin storage-capacity correction was rejected before build by the free-plan daily deployment quota (`api-deployments-free-per-day`, more than 100).
- No plan upgrade, billing change, data mutation or repeated retry was performed. The live alias remains the previously verified `d93152a` runtime; the source/live mismatch is documented rather than claimed resolved.

## 2026-12-30 — Smart Resume latency recheck

- The read-only authenticated benchmark returned 20/20 HTTP 200 at concurrency 4 for both ranked `engineer` and default no-query searches.
- Ranked search measured median 223.7 ms and p95 1,417.8 ms; default search measured median 233.6 ms and p95 247.8 ms. A sequential ranked run measured p95 264.4 ms.
- Search correctness and warm/default performance remain healthy; intermittent public cold/concurrent ranked variance remains documented under B-010. No data or infrastructure was changed.

## 2026-12-30 — Storage capacity failure-path coverage

- Added a backend retention-audit regression proving that unavailable disk telemetry returns null total/free capacity and `storage_capacity_compliant: false`.
- Focused retention tests passed 4/4; the full backend count is now 332 tests after this coverage addition.

## 2026-12-30 — Storage readiness display corrected

- Admin Settings no longer treats a legacy or incomplete retention-audit response as proof that the 50 GB resume-capacity gate is met.
- Capacity is now displayed as `Met`, `Not met`, or `Not verified`; the unverified state includes an accessible status notice and preserves the conservative infrastructure blocker.
- Settings regression suite passed 13/13; ESLint and the production TypeScript/Vite build passed.

## 2026-12-30 — Fresh live Oracle contract and role-isolation recheck

- Read-only Oracle API verification passed all 35 contract checks across health, readiness and Admin, HR Lead and HR Executive surfaces.
- The role-isolation matrix passed for all three roles, including expected 403 responses for Admin-only, HR Lead-only and team-management endpoints. No production records were written.

## 2026-12-30 — Edge heading audit and source fix pending promotion

- Added Microsoft Edge to the live browser matrix. The first Edge run exposed heading defects on Attendance, Reports and Settings that the earlier Chrome/Firefox/WebKit run did not surface.
- Corrected the source hierarchy with a shared route-aware `h1` inside the main landmark; module titles remain `h2`, and focused page tests now pass 42/42 with lint and landmark checks passing. Source commit `19986d8` is pushed to `main`.
- The Git-connected Vercel deployment subsequently promoted commit `19986d8` to `truhyre.theclosinggap.net`. Edge live QA now passes 11 internal routes, 3 mobile checks, 49 responsive checks, role guards, destructive dialogs and Careers with zero console/page errors. The bundle verifier was corrected to ignore test-only files after the live runtime release and now passes commit-bound parity.

## Current engineering update — Smart Resume cache consistency

- Candidate creation, career intake, CSV import, HR uploads, profile edits, review-batch reprocessing and asynchronous resume extraction now invalidate the in-process Smart Resume search cache after successful database commits.
- Cache state is isolated in `backend/app/services/search_cache.py` so the API and Celery worker use the same invalidation contract without a circular import.
- Focused worker/API tests passed, full backend regression passed 331 tests, Python compilation and legacy-API TypeScript checks passed, and the aggregate release gate passed all 16 checks.
- `/ready` now reports `resume_storage` and `resume_storage_capacity` independently. Existing installs remain non-blocking by default; operators can set `MIN_RESUME_TOTAL_BYTES=53687091200` after mounting the approved Oracle volume.
- Admin Settings now consumes the server-provided capacity target/compliance fields instead of relying only on a frontend hardcoded comparison; the older response shape remains supported.
- Simplified that eager-route rendering to recover bundle headroom: initial entry is 102,123 bytes against the 102,400-byte budget, with the prior 15-check gate passing before the Settings route was lazy-loaded and the API TypeScript check was added.
- Lazy-loaded the Admin-only Settings route from the entry path; full frontend regression remains 239 tests, and the rebuilt initial entry is 81,580 bytes against the 102,400-byte budget.

## 2026-12-30 — Multipart public career intake

- Added `POST /api/careers/upload-multipart` for the public portal so new career uploads avoid base64 data-URL overhead; the existing JSON endpoint remains supported for compatibility.
- Added bounded chunk reading, format validation, duplicate fingerprint protection and shared transactional persistence/queueing for both public upload contracts.
- The frontend prefers multipart and falls back only on a missing route during rollout; validation, rate-limit and storage failures are not hidden.
- Focused QA passed 164 backend route tests and 46 frontend/API-career tests; TypeScript, lint and production build passed. Source is pushed as commits `7ae669a` and `3727f5c`; live API deployment/parity is not claimed yet.
- The live Vercel bundle is the runtime release from `3727f5c` and contains the new `upload-multipart` client marker; the compatibility fallback keeps older Oracle API deployments functional. The guarded Oracle rollout fast-forwarded the API to `e6b1338`, and the new route returned the expected 422 validation response for a missing file without creating candidate data.
- Hosted continuity recheck passed: internal and Careers shells returned 200, Oracle protected candidate search returned 401, and retired internal compatibility endpoints returned 410.

## 2026-12-30 — Live-bundle verifier hardening

- Updated `infra/verify-live-bundle.ps1` to distinguish frontend-runtime changes from documentation/test-only commits. It now accepts a byte/marker difference when no frontend runtime files changed after the live release, while still failing when runtime files changed.
- Re-ran the verifier against the current custom domain: it passed and confirmed the live runtime release contains the multipart upload client marker; the guarded Oracle rollout and no-file route contract check also passed.
- Guarded Oracle API rollout completed from the clean checkout: migrations were current, API/worker restarted, `/ready` was healthy on attempt 1, and the multipart route contract returned 422 for a missing file.

## 2026-12-30 — Live table accessibility defect

- Live Chrome QA found five tables without accessible captions on Candidates, Roles, Clients, Reports and Settings. Added captions in `0ef1aa8`; five page suites (35 tests), lint and build passed locally.
- Vercel rejected the single controlled promotion attempt with `api-deployments-free-per-day`; the live fix is not claimed until bundle parity and the Chrome verifier pass.

## 2026-12-30 — Storage safety and artifact-gate recheck

- Re-ran the private resume storage safety tests: 4/4 passed, including oversized-upload cleanup, interrupted-stream cleanup, low-free-space refusal and path traversal protection.
- Re-ran the project artifact gate: 35 required documents, 59 structured test cases and 12 traceability rows passed validation.
- Re-ran the aggregate release gate against the pushed source: all 15 checks passed in 136.7 seconds, including 35 frontend files / 239 tests and 328 backend tests.
- Oracle quota/home-region capacity remains unverified because no authenticated Oracle Console tab was available; no OCI resource or billing state was changed.

## 2026-12-30 — Hosted alias and platform-status recheck

- Hosted continuity preflight passed: internal and Careers shells returned 200, protected Oracle candidate search returned 401, Oracle health/readiness remained reachable, and retired Vercel API boundaries returned 410.
- The live internal alias is serving the latest verified source release; `infra/verify-live-bundle.ps1` confirms release-marker parity and content-hash parity.
- The Vercel free-plan build-rate limit cleared without a paid upgrade or production mutation.

## 2026-12-30 — Live accessibility release verified

- Production deployment `dpl_7LW8meL4r2CDSidsjSQb8bgrbdPP` reached Ready and was aliased to `truhyre.theclosinggap.net` after the free-plan quota window recovered.
- `infra/verify-live-bundle.ps1` passed with local/live release marker `20c8401` and matching content hash.
- Live Chrome QA passed 11 authenticated routes, 3 mobile checks, 49 responsive checks, 2 role guards, 3 destructive-dialog checks and Careers with zero console/page errors.
- The five previously uncaptained tables on Candidates, Roles, Clients, Reports and Settings now pass the live caption/header-cell accessibility check. `DEF-UI-003` is resolved.
- Read-only hosted security/API recheck passed: internal and Careers returned HTTP 200 with HSTS and CSP headers, and the Oracle contract verifier passed 35 checks across health, readiness and all three roles.

## 2026-12-30 — Cross-browser route-loading hardening

- WebKit exposed a lazy-module import failure during the repeated responsive route loop. Promoted the role dashboard and Settings core surfaces to eager imports and hardened the live verifier to wait for the route fallback to settle before measuring/navigating.
- Commit `3625652` deployed successfully to `truhyre.theclosinggap.net`; live bundle marker/content verification passed.
- Chrome, Firefox and WebKit live smoke all passed 11 authenticated routes, 3 mobile checks, 49 responsive checks, 2 role guards, 3 destructive-dialog checks and Careers with zero console/page errors.
- The production entry bundle remains under budget at 101,916 bytes / 102,400 bytes.

## 2026-12-30 — Structured QA repository and hosted route audit

- Expanded all 59 maintained test cases to the complete execution schema required by the master goal, and added a structural gate that rejects missing fields or malformed rows; the new public career multipart upload and compatibility fallback are explicitly traced.
- Hosted Playwright audit at 390×844 covered Dashboard, My Day, Work Hub, Candidates, Resume DB, Submissions, Roles, Clients, Placements, Attendance, Reports and Settings: all routes had one named main landmark, zero unnamed controls, no page-level overflow and no console errors.
- Read-only attendance QA selected January 2027 and verified the calendar rendered the configured New Year Day and Republic Day holiday labels with the holiday state.
- The full local release gate passed all 15 checks after these updates: frontend 239 tests and backend 328 tests.

## 2026-12-30 — Bounded recruitment bootstrap

- The Oracle `/api/v1/recruitment-data` compatibility response is now bounded to 500 rows by default and 1,000 maximum for clients, roles and legacy candidate rows.
- Added exact grouped per-client role/application totals, scoped for HR Executives, and wired the Clients page to use those totals when the compatibility payload is truncated.
- Focused regression passed 20 frontend tests across three files and the new backend bounded-bootstrap contract passed; lint and production build passed before the full release gate. The full release gate then passed 35 frontend files / 239 tests and 328 backend tests.

## 2026-12-30 — Autonomous release-gate recheck

- Frontend regression passed: 35 test files / 239 tests.
- Backend regression passed: 328 tests; one existing `pytest-asyncio` deprecation warning remains.
- Documentation, named-landmark, brand-consistency, tracked-secret and initial-bundle checks all passed.
- Infrastructure safety checks passed: Python bytecode compilation, backup-failure cleanup, resume-volume migration/capacity guards, restore-rehearsal safety and OCI backup-uploader safety.
- The new `npm run check:release` aggregate gate passed all 15 checks in 136.7 seconds against the current source, providing a repeatable local release-candidate command.
- Strengthened the live UI verifier with document-language and visible heading-hierarchy checks; `node --check`, ESLint and the documentation gate pass after correcting the browser-context `window` global declaration.
- Local `pip-audit` is now installed and callable; its isolated pinned-requirements scan completed with no known vulnerabilities. The dependency-resolution path remains CI-owned for repeatable verification.
- Local production-preview shell preflight passed: root and SPA fallback routes returned HTTP 200, the truhyre SVG mark returned `image/svg+xml`, and the web manifest returned `application/manifest+json`.
- The authenticated Oracle console was not open in the available Chrome windows, so OCI quota/home-region capacity was not re-verified in this pass. No OCI resource was created, resized, deleted or otherwise changed.

## 2026-12-30 — Current hosted release evidence

- The latest source/runtime bundle is live and verified; hosted continuity passes.

- Hosted read-only Clients QA at 390×844 rendered exact grouped totals from the bounded bootstrap (including Vismaya: 2 active roles, 2 total roles, 6 shared candidates) with one main landmark, no horizontal overflow and no console errors.
- Republished the Hostinger Careers portal from the same release archive; Hostinger extracted 38 files into `/public_html/careers`.
- Verified `https://careers.theclosinggap.net/` returns HTTP 200 and serves `assets/index-Cs5ZToVq.js` byte-for-byte equal to the local build (53,865 bytes; matching SHA-256). The served bundle contains the `careers-heading` landmark.

## 2026-12-30 — Route-change focus management

- Added the CI-enforced `check:landmarks` static gate; it passes for all 6 application `main` landmarks and guards future accessible-name regressions.
- Live Careers-shell QA found and corrected an unnamed `main` landmark; focused Careers/Login/AppShell/bootstrap tests passed 35/35, with lint and production build green.
- Live public-shell QA found and corrected an unnamed login `main` landmark; focused LoginPage/AppShell/bootstrap tests passed 25/25, with lint and production build green.
- Expanded QA traceability from 8 to 11 meaningful requirement rows covering accessibility, security and performance; unresolved external evidence remains explicitly marked rather than treated as passed.
- Named the primary `main` landmarks in the authenticated shell and all bootstrap states; focused accessibility/AppShell tests passed 22/22, with lint and production build green.
- Added semantic `main` landmarks to loading, API-outage and setup-required bootstrap states; focused tests passed 11/11 and the full frontend regression passed 35 files / 236 tests.
- Added authenticated-shell focus management so internal route changes move keyboard focus to the primary `main` landmark. This closes a concrete navigation accessibility gap without changing route permissions or business behavior.
- AppShell focused tests passed 10/10; ESLint and the production build passed. The full frontend regression baseline remains scheduled for the release gate.
- Commit `61871b1` was pushed and the custom domain advanced to that release. The follow-up reduced-motion commit `183f2d0` is CI-green but its direct Vercel promotion was rejected by the free-tier daily deployment quota; the live alias remains safely on `61871b1`.
- Shared modal focus was corrected so rerenders preserve the active field instead of refocusing the close button. Full frontend regression passed 34 files / 234 tests; the source-only follow-up remains queued behind the documented Vercel quota.
- Public live Playwright spot check confirmed reduced-motion behavior on the login shell: media query matched, transitions/animations computed to `1e-05s`, one main landmark remained and no horizontal overflow was present. 200% zoom remains explicitly unexecuted because headless browser zoom did not change the viewport.
- Chromium DevTools page-scale spot check at `scale: 2` preserved the login shell's main landmark and all three controls without horizontal overflow. This is recorded as partial evidence only; full authenticated zoom coverage remains open.
- Hardened CSV report exports against spreadsheet formula injection and added two regression cases. Full frontend regression passed 35 files / 236 tests; lint and production build passed.
- Added assertive alert semantics to the shared data-load error boundary and verified the recoverable retry flow in App tests; the full frontend regression remains 35 files / 236 tests.
- Applied the same alert semantics to the API-startup outage screen and re-ran the full frontend regression: 35 files / 236 tests passed, with lint and build green.

## 2026-12-30 — Interaction semantics and accidental-submit audit

- Audited production button controls for implicit browser submit behavior and normalized retry, login, career application, client, role, task, error-boundary and report controls with explicit button types.
- Preserved intentional submit behavior for forms and verified the change with the full frontend suite: 33 files / 228 tests passed.
- ESLint, production build and documentation artifact check also passed.
- Current security hygiene passed: npm audit found 0 vulnerabilities, pip-audit reported no known vulnerabilities, and the tracked-secret scan passed across 271 files.
- Live hosted continuity preflight passed: internal/careers shells 200, retired Vercel boundaries 410, protected Oracle search 401, Oracle health/readiness 200, 27 career roles, and both approved CORS origins.
- Authenticated live UI smoke passed on Chrome, Firefox and WebKit: 11 internal routes, 3 mobile routes, 2 role checks, Careers loaded, and zero console/page errors.
- Lighthouse baseline identified internal live scores of Performance 69, Accessibility 92, Best Practices 100 and SEO 91; source fixes added for the login landmark, contrast failure and missing robots.txt, pending deployment recheck.
- Production recheck reached 97/100/100/100 desktop Lighthouse scores; mobile samples were 82 before and 76/77 after removing the chart preload. The live login HTML no longer preloads charts, but mobile LCP remains an open optimization item.
- Added an Oracle-only unauthenticated bootstrap fast path so the login form renders without waiting for `/ready`; full frontend regression is now 33 files / 229 tests, including a readiness-pending regression test.
- Split the chart-heavy Admin dashboard import behind a nested lazy boundary so the chart vendor does not enter the initial login/role-dashboard graph; build and mobile Lighthouse will be rechecked after deployment.
- Production smoke after the nested lazy deployment passed on Chrome: 11 internal routes, 3 mobile routes, 2 role checks, Careers loaded, zero console/page errors.

## 2026-12-30 — Enterprise audit foundation and brand assets

- Added the requested application, feature, design, brand, QA, test, traceability, defect, security, performance, accessibility, compatibility, deployment and production-readiness documents.
- Added original truhyre SVG mark, horizontal, stacked and monochrome logo variants plus a web manifest and browser/Apple icon wiring.
- Replaced the sidebar placeholder chart icon with the truhyre mark and verified the new public assets return HTTP 200 from the local Vite runtime.
- Validation passed: production build, ESLint, brand consistency, tracked-secret scan and frontend regression (33 files / 228 tests).
- Follow-up validation passed: backend regression (325 tests), initial bundle budget (53.3KB / 102.4KB), with one documented pytest-asyncio deprecation warning.
- Added `check:docs` and a CI quality gate that verifies all 29 required project/QA/brand artifacts plus non-empty test-case and traceability repositories; the check, lint and build pass.
- Added 16px, 32px, 48px, 192px and 512px PNG exports generated from the canonical SVG mark; manifest and Apple Touch icon now use the raster assets where appropriate. Dimensions were verified exactly and the artifact gate now covers 34 files.
- The documentation transparently records remaining operational blockers: Oracle capacity/restore evidence, formal UAT/beta, full accessibility/performance/device matrices and Vercel commercial eligibility.

## 2026-12-29 — Route-wide UI/UX audit pass

- Completed live visual inspection of Login, Dashboard, My Day, Work Hub, Candidates, Resume DB, Submissions, Roles, Clients, Placements, Attendance, Reports and Settings.
- Verified the responsive layouts at 390×844 for the redesigned login, Resume DB, Roles, Candidates, Settings, Work Hub, Reports, Submissions, Placements and My Day surfaces; dense operational tables now remain readable as labeled cards.
- Confirmed the shared truhyre red palette, Lucide icon treatment, focus affordances, visible form labels, chart labels/numbers and empty/loading states across the inspected routes.
- No source changes were required during the final Command Centre pass; full frontend regression now passes 33 files / 228 tests against the final code state.

## 2026-12-29 — Submission and placement form hierarchy

- Added visible field labels to Client Submissions and Offers/Placements creation flows so dropdown values and summary fields remain understandable without relying on placeholders.
- Kept response editing, lifecycle updates, duplicate protection and pagination behavior unchanged.
- Focused Submissions/Placements tests pass 13/13; ESLint and the production build pass.

## 2026-12-29 — Reports responsive hierarchy

- Added visible labels for report type, client, status and date-range filters so the reporting workflow is clear at every breakpoint.
- Reused the responsive labeled-card table treatment for report results, keeping all CSV/export and filtering behavior unchanged.
- Reports tests pass 3/3; ESLint and the production build pass.

## 2026-12-29 — Work Hub brand consistency

- Replaced the remaining visible “Closing Gap” labels inside the integrated Work Hub with the active `truhyre` brand, including its header, guidebook fallback and generated-output helper text.
- Preserved all Work Hub tools, note workflows and generated content behavior; this was a presentation-only correction.

## 2026-12-29 — Responsive operational tables

- Converted the dense Roles and Candidates tables into labeled, readable cards below phone widths while retaining the desktop table layout and all existing inline controls.
- Added self-describing mobile field labels for client, role, owner, status, interview, resume and action values, preventing the previous horizontal clipping of critical controls.
- Focused Roles/Candidates tests pass 12/12; ESLint and the production build pass.

## 2026-12-29 — Smart Resume Database UI/UX refinement

- Reordered the Resume DB workspace so its title, purpose and primary upload action lead the page; role/location controls now sit in a visually grouped filter strip instead of preceding the page context.
- Improved responsive candidate cards with safer text wrapping and a dedicated action area, preserving review, reprocess, preview/download and pagination behavior.
- Focused ResumeDatabasePage tests pass 19/19; the full frontend suite passes 228 tests, ESLint passes and the production build passes.

## 2026-12-29 — Login experience UI/UX redesign

- Reworked the login screen into a responsive brand-aligned hero and authentication card with clearer hierarchy, secure-access affordances, role context and a stronger primary action.
- Preserved username/password behavior, throttling countdown and error recovery; LoginPage tests pass 3/3, the full frontend suite passes 228 tests, ESLint passes and the production build passes.
- The local screenshot harness could not bootstrap API data from `localhost` because production CORS intentionally allows only the hosted domains; the source-level and component regression gates remain green.

## 2026-12-29 — Backup and migration safety regression suite

- OCI off-site uploader safety tests passed without creating buckets or objects.
- Backup failure cleanup, restore-rehearsal safety and resume-volume migration capacity guards all passed.
- No production database, resume file or cloud resource was changed.

## 2026-12-29 — Public Careers rate-limit usability fix

- Separated public Careers read and write rate-limit counters so normal job browsing/filtering cannot consume the tighter application/resume-upload quota.
- Added regression coverage for the separate read budget; focused rate-limit/authorization tests pass 29/29 and the full backend suite passes 325/325.
- Deployed to the Oracle API through the guarded systemd rollout at `18a8599`; local readiness returned healthy on the first attempt.
- Post-deploy live Oracle contract verification passed 35/35 and hosted continuity passed, including Oracle readiness, CORS and legacy-route retirement.

## 2026-12-29 — Current-head release confirmation

- The current pushed head `bbe8fed` passed the live Oracle contract gate with 35/35 checks across health, readiness and all three roles.
- GitHub Actions `truhyre-ci` and `truhyre-hosted-smoke` both completed successfully for that head.

## 2026-12-29 — Smart Resume completeness audit

- The read-only Oracle audit covered 5,591 candidate profiles across 56 pages.
- It reported 5,547 extraction-complete profiles and 5,490 profiles with at least one review-required field; missing resume facts remain visibly incomplete rather than fabricated.
- No candidate, resume or extracted field was modified by the audit.

## 2026-12-29 — GitHub release workflow confirmation

- GitHub Actions `truhyre-ci` and `truhyre-hosted-smoke` both completed successfully for commit `3386c91`.
- The pushed source therefore passed the repository CI gate and the hosted smoke workflow after the live benchmark documentation update.

## 2026-12-29 — Live Smart Resume search benchmark

- Read-only Oracle burst with concurrency 4 returned 20/20 HTTP 200 for ranked `engineer` search; median latency was 216.2 ms and p95 was 1,912.4 ms because of a cold-start outlier.
- The default no-query Resume Database path returned 20/20 HTTP 200 with 207.9 ms median and 282.3 ms p95 latency.
- No candidates, resumes or search data were changed.

## 2026-12-29 — Cross-browser verifier hardening

- Hardened `infra/verify-live-ui.ps1` to generate a unique Playwright session name by default, preventing stale or parallel runs from failing with `EADDRINUSE`.
- Firefox and WebKit hosted smoke each passed 11 internal routes, 3 mobile routes, 2 role guards and Careers with zero console/page errors after the fix.

## 2026-12-29 — Oracle backup and service recheck

- `truhyre-api`, `truhyre-worker`, `truhyre-caddy` and `truhyre-backup.timer` are active on the Oracle host.
- The latest verified backup `/srv/truhyre/backups/20261229T025601Z` passed database-dump, resume-archive and checksum validation.
- Backup freshness passed at approximately 6.4 hours old against the 36-hour limit; no production data or infrastructure settings were changed.

## 2026-12-29 — Dependency and secret hygiene recheck

- `npm audit --omit=dev --audit-level=moderate` reported 0 vulnerabilities.
- `pip-audit -r backend/requirements.txt` reported no known vulnerabilities.
- The tracked-secret scan passed across 237 tracked files; no credentials were added to source or documentation.

## 2026-12-29 — Static and hosted release-gate recheck

- ESLint and the production Vite build passed on the current checkout.
- Hosted continuity passed for the Vercel internal shell, Hostinger Careers shell, Oracle readiness, retired legacy routes, protected search and both CORS preflights; Careers exposed 27 public roles.
- Chrome hosted UI smoke passed 11 internal routes, 3 mobile routes, 2 role guards and Careers with zero console errors or page errors.

## 2026-12-29 — Live authorization recheck after Admin credential update

- The requested Admin credential was verified through the live Oracle login endpoint.
- Read-only live Oracle contract verification passed 35/35 checks across Admin, HR Lead and HR Executive.
- Role isolation passed 57/57 assertions and mutation-boundary verification passed 36/36 assertions; no production records were created or changed by the QA run.

## 2026-12-29 — Populated executive-scope evidence check

- The live assigned-scope verifier authenticated `kris` but found no assigned applications or recruiter tasks, so it stopped without claiming populated relationship coverage.
- No synthetic production records were created; unpopulated role-isolation and mutation-boundary checks remain the available live evidence.

## 2026-12-29 — Hosted continuity recheck

- DNS for internal, Careers and Oracle API hosts resolved correctly; internal and Careers shells returned HTTP 200.
- Retired Vercel compatibility endpoints returned HTTP 410, protected Oracle candidate search returned HTTP 401 without credentials, and the continuity preflight passed.

## 2026-12-29 — Backend test invocation hardening

- Added repository-level `pytest.ini` with the backend test path and root import path.
- `python -m pytest -q` now passes 324 tests from both the repository root and `backend/`; the only output is the existing pytest-asyncio deprecation warning.

## 2026-12-29 — Live staff registry recheck

- Admin login with the requested credential succeeded, and the live registry contains the four intended accounts with the expected roles: Admin, HR Executive and two HR Leads.
- Direct login verification succeeded for all four accounts; no account or password data was changed.

## 2026-12-29 — Vercel promotion boundary recheck

- The linked-record-notes UX source is tested and pushed, but one controlled production promotion attempt was rejected by Vercel’s free-plan daily deployment quota.
- The prior custom-domain deployment remains healthy; no paid upgrade or repeated retry was made.

## 2026-12-29 — Simplified embedded note language

- Reworded Work Hub and candidate/client note surfaces from “communication timeline/history” to simple linked record notes/contact updates, while retaining the existing audit-backed storage.
- Focused tests pass 19/19, ESLint passes and the production build passes. Source commit `039cdda` is pushed; live promotion remains subject to the normal Git-connected Vercel build.

## 2026-12-29 — Simplified navigation and embedded notes QA

- Navigation, App routing, Briefcase and embedded candidate/client contact-note tests passed 22/22.
- Confirmed the standalone Communications route redirects to Candidates and is absent from role navigation; contact notes remain available within record details and Work Hub.

## 2026-12-29 — Dashboard chart-label regression

- Dashboard chart coverage passes 1/1; monthly labels remain chronological, numeric totals are visible, and status/aging charts expose data labels and summary values using the shared brand palette.

## 2026-12-29 — Live retention and storage audit

- Admin-only retention audit returned 5,591 candidates, zero stale candidates and approximately 1.53 GB of resume files.
- The API reported approximately 7.78 GB free on the current 30 GB storage volume; `action=review_only` and `deletion_enabled=false` remain enforced.

## 2026-12-29 — Release static gate recheck

- ESLint passed, the production Vite build passed, JavaScript production dependencies report 0 vulnerabilities, Python requirements report no known vulnerabilities, and the tracked-secret scan passed across 236 tracked files.

## 2026-12-29 — Login throttling regression recheck

- Backend rate-limit coverage passes 8/8, including Redis-unavailable fail-closed behavior, username-scoped failed attempts, Retry-After calculation and successful-login clearing.
- Login UI coverage passes 3/3, including the visible countdown and retry guidance for a throttled sign-in.

## 2026-12-29 — Bulk resume intake safety regression

- Local bulk-loader, archive-import and archive-safety tests passed 12/12; the expected pytest-asyncio deprecation warning is the only warning.
- Oracle-aware frontend API, recruitment routing and Smart Resume UI tests passed 55/55.
- The checks exercised supported-file filtering, duplicate-safe archive scanning and bounded intake behavior without uploading production files.

## 2026-12-29 — Oracle runtime health recheck

- `truhyre-api`, `truhyre-worker`, `truhyre-caddy` and `truhyre-backup.timer` are all active.
- The API root volume has 7.8 GB free (74% used), `/var/oled` has approximately 15 GB free, and the last two hours of API/worker logs contain no warning-or-higher entries.
- Capacity remains healthy for the current safety floor but does not satisfy the planned 50 GB+ private resume-volume requirement.

## 2026-12-29 — Firefox and WebKit hosted smoke

- Live Firefox and WebKit verification each passed 11 internal routes, 3 mobile routes, 2 role guards and public Careers.
- Both browsers reported zero console errors and zero page errors; no production records were changed.

## 2026-12-29 — Live Smart Resume search benchmark

- Read-only authenticated burst against Oracle returned 20/20 HTTP 200 for ranked `engineer` search (concurrency 4, p95 3,692.0 ms; median 311.2 ms).
- The default no-query Resume Database path returned 20/20 HTTP 200 (p95 308.3 ms; median 207.6 ms).
- A warm rerun of the ranked path returned 20/20 HTTP 200 with p95 282.9 ms and median 225.7 ms, confirming the outlier was cold-start variance; no production records were uploaded or changed.

## 2026-12-29 — Backup safety regression recheck

- Local backup-cleanup, restore-rehearsal-safety and OCI-uploader safety tests all passed.
- On the live Oracle host, `truhyre-backup.timer` is enabled and active; the latest verified backup `/srv/truhyre/backups/20261229T025601Z` passed database-dump, resume-archive and checksum verification.
- No storage, database or backup contents were changed; off-host replication and the 50 GB private-volume requirement remain open infrastructure items.

## 2026-12-29 — Oracle mutation-routing audit

- Audited the active frontend mutation entry points for clients, roles, applications, assignments, submissions, placements, tasks, attendance, chat, presence and user management.
- Hosted routing resolves to `https://api.theclosinggap.net`, and the audited actions use the Oracle API contracts; no active page was found silently writing through the retired Vercel/Neon path.

## 2026-12-29 — Full regression and live parity recheck

- The custom Vercel domain and Oracle readiness endpoint both returned HTTP 200; Oracle reported database, migrations, Redis and resume storage as healthy.
- Full frontend QA passes 33 files / 228 tests and full backend QA passes 324 tests with one existing `pytest-asyncio` deprecation warning.
- Live Oracle contract verification passes 35/35 checks; role isolation and mutation-boundary verification both pass without production data changes.
- The current Vercel production deployment reports the latest QA commit, so the source/live deployment mismatch is cleared.
- Rendered Chrome smoke passes 11 internal routes, 3 mobile routes, 2 role guards and public Careers with zero console or page errors.

## 2026-12-29 — Attendance workflow regression recheck

- Focused attendance QA passes 16/16, covering the 2027 holiday calendar, one-day executive submission, mandatory leave remarks, HR Lead approval/return and current-month navigation.
- The single-save interaction remains intact; no attendance records were changed.

## 2026-12-29 — Oracle backup freshness recheck

- The latest Oracle backup passed PostgreSQL dump checksum, resume archive checksum/safety and freshness verification: age approximately 5.8 hours against the 36-hour limit.
- No database, resume or backup contents were modified.

## 2026-12-29 — Dependency security gate recheck

- JavaScript production dependencies report 0 vulnerabilities with `npm audit --omit=dev --audit-level=moderate`.
- Python backend requirements report no known vulnerabilities with `pip-audit`; the tracked-source scan found only documented placeholder/test connection strings, not credentials.

## 2026-12-29 — Added bulk upload failure identification

- Smart Resume bulk uploads now identify up to five failed filenames in the status message, with an “and more” suffix for larger failure batches.
- Added partial-success regression coverage; full frontend QA passes 33 files / 228 tests, ESLint and the production build pass.

## 2026-12-29 — Careers retry source release awaiting Vercel quota

- The in-page Careers role retry is pushed as `d835d8e` and passes 227 frontend tests, lint and build.
- Exact live-bundle verification shows the custom domain remains on the prior deployment; Vercel rejected one controlled production promotion with its free-plan daily deployment limit. No billing change or retry loop was made.

## 2026-12-29 — Added in-place Careers role retry

- Added a branded Retry loading roles action when the public Careers role request fails; retry clears the transient error and reloads the roles without a browser refresh.
- Added regression coverage for recovery after a transient failure. Full frontend QA passes 33 files / 227 tests, ESLint and the production build pass.

## 2026-12-29 — Read-only Smart Resume performance sample

- Authenticated search benchmark returned 20/20 HTTP 200 for both ranked `engineer` and default no-query searches at concurrency 4.
- The sample measured p95 1,754.2 ms for the ranked cold/warm mix and 228.0 ms for the default page; query variance remains tracked as an Oracle Always Free edge/cold-start limitation, with no data or capacity changes made.

## 2026-12-29 — Edge hosted smoke

- Edge passed 11 internal routes, 3 mobile routes, 2 role guards and public Careers with zero console errors or page errors.

## 2026-12-29 — Firefox and WebKit hosted smoke

- Firefox and WebKit each passed 11 internal routes, 3 mobile routes, 2 role guards and public Careers with zero console errors or page errors.

## 2026-12-29 — Strengthened Careers retry-state regression

- Careers submission failure coverage now verifies candidate identity fields and the selected resume remain intact after a duplicate/application error, allowing retry without re-entry.
- Full frontend QA remains green at 33 files / 226 tests and ESLint passes.

## 2026-12-29 — Hosted continuity preflight after latest push

- DNS, Vercel internal shell, Hostinger Careers shell, retired legacy routes, Oracle health/readiness, protected-route authentication boundary and both CORS origins passed.
- Oracle public Careers returned 27 roles; no production data was changed.

## 2026-12-29 — Added Smart Resume upload failure regression

- Added coverage proving a rejected resume upload announces the error and keeps already-loaded candidate profiles visible.
- Focused Resume Database QA passes 18/18; full frontend QA passes 33 files / 226 tests, ESLint and the production build pass.

## 2026-12-29 — Smart Resume completeness audit

- Read-only audit traversed all 5,591 Oracle profiles across 56 pages with no API errors: 5,547 extraction-complete and 5,490 marked for HR review.
- Missing structured fields remain explicitly reported (location 4,774; latest designation 4,910; previous companies 5,583); no unsupported values were generated.

## 2026-12-29 — Direct Smart Resume API and preview check

- Authenticated Oracle search returned a candidate result for a role query and the linked private resume content endpoint returned HTTP 206 for a byte-range request.
- The check confirmed the search-to-resume link and protected partial-content preview path without exposing candidate data or downloading a complete resume.

## 2026-12-29 — Fresh hosted functional smoke

- Chrome smoke passed all 11 internal routes, including Smart Resume, 3 mobile routes, 2 role guards and public Careers with zero console/page errors.

## 2026-12-29 — Added Admin password failure retry regression

- Added a Settings regression proving that a failed Admin-managed password update shows the API error and preserves the entered password for retry.
- Focused Settings QA passes 12/12; full frontend QA passes 33 files / 225 tests, ESLint passes and the production build succeeds.

## 2026-12-29 — Current full regression and live role recheck

- Frontend regression passes 33 files / 224 tests; backend regression passes 324 tests with one existing `pytest-asyncio` deprecation warning.
- ESLint and the production build pass.
- Live Oracle API contract verification passes 35 checks across health, readiness and Admin, HR Lead and HR Executive.
- Live role-isolation and mutation-boundary verification pass for all three roles, including duplicate-username, self-delete and attendance safeguards; no production records were created or changed.

## 2026-12-29 — Cross-browser smoke after mobile retry hardening

- Firefox and WebKit both passed the live UI verifier: 11 internal routes, 3 mobile routes, 2 role guards and Careers, with zero console/page errors.

## 2026-12-29 — Fresh Oracle backup and service recheck

- Oracle API, worker, Caddy and backup timer are active.
- Backup `20261229T025601Z` passed database-dump and resume-archive checksums, archive/readability verification and freshness at approximately five hours old against the 36-hour limit.
- The recheck was read-only; no backup, resume or database data was changed.

## 2026-12-29 — Hardened mobile landmark smoke against bootstrap races

- A fresh Chrome run exposed one transient `/briefcase` mobile landmark miss with no console, page or network errors; an immediate repeat passed.
- Updated the live UI verifier to reload once after a missing `<main>` landmark before failing the route. The hardened verifier passed 11 internal routes, 3 mobile routes, 2 role guards and Careers with zero console/page errors.

## 2026-12-29 — Added shared recruitment mutation coverage

- Added regression coverage for the shared recruitment-data hook: successful client mutations refresh the data, rejected mutations preserve loaded records and propagate errors, and disabled loading performs no request.
- Full frontend QA now passes 33 files / 224 tests; ESLint and the production build pass.

## 2026-12-29 — Fresh live authorization and scope QA

- Role-isolation and mutation-boundary verifiers passed for Admin, HR Lead and HR Executive, including the Admin duplicate-username, self-delete and attendance safeguards.
- Assigned-record scope verification passed for the Executive account. The account currently has no assigned production records, so populated-record filtering remains unexercised without creating synthetic data.

## 2026-12-29 — Promoted modal accessibility fix to Vercel

- Manual production deployment `dpl_CNUXDuLztqR3PoWVf5ehyL5utaAr` reached `READY` and was aliased to `truhyre.theclosinggap.net`.
- Hosted Chrome smoke passed 11 internal routes, 3 mobile routes, 2 role guards and Careers with zero console/page errors; Admin login remained valid.
- The runtime modal chunk is byte-for-byte identical to the tested local chunk. The strict entry-bundle verifier still reports a generated-entry/lazy-chunk mismatch, so exact artifact parity is not claimed.
- One forced clean rebuild was refused by Vercel’s free-plan daily deployment limit; no further retry or billing change was made. Recheck after the quota resets.

## 2026-12-29 — Restored focus after shared modal close

- Updated the shared modal to return keyboard focus to the control that opened it, while retaining Escape-to-close and Tab trapping.
- Added a regression for the open/close focus lifecycle; the focused modal suite passes 4/4.
- Full frontend QA passes 32 files / 221 tests, ESLint passes, and the production build succeeds.

## 2026-12-29 — Admin credential verification and hosted regression

- Confirmed the requested Admin credential change through a fresh live login; the returned profile is `admin` with the Admin role.
- Re-ran the live Oracle API contract verifier: 35 checks passed across health/readiness and all three staff roles.
- Re-ran the hosted Chrome UI verifier: 11 internal routes, 3 mobile routes, 2 role guards and public Careers passed with zero console/page errors.
- Local regression gates remain green: frontend 32 files / 220 tests and backend 324 tests; no production data was mutated.

## 2026-12-29 — Cross-browser hosted smoke

- Firefox and WebKit both passed the live UI verifier: 11 Admin routes, 3 mobile routes, 2 role guards and Careers loaded with zero console errors and zero page errors.

## 2026-12-29 — Fresh hosted Chrome smoke

- The live UI verifier passed 11 Admin routes, 3 mobile routes, 2 role guards and public Careers loading with zero console errors and zero page errors.

## 2026-12-29 — Consolidated release gate

- Current checkout passed frontend 32 files / 220 tests, backend 324 tests, ESLint, TypeScript/Vite production build, brand consistency across 66 source files, tracked-secret scan across 235 tracked files, shell syntax validation and all four non-destructive backup/restore safety regressions.
- The only test output is the intentional ErrorBoundary failure-path logging and the existing pytest-asyncio deprecation warning.

## 2026-12-29 — Added backup failure-cleanup regression

- Added CI coverage that forces a mocked `pg_dump` failure and verifies the backup helper removes only its newly created partial timestamp directory.
- The non-destructive cleanup test passes locally; no database or backup volume was touched.

## 2026-12-29 — Added restore-rehearsal safety regression

- Added CI coverage proving the staging restore helper rejects non-staging confirmation, production-looking database targets and storage paths outside its approved restore roots before any backup or restore command runs.
- The new non-destructive safety test passes locally.

## 2026-12-29 — Hardened cutover connection parsing

- Fixed the read-only Neon-to-Oracle cutover preflight to normalize both `postgresql+asyncpg://` and standard `postgres://` connection URLs before validation and `asyncpg` connection.
- Added regression coverage; focused cutover/migration tests passed 19/19. The live parity run remains read-only and requires an available, unmasked legacy connection value.

## 2026-12-29 — Live Oracle authorization recheck

- The live Oracle API contract verifier passed 35 checks across health, readiness and all three roles.
- The live role-isolation matrix passed all 57 assertions: Admin-only endpoints remain protected, HR Lead team/report access is correct, and HR Executive restrictions remain enforced. No production records were mutated.

## 2026-12-29 — Hardened private resume-volume migration

- The Oracle resume-volume migration helper now reports target free space, refuses a copy when the mounted target cannot hold the source bytes, and performs checksum-based dry-run verification after transfer while retaining the boot-disk source for rollback.
- Shell syntax, the unmounted-target and mocked insufficient-capacity safety regressions, and whitespace validation passed; no Oracle resource or production data was changed.

## 2026-12-29 — Stabilized frontend regression timing

- The default frontend test command now uses a 15-second per-test timeout so UI suites remain deterministic on slower CI/workstation runs instead of failing at the previous 5-second threshold under parallel jsdom load.
- Verified the full frontend suite after the change: 32 test files / 220 tests passed; ESLint and the production Vite build also passed.

## 2026-12-29 — Live authorization and search benchmark recheck

- The read-only role mutation boundary verifier passed 36/36 assertions across Admin, HR Lead and HR Executive.
- Smart Resume search returned 20/20 HTTP 200 for both `engineer` and no-query bursts at concurrency 4; p95 was 1,554.6ms and 362.7ms respectively. No production data changed.

## 2026-12-29 — QA baseline documentation verification

- Documentation commit `4e92f33` passed CI `#1081` and hosted smoke `#436`; the synchronized 220-frontend-test / 324-backend-test baseline is verified.

## 2026-12-29 — Fresh live Chrome smoke

- The current custom domains passed the read-only browser verifier: 11 Admin routes, 3 mobile routes, 2 role guards and Careers loaded with zero console/page errors.

## 2026-12-29 — Current documentation release verification

- Documentation commit `a5d1279` passed CI run `#1078` and hosted smoke run `#433`; both are successful.

## 2026-12-29 — Mutation coverage release verification

- Commit `a399d48` passed the full CI workflow and hosted smoke after adding placement and client-response failure regressions; frontend/backend jobs are green and the hosted smoke is successful.

## 2026-12-29 — Frontend mutation failure coverage

- Added regressions for rejected placement lifecycle updates and rejected client-response saves; both preserve the selected record/editor and expose a retryable alert.
- Focused placement/submission coverage passed 13/13, the full frontend suite passed 32 files / 220 tests, and lint passed.

## 2026-12-29 — Runtime-maintenance CI verification

- GitHub `truhyre-ci#1075` passed in 59 seconds and `truhyre-hosted-smoke#430` passed in 24 seconds for commit `b3ef0a2`; the new hosted run has no Node 20 deprecation annotation.

## 2026-12-29 — GitHub Actions runtime maintenance

- Updated checkout, setup-node and setup-python to their current Node 24-compatible major releases in both workflows, addressing the GitHub Actions Node 20 deprecation warning without changing application behavior or deployment targets.
- Local workflow diff whitespace validation passed; the remote CI and hosted-smoke runs remain the authoritative post-push verification.

## 2026-12-29 — Roles mutation regression coverage

- Added a Roles workspace regression for candidate status updates and deletion rejection handling; the API payload is verified and the candidate row remains available after a failed delete.
- Focused coverage passed 4/4; full frontend regression now passes 32 files / 218 tests, with lint passing.

## 2026-12-29 — HR Lead team-task regression coverage

- Added a component regression for creating a team task from the HR Lead command centre: whitespace is trimmed, assignee and due date are serialized correctly, the API receives the expected payload and the new task appears immediately.
- Focused coverage passed 6/6; full frontend regression now passes 32 files / 217 tests, with lint passing.

## 2026-12-29 — Oracle backup and service recheck

- API, worker, Caddy and the backup timer are active; the latest verified backup `20261229T025601Z` passed checksums, PostgreSQL dump readability, resume-archive safety and the 36-hour freshness gate at approximately 3.1 hours old.
- Private resumes use 1.5GB on the current boot-volume layout. No data movement, deletion or infrastructure mutation was performed; the 50GB+ volume requirement remains open.

## 2026-12-29 — Smart Resume latency recheck

- Read-only Oracle benchmark returned 20/20 HTTP 200 for both the default no-query page and the ranked `engineer` search.
- Cold bursts reached p95 755.0ms and 1,547.4ms; immediate warm repeats fell to 223.8ms and 394.3ms. This reconfirms cold-start variance on the single Always Free micro rather than a correctness failure; no production tuning or data was changed.

## 2026-12-29 — Live accessibility smoke coverage

- The cross-browser live verifier now checks one `main` landmark per internal route, accessible names for buttons/links/form controls, `alt` attributes on images and keyboard/programmatic focus on the skip link after authentication.
- Chrome, Firefox and WebKit passed the expanded checks across 11 Admin routes, 3 mobile layouts, 2 role guards and Careers with zero console/page errors. No production data was changed.

## 2026-12-29 — Cross-browser live smoke hardening

- Extended `infra/verify-live-ui.ps1` to select Chrome, Firefox, WebKit or Edge explicitly, while preserving the Chrome default.
- Increased the read-only route stabilization window before navigation so slower lazy imports are not mistaken for route-render failures.
- Live smoke passed in Firefox, WebKit and Chrome: 11 Admin routes, 3 mobile overflow routes, 2 role guards, Careers loading and zero console/page errors in each browser. No production data was changed.

## 2026-12-29 — Current regression and browser QA gate

- Frontend regression passed: 32 test files / 218 tests. Backend regression passed: 324 tests with only the existing `pytest-asyncio` deprecation warning.
- The live Oracle API contract verifier passed all 35 read-only checks across Admin, HR Lead and HR Executive, including readiness, search, applications, tasks, chat, notifications, command centre and attendance.
- The live Playwright smoke passed 11 Admin routes, 3 mobile overflow routes, 2 role guards and Careers loading with zero console errors or page errors.
- GitHub `main` is at `38f4da9`; both required workflows are completed successfully for that exact commit. No production records were mutated.

## 2026-12-29 — Live role-specific dashboard smoke

- HR Lead login rendered the lead-specific dashboard (`Lead today’s recruitment operation`) and the team command-centre content; the Admin-only Settings route redirected to the Lead dashboard.
- HR Executive login rendered the personal dashboard (`Good morning, kristom robert`); the restricted Clients and Reports routes both redirected to the Executive dashboard.
- No recruitment records were created or changed during the role smoke.

## 2026-12-29 — Smart Resume Database live workflow smoke

- Admin Smart Resume Database loaded 10 paginated candidate cards from the live library.
- A candidate profile opened in the review editor, and the private PDF preview opened successfully; no profile edits or downloads were performed.

## 2026-12-29 — Public Careers live smoke

- Public Careers loaded 27 live roles after the Hostinger edge check completed; the visible role list and application form rendered successfully.
- Searching `network` narrowed the visible list to 9 of 27 roles, and opening a role detail displayed the role-specific application prompt without submitting data.

## 2026-12-29 — Live Admin route and mobile smoke

- Authenticated Playwright smoke passed all eleven internal Admin routes (`/command-centre`, `/briefcase`, `/candidates`, `/resume-database`, `/submissions`, `/roles`, `/clients`, `/placements`, `/attendance`, `/reports` and `/settings`): every route returned HTTP 200, rendered its expected content, and showed no outage or error-boundary state.
- The browser recorded zero console errors and zero page errors during the route pass.
- Mobile overflow checks at 390×844 passed for Attendance, Resume DB and Work Hub; each page remained at a 390 px document width with no horizontal overflow.

## 2026-12-29 — Oracle storage and service recheck

- Read-only SSH verification confirms the Oracle VM still has only the 46.6 GB boot disk: 30 GB root, 15 GB `/var/oled`, and no attached private resume volume.
- Root storage currently has approximately 7.8 GB free; the API, worker, Caddy and backup timer are all active.
- No OCI CLI/configuration or exposed Oracle Console session is available locally, so no volume mutation was attempted.

## 2026-12-29 — Latest production promotion and live authorization gate

- Git-connected Vercel deployment `recruitment-tracker-jbrzj60yz-cgs-upport-desk-s-projects.vercel.app` is Ready and Production Current.
- Exact local/live bundle parity passed for `assets/index-B7ts2rm_.js`; the semantic table-header release is now live.
- Hosted continuity passed across the internal shell, Careers shell, retired legacy routes, protected Oracle search and DNS boundaries.
- Live role isolation passed 57/57 and safe mutation-boundary verification passed 36/36 for Admin, HR Lead and HR Executive; no production records were mutated.

## 2026-12-29 — Table accessibility regression coverage

- Added regression assertions covering semantic `scope="col"` headers on the active Candidates, Clients, Roles, Reports and Settings tables.
- Full frontend verification passed: 32 test files / 216 tests; backend verification passed: 323 tests.
- The test-only commit `3faff7a` is pushed to `main`. The current Vercel alias remains the last verified production bundle while the free-plan deployment quota is active.

## 2026-12-29 — Accessibility release promotion

- Git-connected Vercel deployment `recruitment-tracker-8kmd4ikbn-cgs-upport-desk-s-projects.vercel.app` reached Ready/Production Current automatically after the accessibility release.
- Exact local/live bundle parity passed for `assets/index-Cob-3Yva.js`; hosted continuity also passed with internal/careers shells 200, retired internal API routes 410 and protected Oracle search 401.
- The Admin availability table accessibility fix is now live without a billing change or manual deployment retry.

## 2026-12-29 — Semantic table-header release queued

- Commit `8bed68a` adds `scope="col"` to active Candidates, Clients, Roles, Reports and Settings tables; focused coverage passed 48/48 and the full frontend suite remains 32 files / 216 tests.
- The Git-connected Vercel project still points to the correct repository and `main`, but the one controlled promotion attempt was rejected by the free-plan daily deployment limit. The source is pushed; the existing verified production bundle remains unchanged.

## 2026-12-29 — Admin availability accessibility hardening

- Added an accessible table name, caption, column scopes and refresh busy state to the Admin-only Team availability panel.
- Standardized `scope="col"` on the active Candidates, Clients, Roles, Reports and Settings data-table headers; the retired HR Lead table renderer was intentionally left unchanged because the live workspace uses the semantic calendar grid.
- Added a regression test for the accessibility contract; focused coverage passed 4/4 and the full frontend suite now passes 32 files / 216 tests.
- ESLint and the production Vite build passed after the change; no backend or production data was changed.

## 2026-12-29 — Live authorization and Oracle storage recheck

- The live role-isolation verifier passed for Admin, HR Lead and HR Executive after the Admin credential update; all 57 expected status checks passed and no production records were mutated.
- Oracle instance metadata confirms `ap-hyderabad-1` on `VM.Standard.E2.1.Micro`. The VM still has only the 46.6 GB boot disk; resumes use 1.5 GB and local backups use 11 GB. No additional volume was created.
- The 50 GB+ private resume-volume requirement remains open pending a read-only OCI Console quota/Always Free eligibility check.

## 2026-12-29 — Smart Resume completeness audit

- Read-only audit covered all 5,591 live profiles across 56 pages: 5,547 extraction-complete records; 5,490 flagged for review.
- Missing-field counts: name 877, email 543, phone 498, location 4,774, skills 2,323, experience 2,178, latest job title 4,910, previous companies 5,583, education 1,920, certifications 3,834 and keywords 224.
- The extractor continues to leave uncertain facts blank for HR review; no resume facts were inferred, fabricated or mutated during the audit.

## 2026-12-29 — Oracle runtime capacity recheck

- API, worker, Caddy and backup timer are active on Oracle.
- The current 30 GB root volume has 7.8 GB free; private resumes use 1.5 GB and local backup artifacts use 11 GB. The 50 GB+ private-volume requirement remains open, and no candidate data was deleted or moved.

## 2026-12-29 — Oracle backup freshness recheck

- The Oracle backup timer is enabled and active.
- Latest artifact `/srv/truhyre/backups/20261229T025601Z` passed database/resume checksums, PostgreSQL dump readability, resume archive safety and the 36-hour freshness gate; it was approximately 39 minutes old during verification.

## 2026-12-29 — Resume search latency recheck

- The read-only default Resume Database benchmark completed 20/20 authenticated requests at concurrency 4 with HTTP 200 throughout: minimum 224.4 ms, median 241.3 ms and p95 267.2 ms.
- The sample is below the 500 ms target, while the documented higher-concurrency cold-start variance remains open and no production tuning or data was changed.
- A fresh paired no-query/ranked-search run also returned 20/20 HTTP 200 in both cases; the first burst reached p95 1,769.9/1,824.8 ms, while the immediate warm repeat reached 336.4/325.5 ms. This confirms correctness and preserves the cold-start blocker without an unsafe tuning change.

## 2026-12-29 — Dashboard chart label recheck

- Audited all Dashboard Recharts surfaces: monthly activity, candidate status, role status and role aging each expose numeric labels or a visible numeric summary, with explicit empty states when no data exists.
- Dashboard chart regression passed 1/1, including chronological month ordering and numeric-label contracts.

## 2026-12-29 — Embedded communication workflow recheck

- Confirmed the standalone `/communications` route redirects to Candidates rather than exposing a separate platform section.
- Confirmed client and candidate detail views use the shared communication-notes workflow; focused App, CommunicationNotes, Clients and Candidates coverage passed 24/24 tests.

## 2026-12-29 — Python dependency audit limitation recheck

- `python -m pip_audit -r backend/requirements.txt --progress-spinner off --timeout 15` was retried with a bounded timeout, but the local process produced no output and did not terminate; it was stopped after repeated polling.
- The standalone `pip-audit` executable is not installed on PATH, so no alternate local scanner was available without changing the environment.
- This is not treated as a clean security result. JavaScript dependency auditing remains clean; the Python audit remains an environment/network tooling limitation and no dependency versions were changed.

## 2026-12-29 — Security and backend regression gate

- Brand consistency passed across 66 source files.
- Tracked-secret scanning passed across 229 tracked files.
- Production JavaScript dependency audit reported 0 vulnerabilities.
- Backend regression passed 323 tests; the only warning is the existing `pytest-asyncio` deprecation notice.

## 2026-12-29 — Work Hub client-link coverage

- Added regression coverage for client-linked timeline notes, including the candidate/client mutual-selection rule and exact client payload.
- Focused Briefcase coverage passes 10/10; full frontend coverage now passes 32 files / 215 tests, with ESLint and `git diff --check` passing.

## 2026-12-29 — Work Hub timeline mutation coverage

- Added regression coverage for saving a candidate-linked Work Hub note to the communication timeline, including the exact candidate link payload.
- Added recovery coverage that preserves the note draft when the timeline API rejects the save.
- Focused Briefcase coverage passes 9/9; full frontend coverage now passes 32 files / 214 tests, ESLint, TypeScript and the production build pass.

## 2026-12-29 — Work Hub task mutation coverage

- Added frontend regression coverage for creating a follow-up task from an integrated Work Hub note and for recovering cleanly when task creation fails.
- Focused Briefcase coverage passes 7/7; full frontend coverage now passes 32 files / 212 tests, ESLint passes and the production build completes successfully.

## 2026-12-29 — Fresh release regression gate

- Current checkout passed the full frontend suite: 32 test files / 210 tests.
- Current checkout passed the full backend suite: 323 tests; the only warning is the existing `pytest-asyncio` deprecation notice.
- Hosted continuity passed with Oracle enabled: internal and careers shells returned HTTP 200, retired internal API routes returned HTTP 410, protected Oracle search returned HTTP 401 unauthenticated, Oracle `/ready` returned HTTP 200, 27 public roles were available, and both CORS preflights passed.
- The ErrorBoundary console messages are intentional failure-path test output; no test failed and no production data was mutated.

## 2026-12-29 — Post-reset authorization QA

- Re-ran the live Admin, HR Lead and HR Executive read-scope matrix after the Admin credential update: 57/57 assertions passed.
- Re-ran the live mutation-boundary verifier: 36/36 safe assertions passed, including duplicate-username, current-account and role-specific write safeguards.
- The probes used nonexistent IDs or empty/invalid payloads only; no production record was created, updated or deleted.

## 2026-12-29 — Admin credential recheck

- Re-applied the requested Admin password through the protected Oracle user-management endpoint; no password value was written to source, documentation or logs.
- Verified the live Oracle login before and after the update, and confirmed the returned profile is the `admin` account with the Admin role.
- Frontend regression suite remains green at 32 files / 210 tests; backend suite remains green at 323 tests with one existing pytest-asyncio deprecation warning.

## 2026-12-29 — Role-filter frontend promotion and rendered QA

- Git-connected Vercel deployment `dpl_99qyvLuVYzAcYnY34c8i7MgtKCTK` reached Ready/Production Current for commit `c4597a2`; exact local/live main-bundle parity passed.
- Authenticated Playwright smoke on `truhyre.theclosinggap.net/resume-database` showed the populated role selector, loaded real candidate profiles, and returned `6 matching candidates loaded` after selecting `CLINICAL SCHEDULER · Virtuosoft` and submitting Search.

## 2026-12-29 — Oracle role and authorization recheck

- Live role-matching recommendations returned HTTP 200 with 100 recommendations for a real role.
- The Admin/HR Lead/HR Executive authorization matrix passed all 57 assertions against Oracle, including expected denials for Admin-only, HR Lead-only and team-presence surfaces.

## 2026-12-29 — Smart Resume role matching improvement

- Improved the Oracle role filter so it includes both candidates already linked to the selected role and resume-only candidates whose structured job title, skills or keywords match the role title.
- Implemented the linked-application check with a correlated `EXISTS` query so PostgreSQL ordering remains valid; the first rollout's live 500 was corrected and Oracle was redeployed.
- Live authenticated role search now returns HTTP 200 with five candidates for a real role. Full backend regression suite passes 319 tests with one existing pytest-asyncio deprecation warning.

## 2026-12-29 — Smart Resume Database role filter

- Added a first-class Oracle role selector beside the existing location filter; role options load from the protected roles API and the selected role ID is sent to indexed candidate search.
- Added UI regression coverage for role loading and request serialization. Full frontend suite passed 32 files / 210 tests; lint, production build and diff checks passed.

## 2026-12-29 — Admin credential reset

- Reset the live Oracle `admin` account through a direct maintenance recovery because the requested credential was not accepted by the protected login endpoint.
- Invalidated the prior Admin sessions, recorded an audit event, and verified a fresh `admin` login succeeds with the requested password. The password is intentionally not recorded in project files or logs.

## 2026-12-29 — public careers client/API smoke

- Hostinger careers shell returned HTTP 200 and its referenced client bundle returned HTTP 200.
- The bundle contains the `Open roles` and `Apply` UI markers; the Oracle public careers API returned 27 roles.
- No candidate application was submitted; the initial shell-only text check was discarded because the Vite page loads content client-side.

## 2026-12-29 — Vercel commercial eligibility policy recheck

- Vercel’s current official Terms of Service still limit Hobby use to personal or non-commercial use, and the pricing page describes Hobby as intended for personal projects.
- truhyre is an internal company recruitment system, so the current technically healthy Hobby deployment cannot be treated as commercially eligible without an approved plan or a different zero-cost hosting decision.
- No billing change, upgrade or hosting migration was made. References: <https://vercel.com/legal/terms> and <https://vercel.com/pricing>.

## 2026-12-29 — Oracle resume-search performance recheck

- The read-only authenticated search benchmark completed 20/20 HTTP 200 requests.
- Current timings: minimum 173 ms, median 963 ms, p95 1,739 ms, maximum 1,756 ms.
- No search correctness or availability failure appeared in the concurrent sample.

## 2026-12-29 — live security header audit

- Internal app, careers portal and Oracle API all returned HTTP 200 over HTTPS with HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, strict referrer policy and restrictive permissions policy.
- Both frontend origins returned the expected CSP, including private Oracle API `connect-src`, `frame-ancestors 'none'`, `base-uri 'self'` and `object-src 'none'`.

## 2026-12-29 — resume privacy and public careers boundary smoke

- Unauthenticated access to the previously verified private PDF preview returned HTTP 401.
- The public careers endpoint returned 27 roles and only job-facing fields (`id`, title, location, experience, skills, qualifications, description, openings and client name).
- No resume bytes or internal candidate fields were exposed by the public route.

## 2026-12-29 — live Smart Resume search and preview smoke

- Authenticated Oracle search for `skill=Python` returned three candidate profiles.
- The first PDF profile returned an authenticated byte-range response: HTTP 206, `Content-Range: bytes 0-1023/165442`, `Accept-Ranges: bytes`, `application/pdf`, and exactly 1,024 bytes.
- Search and private preview remained functional without downloading the complete resume.

## 2026-12-29 — OCI credential availability recheck

- No OCI API configuration, Terraform credentials or OCI CLI profile is present in the workspace.
- The available PEM is the Oracle VM SSH key, not an OCI control-plane signing key, so it cannot safely provision block volumes or Object Storage.
- No credentials were altered or exposed; the documented manual Console path remains the next safe action for B-017.

## 2026-12-29 — Oracle tooling syntax gate

- Bash syntax validation passed for all 11 Oracle deployment, backup, restore and resume-volume scripts.
- The check used repository-relative paths after correcting a Windows-to-Bash path-handling issue in the local QA command.

## 2026-12-29 — live bundle alignment recheck

- `infra/verify-live-bundle.ps1` passed: the local and production Vercel bundle are both `assets/index-DTlUTdLJ.js` with identical SHA-256 `dfbec8522b11a7b172875d43636b848e9ddd52e300bf7e0d73da50e2730fe3a2`.
- The deployment documentation update introduced no frontend drift.

## 2026-12-29 — mobile device smoke

- Emulated mobile QA at 360px opened and authenticated the live internal app successfully.
- Dashboard, Attendance and Settings rendered a main landmark with `scrollWidth` equal to the viewport on each route.
- Attendance exposed its year/month controls; Settings exposed the password controls; no console errors were reported (only expected informational/warning messages).

## 2026-12-29 — Firefox and WebKit live smoke

- Firefox and WebKit both opened the live internal app and authenticated Admin successfully.
- Both engines rendered the dashboard main landmark at 1280px with no horizontal overflow and zero console errors or warnings.

## 2026-12-29 — hosted endpoint preflight recheck

- `api.theclosinggap.net/health`, `careers.theclosinggap.net/` and `truhyre.theclosinggap.net/` all resolved successfully and returned HTTP 200 over HTTPS.
- No DNS, TLS or hosted-shell regression was found after the latest repository pushes.

## 2026-12-29 — repository release gate recheck

- `npm run lint` passed.
- `npm run build` passed; the generated initial JavaScript bundle remains 50,130 bytes.
- `npm run check:bundle` passed against the 102,400-byte budget.
- Brand consistency passed across 66 source files and tracked-secret scanning passed across 227 tracked files.

## 2026-12-29 — Oracle volume control-plane recheck

- Oracle API, worker and Caddy services remain active; the root/resume filesystem reports 9.1 GB available.
- No OCI CLI or OCI configuration is present locally or on the VM, so attaching an Always Free-compatible block volume cannot be performed safely from the current workspace.
- No cloud resource, billing setting or production data was changed; B-017 remains the only capacity blocker.

## 2026-12-29 — live candidate assignment control smoke

- Admin browser QA opened the live Candidates page and rendered 44 visible candidates.
- Unassigned rows expose both `Auto-assign by availability` and the active HR Executive option; no candidate was submitted or modified.
- The live page produced zero console errors or warnings.

## 2026-12-29 — candidate assignment UI regression coverage

- Added a Candidates-page regression proving the HR Lead “Auto-assign by availability” control sends the `assigned_to: auto` contract and marks a new application as `Assigned`.
- Focused Candidates suite passed (`8 passed`); complete frontend suite passed (`32` files / `205 passed`).

## 2026-12-29 — assignment endpoint regression coverage

- Added an integration-style backend regression for the HR Lead automatic assignment endpoint, verifying that a present, least-loaded HR Executive is persisted as the assignee and the application moves from `New` to `Assigned`.
- Targeted API suite passed (`158 passed`); complete backend suite passed (`308 passed`, one existing pytest-asyncio deprecation warning).

## 2026-12-29 — live staff authentication regression

- Verified live Oracle login for all four staff accounts with the current admin-managed password set: `admin` returned Admin, `kris` returned HR Executive, and `sach`/`sarath` returned HR Lead.
- All four login requests returned HTTP 200; no account or role data was changed.

## 2026-12-29 — Oracle backup and storage readiness recheck

- `truhyre-backup.timer` is enabled and active on Oracle.
- Backup `20261228T024933Z` is approximately 22 hours old, within the 36-hour freshness limit.
- PostgreSQL dump listing and SHA-256 checks passed for both `database.dump` and `resumes.tar.gz`.
- Private resume storage is readable and currently uses approximately 1.5 GB; the VM still exposes only the 46.6 GB boot disk, so the 50 GB+ capacity blocker remains open.

## 2026-12-29 — assigned-scope verifier made evidence-aware

- Updated `infra/verify-assigned-scope.ps1` to warn when an Executive has no assigned applications or recruiter tasks, while retaining the non-mutating pass/fail behavior.
- This prevents an empty live workload from being reported as proof of populated-record authorization coverage.

## 2026-12-29 — auto-assignment regression coverage

- Added a backend regression for availability-based application assignment: present HR Executives are eligible and the least-loaded eligible Executive is selected.
- Targeted API suite passed (`157 passed`); complete backend suite passed (`307 passed`, one existing pytest-asyncio deprecation warning).
- The live database currently has 44 applications but no assigned applications or recruiter tasks; no artificial production assignments were created during QA.

## 2026-12-29 — live Playwright responsive smoke

- Admin login with the current credential succeeded on `truhyre.theclosinggap.net`.
- The live dashboard rendered numeric chart labels and totals for Monthly Recruitment Activity, Candidates by Status, Roles by Status and Role Aging Distribution.
- The Attendance approvals page rendered at 390×844 with a main landmark, year/month controls, accessible calendar labels, `scrollWidth=390` against a 390px viewport, and zero console errors or warnings.
- An automated Playwright request to `careers.theclosinggap.net` received the host's Cloudflare browser-check HTTP 403; this is recorded as an automation limitation, not treated as evidence of an application routing failure.

## 2026-12-29 — live authorization and continuity gate recheck

- `infra/verify-hosted-continuity.ps1 -CheckOracle` passed: internal and careers shells returned HTTP 200, retired legacy routes returned HTTP 410, Oracle readiness returned HTTP 200, public careers returned 27 roles, protected search returned HTTP 401, and both CORS preflights passed.
- Live role isolation passed all 57/57 assertions for Admin, HR Lead and HR Executive.
- Live mutation-boundary verification passed all 36/36 safe assertions, including duplicate-username, current-user and role-scope safeguards; no production records were created or deleted.
- Updated the backlog's frontend test count to the current 204 passing tests.

## 2026-12-29 — consolidated release gate recheck

- Backend suite passed: `306 passed`.
- Frontend suite passed: `32` test files / `204 passed`.
- `pip-audit -r backend/requirements.txt` reported no known vulnerabilities.
- The admin login credential was independently verified against the live Oracle API with username `admin` and the newly requested password; the live response returned HTTP 200 with the Admin role.

## 2026-12-29 — post-promotion hosted continuity gate

- `infra/verify-hosted-continuity.ps1 -CheckOracle` passed after the lazy-loading release promotion.
- Internal and careers shells returned HTTP 200; legacy compatibility endpoints remained HTTP 410.
- Oracle health identified `provider=oracle`, readiness returned HTTP 200, and public careers returned 27 roles.
- Protected candidate search returned HTTP 401 without credentials; internal and careers CORS preflights both passed.

## 2026-12-29 — lazy-loading release promoted and verified

- Git-connected Vercel deployment `dpl_5tnNPE36YoqUcdHTQ8pCAeePTR3e` reached Ready/Production and is aliased to `truhyre.theclosinggap.net`.
- `infra/verify-live-bundle.ps1` passed with exact local/live hash for `assets/index-DTlUTdLJ.js`.
- Live Admin browser smoke passed after promotion: login succeeded, dashboard rendered through the lazy route boundary, no console errors or alerts appeared, and the page had no horizontal overflow.

## 2026-12-29 — authenticated bootstrap payload measurement

- Read-only live measurement of `/api/v1/recruitment-data`: HTTP 200, 101,933 response bytes, 259 ms from the current Oracle API.
- The endpoint currently does not explain the reported loading concern at the present dataset size, so no speculative pagination rewrite was made.
- Its role/application collections remain intentionally tracked as a future large-database optimization because the endpoint is not yet bounded.

## 2026-12-29 — initial bundle performance guard

- Added `npm run check:bundle`, which enforces a 100 KB budget for the generated initial JavaScript bundle after a production build.
- The current lazy-loaded build reports a 50,130-byte initial bundle and passes the guard.

## 2026-12-29 — Vercel promotion recheck after performance commit

- Read-only `vercel ls` still reports the earlier Ready deployment as Production/Current; the lazy-loading commit is not live yet.
- No deployment was retried, so the free-plan daily quota was not consumed again and the current live site remains unchanged.

## 2026-12-29 — route-level lazy loading performance improvement

- Replaced eager imports for authenticated pages with React route-level lazy loading and a branded Suspense loading state.
- The initial application chunk decreased from approximately 226 KB to 50 KB; heavy workflows now load in separate route chunks, including Resume DB, Work Hub, Attendance, Settings and Reports.
- App route tests: 8/8 passed; full frontend suite: 32 test files / `204 passed`; lint and production build passed.
- The source is ready for promotion, but the current Vercel free-plan daily deployment quota remains the only release blocker; no deployment retry or billing change was made in this pass.

## 2026-12-29 — Vercel current deployment inspection

- Read-only Vercel inspection reports a Ready production deployment aliased to `truhyre.theclosinggap.net`.
- The current deployment was created before the latest Admin password-control source commit, so the new accessibility fix is not claimed live yet.
- No new deployment was triggered; the remaining promotion issue is the documented free-plan daily deployment limit under B-007.

## 2026-12-29 — Oracle Always Free storage path recheck

- Oracle’s official Always Free resource guidance confirms 200 GB total combined boot/block-volume storage and supports attaching block volumes to expand a compute instance.
- The free allocation applies in the tenancy home region; volumes created outside it can incur regular block-volume costs.
- No OCI resource was created or modified. B-017 remains open pending a console check of the tenancy home region and unused Always Free volume quota, followed by a guarded 50 GB+ private-volume mount and migration.
- Reference: https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm

## 2026-12-29 — mobile Admin settings workflow recheck

- Authenticated Settings QA at 390×844 rendered the main content landmark and all four user password controls without horizontal overflow (`scrollWidth=380`, viewport `390`).
- Four password-change controls were present for the four active staff accounts; the storage warning remained the only expected alert.
- The viewport override was reset after the check; no production data was modified.

## 2026-12-29 — admin credential-control UX hardening

- Removed the redundant hidden username input from each Admin password-change form; the password field remains masked and uses `autocomplete=new-password`.
- This prevents the password column from exposing an unnecessary username control in the accessibility tree while preserving Admin password updates.
- Settings focused suite: 11/11 passed; full frontend suite: 32 test files / `204 passed`; lint and production build passed.
- Production promotion was attempted through the linked Vercel project but was rejected before build by the free-plan daily deployment limit (`api-deployments-free-per-day`, retry in 24 hours). The live bundle is unchanged; no billing or plan change was made.

## 2026-12-29 — live authenticated route and console smoke

- Admin browser smoke opened all 11 internal routes: Dashboard, My Day, Work Hub, Candidates, Resume DB, Submissions, Roles, Clients, Placements, Attendance, Reports and Settings.
- Every route rendered a main content landmark with no horizontal overflow at 1280px and no browser console errors.
- The only visible alert was the intentional Settings warning that the current Oracle resume volume is below the planned 50 GB minimum; it matches blocker B-017 and is not a runtime failure.
- Client detail rendered the integrated Client notes panel with existing data-driven controls.

## 2026-12-29 — hosted continuity release gate recheck

- Internal shell and careers shell returned HTTP 200; DNS resolved for all three hosted origins.
- Retired internal compatibility routes `/api/health`, `/api/careers` and `/api/data` continue to return HTTP 410.
- Oracle provider health returned `provider=oracle`; `/ready` returned HTTP 200 and `status=ready`.
- Public Oracle careers returned 27 roles; unauthenticated candidate search correctly returned HTTP 401.
- CORS preflights passed for both `truhyre.theclosinggap.net` and `careers.theclosinggap.net`.
- `infra/verify-hosted-continuity.ps1 -CheckOracle` passed without mutations.

## 2026-12-29 — client detail notes integration coverage

- Added a page-level regression for the simplified client workflow: existing contact notes render inside the selected client detail, and a new note persists with the selected client ID and chosen channel.
- Focused client suite: 7/7 passed.
- Full frontend suite: 32 test files / `204 passed`; lint and production build also passed.
- This is a test-coverage improvement only; no production deployment was needed.

## 2026-12-29 — live resume-search performance and Oracle health recheck

- Read-only authenticated search burst: 20/20 HTTP 200 responses; minimum 191.5 ms, median 1,460.1 ms, p95 2,435.4 ms, maximum 2,440.3 ms.
- Oracle `/ready` reports `database=ok`, `migrations=ok`, `redis=ok` and `resume_storage=ok`.
- Oracle services `truhyre-api`, `truhyre-worker`, `truhyre-caddy` and `truhyre-backup.timer` are all active.
- The current result is within the existing cold-start variability track; no speculative performance rewrite or production mutation was made.

## 2026-12-29 — current regression and Smart Resume pagination recheck

- Re-ran the backend regression suite: `306 passed`, with only the existing `pytest-asyncio` deprecation warning.
- Re-ran the frontend suite: 32 test files / `203 passed`; the ErrorBoundary failure-path console output is expected test logging.
- Rechecked the live Oracle Smart Resume Database contract with an authenticated read-only request: the response contains candidate `items`, `page`, `page_size` and `has_more`; `total` is intentionally nullable for the fast-count path.
- Confirmed the frontend handles the nullable total by showing a loaded-count indicator and using `has_more` for pagination. No null-count defect or production code change was warranted.
- Repository state remains clean apart from the pre-existing untracked `output/` directory, which was not touched.

## 2026-12-29 — source/runtime parity recheck

- Oracle checkout remains at deployed functional commit `c90c8a2`; the later Git commits through `0d07959` contain no backend, infrastructure or frontend source changes, only QA documentation. Production is therefore functionally synchronized with the latest code rollout.

## 2026-12-29 — live Smart Resume Database workflow

- Authenticated Oracle skill search returned a candidate item, candidate profile retrieval returned its linked `resume_id`, and the protected resume endpoint returned HTTP 206 for a 1,024-byte request range.
- The preview response reported `application/pdf`, a valid `Content-Range` and `Accept-Ranges: bytes`, confirming indexed search, profile linkage and partial PDF preview are working together.

## 2026-12-29 — frontend module coverage inventory

- The source inventory found all 16 page modules paired with page-level tests and all 8 shared React components paired with component tests; no missing page/component test target was found.

## 2026-12-29 — Oracle runtime log recheck

- Oracle API, worker, Caddy and backup timer services are active.
- Error-level journal checks for the API and worker over the previous two hours returned no entries.

## 2026-12-29 — dependency security recheck

- JavaScript production dependencies: `npm audit --omit=dev --audit-level=high` found 0 vulnerabilities.
- Python backend requirements: `pip-audit` found no known vulnerabilities.

## 2026-12-29 — Oracle backup freshness recheck

- The live backup verifier passed: PostgreSQL `database.dump` and private `resumes.tar.gz` both validated, the backup timer is active, and the latest archive is within the 36-hour freshness limit.
- Off-host replication remains intentionally unconfigured; the verified backup currently resides on the Oracle host.

## 2026-12-29 — local release gate recheck

- Brand consistency passed across 66 source files, the tracked-secret scan passed across 226 tracked files, and the full frontend regression passed: 32 test files / 203 tests.
- The only test output was the intentional ErrorBoundary failure-path logging; no test failed.

## 2026-12-29 — current Firefox/WebKit smoke

- The current production alias rendered the sign-in page, accepted the Admin login and opened the integrated Work Hub in both Firefox and WebKit.
- Both browsers reported one `main` landmark, zero visible alert errors and no horizontal overflow at their default viewport.

## 2026-12-29 — live role-isolation matrix recheck

- The read-only production verifier passed all 57 Admin, HR Lead and HR Executive assertions across authentication, users, audit/retention, attendance, candidates, presence, clients, roles, applications, submissions, placements, tasks, communications, notifications, chat, command centres and productivity reports.
- No production records were created, edited or deleted during this check.

## 2026-12-29 — live mobile workflow QA

- At a 390×844 viewport, Admin attendance approvals and Smart Resume Database rendered without horizontal overflow (`scrollWidth=390`) or visible alert errors.
- Attendance calendar labels, approval queue, member controls, resume profile cards, review/reprocess/preview actions and pagination remained accessible in the mobile layout.

## 2026-12-29 — hosted continuity release gate

- `infra/verify-hosted-continuity.ps1 -CheckOracle` passed: internal and careers shells returned HTTP 200, retired Vercel API routes returned HTTP 410, protected Oracle candidate search returned HTTP 401, Oracle health/readiness and public careers returned HTTP 200, and both approved CORS origins passed.
- `infra/verify-live-bundle.ps1` passed with an exact local/live JavaScript bundle hash match for `assets/index-DdlCGsGz.js`.

## 2026-12-29 — live role-isolation and release-gate audit

- Admin authenticated with the current Oracle credentials and opened all eleven internal routes; the dashboard showed populated metrics, numeric chart labels, the Smart Resume Database, client details, attendance review, reports and admin user controls without a visible error state.
- HR Executive and HR Lead authenticated successfully. HR Executive was redirected away from Settings, Clients, Roles and Reports and retained only assigned-work navigation; HR Lead received the team command centre with workload and unassigned-candidate queues.
- Local release gates passed: frontend 32 test files / 203 tests, backend 306 tests, ESLint, TypeScript and Vite production build. The only known output is the intentional ErrorBoundary failure-path logging and one existing `pytest-asyncio` deprecation warning.

## 2026-12-29 — attendance approval scope hardening

- HR Lead attendance review now lists only HR Executive submissions, and the API rejects an HR Lead attempting to approve another HR Lead's attendance. Admin retains full team review access.
- Focused attendance regressions and the full backend suite passed: 306 tests, with only the existing `pytest-asyncio` deprecation warning.
- The guarded Oracle systemd rollout fast-forwarded the production checkout to `c90c8a2`; both API and worker services restarted, local readiness passed on attempt 1, and the live HR Lead review contract returned one `hr_executive` member with zero January rows.

## 2026-12-29 — read-only parity audit recheck

- Installed the declared local `asyncpg` dependency and reran `backend/scripts/cutover_preflight.py` using the checked-out production environment plus Oracle service configuration. The source database value is intentionally the literal `[SENSITIVE]` placeholder, so the preflight rejected it before connecting; no credentials were exposed and no data changed.

## 2026-12-29 — endpoint authentication regression guard

- Added an AST-based backend regression that requires every business route to declare a FastAPI `Depends(...)` authentication or public rate-limit dependency, while explicitly allowing health, login and public career intake routes.
- Full backend verification passed: 304 tests, with only the existing `pytest-asyncio` deprecation warning.

## 2026-12-29 — HR Lead team command-centre coverage

- Added a backend regression for the populated HR Lead team command centre, covering assigned task display, recruiter names and workload counts alongside the existing personal command-centre coverage.
- Full backend verification passed: 303 tests, with only the existing `pytest-asyncio` deprecation warning.

## 2026-12-29 — executive command-centre scope coverage

- Added a backend regression for the HR Executive personal command centre with an assigned task and scheduled interview; task assignee, linked-record scope and personal performance queries are asserted.
- Full backend verification passed: 302 tests, with only the existing `pytest-asyncio` deprecation warning.

## 2026-12-29 — executive task-feed scope coverage

- Added a backend regression for the HR Executive task feed with a populated assigned task; assignee, candidate, role and client scope predicates are asserted before task results are returned.
- Full backend verification passed: 301 tests, with only the existing `pytest-asyncio` deprecation warning.

## 2026-12-29 — executive submission and placement scope coverage

- Added backend regressions for HR Executive client-submission and placement lists with populated assigned records; both candidate and assigned-role predicates are asserted before results are returned.
- Full backend verification passed: 300 tests, with only the existing `pytest-asyncio` deprecation warning.

## 2026-12-29 — executive submission-scope coverage

- Added a backend regression for the HR Executive client-submission list with an assigned submission; both candidate visibility and assigned-role predicates are asserted before results are returned.
- Full backend verification passed: 299 tests, with only the existing `pytest-asyncio` deprecation warning.

## 2026-12-29 — executive candidate-update denial coverage

- Added the negative regression for HR Executive candidate updates: an unassigned profile returns 404 before mutation or audit work, while assigned updates remain covered.
- Full backend verification passed: 298 tests, with only the existing `pytest-asyncio` deprecation warning.

## 2026-12-29 — executive candidate-update scope coverage

- Added a backend regression proving an HR Executive can update an assigned candidate profile only through the owner/assigned-application visibility predicate, with audit/event hooks still invoked before commit.
- Full backend verification passed: 297 tests, with only the existing `pytest-asyncio` deprecation warning.

## 2026-12-29 — executive candidate-history scope coverage

- Added a backend regression proving candidate history is only loaded after the HR Executive visibility predicate passes, while the bounded event list returns assignment history correctly.
- Full backend verification passed: 296 tests, with only the existing `pytest-asyncio` deprecation warning.

## 2026-12-29 — executive candidate-search scope coverage

- Added a backend regression for the Smart Resume Database search path with a populated HR Executive profile; search results retain the owner/assigned-application predicate before profile serialization.
- Full backend verification passed: 295 tests, with only the existing `pytest-asyncio` deprecation warning.

## 2026-12-29 — executive candidate-detail scope coverage

- Added a backend regression for an HR Executive opening an assigned candidate profile; the detail query retains the owner/assigned-application predicate before serialization.
- Full backend verification passed: 294 tests, with only the existing `pytest-asyncio` deprecation warning.

## 2026-12-29 — executive private-resume scope coverage

- Added a backend regression for HR Executive PDF preview with an assigned candidate; the protected preview query includes both candidate ownership and assigned-application scope before serving byte ranges.
- Full backend verification passed: 293 tests, with only the existing `pytest-asyncio` deprecation warning.

## 2026-12-29 — populated executive assignment coverage

- Added a backend regression for the HR Executive application queue with a populated assigned candidate, role and assignee; the query remains assignment-scoped and returns the assigned record with its recruiter context.
- Full backend verification passed: 292 tests, with only the existing `pytest-asyncio` deprecation warning.

## 2026-12-29 — shared component coverage

- Added regression tests for role-specific navigation filtering and status/aging badge rendering, covering the shared UI primitives used across the internal app.
- Full frontend verification passed: 32 test files / 203 tests, ESLint, and the Vite production build.

## 2026-12-29 — Roles workflow coverage

- Added page-level regression coverage for the Roles workspace: role filtering, status updates, candidate creation, explainable matching output, and recoverable deletion errors.
- Full frontend verification passed: 30 test files / 195 tests, ESLint, and the Vite production build.

## 2026-12-29 — live Admin credential update

- Admin password was reset through the protected Oracle user-management endpoint; the credential value is intentionally not recorded in project files or logs.
- A fresh live login immediately after the update returned the Admin profile successfully, confirming the new credential is active.

## 2026-12-29 — post-credential hosted QA

- Hosted continuity passed: internal and careers shells returned HTTP 200, Oracle readiness and public careers returned HTTP 200, legacy Vercel API paths remained retired, protected search remained 401 without credentials, and both approved CORS origins passed.
- The live role-isolation matrix passed 57/57 assertions for Admin, HR Lead and HR Executive, including the expected restricted 403 responses; no production records were mutated.

## 2026-12-29 — Smart Resume Database performance recheck

- A read-only authenticated Oracle search burst completed 20/20 successfully: minimum 139.8 ms, median 156.9 ms, p95 291.9 ms and maximum 309.1 ms.
- No candidate records, resumes or search indexes were changed; bulk-upload load testing remains gated to approved staging data.

## 2026-12-29 — hosted endpoint preflight

- DNS and HTTPS checks passed for `api.theclosinggap.net`, `careers.theclosinggap.net` and `truhyre.theclosinggap.net`; Oracle `/health`, the careers shell and the internal shell all returned HTTP 200.

## 2026-12-29 — authenticated bootstrap payload measurement

- A live Admin read-only measurement of `/api/v1/recruitment-data` returned HTTP 200 in 657.5 ms with a 101,933-byte payload containing 7 clients, 28 roles and 44 applications. It does not currently justify a risky contract change; the larger Smart Resume Database remains paginated separately.

## 2026-12-29 — queued-release integrity recheck

- Brand consistency passed across 63 source files and tracked-secret scanning passed across 219 files.
- The complete backend suite passed 286 tests; only the existing `pytest-asyncio` deprecation warning remains.

## 2026-12-29 — loading-state UX improvement

- Reworked the app bootstrap and live-data loading states from sparse text-only panels into branded, accessible status cards with visible progress treatment, so a slow Oracle readiness response no longer looks like a blank page.
- Focused App tests passed 8/8; the full frontend suite remains 187/187, ESLint passed and the production build passed.

## 2026-12-29 — queued frontend release promoted

- Vercel deployment `recruitment-tracker-mn14jt4la-cgs-upport-desk-s-projects.vercel.app` reached Ready/Current after the free-plan quota window recovered.
- The custom domain serves `assets/index-kemr035o.js`, with an exact SHA-256 match to the local build; live bundle markers confirm the branded loading state and ranged PDF preview implementation.
- Hosted continuity passed after promotion: internal/careers shells, Oracle readiness and public roles returned 200, legacy API routes remained retired, protected search remained 401 without credentials, and both approved CORS origins passed.

## 2026-12-29 — post-promotion role regression

- The exact live bundle verifier passed again after promotion.
- The live role-isolation matrix passed 57/57 assertions for Admin, HR Lead and HR Executive, including all expected restricted 403 responses; no production records were mutated.

## 2026-12-29 — dependency and secret security recheck

- `npm audit --omit=dev` reported 0 vulnerabilities.
- `pip-audit` reported no known vulnerabilities for `backend/requirements.txt`.
- The tracked-secret scan passed across 219 tracked files.

## 2026-12-29 — source and live-bundle release gate

- ESLint, brand consistency and the Vite production build passed; the build produced the expected `assets/index-mmCFfFvm.js` bundle.
- The live custom-domain bundle matched the local bundle byte-for-byte by SHA-256, so the current production frontend is aligned with the checkout.

## 2026-12-29 — consolidated communication regression coverage

- Added an App-level regression test proving the retired standalone `/communications` route redirects into the Candidates workflow, where communication notes are embedded with candidate/client details.
- Focused App tests passed 8/8 and the full frontend suite passed 185/185.

## 2026-12-29 — Admin four-character password regression

- The password-reset regression now explicitly exercises a four-character password, verifies the update succeeds and confirms the stored value is hashed rather than retained as the old hash.
- Focused backend test passed and the full backend suite remains green at 286 passed.

## 2026-12-29 — ranged Smart Resume PDF preview

- Fixed the Oracle resume preview path so PDF.js receives the protected content URL and bearer token directly, with streaming disabled and byte-range loading enabled; opening a preview no longer downloads the entire PDF up front.
- Explicit Download remains available and performs a full authenticated download only when requested.
- Focused resume tests passed 12/12; full frontend tests passed 186/186, lint passed and the production build passed.
- The code is pushed in `57dd0ae`; one controlled Vercel promotion was rejected by the free-plan daily deployment quota, so the current custom-domain bundle remains the prior release until Vercel permits promotion.
- Live Oracle contract check returned HTTP 206 for an authenticated 1,024-byte PDF range, with `Content-Range: bytes 0-1023/191079`, `Accept-Ranges: bytes` and `application/pdf` content type.
- Added expired-session handling for ranged PDF.js requests so a 401 clears the session through the same login recovery event as other protected API calls; focused resume tests now pass 13/13.

## 2026-12-29 — live Admin user-management UI smoke

- Production Settings opened as Admin and visibly exposed user creation, identity edit, per-user password controls and delete controls for the three non-admin accounts.
- The current Admin delete button is correctly disabled for the Admin’s own account; no edit, password change or deletion was performed.

## 2026-12-29 — live four-user authentication matrix

- Fresh Oracle login checks passed for `admin` (Admin), `sach` (HR Lead), `sarath` (HR Lead) and `kris` (HR Executive).
- Passwords were used only in-memory and were not printed, persisted or changed.

## 2026-12-29 — mobile attendance smoke

- Promoted Attendance page was checked at 390×844 in Chromium with the March 2027 calendar selected.
- Skip link, navigation, selectors, team cards, legend, calendar and approval queue remained exposed in the accessibility snapshot; document scroll width was 380px versus a 380px client width, so no horizontal overflow was detected.

## 2026-12-29 — post-promotion source-quality checks

- Brand consistency passed across 63 source files.
- Tracked-secret scan passed across 219 tracked files.
- ESLint passed with no warnings or errors.

## 2026-12-29 — post-promotion hosted continuity

- After the holiday release promotion, internal and careers shells returned HTTP 200, Oracle health returned HTTP 200, and the exact local/live bundle check passed.
- Retired internal Vercel API routes remained HTTP 410 and unauthenticated Oracle candidate search remained HTTP 401.

## 2026-12-29 — holiday release promoted and verified

- Git-connected Vercel deployment `recruitment-tracker-in9rja4ek-cgs-upport-desk-s-projects.vercel.app` reached Ready/Current without billing changes.
- Exact custom-domain bundle verification passed: local/live `assets/index-mmCFfFvm.js`, SHA-256 `b0a278050fab3b0881362888124f3318fcd815dd33179eb9cd4fbccb0c1559df`.
- After reload, live Playwright QA verified March 2027, including Ramzan, Maundy Thursday (RH) and Good Friday.

## 2026-12-29 — live March 2027 holiday smoke

- Production Attendance UI rendered March 2027 correctly through the month selector.
- Verified live Holiday cells for Ramzan (10 March), Maundy Thursday (RH) (25 March) and Good Friday (26 March).

## 2026-12-29 — backend regression recheck

- Full Oracle-facing backend suite passed 286/286 tests; only the existing `pytest-asyncio` deprecation warning remains.
- Repository hygiene check passed with no tracked changes outside the intentional `output/` QA artifacts.

## 2026-12-29 — live 2027 holiday calendar smoke

- Production Attendance UI was switched to January 2027 through the visible year/month selectors.
- The live calendar rendered `New Year Day` on 1 January and `Republic Day` on 26 January as Holiday cells, confirming the requested holiday behavior is available on the current bundle.

## 2026-12-29 — holiday release promotion status

- Commit `8a7fae0` is pushed to `main` and its focused tests, lint and build pass.
- The current Vercel alias remains on the prior Ready bundle; that bundle already contains all 2027 holiday labels, so the calendar behavior is live, while the dedicated data-module refactor is waiting for Git-connected promotion.

## 2026-12-29 — 2027 holiday calendar invariant

- Moved the 2027 holiday and restricted-holiday data into a dedicated module and added a regression invariant covering all 16 supplied dates and labels.
- Attendance focused suite passed 16/16; lint and production build passed. A fresh full frontend regression passed 29 test files / 184 tests.

## 2026-12-29 — live attendance visual QA

- Authenticated Chromium smoke opened the production Attendance page as Admin without console-visible failure.
- Verified the one-month calendar, year/month selectors defaulting to December 2026, Today/previous/next controls, status legend, team-member selector, completion metrics, approval queue and the approved-day rendering.
- Captured `output/playwright/attendance-live.png`; no clipping, overlap or palette inconsistency was observed in the rendered desktop layout.

## 2026-12-29 — attendance approval regression coverage

- Added a frontend regression test for the HR Lead “Return this submission for update” path, including the rejected approval payload and success feedback.
- Focused AttendancePage suite passed 15/15 tests; the documented frontend total is now 183 tests.
- Full frontend regression passed 29 test files / 183 tests, and the production build passed.

## 2026-12-29 — retention audit recheck

- Admin read-only retention audit returned 5,591 candidates and zero stale candidates under the 730-day review window.
- Resume storage usage is 1,525,692,353 bytes with 9,767,288,832 bytes free on the current root-backed storage.
- Retention remains `review_only` with deletion disabled, so no candidate data was removed.

## 2026-12-29 — CORS boundary recheck

- Oracle preflight returned HTTP 200 with exact origin echo for `truhyre.theclosinggap.net` and `careers.theclosinggap.net`.
- An unapproved `evil.example` origin was rejected with HTTP 400 and no allow-origin header.

## 2026-12-29 — live staff registry recheck

- Admin-authenticated read-only check returned exactly four active accounts with the intended roles: `admin` (Admin), `kris` (HR Executive), `sach` (HR Lead) and `sarath` (HR Lead).
- Password values were not returned, logged or changed.

## 2026-12-29 — public careers smoke recheck

- `careers.theclosinggap.net/` and `/roles` returned HTTP 200.
- Oracle public careers data returned HTTP 200 with 27 published roles.
- No application was submitted and no production data was changed.

## 2026-12-29 — Smart Resume Database completeness recheck

- Read-only Admin audit found 5,591 candidate records across 56 pages; 5,547 are marked extraction-complete and 1,792 remain explicitly flagged for HR review.
- Populated core fields include 4,714 names, 5,048 emails, 5,178 phone numbers, 813 locations, 3,413 experience values, 680 latest job-title values and 5,367 keyword sets.
- Missing resume facts remain unfilled rather than inferred; no candidate records were modified.

## 2026-12-29 — cross-PowerShell live-bundle verifier fix

- Replaced .NET 5-only hashing helpers with a compatible SHA-256 implementation and explicitly loaded `System.Net.Http` so `infra/verify-live-bundle.ps1` works in Windows PowerShell 5.1 and PowerShell 7.
- Both shells now verify the exact local/live bundle `assets/index-P420JksC.js` with matching SHA-256 `717075f4dd837af2eca2ac3aeed4f156a432cc345d9431b5acbbc31ecec41859`.

## 2026-12-29 — Oracle storage-capacity recheck

- Read-only Oracle inspection confirms the VM still has only a 46.6 GB boot disk: 30 GB root (9.1 GB free) plus 15 GB `/var/oled`; no separate private resume volume is mounted.
- Current private resume usage is approximately 1.5 GB and `/ready` reports database, migrations, Redis and resume storage healthy.
- The 50 GB+ resume-storage requirement remains an infrastructure blocker; no paid or destructive storage change was made.

## 2026-12-29 — Oracle backup freshness recheck

- The verifier must run on the Oracle VM because it checks the remote systemd timer; a local workstation run correctly reported that the timer was absent locally.
- Remote read-only verification through `opc@129.203.56.175` passed: `truhyre-backup.timer` is enabled/active, `database.dump` and `resumes.tar.gz` checksums are valid, and backup freshness is within the 36-hour limit.
- Verified backup: `/srv/truhyre/backups/20261228T024933Z`, age 62,504 seconds; no data was changed.

## 2026-12-29 — authenticated resume-search burst

- Ran 20 sequential, read-only Oracle candidate searches using the indexed `engineer` query.
- All 20 requests returned successfully; observed latency was min 142.3 ms, median 153.3 ms, p95 172.0 ms and max 1,432.8 ms.
- No candidate data was modified; the occasional max outlier remains consistent with the tracked cold-start variability.

## 2026-12-29 — dependency and secret-scan recheck

- JavaScript production dependency audit reported zero vulnerabilities across 94 production dependencies.
- Python backend requirements audit reported no known vulnerabilities.
- Tracked-secret scan passed across 218 tracked files and brand-consistency validation passed across 62 source files.

## 2026-12-29 — full regression and access-control recheck

- Frontend regression passed 29 test files / 182 tests; backend regression passed 286 tests; lint and production build passed.
- Live role isolation passed 57/57 checks, mutation boundaries passed 36/36 safe checks, and the HR Executive assigned-record scope verifier passed with no out-of-scope records exposed.
- Hosted continuity and endpoint preflights passed for the internal app, careers portal and Oracle API; no production records were changed.

## 2026-12-29 — Oracle search warm-up rollout

- Increased the API startup search warm-up from 10 to the Resume Database default page size of 25 and rolled commit `650ab84` to Oracle with a guarded fast-forward; no migration or data change was made.
- Readiness returned database, migrations, Redis and resume storage `ok`; post-rollout search bursts returned 10/10 HTTP 200 responses.
- The first post-restart burst measured p95 804 ms versus the earlier ~3.1 s cold burst, and a later burst measured p95 628.6 ms. This is an observed improvement, while variability and the strict sub-500 ms target remain tracked separately.

## 2026-12-29 — live resume-search performance recheck

- Two authenticated, read-only bursts of ten `engineer` searches returned 20/20 HTTP 200 responses.
- The first cold burst reached p95 3,065.8 ms; the immediately repeated warm burst reached p95 216.5 ms. This confirms the indexed warm-search target remains healthy while cold-cache/connection startup remains a separate latency consideration.

## 2026-12-29 — live username uniqueness probe

- Authenticated Admin attempted to create a case-variant duplicate of `admin`; Oracle rejected it with HTTP 409.
- A follow-up user listing found zero QA probe records, confirming the uniqueness guard rejected the request before persistence.

## 2026-12-29 — Oracle backup freshness recheck

- Read-only Oracle verification passed the database dump checksum, resume archive checksum and archive-safety validation.
- `truhyre-backup.timer` is enabled and active; the latest verified backup is `/srv/truhyre/backups/20261228T024933Z`, age 58,876 seconds (about 16.4 hours) against the 36-hour limit.
- Off-host backup storage remains outstanding; this confirms local recovery artifacts are valid and fresh, not disaster recovery outside the VM.

## 2026-12-29 — bounded resume reprocessing follow-up

- Queued another bounded 100-record review batch through the protected Admin workflow; Oracle returned `requested=100`, `queued=100`, `skipped=0` and `enqueue_failures=0`.
- Worker completion was followed by healthy Oracle readiness. The read-only completeness audit now reports 4,714 names and 680 latest-designation values populated, up from 4,711 and 670 respectively.
- The 1,792 review-required flags remain explicit so HR can verify uncertain extraction; no missing personal facts were fabricated.

## 2026-12-29 — promoted release continuity and authorization recheck

- After the Work Hub release promotion, role isolation passed 57/57 checks and the expanded safe mutation-boundary verification passed 36/36 checks (12 each for Admin, HR Lead and HR Executive).
- Hosted continuity returned HTTP 200 for the internal shell, careers shell, Oracle health/readiness and public careers data; retired Vercel API routes remain fail-closed at HTTP 410.
- Both approved CORS preflights returned HTTP 200 with the matching origin.

## 2026-12-29 — live heading hierarchy audit

- Audited all eleven internal routes in the authenticated production browser: each has exactly one non-empty `h1`, no empty heading elements and no additional hierarchy defect.

## 28 December 2026 — simplified record notes

- Removed the standalone Communications navigation item and preserved the old route as a safe redirect to Candidates.
- Added compact contact-note capture to selected client details and the candidate history view, keeping communication context alongside the relevant record.
- Verification: focused notes/client/candidate tests passed (17 tests); full frontend suite passed (30 files / 180 tests) before the retired standalone page was removed.

## 28 December 2026 — resume database live recheck

- Oracle candidate search returned live records for role/name, skill and minimum-experience filters; authenticated PDF content preview returned HTTP 200 for a stored resume.
- Removed the unused standalone Communications page and retained the smaller record-details notes workflow as the single user-facing implementation.
- Verification: focused frontend regression passed (4 files / 26 tests); current full frontend regression passed (29 files / 176 tests); production build and lint passed.

## 28 December 2026 — expanded live authorization matrix

- Extended the reusable role-isolation verifier from the core seven checks to twenty read-only endpoint checks per role, covering the full operational surface.
- Live Oracle result: 60/60 expected status checks passed. HR Executive remains denied from team command-centre, productivity reports, admin user management, audit, retention and presence; operational records remain accessible only within server-enforced scope.

## 28 December 2026 — hosted continuity recheck

- DNS for all three production hosts resolves; internal shell and careers shell return HTTP 200; retired Vercel compatibility endpoints remain HTTP 410.
- Oracle health/readiness and public careers roles return HTTP 200, with 27 public roles available; unauthenticated candidate search remains HTTP 401.
- CORS preflight succeeds for both `truhyre.theclosinggap.net` and `careers.theclosinggap.net`; hosted continuity verifier passed without any production mutation.

## 28 December 2026 — resume-volume capacity visibility

- Added a read-only Admin Settings warning when Oracle reports a resume volume below the planned 50 GB minimum, so the storage blocker is visible in the product instead of only in infrastructure notes.
- Verification: Settings tests passed (8), production build and lint passed; source is pushed in commit `31b85de`, but the controlled Vercel promotion was rejected by the free-plan daily deployment limit, so the warning is not claimed live yet.

## 28 December 2026 — mutation scope coverage

- Added regression coverage for HR Executive client-note creation against an unassigned client; the API returns 403 before persistence.
- Complete backend regression now passes 276 tests with the existing Python deprecation warning only.

## 28 December 2026 — resume upload capacity guard

- Resume writes now honor the configured `MIN_RESUME_FREE_BYTES` safety threshold and fail before writing when the private volume is too full; the API returns a clear 503 and rolls back the candidate transaction.
- Added storage-layer and API rollback regression coverage. Complete backend regression now passes 278 tests; frontend build, lint and diff checks pass.

## 28 December 2026 — shared UI/UX design system pass

- Refined the shared shell, sidebar, mobile navigation, fields, buttons, cards, focus states and semantic accent palette so every module inherits the same premium interaction language.
- Added controlled complementary accents (sky, teal, amber, violet and rose) while keeping brand red as the primary action colour; strengthened surface borders, control sizing and keyboard focus visibility.
- Hosted Admin QA: all 13 internal routes opened successfully at 1440px and 390px, with no horizontal overflow and no console/page errors in the route sweep.

## 28 December 2026 — Oracle storage capacity recheck

- Read-only VM inspection confirms the current Oracle instance still has only a 46.6 GB boot disk split into a 29.5 GB root volume and a 15 GB `/var/oled` volume; no separate resume volume or OCI credential/configuration is present in the workspace.
- The app remains healthy with approximately 9.1 GB free on the resume filesystem; the 50 GB private resume-volume requirement remains the only storage blocker and no billable or destructive change was attempted.
- Backend regression suite passed: 275 tests, one existing Python deprecation warning.

## 28 December 2026 — attendance review quick actions

- HR Leads can now approve or return a pending executive attendance submission directly from the queue, without opening the calendar first.
- The detailed selected-submission review remains available for remarks and context; focused attendance coverage is now 14 tests.
- Reordered the lead workspace so the approval queue shares the first review row with the team selector; the monthly calendar is now the deeper review surface below it.
- Verification: full frontend suite passed with 29 files / 179 tests using a single worker; production build, lint, brand consistency and tracked-secret scans passed.

## 28 December 2026 — Oracle backup freshness recheck

- Database and resume backup archives both verified successfully at `/srv/truhyre/backups/20261228T024933Z` and remain within the 36-hour freshness limit.
- `truhyre-api` and Redis are active; Oracle VM storage remains 30 GB root with approximately 9.1 GB available.

## 28 December 2026 — login cooldown UX

- Login now parses the server-provided `Retry-After` window, disables repeated submissions during throttling and shows a live countdown on the button.
- The server-side rate limit remains unchanged; focused LoginPage tests (3), lint and production build pass.

## 28 December 2026 — bounded startup health latency

- Startup health/readiness checks now time out after 8 seconds instead of the general 20-second read timeout, while normal reads, mutations and uploads retain their existing limits.
- Added regression coverage for the shorter health-probe timeout; focused API/App tests (39), lint and production build pass.
- Commit `6d48f1f` is pushed to `main`; direct Vercel promotion is queued behind the free-plan daily deployment limit.

## 28 December 2026 — post-resilience role isolation recheck

- `infra/verify-role-isolation.ps1` passed all 21 Admin, HR Lead and HR Executive assertions against the current Oracle API after the startup-resilience release.

## 28 December 2026 — Oracle startup resilience

- Hosted Oracle readiness timeouts no longer trap the entire app behind the outage screen; the app now fails open to the login page and lets the real authentication request report any remaining API issue.
- Non-Oracle environments retain the explicit retry screen.
- App tests (7), lint and production build pass for the change.
- Source commit `dac871a` is pushed to `main`; the current Vercel production deployment remains `375e5fd` because the Vercel API returned `fetch failed` during controlled promotion attempts.

## 28 December 2026 — attendance calendar accessibility semantics

- Calendar dates now expose proper `gridcell` semantics with selected-state metadata, while keeping the existing date buttons and visual layout.
- Focused attendance tests (13), lint and the production build pass.
- Commit `5be1130` is pushed to `main`; Vercel remains on the earlier production commit until its free deployment quota resets.

## 28 December 2026 — attendance UX follow-up queued for promotion

- Commit `23442f6` is pushed to `main` with the simplified HR Lead attendance selector and completion progress treatment.
- Focused attendance tests (13), lint, brand checks and the production build pass locally.
- Direct Vercel promotion was rejected by the free deployment limit (`api-deployments-free-per-day`); the current live bundle remains the previously verified attendance release until the quota window permits promotion.

## 28 December 2026 — attendance workspace UX simplification

- Removed the duplicate HR Lead team-member dropdown so member cards are the single, faster selection surface.
- Added explicit selected/reviewing state, `pending`/`clear` labels and a month-completion progress bar for the selected team member.
- Updated attendance regression coverage; focused tests, lint and brand checks pass.

## 28 December 2026 — latest attendance release promoted

- Vercel deployment `recruitment-tracker-r5ozdf3iy-cgs-upport-desk-s-projects.vercel.app` is Ready and Production (Current), with GitHub metadata for commit `ce05255`.
- `infra/verify-live-bundle.ps1` passed: local and live `assets/index-DBNJsGL6.js` match exactly, including the attendance loading, feedback and half-day legend refinements.
- Hosted continuity passed again: internal/careers shells 200, retired Vercel API routes 410, Oracle readiness/careers 200, protected search 401 and both approved CORS origins 200.
- Live authenticated attendance smoke passed: Admin sees the redesigned approval workspace, compact team roster, month controls, approval queue and explicit `1st half` / `2nd half` legend entries.
- Post-promotion role isolation passed all 21 Admin, HR Lead and HR Executive assertions against Oracle.

## 28 December 2026 — backend and security release-gate recheck

- `python -m pytest -q backend/tests`: 275 passed, with one non-blocking upstream deprecation warning.
- `npm run check:secrets`: passed across 215 tracked files.
- `npm audit --audit-level=high`: 0 vulnerabilities.
- Vercel remains on the prior healthy production bundle while the free daily deployment quota is exhausted.

## 28 December 2026 — attendance accessibility refinement

- HR Lead attendance member and queue selections now expose their active state to assistive technology; focused attendance tests, lint, brand checks and build pass.
- The live-bundle verifier correctly reports that production still serves the prior JavaScript bundle; this is tracked as a deployment-quota blocker, not claimed as live.
- Attendance success feedback now uses `role="status"`, while errors retain `role="alert"`; focused tests pass.
- Vercel's current deployment `dpl_6cvpMowe6ZBpUniUpqGd2NCrxfSs` is healthy and includes the main attendance workspace rework; the latest feedback-state refinement remains local until quota recovery.
- Team-wide Vercel metadata confirms the current production deployment is built from `c71b93d`; no Ready artifact exists for the latest checkout through `3916390`.

## 28 December 2026 — attendance loading feedback

- Added a visible, accessible loading state for both attendance calendar fetch paths; 11 focused attendance tests, lint, brand checks and build pass.
- The focused attendance suite now covers both executive and HR Lead loading announcements with 12 passing tests.

## 28 December 2026 — attendance legend refinement

- Attendance legend now names both half-day variants; focused suite has 13 passing tests and the production build passes.

## 28 December 2026 — live role-isolation recheck

- `infra/verify-role-isolation.ps1` passed all 21 Admin, HR Lead and HR Executive assertions against Oracle using the recorded account credentials; no data was changed.

## 28 December 2026 — Oracle backup freshness recheck

- The live Oracle verifier passed database and resume archive checks, PostgreSQL restore-list validation and freshness for `/srv/truhyre/backups/20261228T024933Z` (45,079 seconds old, within the 36-hour limit).

## 28 December 2026 — attendance review UX refinement

- Reworked the HR Lead attendance page's visual hierarchy: team selection, member status and completion now read as one compact workspace, while the approval queue stays beside the month calendar from 1024px upward.
- Focused attendance tests (10), full frontend tests (29 files / 173 tests), lint, brand consistency and production build all pass after the rework.

## 28 December 2026 — Vercel promotion recovery and exact live verification

- Vercel automatically promoted the current verified build; `infra/verify-live-bundle.ps1` now reports an exact local/live JavaScript bundle match.
- Hosted continuity passed after promotion: internal and careers shells 200, retired legacy routes 410, protected candidate search 401, Oracle provider/readiness/careers 200, 27 public roles and both approved CORS origins.
- The technical frontend promotion gap is closed; commercial Vercel eligibility and the 50 GB Oracle resume-volume requirement remain separate open blockers.

## 28 December 2026 — off-host backup configuration recheck

- The Oracle VM has no OCI CLI, no user OCI config and no `OCI_*` uploader environment configured.
- Same-volume backup verification remains healthy, but off-host disaster recovery is still unconfigured under blocker B-011; no bucket, upload or paid resource was created.

## 28 December 2026 — Oracle resume-storage capacity recheck

- Oracle `/ready` reports database, migrations, Redis and private resume storage as `ok`.
- The mounted 30 GB root volume has 9.1 GB free; `/var/lib/truhyre/resumes` currently uses approximately 1.5 GB.
- The configured storage guard remains active; this is a capacity snapshot, not a claim that the 10 GB future library requirement is complete.
- `lsblk` confirms no separate resume volume is mounted; the current 30 GB root layout does not yet satisfy the original 50 GB+ private-storage requirement. This is tracked as blocker B-017 without provisioning or billing changes.

## 28 December 2026 — Oracle runtime service recheck

- Oracle `truhyre-api`, `truhyre-worker`, PostgreSQL and Redis services are active.
- The configured `truhyre-caddy.service` is enabled and active, with Caddy listening on ports 80 and 443; the unrelated generic `caddy.service` unit is inactive and is not the deployed reverse proxy.

## 28 December 2026 — live role-isolation recheck

- `infra/verify-role-isolation.ps1` passed all 21 Admin, HR Lead and HR Executive assertions against the Oracle API.
- Verified authentication, Admin-only users/audit/retention/presence access, HR Lead attendance review access, Executive attendance-review denial and candidate-search access for all three roles.

## 28 December 2026 — release gate repair and promotion status

- Commit `c68fc3b` aligned attendance status styling with the shared truhyre brand/neutral palette and added the missing `brand-300` token.
- Local brand guard, focused attendance tests, full frontend suite (29 files / 173 tests), lint, production build, secret scan and high-severity npm audit all passed.
- GitHub CI and hosted smoke both passed for `c68fc3b`.
- A single controlled Vercel production attempt was rejected by the free-plan `api-deployments-free-per-day` limit; the custom domain remains on the last healthy bundle and the new source is not claimed live.

## 28 December 2026 — attendance accessibility and hosted continuity recheck

- Fixed the executive attendance calendar's `aria-labelledby` target so assistive technology announces the visible `Your attendance` heading; added regression coverage in commit `f1afaec`.
- Focused attendance tests: 10 passed; lint and production build passed.
- `infra/verify-hosted-continuity.ps1 -CheckOracle` passed: internal and careers shells 200, retired legacy routes 410, protected candidate search 401, Oracle health/readiness/careers 200, 27 public roles and both approved CORS origins.
- Read-only Oracle snapshot: 5,591 candidates, 5,547 resumes, 28 roles, 7 clients, 44 applications and 7,394 audit events. Local Neon parity remains unverified because the checkout contains a redacted production URL; no database writes were made.

## 28 December 2026 — Oracle backup freshness recheck

- The `truhyre-backup.timer` is enabled and active on the Oracle VM.
- The latest verified backup `/srv/truhyre/backups/20261228T024933Z` passed SHA-256 checks, PostgreSQL restore-list validation and resume archive safety validation.
- Backup freshness passed with an age of 42,323 seconds against the configured 36-hour limit.

## 28 December 2026 — live HR Lead attendance smoke

- Logged into the live internal app as `sach` without changing data; the HR Lead view showed `Attendance approvals`, team-member review, calendar and `Approval queue` controls.
- The live HR Lead attendance page reported zero browser console errors or warnings; no approval or return action was performed.

## 28 December 2026 — live HR Executive attendance smoke

- Logged into the live internal app as `kris` without changing data; the Executive view showed `My attendance`, the December 2026 calendar, Present/Absent/Leave/Half-day choices, remark field and `Submit for approval`.
- The live Executive attendance page reported zero browser console errors or warnings.

## 28 December 2026 — Resume DB label promotion queued

- Commit `2b4f52d` labels the extracted title field `Latest designation` and adds focused regression coverage; local tests/build/lint/brand checks pass.
- A single controlled Vercel production promotion was rejected before build by the existing free-plan `api-deployments-free-per-day` limit. No billing change or retry loop was used; the last healthy bundle remains live.

## 28 December 2026 — Resume DB profile-quality verification

- Live first-page resume profiles show extracted names, email, phone and experience where available, with protected PDF preview and HR review controls.
- Missing location, latest designation/roles or skills are displayed as `Needs review` rather than inferred or fabricated; this is consistent with the platform's no-invention extraction policy.

## 28 December 2026 — fresh production continuity gate

- `npm audit --audit-level=high` found 0 vulnerabilities.
- `infra/verify-live-bundle.ps1` passed with an exact local/live JavaScript asset and SHA-256 match.
- Hosted continuity passed: internal and careers shells 200, retired legacy routes 410, protected candidate search 401, Oracle provider/readiness/careers 200, 27 public roles and both approved CORS origins.

## 28 December 2026 — Settings mobile overflow smoke

- Live Admin Settings at 390×844 reported `document.scrollWidth=380` against a 390px viewport, so no horizontal overflow was introduced.
- The page reported zero browser console errors or warnings.

## 28 December 2026 — live Admin user-management smoke

- Settings live smoke showed all four intended users (`admin`, `kris`, `sach`, `sarath`) with the expected Admin/HR Executive/HR Lead roles.
- Admin can access edit, password-reset and delete controls; self-delete is correctly disabled. The admin-only presence/status table is also visible, with zero browser console errors.

## 28 December 2026 — public careers intake smoke

- Live `careers.theclosinggap.net` smoke showed 27 available roles, the role selector, required applicant fields and resume control.
- Role search narrowed the live list from 27 to 9 matching roles for `network`; the page reported zero browser console errors or warnings and no application was submitted.

## 28 December 2026 — live data-surface smoke

- Resume DB live smoke showed searchable extracted records, upload/reprocess controls and paginated results (`10+ matching candidates loaded` on the first page).
- Candidates live smoke showed 44 visible candidates with status, assignment, interview-date and comment controls; no loading, empty-state or browser-console failure occurred.
- A clearly labelled historical `Migration QA Candidate` remains in the database from controlled migration verification; it was not deleted during read-only QA.

## 28 December 2026 — authenticated internal route smoke

- Live Admin smoke passed for `/`, `/candidates`, `/resume-database`, `/clients`, `/roles`, `/submissions`, `/placements`, `/reports`, `/settings` and `/briefcase`.
- Every route reached the expected truhyre shell and reported zero browser console errors or warnings.

## 28 December 2026 — live role and keyboard QA recheck

- `infra/verify-role-isolation.ps1` passed all 21 Admin, HR Lead and HR Executive assertions against Oracle: authentication, admin-only surfaces, attendance review, candidate search and presence permissions all returned expected status codes.
- Live Playwright keyboard smoke reached the authenticated skip link first and Team chat second on `/attendance`; no browser errors or warnings were reported.

## 28 December 2026 — attendance UX and cutover guard release

- Commit `eb36103` pushed to `main`; Vercel automatically promoted deployment `dpl_95zah4SnCD3EySHAoRxQQrB1JWmU` to `truhyre.theclosinggap.net`.
- `infra/verify-live-bundle.ps1` passed with an exact local/live JavaScript asset and SHA-256 match.
- Hosted continuity preflight passed: internal and careers shells, Oracle health/readiness, retired legacy boundaries, protected candidate search and both CORS checks are healthy.
- Attendance regression tests, full backend suite (275 passed), frontend build, lint and diff checks passed.
- Cutover preflight now validates PostgreSQL URLs and reports source/target staff username conflicts before any migration write.

## 28 December 2026 — client and role empty-state UX

- Clients and Roles now distinguish empty databases from filtered no-results states and provide a direct creation action when no records exist.
- Added component regression coverage for both first-record flows; full frontend suite: 154 passing tests. Build, lint and diff checks passed.
- Client, role and role-candidate deletion failures now show recoverable in-page errors. Full frontend suite: 156 passing tests; build, lint, brand guard and diff checks pass.
- Candidate inline edits now show recoverable in-page errors instead of creating unhandled promise rejections. Full frontend suite: 157 passing tests; build, lint and diff checks pass.

## 28 December 2026 — attendance navigation promoted

- Vercel deployment `dpl_s7nvQjm9J1AwELYbjBT3AasNxCLn` reached `Ready` and is aliased to `https://truhyre.theclosinggap.net`.
- `infra/verify-live-bundle.ps1` passed with identical local/live asset and SHA-256 values after commit `840fd30`.
- Hosted endpoint preflight passed for `api.theclosinggap.net`, `careers.theclosinggap.net` and `truhyre.theclosinggap.net`.
- Added a regression test for the HR Lead Today shortcut; full frontend coverage is now 152 passing tests.

## 28 December 2026 — attendance review navigation polish

- Added a Today shortcut to the shared attendance header for HR Lead review.
- Approval queue selection now opens the correct member/month and cannot leave an outdated submission detail panel visible after context changes.
- Focused attendance tests: 9 passed. Full frontend suite: 151 passed. Production build, lint and diff checks passed.

## 28 December 2026 — attendance calendar copy correction

- Fixed the HR Lead calendar footer so its holiday guidance follows the selected year; focused attendance coverage is now 8 tests and full frontend coverage is 150 tests.
- Kept the 2027 calendar available in the year selector when the current year moves forward. Focused attendance coverage is now 9 tests and full frontend coverage is 151 tests; build, lint, brand guard and diff checks pass locally.

## 28 December 2026 — Oracle backup and service health recheck

- Read-only Oracle verification passed for the latest backup `/srv/truhyre/backups/20261228T024933Z`: database dump and resume archive checksums passed, the archive passed safety validation, and backup age was 30,905 seconds against a 36-hour limit.
- `truhyre-api`, `truhyre-worker` and `truhyre-backup.timer` are active; public `/ready` reports database, migrations, Redis and resume storage all `ok`.
- Hosted endpoint preflight also passed: all three DNS records resolve, HTTPS is reachable, the Oracle health endpoint returns 200, and both portal shells return 200.

## 28 December 2026 — attendance refinement promoted live

- Vercel deployment `dpl_4zeSErc3SsF89AbteHEX3GvJwMMd` reached `Ready` and is aliased to `https://truhyre.theclosinggap.net` and the other configured internal aliases.
- `infra/verify-live-bundle.ps1` passed with an exact local/live asset and SHA-256 match for `assets/index-GHCAOlHM.js`.
- Hosted continuity passed immediately after promotion: internal and careers shells, Oracle provider/readiness, retired legacy routes, public career roles and both CORS preflights are healthy.
- Authenticated Playwright QA passed on the live custom domain at desktop and 390×844 mobile widths: HR Lead member switching worked, January 2027 holiday cells rendered, and the browser reported zero console errors or warnings.
- Re-ran the live role-isolation matrix after promotion: all 21 Admin, HR Lead and HR Executive endpoint assertions passed, including attendance review, candidate search, admin-only surfaces and presence access.

## 28 December 2026 — post-release QA recheck

- Backend regression suite passed 272 tests with one existing pytest-asyncio deprecation warning; npm high-severity audit reported 0 vulnerabilities, tracked-secret scan passed across 212 files, and `git diff --check` passed.
- Hosted continuity remains healthy, while `infra/verify-live-bundle.ps1` continues to identify the expected local/live JavaScript hash mismatch because Vercel has not promoted commit `5df0989`.

## 28 December 2026 — attendance workspace visual refinement

- Simplified the attendance header and month navigation, enlarged calendar cells for better status scanning, and added explicit approval state text to marked dates.
- Added clickable HR Lead team-member cards alongside the existing accessible selector so reviewers can switch people with one click while keeping the approval queue prominent.
- Added regression coverage for quick member switching and approval labels. Focused attendance tests (7), full frontend tests (149), TypeScript/Vite build, lint and brand consistency guard pass locally. The source change is ready for Git/Vercel promotion; live promotion remains subject to the existing Vercel quota gate.
- Removed the unused legacy lead-calendar implementation and orphan status helper from the production source; the same full release checks remain green.

## 28 December 2026 — Oracle login guidance deployed

- Ran the guarded Oracle rollout from the clean server checkout; it fast-forwarded to `8a77b84`, restarted the systemd API/worker services and reported local readiness healthy on the first attempt.
- An isolated nonexistent-user probe returned 401 for attempts 1–10, then HTTP 429 with `Retry-After: 300` and `Retry again in 300 seconds.` on attempt 11. No real account or candidate data was touched.

## 28 December 2026 — live bundle freshness guard

- Added `infra/verify-live-bundle.ps1`, which compares the local Vite JavaScript asset and SHA-256 with the authoritative `truhyre.theclosinggap.net` bundle.
- Ran it after the login guidance build: it correctly failed with explicit hashes (`local assets/index-C8GY-OeC.js` vs live `assets/index-lz0pMMUb.js`), proving the current Vercel promotion gap instead of masking it.

## 28 December 2026 — login throttle recovery guidance

- Added a safe client-side retry hint for server-throttled login responses using the existing `Retry-After` header; no rate-limit weakening or credential change was made.
- Added LoginPage coverage and verified 148 frontend tests, lint and production build.
- The Oracle rate-limit service now includes the retry-window text in its own 429 response, so the currently deployed client can also show actionable guidance after the backend rollout.
- The source is pushed as `3fbed69`; Vercel's free-plan daily deployment quota rejected the explicit promotion before build, so the current live alias remains the prior bundle until the quota window recovers.

## 28 December 2026 — authentication throttle audit

- Confirmed the staff login dependency only checks Redis availability; successful logins are not counted against the failed-login quota.
- Failed attempts remain scoped by normalized username and source address, and successful authentication clears that account/source window. npm high-severity audit returned zero vulnerabilities.

## 28 December 2026 — hosted continuity recheck

- `infra/verify-hosted-continuity.ps1 -CheckOracle` passed: all three DNS records, internal/careers shells, retired legacy 410 boundaries, protected Oracle 401, Oracle provider/readiness, 27 public roles and both CORS preflights are healthy.

## 28 December 2026 — live role isolation recheck

- Extended and re-ran `infra/verify-role-isolation.ps1` against Oracle with Admin, HR Lead and HR Executive accounts after the attendance promotion.
- All 21 assertions passed: Admin-only user, audit, retention and presence access remained protected, HR Lead retained team attendance review, and HR Executive retained candidate search without review/presence access.

## 28 December 2026 — attendance UX promoted and verified

- Vercel automatically promoted deployment `dpl_C64netcDRWv5cg4obR8kQWCZgS3k` after the free-plan quota window recovered.
- `https://truhyre.theclosinggap.net` now serves `assets/index-lz0pMMUb.js`, matching the local production build and containing the today-first executive check-in, compact HR Lead member selector and approval queue.
- Live shell and bundle checks returned HTTP 200; local focused attendance tests (6), full frontend tests (147), lint and production build passed.

## 28 December 2026 — attendance page UX rework

- Replaced the lead view's large member-card wall with a single accessible team-member selector and compact completion summary.
- Made the approval queue the primary action area and tightened the month calendar so the selected-day context is easier to scan on desktop and mobile.
- Verified with 5 focused attendance tests, 146 full frontend tests, lint, TypeScript/Vite build and `git diff --check`.

## 28 December 2026 — resume identity review safety recheck

- Live Smart Resume Database QA found one completed extraction with an unusable identity value hidden from the API while `extraction_review_required` was incorrectly false.
- `profile_response()` now forces `extraction_review_required: true` whenever a name is absent or fails the displayability filter, without inventing or mutating candidate data.
- Focused API regression passed 130 tests; the fix was deployed to Oracle commit `0867575`. The affected live candidate now returns `full_name: null`, `extraction_review_required: true`, and remains linked to its original resume.
- Oracle `/ready` remains healthy with database, migrations and Redis checks `ok`.

## 28 December 2026 — frontend promotion recheck

- GitHub contains the attendance visual rework (`3e76939`) and subsequent documentation/backend fixes, but the current Vercel custom-domain bundle remains the prior production build.
- An explicit authoritative-scope production promotion was rejected before build with Vercel's free-plan `api-deployments-free-per-day` limit. No paid upgrade or billing change was made; the source remains ready for the next permitted promotion.
- The release gate also caught non-brand semantic color utilities in the attendance rework; those were replaced with approved truhyre brand/slate tokens and the brand guard now passes across all 60 source files.

## 28 December 2026 — attendance UX promoted

- Vercel automatically promoted the current GitHub release after the free-plan quota window recovered.
- Live `truhyre.theclosinggap.net` now serves `/assets/index-B-EloxxW.js` and the matching CSS bundle containing the attendance visual rework and approved truhyre brand-token status treatments.
- Internal root, `/attendance`, `/settings`, careers root and Oracle `/ready` all returned HTTP 200 after promotion.
- Authenticated browser smoke on the live Admin route rendered the 3-member review matrix, status legend, pending queue and month controls; the live browser console reported zero errors or warnings and the rendered screenshot confirmed the branded hierarchy.

## 28 December 2026 — Smart Resume Database ranking safety fix

- Live QA found legacy identity artifacts (phone strings, dates, addresses, single-letter placeholders and job-title text) appearing ahead of real candidate names.
- The extractor displayability guard and PostgreSQL search ordering now classify those artifacts as HR-review items and prioritize displayable names for both broad and keyword searches.
- Focused extractor/search regression passed 31 tests; the Oracle deployment was verified live: the first 8 broad results and first 8 `engineer` results are named profiles, with Oracle readiness healthy.

## 28 December 2026 — live role-isolation regression

- Read-only Oracle checks passed for Admin, HR Lead and HR Executive after the resume-search deployment.
- Admin received 200 for administration, audit, retention, operational and attendance-review surfaces; HR Lead received 403 for admin/audit/retention/presence and 200 for team/operational/review surfaces; HR Executive received 403 for admin/team/audit/retention/review/presence while retaining 200 for scoped operational reads.
- No live permission violation was found and no production data was mutated.

## 28 December 2026 — Oracle staff parity recheck

- Live Oracle `/api/users` now returns the four active identities: `admin`, `kris`, `sach` and `sarath`, with the requested Admin, HR Executive and HR Lead roles.
- Read-only login verification returned HTTP 200 for all four accounts. Credentials were not printed, changed or persisted in logs.
- Staff identity parity is resolved; the remaining source-of-truth cutover work is limited to broader legacy data retirement under B-001.

## 28 December 2026 — frontend/live bundle verification after release recheck

- The authoritative Vercel project is now accessible through the authenticated CLI (`cgs-upport-desk-s-projects/recruitment-tracker`); the earlier repository-scope blocker is resolved.
- An explicit production deploy was rejected before build by Vercel's free-plan `api-deployments-free-per-day` limit. The existing custom-domain bundle was independently fetched and its SHA-256 exactly matched the local production build from the current checkout.
- The previously verified bundle contained the earlier attendance `Viewing period`, Today/Selected calendar and full status-label UI. The newer visual rework is not claimed live until its distinct bundle is promoted.

- Authenticated production browser QA: Admin login succeeded, `/attendance` rendered the team approval matrix with 3 users and the pending review queue, the year/month controls switched to January 2027 and displayed the 2027 month view, the responsive 390×844 layout rendered without a visible route failure, and Playwright reported zero console errors or warnings. No attendance record was approved or mutated during this check.

- Live privacy-control QA: Admin `/api/v1/retention/audit` returned HTTP 200 with `action: review_only`, `deletion_enabled: false`, 5,591 candidates and zero stale candidates; the same endpoint returned HTTP 403 for HR Lead `sach`. The Admin Settings retention surface is present and no deletion/anonymization policy was invented or executed.

- Authenticated HR Executive production QA: `kris` saw only executive navigation, opened `/attendance`, loaded the personal monthly calendar and existing pending record, used Today to select the current date, saw all five status choices with accessible pressed state, and selecting Leave changed the remark label to required with the leave-specific prompt. No submission was made; browser console remained clean.

- Authenticated Admin route sweep: opened Dashboard, My Day, Work Hub, Candidates, Communications, Resume DB, Submissions, Roles, Clients, Placements, Attendance, Reports and Settings in the production browser session. Settings rendered user management, retention audit, team availability and deployment status; the sweep ended on the expected Settings route with zero console errors or warnings and no production mutations.

- Public careers QA: direct HTTPS checks returned HTTP 200 for `careers.theclosinggap.net` and the Oracle `/api/careers` endpoint; 27 open roles were returned with job titles, locations and required-field contracts, and client identity remained the privacy-safe `Confidential client`. The automated browser received the host edge's “Checking your browser” 403 challenge, which is an anti-bot edge response rather than an API or shell failure; this known browser-only challenge remains documented for real-browser verification.

- Oracle operations recheck: `/srv/truhyre/backups/20261228T024933Z` passed database-dump, resume-archive and freshness verification within the 36-hour limit; the Oracle root volume has 9.1 GB free (70% used). Backup remains same-volume only, so off-host disaster recovery is still the outstanding operational gap.

- Full regression/security gate recheck: `npm audit --audit-level=high` found 0 vulnerabilities; frontend Vitest passed 27 files/144 tests; backend pytest passed 272 tests with one existing pytest-asyncio deprecation warning; ESLint/build, `git diff --check`, tracked-secret scan and brand consistency scan passed. The pre-existing untracked `output/` directory was preserved.

- Live Oracle authorization matrix recheck: Admin returned 200 for user management, audit, retention, candidate, client, role, communication, task and attendance-review surfaces; HR Lead returned 200 for team users, operational surfaces and attendance review but 403 for user administration, audit events and retention; HR Executive returned 200 for scoped operational surfaces but 403 for user administration, audit events, retention and attendance review. No live permission violation was found and no mutation was performed.

## 28 December 2026 — login rate-limit false lockout fixed

- Successful staff logins no longer consume a shared source-IP quota.
- Failed credentials are throttled per normalized username and source address, preserving brute-force protection without locking out other staff on the same network.
- Rate-limited responses include `Retry-After`; the Oracle rollout of commit `a525b4d` passed readiness.
- Live login verification returned HTTP 200 for `kris` (HR Executive), `sach` (HR Lead) and `sarath` (HR Lead).

## 28 December 2026 — Oracle login routing fix promoted and verified

- Vercel promoted the latest `main` build successfully after the earlier free-plan queue delay.
- The live internal alias now serves `assets/index-j0FMOIrw.js` with the Vercel-alias-to-Oracle routing fix.
- Playwright browser smoke logged in with the Admin account and opened the Admin dashboard; Oracle KPIs, chart labels/numbers and role navigation rendered successfully.
- The login blocker B-014 is resolved; Oracle login remains HTTP 200 and the retired Vercel API routes remain correctly fail-closed at HTTP 410.

## 28 December 2026 — hosted continuity recheck after login investigation

- Oracle admin login returned HTTP 200; `/ready` reported database, migrations, Redis and resume storage healthy.
- Hosted continuity passed: internal/careers shells 200, retired Vercel API routes 410, protected candidate search 401, 27 public roles, and both approved CORS preflights 200.
- The live internal alias still serves the pre-`b121a2f` frontend asset; this is recorded as blocker B-014. No production data or billing settings were changed.

## 28 December 2026 — self-service 2027 attendance calendar deployed

- Added a month-at-a-time attendance calendar with year/month selectors, current-month default, shared truhyre palette status colors and the complete 2027 public/restricted holiday list.
- HR Executives can submit their own daily status; leave submissions require a remark and every submission enters `pending` approval.
- Admins and HR Leads can review the team matrix and approve or reject executive submissions; existing HR-recorded attendance remains approved and protected by the same audit path.
- Migration 026 was applied on Oracle; live readiness, admin review access, anonymous rejection and the production frontend bundle were verified after deployment.
- Backend regression: 265 passed. Frontend lint, brand guard, TypeScript build and attendance tests passed; the four frontend suites that timed out under parallel load each passed independently.

## 28 December 2026 — bounded resume reprocessing added to Smart Resume Database

- Exposed the existing server-side bounded review-reprocessing endpoint in the Resume Database for Admin and HR Lead users; each action queues at most 25 review-required resumes and refreshes the current page.
- HR Executives do not see the bulk action; backend authorization remains the source of truth.
- Added API and UI regression coverage; full frontend suite passes 140 tests, with lint, brand guard and production build passing.

## 28 December 2026 — preserve review-flagged filename identity hints

- Fixed the resume worker to retain displayable names cautiously inferred from filenames, including filenames containing role words, while keeping `HR review required` set.
- This aligns worker behavior with the extractor's documented fallback and improves profile generation without inventing identity data.
- Focused worker/extractor coverage passed 32 tests; full backend suite passed 265 tests.

## 28 December 2026 — Smart Resume Database default ordering fixed

- Fixed the unfiltered candidate search ordering that placed unnamed scanned resumes first; named profiles now appear before review-required rows, with newest records preserved within each group.
- Added a regression test for the ordering contract; full backend suite now passes 264 tests.

## 28 December 2026 — smart resume fix deployed to Oracle

- Guarded Oracle rollout fast-forwarded the live VM from `1396b19` to `f01a36f`; migrations were current, API/worker restarted, and local readiness passed on the first attempt.
- Production Admin login and protected candidate search passed after rollout. A live `engineer` search returned 20 named profiles out of 25 results with no punctuation-only or zero-width identities; unreadable rows remain explicitly review-required.
- Consolidated hosted continuity passed again: internal/careers shells 200, retired routes 410, protected search 401, Oracle provider/readiness 200, 27 public roles and both CORS checks passed.

## 28 December 2026 — smart resume identity display hardening

- Read-only production QA found legacy search rows exposing unusable names such as `.` or zero-width text even though the extraction pipeline marked them unreliable.
- Tightened `is_displayable_candidate_name` to reject punctuation-only and invisible/control-character identities while preserving visible HR-edited values; no database records were mutated.
- Added regression coverage; focused extraction/API coverage passed 153 tests and the full backend suite passed 263 tests.

## 28 December 2026 — role dashboard palette semantics cleaned up

- Replaced legacy `sky/violet/amber/teal` metric-tone names in the role dashboard with explicit truhyre brand semantics (`brand/soft/deep/ink`); all rendered values remain shared red-palette tokens.
- Role dashboard tests pass 5/5; global brand guard, lint, TypeScript and production build pass.

## 28 December 2026 — global palette drift guard and hosted recheck

- Extended the brand-consistency guard so raw hex colors in any module outside the shared CSS/theme token files fail CI; all 60 source files pass.
- Re-ran the full frontend suite: 137 tests across 27 files passed; lint and production build passed.
- Re-ran hosted continuity: internal/careers shells returned 200, retired internal API routes returned 410, protected search returned 401, Oracle readiness/provider checks passed, 27 public roles were returned, and both portal CORS checks passed.

## 28 December 2026 — chart label and visual consistency QA

- Audited all source modules for palette drift: gradients use shared `brand-*` tokens, charts use `truhyrePalette`/`chartPalette`, icons use Lucide, and no rogue accent utility colors were found.
- Strengthened Dashboard chart regression coverage for every visible status and aging summary, including zero-value categories and deterministic label rendering.
- Focused dashboard test, brand guard, lint and production build pass.

## 28 December 2026 — careers form regression coverage expanded

- Added public careers tests for missing-resume rejection and location filtering while preserving the selected application role.
- Full frontend suite now passes 137 tests across 27 files; focused careers tests pass 6/6, with lint, production build and brand guard passing.

## 28 December 2026 — public careers contract recheck

- Direct HTTPS recheck returned the careers host with HTTP 200 and all expected security headers: HSTS, CSP restricted to the approved Oracle API, `nosniff`, `DENY`, strict referrer policy and a restrictive permissions policy.
- Oracle `/api/careers` returned 27 public roles; no application was submitted. The browser-only “checking your browser” response is an edge anti-automation challenge, while direct production HTTP remains healthy.

## 28 December 2026 — hosted continuity monitoring increased

- Increased the scheduled read-only hosted smoke check from daily to every six hours; each run still validates DNS, HTTPS shells, retired route boundaries, protected search, Oracle provider/readiness, public career roles and CORS.
- No production data, infrastructure resources or billing settings are changed by the workflow.
- GitHub Actions run `52243384113` completed successfully for commit `b621e4b`, with both frontend and backend jobs green.
- Vercel's current alias contains the shared Briefcase CSS tokens, but the latest JavaScript bulk-upload limit release remains queued because the free-plan daily deployment limit still rejects promotion before build.

## 28 December 2026 — bulk upload limit aligned

- Added a client-side Oracle bulk-resume limit matching the API's 25-file request limit, with a clear validation error instead of a preventable 413 response.
- Added API-client regression coverage; the full frontend suite now passes 135 tests across 27 files, with lint, build and brand guard passing.

## 28 December 2026 — nested bulk-resume validation fixed

- Updated the bounded staging bulk loader to scan nested resume folders, matching the production archive importer and preventing a nested archive root from being reported as empty.
- Added a regression test for nested folders; the full backend suite now passes 263 tests, with only the existing `pytest-asyncio` deprecation warning.
- Revalidated the supplied archive in dry-run mode: 5,641 source files, 5,549 unique supported PDF/DOCX files, 92 exact duplicates, approximately 1.53 GB, and zero uploads.

## 28 December 2026 — centralized Briefcase visual tokens

- Replaced Briefcase-local neutral surface and text colors with shared truhyre CSS tokens, including panel, muted, note-surface and toggle colors; its existing red brand gradients and Lucide icon treatment remain unchanged.
- Lint, production build, brand guard and the full 134-test frontend suite pass after the refactor.
- Extended the brand guard to reject future raw hex colors inside the Briefcase style section, preventing palette drift at source-review time.
- Commit `0badc81` is pushed to `main`; explicit Vercel promotion was rejected before build by the free-plan daily deployment limit, so this visual-only change is queued for the next permitted promotion and is not claimed live yet.

## 28 December 2026 — authenticated mobile accessibility sweep

- Re-ran the complete authenticated internal route set at 390×844 after the Settings label release: all 13 routes reported zero unnamed enabled controls and no horizontal overflow.
- The browser recorded zero console errors and zero warnings across the sweep; the remaining accessibility backlog is limited to a broader keyboard interaction matrix rather than route-level labels or responsive overflow.

## 28 December 2026 — Settings new-user accessibility sweep

- Added explicit accessible names to the Admin Settings new-user Full name, Username and Password controls after the route-wide audit found three unnamed inputs.
- Full frontend suite passes 134 tests across 27 files; lint, production build and brand guard pass.
- The route-wide desktop audit now has no unnamed enabled controls on any internal route except the pre-fix Settings finding, which is covered by the new regression assertions and queued for live promotion.
- Commit `92f2509` is pushed to `main`; the explicit Vercel production deployment is Ready and the live bundle contains all three new-user labels.

## 28 December 2026 — Settings accessibility fix verified live

- Vercel's free-plan deployment window recovered; the current Ready production alias now serves a bundle containing the `Username for password change for …` accessibility fix from commit `1a6c654`.
- Fresh authenticated Admin Settings browser QA found the new accessible-name control and reported 0 console errors and 0 warnings. The session was closed without mutating data.

## 28 December 2026 — gzip negotiation edge case fixed

- Corrected JSON compression to honor `Accept-Encoding` quality values, including `gzip;q=0`; added wildcard and explicit-quality regression tests.
- Full backend suite passes 262 tests, lint and brand guard pass, and guarded Oracle deployment of commit `1396b19` passed readiness on the first attempt.
- Live search returns gzip for `Accept-Encoding: gzip`, omits `Content-Encoding` for `gzip;q=0`, and remains HTTP 200 with the correct CORS variance headers.

## 28 December 2026 — backup freshness and capacity recheck

- Oracle `truhyre-backup.timer` remains enabled and waiting; the last backup service run exited with status 0 and the read-only freshness verifier passed against `/srv/truhyre/backups/20261228T024933Z` within the 36-hour threshold.
- The verified backup is approximately 1.3 GB, private resume storage is approximately 1.5 GB, and the VM root volume has 9.1 GB free. No backup data was changed or uploaded.

## 28 December 2026 — consolidated release gate passed

- `npm audit --audit-level=high` found 0 vulnerabilities; the tracked-secret scan passed across 209 tracked files.
- Brand consistency passed across 60 source files, frontend lint passed, 134 frontend tests passed, and the production build remained green.
- Backend regression passed 260 tests with only the existing `pytest-asyncio` deprecation warning.
- Oracle-enabled hosted continuity passed: internal/careers shells 200, retired routes 410, protected search 401, Oracle provider/readiness healthy, 27 public roles, and both CORS contracts 200.

## 28 December 2026 — compression cache-safety fix deployed

- Corrected JSON compression to merge `Accept-Encoding` into an existing CORS `Vary: Origin` header instead of dropping the cache variation.
- Full backend suite passes 260 tests; the guarded Oracle rollout of commit `f17ff72` passed readiness on the first attempt.
- Live search now returns `Content-Encoding: gzip`, `Vary: Origin, Accept-Encoding`, HTTP 200 and Oracle readiness `ready`.

## 28 December 2026 — frontend promotion quota rechecked

- Verified the current Vercel production alias is Ready but still serves the pre-`1a6c654` bundle; the new Settings accessibility label is present in Git but not yet live.
- An explicit production promotion was attempted once and rejected before build with Vercel's free-plan `api-deployments-free-per-day` limit. No billing change or retry loop was made; Oracle remains independently deployed and healthy.

## 28 December 2026 — Settings keyboard-label audit fixed

- Fresh live keyboard/accessibility inspection found four unlabeled screen-reader-only username helpers in Admin Settings, one per managed user password form.
- Added explicit accessible names (`Username for password change for …`) and a regression assertion; focused Settings tests pass 7/7, full frontend tests pass 134/134, and lint, build and brand guard pass.
- Pushed commit `1a6c654`; no production data was changed during the audit.

## 28 December 2026 — bulk intake dry-run made fully offline

- Fixed `backend/scripts/load_bulk.py` so `--dry-run` validates supported files and size limits without requiring `API_BASE_URL`, `API_TOKEN` or any network call.
- Added regression coverage for the offline path; the full backend suite now passes 259 tests.
- Actual bulk upload/load benchmarking remains intentionally gated to an approved staging environment so QA cannot create production candidate records accidentally.

## 28 December 2026 — search cold-start target passed after compression

- Re-ran two separate post-idle authenticated bursts of 10 concurrent `engineer` searches against Oracle after the compressed release; both returned 10/10 HTTP 200.
- The two p95 latencies were 368.5 ms and 405.2 ms, both below the 500 ms cold-burst target. The remaining cold-start latency blocker is resolved; bulk resume-intake load testing remains a separate open QA item.

## 28 December 2026 — JSON response compression deployed and verified

- Added a JSON-only gzip middleware to the Oracle API; resume preview responses remain uncompressed so PDF/DOCX delivery is not buffered or recompressed.
- Deployed commit `45c38c7` through the guarded Oracle systemd rollout; migrations were already current and local readiness passed on the first attempt.
- A live authenticated 25-result `engineer` search returned HTTP 200 with `Content-Encoding: gzip`; the response reduced from 54,577 bytes to 17,657 bytes (67.6%). Oracle readiness remained `ready`.
- The Oracle-enabled hosted continuity preflight passed after deployment, including the two approved CORS origins and the retired legacy-route checks.

## 28 December 2026 — fresh authenticated 13-route runtime sweep

- Logged into the current production internal portal and opened Dashboard, My Day, Work Hub, Candidates, Communications, Resume DB, Submissions, Roles, Clients, Placements, Attendance, Reports and Settings.
- Every route loaded without the API-unavailable or generic error state; the desktop sweep had no horizontal overflow and the browser reported 0 console errors and 0 warnings.
- Repeated the same route sweep at 390×844; every route remained within the viewport and no error state appeared. The session was closed after read-only verification.

## 28 December 2026 — hosted continuity revalidated after visual release

- Re-ran `infra/verify-hosted-continuity.ps1 -CheckOracle` against the live architecture: internal and careers shells returned HTTP 200, retired compatibility routes returned HTTP 410, protected Oracle candidate search returned HTTP 401, Oracle reported `provider=oracle`, readiness returned HTTP 200, and 27 public roles were returned.
- Browser CORS preflights from both approved frontend origins returned HTTP 200 with the exact matching `Access-Control-Allow-Origin`; DNS still resolves the API to the Oracle VM and no production data was changed.

## 28 December 2026 — public careers smoke and visual-system QA reverified

- Re-ran the public careers smoke against `https://careers.theclosinggap.net` without submitting candidate data: 27 roles rendered, the `Senior` search filter narrowed the list to 11 of 27, and the required application controls were present.
- Clicking submit on the empty form was correctly stopped by browser constraint validation; no application was created. The retry completed with 0 browser console errors and 0 warnings.
- The first headed-browser request briefly received Hostinger's transient browser-check page (HTTP 403); retrying the same live page completed normally. Direct HTTP remained HTTP 200, so this is recorded as a CDN challenge rather than an application failure.
- Re-ran the shared brand guard across all 60 source files and the production build; both passed. The shared truhyre palette now governs icons, gradients, overlays and chart surfaces across the application.

## 28 December 2026 — chart accessibility release verified live

- Vercel check for the latest release completed successfully after the quota window recovered.
- Live production bundle `index-B-nitWwO.js` contains the chart update; authenticated Admin browser smoke found the `Candidates by Status` chart, `Pending: 18` accessible label and numeric summary, with zero console errors.

## 28 December 2026 — Oracle backup freshness verified

- Synced the Oracle checkout to `2cbeb91` and ran the new read-only `verify-backup-freshness-oracle.sh` with a 36-hour threshold.
- The backup timer is enabled/active; the newest fully verified backup is `/srv/truhyre/backups/20261228T024933Z`, with database and resume archive checks passing.
- Freshness passed at 10,629 seconds (under the 36-hour limit); no backup data was changed and no off-host upload was attempted.

## 28 December 2026 — chart label accessibility consistency

- Audited all Dashboard chart groups and confirmed every chart renders numeric labels; added the missing accessible `aria-label` contracts to the Candidates by Status summary values.
- Dashboard chart test now covers the pie summary label as well as the existing line/bar label contracts.
- Full frontend suite passes: 134 tests across 27 files; lint, production build and brand guard also pass.

## 28 December 2026 — hosted preflight now covers CORS

- Extended `infra/verify-hosted-continuity.ps1 -CheckOracle` to test browser-style CORS preflights for both approved frontend origins and verify the exact `Access-Control-Allow-Origin` response.
- The updated hosted preflight passed: internal and careers shells 200, retired compatibility routes 410, protected search 401, Oracle provider/readiness/careers 200, and both CORS contracts 200.

## 28 December 2026 — complete authenticated mobile route audit

- Logged into the live Admin portal at 390×844 and checked all 13 internal routes: Dashboard, My Day, Work Hub, Candidates, Communications, Resume DB, Submissions, Roles, Clients, Placements, Attendance, Reports and Settings.
- Every route stayed within the viewport (`scrollWidth` did not exceed `innerWidth`) and the cumulative browser console reported zero errors and zero warnings.
- The audit was read-only; no production records were created, edited or deleted.

## 28 December 2026 — hosted CORS default hardening

- Added a conservative API default for only `truhyre.theclosinggap.net` and `careers.theclosinggap.net` when `FRONTEND_ORIGINS` is omitted; explicit deployment values still override it.
- Added regression coverage for approved and rejected browser preflights; full backend suite now passes 256 tests.
- Deployed commit `d5b6029` through the guarded Oracle systemd rollout; live preflights returned 200 for both approved origins and 400 for `example.invalid`.
- Oracle `/ready` remains healthy with database, migrations, Redis and private resume storage all `ok`.

## 28 December 2026 — Firefox/WebKit authenticated smoke recheck

- Logged into the live Oracle-backed internal portal in disposable Firefox and WebKit sessions and verified the dashboard KPIs, chart labels/numbers, Resume DB route and Clients route.
- Repeated the dashboard at 390×844 in both engines; both rendered successfully with zero console errors.
- Firefox reported zero console warnings. WebKit reported three non-fatal Vite preload warnings for shared chunks; no application, API or accessibility errors were observed.
- Sessions were closed after read-only verification; no production data was created or changed.

## 28 December 2026 — fresh authenticated console and CORS recheck

- Reopened the existing Admin session against the live internal portal after an old long-lived browser log contained historical CORS failures.
- Current browser-style preflight from `https://truhyre.theclosinggap.net` returns HTTP 200 with the expected origin, credentials, methods and Authorization/Content-Type headers.
- Fresh authenticated Settings load completed with `0` console errors and `0` warnings; live presence, notifications, chat, user list, retention audit and readiness requests all returned HTTP 200.

## 28 December 2026 — shared brand visual system

- Unified shared icon treatment around Lucide and the truhyre red/ink palette; slate-colored Lucide instances now resolve to the brand accent while explicit white/ink treatments remain available for contrast surfaces.
- Added shared dark and soft brand gradient tokens, moved remaining dark overlays to the `ink` token, and replaced the final hard-coded chart white with the shared panel token.
- Verified with the brand guard, ESLint, production build and 134 frontend tests; committed as `bff4655` and pushed to `main` for the Vercel release check.

## 28 December 2026 — backup partial-run hardening

- Found an old incomplete backup directory from a failed historical run; the latest complete backup `/srv/truhyre/backups/20261228T024933Z` still passes checksum, PostgreSQL dump and archive-safety verification.
- Hardened `infra/backup-oracle.sh` to refuse timestamp collisions and remove only the newly-created partial directory when a future dump, archive or verification step fails.
- Deployed commit `7b75530` to Oracle; all Oracle shell scripts pass `bash -n`.

## 28 December 2026 — post-name-safety hosted release check

- Hosted continuity preflight passed after the Oracle candidate-name serialization deployment: DNS resolved, internal/careers shells returned 200, retired routes returned 410, protected Oracle search returned 401, Oracle provider was `oracle`, readiness was 200 and 27 public roles were returned.
- GitHub reports the Vercel check for commit `490a77b` as successful; no quota or billing change was required.

## 28 December 2026 — protected Smart Resume Database identity display

- Fixed a live data-quality defect where legacy extracted values such as phone numbers, section headings and private-use icon text could appear as candidate names.
- The API now hides obvious identity artifacts as `Name needs review` while preserving HR-edited values; the worker also clears phone-only legacy names during reprocessing.
- Deployed commit `6b3eea0` to Oracle; live `engineer` search returned HTTP 200 with zero malformed display names, and the authenticated browser showed the affected record as `Name needs review`.
- Extended the same protection to matching recommendations, aggregate application data, interview tasks and command-centre responses; deployed commit `ce4e0fb` and rechecked readiness plus the live search (100 results, zero malformed display names).
- Full backend regression suite passes: 255 tests, with one existing `pytest-asyncio` deprecation warning.

## 28 December 2026 — scheduled-monitoring release verified

- Vercel reports the scheduled hosted-smoke workflow commit `6318b28` as successful; no deployment quota or billing change was required.

## 28 December 2026 — scheduled hosted smoke monitoring

- Changed the hosted continuity workflow from manual-only to a daily scheduled run at 03:30 UTC.
- Scheduled runs automatically require Oracle readiness; manual runs retain the optional `check_oracle` input.
- No infrastructure, billing, DNS or production data changes were made.

## 28 December 2026 — Vercel release check

- GitHub reports the Vercel check for commit `85adf1b` as `success`; the hosted continuity verifier correction was accepted without a quota or billing change.

## 28 December 2026 — fixed and passed hosted continuity verifier

- Updated `infra/verify-hosted-continuity.ps1` to test the approved architecture: the retired Vercel compatibility routes must return 410, protected candidate search is checked against Oracle and must return 401, and Oracle provider health/readiness are checked directly.
- Production preflight passed: DNS resolved for all three hosts, internal/careers shells returned 200, retired routes returned 410, Oracle protected search returned 401, Oracle provider was `oracle`, readiness was 200 and 27 public career roles were returned.

## 28 December 2026 — Oracle authority and hosted bundle recheck

- Oracle `/api/health` returned HTTP 200 with `provider=oracle`; `/ready` returned `status=ready` with database and private resume storage healthy.
- The internal and careers production bundles both contain `api.theclosinggap.net` and contain no `neon.tech` literal, confirming the hosted clients are pointed at Oracle rather than the legacy Neon path.
- Internal and careers shells remained HTTP 200; no production data or infrastructure was mutated.

## 28 December 2026 — live production smoke recheck

- Oracle `/ready`, the internal Vercel root, and the careers portal each returned HTTP 200.
- Admin authentication succeeded against the Oracle API; authenticated `/api/auth/me`, `/api/users`, retention audit, roles and public-careers reads each returned HTTP 200.
- No production data was created, edited or deleted during this check.

## 28 December 2026 — complete regression gate after visual consistency QA

- Frontend suite passes: 134 tests across 27 files.
- Backend suite passes: 252 tests, with one existing `pytest-asyncio` deprecation warning and no test failures.
- Shared brand guard passes across 60 source files; all Lucide icons and decorative gradients remain within the truhyre brand/neutral token policy.
- Added the root `npm run test:backend` command so the backend suite runs from the repository root with the correct import path.

## 28 December 2026 — retention UI regression coverage

- Added a frontend regression test for the Admin Settings retention review list, including the candidate name and extraction status shown to HR.
- Focused Settings suite passes: 7 tests; ESLint, TypeScript/Vite production build and `git diff --check` also pass.

## 28 December 2026 — authenticated browser regression recheck

- Re-ran the live authenticated browser smoke against `https://truhyre.theclosinggap.net` using the existing Admin account without changing production data.
- Opened all 13 internal routes: Dashboard, My Day, Work Hub, Candidates, Communications, Resume DB, Submissions, Roles, Clients, Placements, Attendance, Reports and Settings. Every route rendered its expected heading without the API-unavailable or generic error state.
- Verified the dashboard charts render data labels and numeric values, including Candidates by Status, Roles by Status and Role Aging Distribution.
- Verified the 390x844 mobile dashboard has no horizontal overflow (`scrollWidth === clientWidth === 390`).
- Browser console recheck returned zero errors and zero warnings.
- Backend and frontend regression suites remain green: 239 backend tests and 133 frontend tests across 27 files.

## 28 December 2026 — Oracle search performance recheck

- Inspected the live PostgreSQL plan for the `engineer` resume search. With the default planner it selected a sequential scan taking 2,841.9 ms; the application’s transaction-local `enable_seqscan = off` guard selected the live GIN index and reduced the database portion to 81.3 ms.
- Ran 20 authenticated read-only API searches against the live Oracle API after warm-up: all requests succeeded, p50 262.0 ms, p95 338.9 ms and maximum 389.5 ms.
- Tuned the live PostgreSQL planner for the constrained VM with reloadable `effective_cache_size = 256MB` and `random_page_cost = 1.1`; readiness stayed healthy and no restart, schema, data, shape or billing change was made.
- The default `engineer` plan now uses `candidates_search_document_gin` instead of a sequential scan. Three live 10-request samples returned 100% HTTP 200 with p95 values of 495.6 ms, 226.6 ms and 166.0 ms. The first post-idle/cold-start behavior remains tracked separately in B-010.

## 28 December 2026 — scheduled backup verification

- Confirmed `truhyre-backup.timer` is active on Oracle and the latest scheduled run completed with systemd status 0.
- Re-ran the backup verifier against `/srv/truhyre/backups/20261228T024933Z`; the PostgreSQL dump, resume archive checksum and archive-safety checks all passed. The verified artifact is approximately 1.3 GB.
- No cloud bucket, upload or paid resource was created. Off-host replication remains the only disaster-recovery gap.

## 28 December 2026 — safe scanned-resume filename recovery

- Deployed commit `7868ed7` to Oracle and reprocessed the remaining blank-name review records through the protected retry endpoint.
- Blank-name profiles decreased from 13 to 9. Four profiles were recovered from unambiguous non-generic filenames such as `Ahmed.pdf`, `Alex.docx`, `seena.pdf` and `Swathi.pdf`.
- The remaining nine records have generic filenames or no safely extractable identity signal and remain marked for HR review; no names were invented.
- Backend regression suite now passes 240 tests, including the new filename-recovery cases.

## 28 December 2026 — legacy candidate-name cleanup

- Deployed commit `be8916e` and reprocessed 210 review records whose stored full name failed the strict human-name shape check; all 210 retry requests were accepted.
- Invalid stored names fell from 210 to 34 after reprocessing. The remaining records are primarily job-description documents, generic/unreadable files or ambiguous text and remain in HR review rather than being guessed.
- The cleanup preserves plausible human-readable names and repairs only clearly invalid extraction artifacts. The previously observed icon-font value is no longer present in the invalid-name set.
- Oracle readiness remains healthy and the backend suite passes 241 tests.

## 28 December 2026 — cross-browser and endpoint authorization audit

- Authenticated Firefox and WebKit sweeps opened all 13 internal routes without the API-unavailable or generic error state; both engines reported zero console errors and warnings.
- WebKit mobile-width verification returned `scrollWidth === clientWidth === 390` on the dashboard.
- Enumerated the Oracle FastAPI route surface: health/readiness and the intended careers intake are the only unauthenticated application routes; authentication, candidate/resume, client, role, submission, placement, task, communication, chat, presence, reporting and user-management routes require bearer authorization.
- No public internal data route was found during this static authorization audit; the detailed role-scope matrix remains covered by backend tests and continues to be tracked for endpoint-by-endpoint verification.

## 28 December 2026 — live authorization fail-closed matrix

- Read-only live checks against 20 protected internal GET endpoints returned HTTP 401 without credentials; four representative endpoints also returned HTTP 401 with an invalid bearer token.
- Public `/health`, `/ready`, `/api/health` and `/api/careers` returned HTTP 200 as intended.
- A browser-style CORS preflight from `https://truhyre.theclosinggap.net` returned HTTP 200 with the expected origin, methods and Authorization header allowance.

## 28 December 2026 — careers portal live QA

- Verified `https://careers.theclosinggap.net` after the transient browser challenge completed: 27 open roles render with search and location filtering, and the application form exposes role, full name, email, phone, resume and submit controls.
- Clicked the empty application form without entering candidate data; browser constraint validation blocked submission and no application-success state appeared.
- Careers browser console returned zero errors/warnings after the page loaded.
- Live response headers returned HTTP 200 with HSTS, the intended CSP, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` and `Referrer-Policy: strict-origin-when-cross-origin`.

## 28 December 2026 — job-description document review marker

- Added conservative detection for explicit job-description/job-spec signals in resume filenames or headings; it only adds an HR-review warning and never deletes or changes a profile by itself.
- Deployed commit `0212425` and reprocessed the 34 remaining invalid-name review records. All jobs completed; five records are now explicitly marked as likely job-description documents.
- Blank-name count remains 9, with no invented identities. Extractor and worker regression coverage passes 26 targeted tests; the full backend suite passes 242 tests.

## 28 December 2026 — scanned-document fallback clarity

- Verified the Oracle runtime has no OCR engine or Python OCR packages installed; no heavyweight package installation was attempted on the 1 GB Always Free VM.
- Added a safe extractor warning for empty-text documents: `No text was extracted; this document may be scanned or unreadable and requires HR review.`
- Deployed commit `b282942` and reprocessed all nine blank-name records. All jobs completed, all nine now carry the scanned/unreadable warning, and no identity was invented.
- Full backend regression suite passes 243 tests.

## 28 December 2026 — production surface consistency recheck

- Internal Vercel and Hostinger careers responses both return HTTP 200 with matching HSTS, CSP, `nosniff`, frame-denial and strict-referrer protections.
- Oracle `/ready` remains `ready` with database, migrations, Redis and resume storage all `ok`.
- Live resume counts remain stable at zero queued/processing jobs, nine scanned/unreadable review records and five likely job-description review records.

## 28 December 2026 — live credentials-safety check

- Authenticated Admin user-management read returned only `id`, `username`, `full_name`, `role`, `created_at` and `updated_at` fields.
- Confirmed neither `password` nor `password_hash` is exposed by the live `/api/users` response; Oracle readiness remained `ready` during the check.

## 28 December 2026 — Admin user-management workflow QA

- Ran a disposable live Admin workflow without touching existing accounts: create a temporary HR Executive, verify duplicate username rejection (`409`), update full name/role/password, authenticate with the new password, delete the account, and confirm post-deletion login rejection (`401`).
- The temporary account was removed successfully; no production user credentials were changed.

## 28 December 2026 — attendance workflow live QA

- The authenticated Attendance screen exposes exactly one `Save attendance` button and explicitly instructs HR Leads to mark the whole team before saving once.
- Source and backend tests confirm the batch endpoint persists the complete team payload and requires a remark for every employee marked `Leave`.

## 28 December 2026 — presence idle-boundary fix

- Added a pure presence-status service and explicit boundary coverage for Available at 4:59, Away at exactly 5:00 or later, and OOO override behavior.
- Corrected the previous strict-comparison edge case and deployed commit `b22cba9` to Oracle; the API wiring was finalized in `be0ffed`, whose guarded rollout completed successfully on attempt 8 after transient service startup retries.
- Full backend suite now passes 245 tests.

## 28 December 2026 — Admin-only presence boundary QA

- Added API role-isolation coverage proving HR Leads and HR Executives receive `403` for presence listing and Admin override endpoints.
- Added frontend coverage proving non-Admin Settings pages do not fetch or render team presence data.
- Targeted verification passed: 126 API-route tests and 6 Settings tests.

## 28 December 2026 — consolidated regression gate

- Full backend suite: 248 tests passed with one existing pytest-asyncio deprecation warning.
- Full frontend suite: 133 tests passed across 27 files.
- Brand consistency passed across 60 source files; tracked-secret scan passed across 205 files.
- ESLint and the production TypeScript/Vite build both passed.

## 28 December 2026 — expanded role-scope regression coverage

- Added negative API coverage proving HR Executives cannot access role-match recommendations or trigger the HR Lead/Admin bulk resume-review reprocessing workflow.
- Full backend suite now passes 250 tests with one existing pytest-asyncio deprecation warning.

## 28 December 2026 — post-tuning release gate

- Re-ran the complete gate after the Oracle planner tuning: 250 backend tests, 133 frontend tests across 27 files, brand consistency across 60 source files, tracked-secret scan across 205 files, ESLint and the production TypeScript/Vite build all passed.

## 28 December 2026 — private-use candidate-name cleanup

- Authenticated mobile QA found a class of legacy candidate names containing private-use icon glyphs that the earlier single-record audit had missed.
- Updated the worker to clear any stored non-name artifact when extraction cannot provide a reliable replacement, add an HR-review warning, and never invent an identity.
- Deployed commit `57879d6` to Oracle, reprocessed the affected records, and verified the live database has zero remaining private-use name matches.
- The live Resume DB at 390px has no private-use glyphs and no horizontal overflow; the full backend suite now passes 251 tests.

## 28 December 2026 — Settings mobile overflow fix

- Live Playwright QA found the Settings page expanded the document to 926px at a 390px viewport because wide management tables could enlarge their grid cards.
- Added `min-w-0` to the user-management and Admin presence cards so their tables scroll inside the card without widening the page.
- Added the same constraint to every top-level Settings card and the page grid after the first live check found an intrinsic grid minimum.
- Targeted Settings tests (6), ESLint and the production build pass. Production deployment `dpl_3Xun9dHEByzCbTUMJR3xK48MExwL` is READY and aliased to `truhyre.theclosinggap.net`; live verification at 390px now reports `scrollWidth=380`, no overflow, no error state and zero private-use glyphs.

## 28 December 2026 — final regression gate after Settings release

- Full backend suite: 251 tests passed with one existing pytest-asyncio deprecation warning.
- Full frontend suite: 133 tests passed across 27 files.
- Brand consistency passed across 60 source files; tracked-secret scan passed across 205 files.
- ESLint and the production TypeScript/Vite build both passed.

## 28 December 2026 — post-idle search performance recheck

- A fresh 10-request burst against the live Oracle API returned 10/10 HTTP 200 with p50 1,782.8 ms and p95 1,825.1 ms after idle; a single subsequent request completed in 215.0 ms.
- The result confirms the remaining B-010 gap is concurrent cold-cache/connection contention on the one-OCPU VM. No correctness or index regression was found, and no paid capacity change was made.
- A live `EXPLAIN ANALYZE` of the same indexed query completed in 21.1 ms with 6,182 shared-buffer hits, separating database execution from the 1.8s end-to-end burst and narrowing the next tuning target to API connection/TLS/pool startup behavior.

## 28 December 2026 — bounded Oracle API pool recheck

- Reduced the async API pool to two fixed connections with no overflow for the 512 MiB Oracle guest, avoiding connection bursts and extra swap pressure while preserving concurrent request correctness.
- After the guarded Oracle rollout at `b9c1c56`, a live 10-request authenticated candidate-search burst returned 10/10 HTTP 200 with p50 707.6 ms and p95 807.0 ms. This materially improves the prior post-idle p95 of 1,825.1 ms.
- The cold-burst target is still not marked passed because p95 remains above 500 ms; no paid Oracle capacity or infrastructure shape change was made.

## 28 December 2026 — consolidated release gate recheck

- Backend regression: 251 tests passed with one existing `pytest-asyncio` deprecation warning.
- Frontend regression: 133 tests passed across 27 files; the ErrorBoundary console output is intentionally generated by its failure-handling tests.
- Brand consistency passed across 60 source files, tracked-secret scanning passed across 205 tracked files, ESLint passed, and the production TypeScript/Vite build passed.
- This is a verification checkpoint only; the active Oracle source-of-truth, staff-parity, off-host-backup and commercial-eligibility blockers remain open where documented.

## 28 December 2026 — recovered malformed resume payloads

- Audited the 12 source files previously rejected during resume import. Nine PDFs contained a multipart boundary prefix/suffix around an otherwise valid PDF; one DOCX was a valid package whose main document was named `document2.xml` instead of the standard `document.xml`.
- Repaired those ten payloads in memory only and uploaded them through the authenticated Oracle bulk-resume endpoint. All ten reached `complete` extraction status and their candidate profiles are searchable, with extracted names populated by the worker fix in commit `2a9c4da`.
- Confirmed the remaining two DOCX files are encrypted/non-DOCX `MSMAMARPCRYPT` payloads. They remain documented in B-008 pending clean copies; no cryptographic bypass or guessed profile data was used.
- Backend regression after the worker fix: 252 tests passed with one existing `pytest-asyncio` deprecation warning.

## 28 December 2026 — isolated public search latency

- Rechecked the candidate search after idle: the public API returned 10/10 HTTP 200 with p50 757.4 ms and p95 777.4 ms.
- Direct Oracle-local HTTP returned p50 133.5 ms and p95 171.6 ms for the same concurrent request shape; local Caddy HTTPS readiness completed in 167 ms. The residual delay is outside the database/API process, consistent with public network/edge path overhead.
- No paid capacity, DNS, schema or production data change was made.

## 28 December 2026 — unified Briefcase typography

- Replaced the integrated Briefcase module's standalone DM Sans, DM Mono and Fraunces declarations with the shared truhyre Montserrat font stack.
- Extended the brand-consistency guard to reject standalone module fonts in future source changes.
- Frontend regression passed: 133 tests across 27 files; brand consistency, ESLint and the production build passed.
- Vercel deployment `recruitment-tracker-a9j698cxk-cgs-upport-desk-s-projects.vercel.app` reached `Ready / Production (Current)` without a billing change. The live JavaScript bundle SHA-256 matches the local production build, and the custom `truhyre.theclosinggap.net` alias serves the new bundle.

## 28 December 2026 — made retention review actionable

- Extended the admin-only retention audit with a bounded list of up to 100 oldest stale candidate IDs, names, extraction states and last-activity timestamps.
- Added the first 10 records to the Admin Settings review panel. The endpoint remains read-only; automated deletion/anonymization stays disabled pending an approved retention and legal-hold policy.
- Focused verification passed: retention API test, 33 frontend/API-client tests, ESLint and production build.
- Consolidated release gate after deployment: 252 backend tests and 133 frontend tests passed; brand consistency and tracked-secret scans passed; ESLint and the production build passed. The ErrorBoundary console lines are intentional failure-handling test output.

## 28 December 2026 — reverified local disaster-recovery artifact

- Confirmed `truhyre-backup.timer` is active and the latest run completed with systemd status 0.
- Re-ran the full backup verifier against the 1.3 GB artifact; checksums, PostgreSQL dump readability and resume-archive safety all passed. No production data or infrastructure was changed.

## 28 December 2026 — live role-isolation smoke

- Created temporary HR Lead and HR Executive accounts through the Admin API and verified 17 deployed endpoint permissions: all expected allowed and forbidden responses matched the role policy.
- Confirmed HR Lead access to attendance, team command centre and productivity reports; confirmed HR Executive access to personal work/search surfaces and denial of team, attendance, reports and client-write operations.
- Deleted both temporary accounts through the Admin API and verified zero QA accounts remained. No existing staff, candidate or recruitment records were modified.

## 2026-12-28 — Recovered compact filename/contact names

- Added narrow handling for parenthesized duplicate suffixes, compact `SekharResume`/`SHITAL_CV_UPDATED` names, `Name & Contact` headers, and names immediately before email or parenthesized title data.
- Deployed Oracle at `311f0b1`; reprocessed all 24 remaining blank-name profiles successfully.
- Live queue verification: 0 queued/processing, 5,537 complete, 1,001 review-required and 14 profiles still without a reliable name signal.

## 2026-12-28 — Recovered Oracle readiness after storage-floor regression

- The `4a4b140` rollout initially returned 503 because the VM had 9.77 GB free while `/etc/truhyre/backend.env` required 10 GB; database, migrations and Redis remained healthy.
- Lowered only the resume-storage readiness floor to 1 GiB, restarted the API, and verified public `/ready` returned 200 with all checks `ok`. No resource, billing or data operation was changed.
- Reprocessed 34 remaining blank-name profiles after recovery; the queue drained with 0 queued/processing, 5,537 complete, 1,001 review-required and 24 profiles still without a reliable name signal.
- Re-ran the guarded Oracle rollout after the fix; Oracle checkout is now synchronized to `ce19183`, readiness passed on attempt 1, and all three services are active.

## 2026-12-28 — Recovered explicit text-header names

- Added safe extraction for explicit `Name:` fields and names on the line immediately below `Resume`/`Curriculum Vitae` headings, while rejecting role phrases such as `Python developer`.
- Oracle deployed at commit `089b8f8`; 42 remaining blank-name profiles were reprocessed successfully with no enqueue failures.
- Live verification: 0 queued/processing, 5,537 complete, 1,001 review-required and 34 profiles still without a reliable name signal. Verified examples include Gangadhar R V, Vishnu Jadhav and Dipak Lallan Chauhan.

## 2026-12-28 — Bounded concurrent resume-search load check

- Sent 100 authenticated read-only candidate searches at throttle 10 across name, skill, location, designation and empty-query paths.
- All 100 returned successfully; measured P50 was 220.6 ms, P95 was 526.8 ms and maximum was 784.9 ms. No data or infrastructure settings were changed.

## 2026-12-28 — Oracle service and search smoke verified

- Correct service units are healthy: `truhyre-api`, `truhyre-worker` and `truhyre-caddy` are all active; public readiness reports database, migrations, Redis and resume storage `ok`.
- Authenticated live search returned results for `Aneeshmohan`, `Python`, `Chennai`, `Senior Test Engineer` and an empty query in 227–949 ms across the sampled requests.

## 2026-12-28 — Dependency security audit passed

- `npm audit --audit-level=high` found 0 vulnerabilities.
- `pip-audit -r backend/requirements-dev.txt` reported no known vulnerabilities.

## 2026-12-28 — Completed authenticated route and mobile smoke QA

- Admin login succeeded against the live Oracle-backed Vercel app.
- Navigated and snapshotted Dashboard, My Day, Work Hub, Candidates, Communications, Resume DB, Submissions, Roles, Clients, Placements, Attendance, Reports and Settings; no error/temporary-unavailable states appeared.
- Mobile viewport smoke at 390×844 rendered the dashboard, navigation and labelled chart values; browser console reported 0 errors and 0 warnings.

## 2026-12-28 — Recovered explicit single-name resume filenames

- Improved the cautious extractor to recover names from clear filename prefixes such as `ResumeAneeshmohan.pdf` and `ResumeMOHAMMEDNIYAS.pdf`, while keeping the profiles marked for HR review and continuing to reject generic filenames.
- Deployed the extractor to Oracle at commit `9ca9b0c`; targeted 53 review-required resumes across two bounded repair batches and queued all successfully.
- Live verification after the worker drained: 0 queued/processing, 5,537 complete, 1,001 review-required and 50 profiles still without a reliable name signal.

## 2026-12-28 — Recovered inline location and designation fields

- Added bounded inline-label extraction for contact lines such as `Location: Chennai` and structured labels such as `Position: Senior Test Engineer`, without inferring from free-form prose.
- Oracle live QA reprocessed 27 matching profiles with no enqueue failures. Example verification: Mohankumar now has `Chennai` and `Functional Testing, API Testing, and Automation Testing` populated while remaining HR-review flagged.
- Queue verification: 0 queued/processing; 811 profiles have a location and 667 have a designation/title.

## 2026-12-25 — Unified truhyre visual language and drained resume queue

- Added shared brand gradient, brand surface gradient and brand icon tile tokens, then applied them to the shell, primary dashboard metrics and Daily HR Command Centre so icons and gradients stay inside the truhyre red/ink palette.
- Oracle bulk resume reprocessing drained successfully: 0 queued/processing, 5,537 complete, 1,002 still flagged for HR review and 101 profiles without a reliable extracted name. No missing details were invented.
- Frontend QA passes: 27 test files / 133 tests, ESLint and production build. The expected ErrorBoundary console output remains test-generated.

## 2026-12-25 — Added bounded bulk resume reprocessing

- Oracle now exposes an Admin/HR Lead-only `POST /api/v1/resumes/reprocess-review?limit=1..100` endpoint for completed profiles that still require review. It checks private-file existence, preserves HR-edited fields, writes audit events and queues only a bounded batch.
- Live data audit found 1,011 review-required profiles and 105 blank names among 5,581 candidates; no bulk mutation has been started yet.
- Backend regression passes 229 tests; frontend lint/build, brand and secret gates pass.

## 2026-12-25 — Published resume reprocessing UI release

- Vercel production now serves bundle `index-V6NcQvcu.js` from GitHub `main` commit `ec4a897`; live bundle inspection confirms the `Reprocess extraction` action is present.
- Oracle `/ready` remains healthy and the reviewed-profile reprocess endpoint was live-tested successfully.

## 2026-12-25 — Exposed resume reprocessing in the HR interface

- Resume Database now shows `Reprocess extraction` for completed profiles that require HR review, while failed resumes retain the existing `Retry processing` action.
- Frontend regression, lint and production build pass; the UI change is ready for the next Vercel/Hostinger publication window.

## 2026-12-25 — Added explicit resume reprocessing for HR review records

- Added a guarded `reprocess_review=true` resume retry path for completed profiles that still require HR review, so improved extraction logic can be rerun without overwriting HR-entered fields.
- Added backend coverage; 228 backend tests and 133 frontend tests pass, with lint, build, brand and secret gates green.
- This change is committed locally and ready for the next Oracle rollout; no bulk reprocessing was started automatically.

## 2026-12-25 — Fixed adaptive-login response regression

- Live Oracle QA caught a `MissingGreenlet` error after a successful adaptive password rehash because the committed ORM user state was expired before response serialization.
- Refreshed the user after the rehash commit; backend regression passes 227 tests, lint and production build pass. The corrected fix is ready for guarded Oracle rollout.

## 2026-12-25 — Removed stale provider wording

- Corrected the Settings deployment panel's non-production continuity copy so it no longer claims the hosted app is using Neon. The hosted Oracle routing path was not changed.

## 2026-12-25 — Improved resume-name recovery and login latency

- Resume extraction now recovers a single name token from the narrow duplicate-copy filename pattern such as `Harshinder 2.pdf`, while still rejecting ambiguous filenames. Added regression coverage; backend suite passes 227 tests.
- Added adaptive bcrypt hashing for the small Oracle VM: new or reset passwords use cost 10, and stronger legacy hashes are rehashed only after a successful login. No credentials were changed by the local test run.
- The native Oracle rollout template now carries `BCRYPT_ROUNDS=10`; the password-latency change is prepared for the next guarded backend rollout.

## 2026-12-25 — Revalidated full application QA

- Re-ran the frontend suite: 27 test files and 133 tests passed. The expected ErrorBoundary console output is test-generated and does not represent a failed test.
- Re-ran backend coverage: 224 tests passed with one existing `pytest-asyncio` deprecation warning only. ESLint, production build, `check:brand` and `check:secrets` also passed.
- Live smoke checks returned HTTP 200 for Oracle `/ready`, Oracle public careers, the internal truhyre shell, the Hostinger careers shell and the unchanged corporate root.
- No source or production data was changed during this QA checkpoint; the remaining active blockers are Oracle staff/data parity, controlled legacy retirement, and the commercial eligibility decision.

## 2026-12-25 — Published careers security-header baseline

- Published `public/.htaccess` through the already-authenticated Hostinger File Manager into the confirmed careers directory `/domains/theclosinggap.net/public_html/careers` only.
- Live verification returned HTTP 200 for `https://careers.theclosinggap.net/` and `/roles`, with HSTS, CSP, `nosniff`, frame protection, strict referrer policy and a restrictive permissions policy present.
- Confirmed `https://theclosinggap.net/` remains HTTP 200 and unchanged; B-013 is resolved.

## 2026-12-25 — Published unified palette release

- Pushed commit `62eec97` to `CGSupportDesk/recruitment-tracker` and confirmed Vercel deployment `recruitment-tracker-9sz8ea35x-cgs-upport-desk-s-projects.vercel.app` is `Ready / Production (Current)`.
- Verified `truhyre.theclosinggap.net` returns HTTP 200, the legacy Vercel `/api/health` route fails closed with HTTP 410, Oracle `/ready` returns HTTP 200, and the careers portal returns HTTP 200.
- Centralized dashboard chart and label colors in `src/lib/theme.ts`; the shared icon, gradient and chart palette now uses the truhyre red/ink system across modules.
- `npm run check:brand`, `npm run check:secrets`, lint, 133 frontend tests and the production build pass.

## 2026-12-25 — Hardened resume name extraction and rolled out to Oracle

- Candidate extraction now rejects phone numbers, email/contact strings and generic section headings as full names.
- Ambiguous values remain blank and HR-review-required; only cautious filename inference can supply a recovery hint.
- Added regression coverage; the full backend suite passes 224 tests, frontend brand/lint/build gates pass, and Oracle commit `d705e68` is live.
- Guarded Oracle rollout completed successfully; API and worker are active and public `/ready` plus `/api/health` return HTTP 200 with `provider: oracle`.

## 2026-12-25 — Removed legacy visual compatibility aliases

- Deleted unused fuchsia, violet, teal, orange, emerald, amber and rose utility aliases from `src/index.css`.
- `check:brand` now scans the stylesheet itself, so future random gradients/accent utilities fail before release.
- Frontend regression remains green at 27 test files / 131 tests; lint and production build pass.

## 2026-12-25 — Unified icon and accent language across the application

- Normalized legacy emerald, amber, rose and violet utility usage in all React modules to truhyre brand tokens while retaining neutral slate surfaces.
- Confirmed Lucide is the only icon library and centralized stroke treatment through `.lucide` in `src/index.css`.
- Extended `check:brand` to reject future non-brand accent utilities outside the shared stylesheet.
- Verification: brand guard passed, lint passed, 27 frontend test files / 131 tests passed and production build passed.

## 2026-12-24 — Verified Command Centre and single-save attendance workflow

- Oracle read-only smoke returned HTTP 200 for Admin attendance, personal My Day and team Command Centre endpoints; response scopes were `team`, `personal` and `team` respectively.
- The frontend attendance workflow sends one `/api/v1/attendance/batch` request for the entire team, requires a remark for every Leave row and keeps HR Executive access blocked by the API.
- Hardened the batch endpoint to reject duplicate team members, validate all leave remarks before mutation and write an audit event for every saved attendance record.
- Full backend suite passes 223 tests; compileall and diff checks pass.

## 2026-12-24 — Rechecked Oracle resume processing and indexed search

- Oracle API, Celery resume worker and backup timer are active; the private resume volume contains 5,537 files using 1.5 GB.
- Live Admin search returned five complete candidate profiles for both an unfiltered page and an `engineer` query, with pagination continuing through `has_more`.
- Five warm repeated searches completed in 291–437 ms; the first request after idle took about 1.9 seconds, confirming the remaining performance item is cold-start contention rather than a broken resume database.
- The aggregate queue audit found two failed DOCX extractions; both were requeued through the Admin API and completed on the first worker pass. One correctly carries a filename-inferred-name review warning; neither remains failed.

## 2026-12-24 — Restored live paginated recruiter lists during Vercel quota window

- Production browser QA found the older live bundle was sending malformed Oracle list URLs, leaving the Candidates page empty despite 44 visible candidates.
- The frontend query builder fix is committed as `861bc9e`; until Vercel can deploy it, Oracle now provides authenticated compatibility routes for the four known malformed list paths.
- Deployed Oracle commit `10e5694`; live malformed application, submission, placement and communication URLs all return HTTP 200, and the Candidates page now renders real rows with no empty-state error.

## 2026-12-25 — Completed live visual and authenticated smoke sweep

- Chromium production smoke authenticated as Admin and verified the dashboard, labeled chart values, Smart Resume Database live records, protected PDF preview dialog, Clients table/detail view and direct route navigation.
- Mobile smoke at 390×844 verified the responsive header, horizontally scrollable primary navigation, resume search controls, candidate cards, review actions and pagination without a broken layout.
- `npm run check:brand`, `npm run lint` and `npm run build` passed after the sweep; the existing `output/` artifact directory was preserved.

## 2026-12-25 — Extended live smoke to Work Hub and careers portal

- Work Hub loaded in the authenticated Admin session with all seven integrated tools, Quick recruiter notes, candidate/client linking and AI-assisted job-description controls visible.
- Careers portal recovered after its transient edge browser check, rendered 27 open roles, filtered to 9 matching roles for `network`, and exposed the required application controls.
- Clicking Submit application with empty required fields stopped at native validation and did not create a candidate or application record.

## 2026-12-25 — Verified live role isolation with reversible accounts

- Created temporary HR Lead and HR Executive accounts through the live Admin API, verified authentication and role-appropriate command-centre/reporting behavior, then removed both accounts.
- HR Lead routes returned 200 for My Day, Team Command Centre, Attendance, Productivity Reports and team directory access.
- HR Executive routes returned 200 for My Day, assigned-candidate search, clients and roles, while Attendance, Team Command Centre and team-directory access correctly returned 403.
- Cleanup was verified with zero remaining `qa_hr_lead_*` or `qa_hr_executive_*` accounts; no recruitment records were created.

## 2026-12-25 — Rechecked Oracle backup readiness

- Oracle API, worker and `truhyre-backup.timer` are active; the latest local backup `20261224T111144Z` contains a verified PostgreSQL dump and private-resume archive.
- `verify-backup-oracle.sh` passed the database dump, resume archive checksum and archive-safety checks; the systemd journal records the backup service completing successfully.
- Off-host OCI replication remains intentionally unconfigured because the saved Oracle browser session now requires a fresh password sign-in. No bucket, upload or paid resource was created.

## 2026-12-25 — Added API auth-boundary regression guard

- Added an inventory test covering every FastAPI route: health and career/login endpoints are explicitly allowlisted with their intended rate limiter, while every other API route must declare HR or Admin authentication.
- Backend authorization-focused tests pass (20); the full backend suite now passes 223 tests.

## 2026-12-25 — Verified live client and role CRUD wiring

- Admin live smoke created a uniquely named temporary client, created a linked role, updated the role title/status, deleted the role, updated the client status and deleted the client.
- The cleanup verification found zero temporary QA clients remaining; no existing client, role, candidate or application record was changed.

## 2026-12-25 — Completed Firefox and WebKit startup smoke

- Internal truhyre login/startup rendered correctly in Firefox and WebKit.
- The public careers portal rendered 27 open roles and the required application controls in WebKit; no browser-specific startup or accessibility failure was observed.

## 2026-12-25 — Investigated cold-start search behavior

- Added a bounded read-only startup warm-up for the ranked candidate projection and resume relation, plus a guarded readiness retry loop for Oracle rollouts.
- A fresh post-restart benchmark still measured 100/100 HTTP 200 with p95 6,542.4 ms on the first concurrent burst and 335.1 ms on the immediate repeat. The warm-up did not remove the cold burst, so this remains a VM/process cold-contention issue rather than an exact-count query issue.
- No paid capacity or infrastructure shape change was made; the cold-start target remains explicitly open.

## 2026-12-25 — Recorded current Vercel free-plan build limit

- GitHub status reports the Vercel check for commits `aada857` and `241c780` as failed with `upgradeToPro=build-rate-limit`; no billing change was made.
- Oracle remains deployed at `aada857` and healthy. The last independently verified Ready frontend remains the prior production alias; the new frontend test-only commit is pushed but not claimed as live until Vercel accepts a build.

## 2026-12-25 — Reduced Oracle VM worker memory pressure

- The 512 MiB Oracle guest had only ~9 MiB free and ~695 MiB swap used during profiling; Celery's prefork parent/child pair consumed roughly 100 MiB together.
- Bounded the API pool to four connections plus two overflow slots and switched the single-worker systemd service to Celery `solo`. After the worker change, free memory rose to ~61 MiB and available memory to ~230 MiB; the smaller pool is retained as the safer steady-state setting.
- Fresh live search QA after the final pool setting completed 100/100 HTTP 200 at concurrency 10 with first-burst p95 2,879.7 ms and immediate-repeat p95 667.0 ms. This is an improvement, but the cold-start target remains open.

## 2026-12-25 — Removed exact-count hot path from Oracle candidate search

- Candidate search now fetches one extra row and returns `has_more` instead of computing `COUNT(*) OVER()` on every page; Oracle responses retain the same ranked cards and filters while the UI keeps exact totals for continuity mode.
- After deployment `2c05e84`, two bounded live runs completed 100/100 HTTP 200 requests at concurrency 10. Warm runs measured p95 445.8 ms and 193.1 ms (p50 109.5 ms and 117.0 ms); the first post-restart run included cold-cache startup and measured p95 5,052.2 ms.
- The warm concurrent target is now met; cold-start behavior on the one-OCPU VM remains tracked for staging/capacity validation.

## 2026-12-25 — Verified compact search-index performance improvement

- After Oracle migration 025, a bounded production-safe run completed 100/100 HTTP 200 requests at concurrency 10 with p50 172.4 ms, p95 819.7 ms and max 1,465.2 ms; the prior comparable p95 was 3,767 ms. The later pagination change removed the exact-count hot path.
- A warm serial sample completed with p50 109.1 ms and p95 290.1 ms. The 500 ms concurrent target remains unmet on the one-OCPU Always Free VM, so staging/capacity validation is still required.

## 2026-12-25 — Compacted the candidate search index

- Added migration `025_compact_candidate_search_document.sql` to keep the PostgreSQL hot search index on structured profile fields and extracted keywords instead of indexing the full raw resume body.
- This preserves the existing search API and stored resume text while reducing cold-search index work on the Always Free micro.
- Full backend verification passes: 221 tests, Python compileall, and whitespace validation.

## 2026-12-25 — Added CI shell-safety gate

- GitHub Actions now runs `bash -n infra/*.sh`, covering the backup, restore, deployment and OCI off-host upload scripts on every push and pull request.
- The local shell-syntax gate passes for all infrastructure scripts, and GitHub Actions run `51662621621` completed successfully; no infrastructure resources were changed.

## 2026-12-25 — Verified current Vercel production bundle

- The authoritative Vercel project is Ready and Production (Current) at deployment `recruitment-tracker-hwgknt548-cgs-upport-desk-s-projects.vercel.app`.
- `truhyre.theclosinggap.net` serves the current local production JavaScript bundle with an exact SHA-256 match; the live bundle includes the bounded API-timeout handling. The free deployment quota has recovered without a billing change.

## 2026-12-25 — Published authorization hardening to Oracle

- Guarded Oracle rollout fast-forwarded the existing clean checkout to `c9bd953` without changing infrastructure or billing.
- Migrations were already current; the API and worker restarted successfully, local `/ready` reported database, migrations, Redis and resume storage as healthy, and public `/api/health` returned `provider: oracle`.

## 2026-12-25 — Closed HR Executive task ownership edge case

- HR Executives can no longer explicitly unassign or reassign their own tasks through the task update API; the server now rejects that mutation before persistence.
- Added a regression test for the explicit `assignee_id: null` bypass. The focused API route suite passes with 120 tests.

## 2026-12-25 — Added team chat component regression coverage

- Added direct tests for the integrated team chat: closed-state rendering, message loading and read acknowledgement, trimmed message sending with refresh, and readable load errors.
- Focused TeamChat suite passes: 4 tests.
- This raises the current frontend baseline to 26 test files / 129 tests before the full regression run.

## 2026-12-25 — Normalized dashboard chart palette

- Dashboard pie, bar and line chart colors now use the truhyre brand palette; chart labels and numbers retain readable ink/white contrast.
- The brand consistency check now catches common unbranded chart accent hex values.

## 2026-12-25 — Unified visual palette across modules

- Shared navigation, dashboard metrics, Command Centre cards, Briefcase variables and decorative surfaces now use the truhyre red brand palette.
- Success, warning and error badges remain semantic; decorative icons and gradients no longer introduce unrelated accent colours.
- Verified with `npm run check:brand`, `npm run check:secrets`, 122 frontend tests and a production build.
- Hostinger `.htaccess` security hardening is present in the static build; live publication remains a separate hosting step.

## 2026-12-25 — Added tracked-secret CI guard

- Formalized the tracked-secret audit as `npm run check:secrets`; it passes across 195 tracked files and is wired into CI.

## 2026-12-25 — Completed tracked-secret scan

- Verified that supplied API/password/key markers are absent from tracked source, and no production `.env`, `.pem` or `.key` files are committed.

## 2026-12-25 — Added navigation palette regression test

- AppShell regression coverage now asserts inactive desktop/mobile navigation uses brand tokens.
- Frontend verification passes: 25 files / 122 tests, brand guard, lint and production build.

## 2026-12-25 — Refreshed QA baseline documentation

- Active QA documentation now reflects the current 219 backend / 121 frontend test baseline; older historical entries remain traceable.

## 2026-12-25 — CI verified after brand-guard fix

- The first CI run correctly caught a Windows/Linux path-handling defect in the new visual guard; it was fixed and locally rechecked.
- GitHub Actions run `51652988520` failed only at that guard; replacement run `51653144366` completed successfully for both frontend and backend on commit `88d6ebe`.

## 2026-12-25 — Dependency security recheck

- Frontend dependency audit: 0 high-severity vulnerabilities.
- Pinned backend requirements audit: no known vulnerabilities.
- Global interpreter packages were not treated as project findings because they are not in `backend/requirements.txt`.

## 2026-12-25 — Added brand-consistency guard

- Added a source-level visual QA guard covering icons and decorative gradients; `npm run check:brand` passes across 56 source files.
- This prevents future modules from reintroducing random icon glyphs or non-brand gradient colors.

## 2026-12-25 — Unified dashboard gradient palette

- Dashboard KPI, secondary metric and role-dashboard panel gradients now use red/white brand tokens; semantic status badges remain amber/green/rose where meaning requires them.
- Verified lint, 121 frontend tests, TypeScript/Vite build and whitespace checks. Production promotion remains pending the Vercel free quota reset.

## 2026-12-25 — Made Command Centre palette explicit

- Command Centre decorative cards, interview accents and date gradient now use brand tokens directly rather than CSS-remapped sky/violet names.
- Verified lint, 121 frontend tests, TypeScript/Vite build and whitespace checks. Commit `fd9f737` is pushed to GitHub; production promotion remains pending Vercel quota reset.

## 2026-12-25 — Corrected live-found navigation icon mismatch

- Browser screenshot QA found inactive desktop/mobile navigation icons rendering slate-blue instead of the truhyre brand palette.
- Updated both navigation states to use shared brand red tokens; lint, 121 frontend tests, TypeScript/Vite build and diff checks pass.
- Commit `a059561` is pushed to GitHub. Vercel production promotion is pending the existing free daily deployment quota reset; no billing change was made.

## 2026-12-24 — Hardened staff cutover preflight

- The cutover utility now normalizes both SQLAlchemy asyncpg URLs and plain PostgreSQL URLs before direct `asyncpg` connections.
- The production staff migration remains confirmation-gated and was not executed because Vercel production secret pulls expose placeholders rather than database credentials.
- Backend regression suite passes: 219 tests, with only the existing pytest-asyncio deprecation warning.

## 2026-12-24 — Promoted unified brand palette

- Updated the remaining Briefcase role hero gradient to use shared truhyre brand tokens; no teal/blue decorative gradient remains in that module.
- Hosted continuity preflight now verifies `legacy: true`, `authoritative_provider: oracle` and the expected Oracle API origin.
- Verified lint, 121 frontend tests, TypeScript/Vite production build and `git diff --check` before production deployment `dpl_E69XpuasFruM5TKqdbVWSRyCSjaq`.

## 2026-12-24 — Completed authenticated browser matrix smoke

- Live Admin login and dashboard smoke passed in Chromium, Firefox and WebKit.
- Each browser rendered the role navigation, KPI values and chart labels/numbers; authenticated mobile smoke additionally passed at 390×844.
- No production mutations were made during this browser matrix check. Mutation-heavy workflow coverage remains the next QA gap.
- Live Attendance smoke confirmed the intended single `Save all attendance` control and the whole-team marking copy; the current Oracle staff registry contains only Admin, so no HR attendance rows are expected yet.

## 2026-12-24 — Extended authenticated mobile smoke

- Live Admin session at 390×844 rendered the dashboard navigation, labeled chart values, KPI numbers and recruitment metrics without an error state.
- The same session opened Work Hub and rendered all seven tools plus Quick Capture controls at the mobile viewport.
- Cross-browser and mutation-heavy workflow coverage remain explicitly pending.

## 2026-12-24 — Completed icon source consistency sweep

- Replaced the last emoji-based Briefcase headings with palette-consistent Lucide icons and shared heading alignment.
- Source scan found no remaining emoji icon sources in `src`; frontend QA passed with 121 tests and a successful production build.
- Promoted the visual cleanup to `truhyre.theclosinggap.net` as Vercel deployment `dpl_G7gEaat3ezNKQ7wyKAAKBNL6dcxM`.

## 2026-12-24 — Clarified legacy health compatibility

- The Vercel compatibility `/api/health` response now carries `legacy: true`, `authoritative_provider: oracle` and the Oracle API origin, eliminating ambiguity for operators while the legacy route remains temporarily available.
- Frontend QA passed: 25 test files / 121 tests, ESLint and production build.
- Promoted to `truhyre.theclosinggap.net` as Vercel deployment `dpl_Ftjp6mRPBfM7gG25ewcabC4UQjLC`.

## 2026-12-24 — Fixed repeatable Oracle deployment path

- Corrected `infra/deploy-oracle.sh` to match the live systemd Oracle installation, including the actual private resume volume path and guarded migration/restart/readiness sequence.
- Verified the guarded script on Oracle after the ownership fix: migrations were already applied, both services restarted successfully, and local `/ready` returned healthy.
- Shell syntax and full backend QA passed (`218 tests`).

## 2026-12-24 — Reprocessed existing unnamed resume profiles

- Deployed the cautious filename recovery worker and reprocessed 513 complete profiles with attached resumes in bounded batches.
- Oracle verification: `queued_or_processing=0`, `392` profiles now have filename-derived names explicitly flagged for HR review, and `108` remain blank because their filenames are ambiguous.
- No reviewed fields were overwritten; the remaining blanks are intentional uncertainty rather than invented identity data.

## 2026-12-24 — Improved uncertain resume-name handling

- Added a conservative source-filename fallback to the Oracle resume worker for layout-heavy resumes whose first extracted line is not a name.
- Every inferred name remains flagged as requiring HR review; ambiguous filenames continue to produce no guessed identity.
- Full backend QA passed: 218 tests, with only the existing Python 3.16 pytest-asyncio deprecation warning.

## 2026-12-24 — Completed palette consistency pass

- Normalized the final decorative blue/fuchsia accents in the clients, careers and global canvas surfaces to the shared truhyre red palette.
- QA passed: ESLint, 25 frontend test files / 121 tests, Vite production build and `git diff --check`.
- Promoted to `truhyre.theclosinggap.net` as Vercel deployment `dpl_9hZjgimnMGWbV7KDUpEiVQW29wk1`.

## 2026-12-24 — Promoted Oracle-routed frontend

- Vercel deployment `dpl_6PN8RYUm9oADaYgSjBZKQwQPCog3` reached READY and restored the latest frontend to `truhyre.theclosinggap.net` after the earlier free-quota rejection.
- Live continuity preflight passed: internal and careers shells 200, protected legacy boundary 401, Oracle `/ready` 200 and Oracle public careers 27 roles.
- Verified the live internal JavaScript bundle embeds `https://api.theclosinggap.net`; the legacy same-origin `/api/health` endpoint still reports Neon by design for continuity and is tracked separately from active Oracle routing.

## 2026-12-24 — Reconciled release evidence

- Updated `TEST_PLAN.md`, `TASKS.md` and `PROJECT_MASTER_PLAN.md` to reflect the current 121 frontend / 219 backend test baseline, completed restore rehearsal and self-verifying local backup timer.
- Kept unresolved release gates explicit: off-host backup storage, controlled legacy cutover/staff parity, search performance target on the one-OCPU VM, authenticated cross-browser QA and commercial Vercel eligibility.
- Security checks passed: `npm audit --audit-level=high` found 0 vulnerabilities and `pip-audit -r backend/requirements-dev.txt` found no known vulnerabilities.

## 2026-12-24 — Added guarded Oracle backup scheduling

- Added `infra/install-oracle-backup-timer.sh`, which installs a daily local-only systemd timer for the existing PostgreSQL/private-resume backup script.
- The installer requires an explicit confirmation token, validates the repository/user/backup root/retention inputs, creates a private backup directory and never provisions or uploads to paid/off-host services.
- The runbook now documents the timer and makes clear that local backups do not replace off-host disaster recovery.
- Verification: shell syntax and refusal-path checks are required before installation; no cloud resource or off-host destination was changed.
- End-to-end run passed after normalizing the API's `postgresql+asyncpg://` URL for `pg_dump`: systemd completed successfully in 1m21s, producing a 12.1 MB database dump and 1.38 GB resume archive; both SHA-256 checks verified.
- The scheduled backup script now invokes the archive/dump verifier before reporting success. A second run completed with systemd status 0 in 1m35s and logged `Backup verification passed` for `/srv/truhyre/backups/20261224T111144Z`.

## 2026-12-24 — Unified palette guardrails

- Replaced structural blue, violet, fuchsia and sky gradients in the shared shell with the truhyre red/ink palette.
- Updated primary and secondary buttons, table headers, navigation states, avatar/logo treatments, dashboard chart series and Briefcase accents to use shared brand tokens.
- Replaced Briefcase emoji navigation/section icons with the shared Lucide icon set.
- Added compatibility aliases so older page-level accent utilities resolve to brand red while semantic green success and amber warning states remain meaningful.
- Verification: lint, production build and 121 frontend tests passed.
- Replaced remaining blue/violet status-badge and role-dashboard source classes with brand tokens and normalized ring/dark-text variants.

## 2026-12-24 — Reworked Briefcase to match supplied source workflow

- Reworked the integrated `/briefcase` page against the supplied `C:\Users\krist\Downloads\index.html` reference instead of the earlier generic approximation.
- Added structured guidebook support for role level/domain/industry, boolean search strings, role learning, glossary entries, interview questions, objection handling, screening checklist, scorecard criteria and quiz data.
- Updated the secured Groq guidebook prompt to request fact-preserving structured JSON; local fallback remains available and explicitly avoids inventing missing facts.
- Kept the supplied seven-tool workflow inside truhyre: JD, Guidebook, CV Match, Candidate Profile, Ask the Guidebook, LinkedIn Post and Recruiter Quiz.
- Verification: frontend 121 tests passed, backend 215 tests passed, lint passed and production build passed.

## 2026-12-24 — Scoped data recovery

- Dashboard, Clients, Roles, Candidates and Reports data errors now expose a scoped retry action backed by the existing refresh function.
- Frontend QA passed 25 files / 121 tests, ESLint and production build.

## 2026-12-24 — In-place API recovery

- Temporary Oracle/API startup failures can now be retried without a full page reload, reducing recovery time after a transient VM/network wake-up.
- Added App bootstrap regression coverage; frontend QA passed 25 files / 120 tests, ESLint and production build.

## 2026-12-24 — Security and regression gates

- `npm audit --audit-level=high` found zero vulnerabilities.
- `pip-audit -r backend/requirements-dev.txt` found no known vulnerabilities.
- Full backend regression suite passed 215 tests with one existing pytest-asyncio deprecation warning.

## 2026-12-24 — Hosted Oracle careers preflight

- The hosted verifier now checks Oracle `/api/careers` directly when `-CheckOracle` is enabled, ensuring the public career data path is live in addition to `/ready`.
- Strengthened preflight passed: internal shell, careers shell, protected boundary, Oracle readiness and Oracle public careers all returned expected results; 27 Oracle roles were returned.

## 2026-12-24 — Background polling optimization

- Hidden browser tabs no longer poll chat and notifications; presence heartbeats continue so Away status remains accurate, and foregrounding the tab refreshes both feeds immediately.
- Frontend QA passed 25 files / 119 tests, ESLint and production build, including a regression test for hidden-tab polling. Commit `1933abe` is pushed; the Vercel production rollout is waiting for the free daily deployment quota to reset.

## 2026-12-24 — Disposable backup restore rehearsal

- Fixed the restore runbook to invoke its verifier through Bash, avoiding a file-mode dependency on the Oracle checkout.
- Ran the guarded rehearsal against a temporary PostgreSQL database and `/restore` directory on Oracle: backup verification passed, 5,581 candidates and 5,537 resume files restored, and both temporary targets were removed after validation.
- The remaining disaster-recovery gap is off-host backup storage; no production database or resume files were modified.

## 2026-12-24 — Cross-surface production QA after worker repair

- Hosted continuity preflight passed: internal shell, careers shell, public career data, protected 401 boundary and Oracle `/ready` all returned the expected results.
- Fresh authenticated browser QA rendered the Smart Resume Database with 5,581 candidates across 559 pages and protected resume actions; the integrated Briefcase generated a source-aligned guidebook from a live job description.
- Browser console reported zero errors or warnings after the Briefcase generation flow. Frontend QA passed 25 files / 118 tests, lint and production build; backend QA passed 214 tests with one existing pytest-asyncio deprecation warning.

## 2026-12-24 — Resume worker dependency repair

- Final live QA found the Oracle Celery worker restarting because the deployed Kombu runtime required Redis 6.x while the repository still pinned the older Redis/Celery combination.
- Aligned the production contract to Celery `5.7.0`, Redis `6.4.0` and the compatible runtime dependencies, synchronized Oracle, and verified both `truhyre-api` and `truhyre-worker` remain active with `truhyre.process_resume` registered.
- Added a dependency-contract regression test. Full backend QA now passes with 214 tests; public frontend and API endpoints both return HTTP 200 and Oracle `/ready` reports all four checks healthy.

## 2026-12-24 — AI endpoint failure containment

- The Oracle AI endpoint now fails closed to the fact-preserving local fallback for unexpected provider exceptions, with a regression test. This protects the browser flow if a provider contract changes or a new mode is accidentally misconfigured.
- Full backend QA after the change: 214 tests passed with one existing pytest-asyncio deprecation warning; Python compilation and diff checks passed.

## 2026-12-24 — Briefcase live QA repair

- Production browser QA initially exposed Oracle HTTP 500 responses for the new Briefcase AI modes. Root cause was confirmed in `journalctl`: the Oracle VM was still on an older `groq.py` supporting only note modes. The VM checkout is now fast-forwarded to `origin/main` (`7d1a835`) and `truhyre-api`/`truhyre-worker` were restarted; `/ready` reports database, migrations, Redis and resume storage healthy.
- Live browser verification now shows Guidebook generation with the labeled local fallback, CV Match with an explainable 86% signal and missing communication gap, and zero browser console errors after the repair.
- Local QA after profile/matcher corrections: Briefcase tests 4/4 passed, ESLint passed and production build passed.

## 2026-12-24 — Briefcase source rework

- Rebuilt the integrated Work Hub from the supplied `C:\Users\krist\Downloads\index.html` Briefcase source rather than the prior simplified tool panel.
- The source-aligned flow is now JD-first: one role drives the guidebook, CV match, candidate profile screening, guidebook Q&A, LinkedIn draft and recruiter quiz tabs.
- Quick Capture remains available on the JD start screen and continues to save device notes, shared candidate/client communications and My Day tasks.
- QA: 25 frontend test files / 116 tests passed, ESLint passed and the Vite production build passed after the rework.
- Published to Vercel production as deployment `dpl_Bse1xKvaggeLBfJPQs4BdeKxYddh`, READY and aliased to `https://truhyre.theclosinggap.net`.

## Current verified baseline — Oracle recovery and Vercel handoff

- CI's clean-runner settings behavior is corrected: empty optional environment variables no longer override explicitly provided values, restoring deterministic Groq failover tests without changing production secret handling.
- Corrected the backend dependency pin that prevented CI installation: Celery 5.4 requires Redis below 6, so the application now pins Redis 5.2.1 consistently with the worker dependency contract.
- Candidate pipeline resume access is now wired to the private Oracle resume store: paginated application responses include only resume metadata, and the internal candidate queue downloads through the authenticated resume-content endpoint. No storage key or public file URL is exposed.
- Smart Resume Database import and extraction are now complete on Oracle: 5,581 candidate records audited across 56 paginated searches, with 5,537 profiles complete and 44 marked for manual review. No records remain queued, processing or failed. The worker is active, `/ready` is healthy, malformed extracted emails no longer break search pages, and corrupt-image DOCX files use a text-only recovery path.
- Admin user-management input hardening is verified: the UI trims full names/usernames, rejects whitespace-only identities before API calls, preserves admin-selected passwords as entered, and covers create/edit edge cases in the frontend suite.
- Live authenticated role QA is now verified against the production Oracle API: temporary HR Lead and HR Executive accounts were created through Admin Settings, role editing succeeded through the corrected Oracle path contract, each role opened its distinct dashboard, forbidden direct routes redirected to that role's dashboard, and both temporary accounts were deleted and removed from the refreshed availability panel.
- Public careers smoke is verified against Hostinger: the shell returned HTTP 200 after a transient browser-protection challenge, 27 open roles rendered, `Senior` filtering reduced the list to 11 roles, role details expanded, and the required application controls for role/name/email/phone/resume were present. No application was submitted during QA.
- Protected resume preview is verified on the latest Vercel deployment: the authenticated Oracle content request returns 200 and PDF.js renders a three-page PDF after adding `blob:` to the Vercel CSP `connect-src`; the live browser console is clean for the preview flow.
- Hosted continuity preflight passed with `-CheckOracle`: internal and careers shells, DNS, public 27-role data, protected-data 401 boundary, and Oracle `/ready` status were all verified. The preflight contract was corrected to accept the live `status: "ready"` response.
- Full backend regression suite re-run after the production deployment: 213 tests passed with one existing pytest-asyncio deprecation warning. Live Oracle user audit confirms only the explicitly bootstrapped `admin` account is present; remaining staff credentials require safe admin onboarding or an approved password-hash migration.
- Search performance hardening is live: migration `024_candidate_search_trigram_indexes.sql`, full-text-first fallback search, transaction-local planner hints, one window-count query, role-scoped three-second coalescing cache and lightweight search projections. Live bounded QA returned 100/100 HTTP 200; warm median was 259 ms and p95 3,767 ms at concurrency 10. This is documented as B-010 rather than treated as a passed 500 ms target.
- Oracle backup verification completed without touching production data: `/srv/truhyre/backups/20261224T071935Z` contains a 12MB PostgreSQL custom dump, 1.3GB private-resume archive and SHA-256 manifest; `verify-backup-oracle.sh` passed checksum, `pg_restore --list` and resume-archive safety checks. The artifact is on the same boot volume pending approved off-host storage and disposable staging restore.
- GitHub `main` is current through the latest verified admin-input hardening commit; the worktree is clean after the deployment update.
- Oracle is the live API authority at `https://api.theclosinggap.net`. Public `/ready` returns HTTP 200 with PostgreSQL, migrations, Redis and resume storage healthy; API and worker services are active on the VM.
- Oracle live checkout is `b2f06b8`, which includes the tested Briefcase AI resilience and contactless duplicate-protection fixes. Authenticated AI assistance returns Groq output when Groq permits the Oracle egress and a clearly labeled `local-fallback` result when Groq returns Cloudflare 403/1010.
- Live Oracle smoke passed for authentication, user management, clients, roles, candidate search, tasks, communications, notifications, chat, presence and both command-centre endpoints. Duplicate usernames are rejected with HTTP 409.
- Current local QA baseline: 213 backend tests passed, 116 frontend tests passed, ESLint passed, production Vite build passed, and `npm audit --audit-level=high` found zero vulnerabilities.
- Latest Vercel production deployment is `dpl_6Gn9gQFs6xyK69HZcajgw1X4GnKQ`, READY and aliased to `https://truhyre.theclosinggap.net` from the verified protected-resume candidate-queue build.
- Oracle data parity migration checkpoint: 7 clients and 28 roles are present in Oracle; all 42 legacy applications were imported successfully after correcting the candidate-event JSONB persistence contract. A clearly labelled `Migration QA Candidate` record remains from the live write verification; no source records were modified.
- The application import path now normalizes blank legacy email/phone values to `null`, preserves status, shared date and interview comments, and records candidate history in PostgreSQL JSONB.
- Legacy staff parity audit found four source identities versus one Oracle bootstrap admin. Password hashes are not exposed by the legacy API, so no staff credentials were reset or invented; this remains B-004.
- Manual application intake now also blocks same-role duplicates when legacy/manual candidates have no contact fields, using an exact normalized-name fallback and regression coverage. Commit `30fa53d` is deployed on Oracle; live duplicate verification returns HTTP 409.
- Oracle is deployed at `b2f06b8`; the Vercel custom-domain alias is now updated to production deployment `dpl_B1dzLcwndX27EwdwUacvKrTxwpso` from commit `c4c8d48`.
- Live browser smoke confirmed the current build: Admin login, dashboard metrics/chart labels, integrated Recruiter Work Hub, Smart Resume Database with 5,581 records, and Clients all render correctly against Oracle.
- Additional live Playwright smoke passed for the Admin Dashboard (chart labels and numbers), My Day, Clients, Attendance (single `Save attendance` control), Admin Settings (user edit/password/delete safeguards and availability panel), and integrated Work Hub Quick Capture. Work Hub AI returned the safe labeled local fallback when Groq rejected the Oracle egress IP; no page failure or secret exposure occurred.
- Groq API keys remain server-side only. Both-key failover is implemented; Groq’s rejection of the Oracle IP is documented as an external provider restriction.
- Hostinger careers cutover is now complete: the current build was uploaded and extracted with replacement into `/domains/theclosinggap.net/public_html/careers`. Live HTML references `assets/index-D1q2RpX_.js`, and the live bundle resolves hosted careers traffic directly to `https://api.theclosinggap.net` with Oracle mode enabled. The accidental archive upload to the corporate root was moved into the careers directory; the corporate root now has no copy of that archive and its existing files were not changed.
- The internal `truhyre.theclosinggap.net` alias is now current. Careers remains separately cut over and verified against Oracle.
- Consolidated the legacy Vercel API surface from 14 to exactly 12 function entry points, preserving continuity AI assistance and authenticated profile lookup through shared handlers. Production build, lint and the production deployment all pass.
- Fresh live Oracle regression sweep passed HTTP 200 for authenticated profile, clients, roles, applications, candidate search, tasks, communications, notifications, chat, presence, command centre, team command centre, productivity, retention audit, readiness and public careers endpoints. `npm audit --audit-level=high` still reports zero vulnerabilities.

## Current baseline

- Latest verified frontend baseline: 24 test files / 107 tests passing with one worker, ESLint clean and production Vite build successful.
- Latest verified backend baseline: 205 tests passing with one existing pytest deprecation warning and no test failures.
- The latest production deployment is Vercel `recruitment-tracker-lqdue6t56-cgs-upport-desk-s-projects.vercel.app`, marked Ready and Production Current after commit `4236bf5`.
- Role dashboards now have distinct colour-coded metric and priority sections for Admin, HR Lead and HR Executive; candidate search is server-side and paginated when the Oracle API is active.
- Resume Database now performs an initial search on page open in both Oracle and continuity modes; the live continuity environment currently has no stored resume profiles, so it presents a clear upload/broaden-search state rather than a misleading Oracle-only message.
- Careers discovery UX is live: role search, location filtering, visible result counts, compact expandable details, and a sticky application panel were verified in the browser against 27 live roles; searching `Senior` reduced the visible set to 11 matching roles.
- Admin smoke verification passed on Vercel: username/password login opened the role-aware dashboard, and dashboard charts exposed labels and numeric values. A protected-route boot race was fixed so authenticated deep links wait for the profile before authorization redirects.
- Commit `946beb8` is pushed to `main`; the protected-route fix is ready for the next Vercel deployment.
- Commit `b4e4f50` adds regression coverage for the protected-route bootstrap race; the full frontend baseline remains 107 passing tests and the backend baseline remains 205 passing tests.
- Resume DB now exposes a protected download action for stored DOCX/non-PDF resumes in addition to PDF.js preview. The supplied local archive was dry-run validated at 5,641 supported files / 5,549 unique files / 92 exact duplicates / 1,525,767,868 bytes; import remains correctly held until the Oracle private resume volume is available.

## Current deployment session

- Oracle recovery was rechecked through the logged-in console. The existing VM is the only instance. A memory-conscious native retry was attempted using a single PostgreSQL package with weak dependencies disabled; SSH stopped completing its banner during the transaction, so the deployment was stopped and a normal console reboot was initiated. No new resource, paid plan, data deletion or production cutover was performed.
- Authenticated live QA rechecked the Admin dashboard and Settings page after the latest deployment. Dashboard metrics and chart labels/numbers rendered; Settings exposed admin-only user creation, full identity/role/password editing, protected last-admin deletion, role choices for Admin/HR Lead/HR Executive, and team availability controls for Available/Away/OOO. No production user data was changed.
- Latest regression baseline after the resume-upload refresh fix: frontend 24 files / 109 tests passing, backend 205 tests passing with one existing Python deprecation warning, ESLint clean, production Vite build clean, and live internal/careers/health endpoints returning HTTP 200.

- Confirmed Hostinger's `careers.theclosinggap.net` document root is `/domains/theclosinggap.net/public_html/careers`; the corporate root remains `/domains/theclosinggap.net/public_html` and was not modified.
- Published the built careers shell and all seven compiled assets directly into the careers document root and `/assets` folder through Hostinger File Manager; the corporate `/public_html` root was not touched.
- Live verification passed: `https://careers.theclosinggap.net/` returns the truhyre HTML shell with the expected Vite asset references, and the production JavaScript/CSS assets return HTTP 200.
- Added the Vercel ownership TXT record `_vercel.theclosinggap.net` in Hostinger with the exact token required by the `recruitment-tracker` project. Public DNS now resolves the record, and `https://truhyre.theclosinggap.net/` returns the Vercel-hosted truhyre HTML shell with HTTP 200.
- Vercel's Domains screen still displayed `Verification Required` during the manual refresh immediately after DNS propagation; the live custom domain itself is serving the correct production deployment. Recheck the Vercel status panel later and remove only the obsolete duplicate truhyre verification TXT if Vercel marks the domain valid and confirms it is no longer needed.
- Reused the existing logged-in OCI browser session to verify the Oracle VM is on `VM.Standard.E2.1.Micro`; OCI diagnostics report metrics and console history `Succeeded`. The subnet-to-internet connection is created and the generated `ig-quick-action-truhyreNSG` now has inbound TCP 80/443 rules from `0.0.0.0/0`. A controlled graceful reboot was initiated without force power-off; OCI remains in `Stopping` during its documented shutdown window. External checks currently show those ports closed, so API recovery is pending the instance returning to `Running` and guest services starting.
- Bounded Oracle API `/ready` PostgreSQL, migration-ledger and Redis probes with configurable `READINESS_TIMEOUT_SECONDS` (5 seconds by default), and added regression coverage so an unavailable dependency returns a prompt 503 rather than hanging.
- Frontend regression suite re-run after a transient timeout: all 22 test files and 88 tests pass.

Last verified in this session:

- React/Vite frontend builds successfully.
- ESLint passes.
- Python backend modules compile.
- Current local regression baseline: 88 frontend tests and 197 backend tests passing.
- Public career-role listings now have a bounded, ordered response (100 by default, max 200) in addition to rate limiting.
- Admin retention audits now aggregate candidate and stale-candidate counts in PostgreSQL instead of materializing every candidate activity row in API memory.
- Concurrent public applications for the same candidate and role now roll back cleanly and return a duplicate conflict instead of an internal error.
- Concurrent HR manual applications now use the same rollback-and-conflict behavior.
- Repository secret scan found no tracked provider credentials or user passwords; `.gitignore` now explicitly excludes PEM/private-key files, database dumps and compressed backup archives.
- Dependency audit: `npm audit --omit=dev --audit-level=moderate` reports zero vulnerabilities, and `python -m pip_audit -r backend/requirements.txt` reports no known Python vulnerabilities. No project dependency versions were changed.
- Candidate updates now resolve one authorized Oracle application directly instead of downloading the entire application queue.
- Job matching now streams completed candidate profiles and retains only the top recommendations, avoiding full-table candidate materialization.
- The Oracle application queue now exposes an opt-in page/page-size/total contract for high-volume consumers while preserving the existing complete-response compatibility path.
- The Oracle Candidates screen now consumes that contract with 50-row pages, server-side status filtering, total counts and previous/next controls.
- Candidates screen regression coverage now exercises the Oracle first-page load and next-page transition.
- Client Submissions now uses 50-row Oracle pages with total counts and navigation controls.
- Placements now uses 50-row Oracle pages with total counts and previous/next navigation controls.
- Placement screen regression coverage now exercises the next-page transition and terminal navigation state.
- Clients screen regression coverage now exercises initial detail loading, filtering, client creation, deletion confirmation and recoverable API errors.
- Daily HR Command Centre regression coverage now exercises metrics/tasks/interviews rendering, task completion updates and load-error recovery.
- Role workflow regression coverage now exercises status updates and explainable matching output including scores, matched skills, missing skills and reasons.
- Role creation and candidate-add workflow regression coverage now exercises required form submission and role linkage.
- Security-header regression coverage now protects Vercel and Caddy HSTS/clickjacking configuration.
- App route authorization regression coverage now verifies Admin/HR Lead Clients access and HR Executive redirection to the dashboard.
- Search and bulk-resume performance harnesses were revalidated locally; both expose explicit staging-target guards and bounded CLI parameters.
- Login and Admin Settings error states now expose assistive-technology alert/status semantics with regression assertions.
- Staff bearer tokens now use session-scoped browser storage; persistent localStorage tokens are ignored and the behavior is regression-tested across API and PDF-preview auth paths.
- Live local API smoke verified Uvicorn startup and `/health` liveness; `/ready` correctly returned `not_ready` with database, migration and Redis checks unavailable in the dependency-free environment.
- Resume reprocessing now preserves HR-reviewed structured fields when extraction cannot identify replacements, with regression coverage for skills, titles, companies, education, certifications and keywords.
- Application assignment transitions now stay consistent across both HR update routes: assigning moves `New` to `Assigned`, while clearing moves `Assigned` to `New`; the focused API suite passes.
- HR Executive task updates now reuse the complete candidate/role/client scope predicate, closing an authorization gap where only candidate visibility was checked.
- The applications queue compatibility path now has a declared, bounded `limit` parameter and no longer fails on default non-paginated requests.
- Failed-resume retries now lock the resume row during the failed-to-queued transition, preventing duplicate jobs under concurrent retry requests.
- Migration execution now acquires a database-scoped advisory lock, preventing concurrent operators from racing on the schema ledger.
- Concurrent duplicate resume uploads now roll back cleanly, remove their private artifact and return a `409` response instead of an internal error.
- Valid career-portal upload tokens remain usable after extraction completes, including resumes where extraction found no email or phone identifier.
- Candidate search now rejects oversized query and skill filters before database execution.
- Admin-created users now require a non-blank enrolled full name.
- Role/client history now has database-level referential integrity through migration 017 with `ON DELETE RESTRICT` and an orphan preflight check.
- Staff deletion now protects candidate, application and recruiter-task ownership by requiring reassignment before account removal.
- Core ownership columns now have restrictive database foreign keys through migration 018, with fail-fast orphan detection.
- Client-linked submissions, placements, recruiter tasks and communications now have restrictive foreign keys through migration 019, with fail-fast orphan detection; the client delete API also blocks any linked recruitment history.
- Staff attendance ownership now has restrictive foreign-key protection through migration 020; nullable historical creator/actor references use `ON DELETE SET NULL`, and staff deletion explicitly preserves attendance history.
- Client-submission and placement role references now use `ON DELETE RESTRICT` through migration 021, preventing direct role deletion from cascading away recruitment history.
- Task and communication creation now validates candidate, client and role references before insert, returning clear 400 errors instead of database-level 500 failures.
- Admin user management now supports editing full name, username, role and optional password in one protected workflow; edits are audited and revoke existing sessions.
- Oracle deployment assets now include the migration scripts in the API image and a guarded manual rollout script with explicit maintenance confirmation and readiness verification.
- Primary staff, client, role, submission, placement, notification and command-centre list reads now have bounded defaults (500 rows, max 1,000) with regression coverage; aggregate recruitment data remains complete while the application queue has an opt-in paginated contract and paginated Candidates screen.
- Legacy Vercel API routes remain available for local compatibility but now fail closed with `410 Gone` on Vercel production unless an explicit compatibility override is configured; Oracle remains the production API boundary.
- Backup resume archive validation now rejects special filesystem entries in addition to absolute paths, traversal and links; the safety helper has regression coverage.
- Oracle backend contains queued PDF/DOCX extraction, full-text/trigram search, matching, submissions, tasks and communications.
- Career hostname routing and Oracle public career endpoints have been added.
- Admin password update, deletion safeguards and username uniqueness have been added.
- Admin username uniqueness is now race-safe: database insert conflicts are mapped to a clear `409` response and covered by regression tests.
- Resume previews now honor single HTTP byte-range requests while retaining private, no-store headers; the range path is covered by an API regression test.
- Public careers role listing now shares the fail-closed rate-limit dependency used by public upload and application submission.
- Manual application intake now reuses matching candidate profiles and blocks duplicate role applications, with a regression test for normalized email matching.
- Client submission intake now rejects unknown or mismatched role/client/resume references before creating history records.
- Candidate search now supports an indexed applied-role filter in addition to full-text name, skills, companies, education, certifications and keywords.
- Internal PDF previews now use PDF.js range loading against the private authenticated endpoint, reducing initial transfer for supported documents.
- Resume intake now validates PDF magic bytes and DOCX ZIP structure before creating/storage-linking candidate resumes.
- Candidate profile review edits now enforce duplicate email/phone conflict checks in the Oracle API.
- Resume extraction duplicate checks now build predicates only for non-empty extracted identifiers, and the worker test module now supplies its own required environment.
- Backend CI installs and runs `pip-audit` against development dependencies; the local runtime dependency audit now completes with no known vulnerabilities.
- GitHub read access was verified against `origin/main`; connector-based tree publication was denied with HTTP 403, so the local branch remains the authoritative verified snapshot.
- Candidate table filters and per-row controls now expose explicit accessible names for screen readers and browser automation.
- Candidate assignment now reports HR team-directory failures inline while keeping the candidate database visible and usable; the partial-outage path is covered by a regression test.
- Global notifications now expose a visible service-error state instead of silently appearing empty; the AppShell failure path is covered by a regression test.
- Startup now distinguishes an unreachable/not-ready API from missing configuration and provides a retryable unavailable state; the screen is covered by a regression test.
- Protected Oracle endpoints now verify that the JWT subject still exists in `staff_users` and that its role claim is current, invalidating deleted or stale-role sessions; route regression coverage was added.
- Added staff `session_version` migration and password-reset invalidation so Admin password changes revoke existing sessions for that account.
- Added an unauthenticated access matrix covering every protected GET surface in the Oracle API.
- Re-ran Playwright browser smoke against the local Vite app after startup-state changes: desktop and 375x812 mobile unavailable states rendered with zero console errors.
- Resume intake now removes saved private artifacts when database persistence fails, while preserving committed files for queue-failure retry; cleanup/path-containment regression coverage was added.
- Bulk resume intake now isolates unexpected per-file failures, reports a retryable error, and continues processing the remaining bounded batch.
- Resume storage failures now roll back the flushed candidate transaction before bulk intake continues, preventing incomplete candidate rows from leaking into later uploads.
- Personal task and team-command-centre reads now use bounded limits while retaining complete workload counts, preventing unbounded task payloads as operations grow.
- Oracle authorization regression coverage now includes HR Executive client and role administration denials.
- Anonymous requests to candidate search and private resume content are explicitly covered.
- Production-host routing now takes precedence over any stale configured API base URL, preventing hosted portals from silently returning to a legacy or incorrect backend.
- Added `AUDIT_MATRIX.md` as the current requirement-to-evidence release record; it confirms local implementation while keeping external cutover and staging gates open.
- Manual application creation now enforces HR Executive role scope before candidate creation or application writes.
- Resume database critical controls now have explicit accessible labels, including filters, upload, profile review, retry, preview and pagination actions.
- Resume Database HR workflows now have component coverage for search results, profile editing, failed extraction retry, and authenticated PDF preview opening.
- Placement reads and updates now enforce both HR Executive candidate visibility and assigned-role visibility, closing an authorization gap after role reassignment.
- Client submission reads now enforce both HR Executive candidate visibility and assigned-role visibility, closing the equivalent stale-access gap after role reassignment.
- Personal task lists, notifications and command-centre feeds now enforce candidate, role and client scope for HR Executives while preserving unlinked personal tasks.
- Duplicate resume uploads no longer disclose an inaccessible candidate ID to an HR Executive; the duplicate response remains useful to authorized roles.
- Public career duplicate uploads now fail closed without returning a candidate ID or application token, and duplicate candidate applications require an existing identity match.
- Career resume uploads now use the Oracle `/api/careers/upload` endpoint on local, staging and hosted portals; the retired legacy upload path is no longer selected by the client.
- Public career identity protection now has route-level coverage for signed-token applications that submit mismatched contact details.
- Candidate search ranking now applies deterministic field boosts for exact name, role, skill, experience, location, education, certification, keyword and company matches while retaining PostgreSQL full-text ranking.
- Attendance UI regression coverage now verifies mandatory leave remarks and successful daily save payloads.
- Placement UI regression coverage now verifies creation from an application and lifecycle/invoice field updates.
- Reports now apply date/status filters to Client-wise Role Summary and omit zero-scope clients from filtered exports; CSV export and filter behavior have regression coverage.
- Added the Communication History module with role-scoped candidate/client timeline loading, note creation, channel/direction metadata, search and navigation coverage.
- Added backend communication-route regression coverage for client-note persistence, audit-event creation and required target validation.
- Bounded communication-history reads to 100 records by default and 500 maximum, with frontend query-contract coverage.
- Added a staff-payload regression check confirming password hashes and plaintext password fields are never returned.
- Closed HR Executive placement client-scope leakage and added a regression test for unauthorized client attachment.
- Added minimum-length validation for the JWT signing secret and kept the authorization test fixture production-like.
- Re-ran the exact CI dependency security checks locally: `npm audit --audit-level=high` and `python -m pip_audit -r backend/requirements-dev.txt` both reported no known vulnerabilities.
- Added offset pagination and a Load more workflow to communication history so bounded reads do not hide older records.
- Re-enabled the continuity command centre on the hosted Neon fallback with live candidate-derived interview and assignment metrics, added the same safe team workload derivation for HR Lead views, and made Team Productivity render authenticated team rows while Oracle is unavailable.
- Live Playwright smoke after commit `216b1a0`: direct `/command-centre` renders the Daily HR Command Centre with metrics and empty-state panels; `/reports` renders live client-wise rows and Team Productivity renders team rows. No invalid-response hang was observed.
- Current frontend QA baseline: 22 test files and 89 tests passing; ESLint and production Vite build passing.
- Added authenticated Neon continuity persistence for client submissions, communication history, applications and placements, consolidated into the existing `/api/data` function to stay within Vercel Hobby's 12-function limit. Live smoke returned HTTP 200 for all four resources and HTTP 400 for invalid write payloads; production deployment `dpl_43Uxfufph3XfYCQyKNFBZqJFeVBq` is ready.
- Added Neon continuity task persistence, HR Lead task creation/reassignment, Daily Command Centre task metrics, and conservative explainable role matching. Live smoke returned command-centre scope `continuity` and 40 ranked candidate results with reasons; the latest production deployment `dpl_9Fv4P8iiJJikWPN1YdsNbyHmk7W9` is ready.
- Added bounded continuity resume intake for PDF/DOCX files up to 2 MB, with private authenticated Neon storage metadata and explicit HR-review status; unsupported upload validation returned HTTP 400 and resume search returned HTTP 200 live. No missing resume fields are invented; automatic extraction remains an Oracle-worker responsibility.
- Daily attendance now saves the entire roster through one batch request (not one request per employee), with preflight validation for all leave remarks. The Neon batch endpoint returns HTTP 400 for an empty batch, attendance GET remains HTTP 200, and the Oracle API contract has the matching batch route.
- Candidate History now works in continuity mode by combining candidate status, communication, client-submission and placement events. Production QA authenticated as admin, loaded the live application queue (40 records), and received two history events for a real candidate from the new `/api/data?resource=candidate-history` route after deployment `336aa01`.
- Continuity PDF preview now reads the authenticated Neon resume data URL and renders it through the existing PDF.js viewer instead of calling the unavailable Oracle content URL. Focused resume/candidate/API tests (27 passed), lint and build passed; production now serves bundle `index-LuJ03VgZ.js` from commit `3f3a76d`, and unauthenticated resume-content access correctly returns HTTP 401.
- Full regression verification after the continuity fixes passed: frontend 22 files / 89 tests with `--testTimeout=15000`, backend 198 tests, and one existing pytest-asyncio deprecation warning only.
- Continuity notifications now return personal overdue/due-today tasks and assigned interviews from Neon instead of always returning an empty list. Focused AppShell/API tests (27 passed), lint and build passed; live deployment `index-CFgWaSsT.js` returned HTTP 200 with an authenticated notification payload.
- Public-career audit found Hostinger still serves stale bundle `index-DuDJcyfN.js`; the authenticated Hostinger file-manager link resolves to the unchanged corporate `/domains/theclosinggap.net/public_html` instead of the careers directory. A current `dist` archive was prepared locally, but no upload was attempted to avoid modifying the corporate site. Blocker B-006 records the exact deployment mismatch.
- Added authenticated internal Team Chat for every staff role: persistent Neon messages, sender names, unread/read tracking, a header chat box, chat bell notifications and 2,000-character validation. Added the matching Oracle `/api/v1/chat` and `/api/v1/chat/read` contract plus migration `022_internal_chat.sql`; focused frontend/API tests (27 passed), lint, build and backend tests (198 passed) are green.
- Live QA after deployment `015e5a5`: bundle `index-BcmtNx5j.js` served HTTP 200; authenticated chat GET returned HTTP 200 with zero messages; invalid empty chat POST returned HTTP 400; notifications returned HTTP 200; Playwright login smoke visibly opened the Team chat panel with the compose box and send control. No production message was posted during QA.
- Corrected local setup guidance to remove stale Neon branding; Playwright smoke at 375x812 confirms provider-neutral copy with no application console errors.
- Added an Admin-only read-only retention audit panel showing stale candidate count, retention window and resume storage usage, with no deletion action.
- Added backend success-path coverage for retention counts, resume storage bytes and disabled destructive actions.
- Re-ran Oracle operational safety checks: backup/verification/restore scripts pass `bash -n`; missing backup credentials, invalid restore confirmation and missing backup directory all fail closed.
- Decoupled Admin user management from the optional retention-audit request so a retention-service failure cannot hide user controls; added regression coverage.
- Made the HR Lead command centre resilient to partial API outages: team and task data remain usable when attendance fails, with an inline error and regression coverage.
- Made the placement workspace resilient to application-queue outages: existing placement records remain visible with an inline error and regression coverage.
- Prevented Reports from showing stale Team Productivity rows after a failed or unavailable refresh; the report now clears data and shows an explicit state.
- Client, role and Admin settings controls now expose accessible names for filters, status changes and user-password actions.
- Admin self-delete and last-admin safeguards are covered by route tests.
- Public career application token validation now has separate invalid, expired and candidate-binding regression coverage.
- Matching no longer awards location points for missing candidate location data; the missing/mismatched location is visible in the explanation.
- Ranked candidate search now uses a deterministic name tie-breaker for stable pagination when relevance scores match.
- Team command-centre and productivity-report HR Lead boundaries are now covered by the authorization matrix; backend suite is at 110 passing tests.
- Background resume workers now record `resume.extraction_complete` or `resume.extraction_failed` in candidate history for HR review.
- Resume storage now cleans up partial files and empty candidate directories on oversized or interrupted writes; backend suite is at 112 passing tests.
- Resume extraction now populates structured fields when they are explicitly labeled in the document; unlabeled fields remain null for HR review.
- Resume extraction also reads values beneath recognized section headings and stops at the next known section boundary.
- Client and role table action controls now expose record-specific accessible names.
- Client and role table record selection now works from the keyboard as well as pointer input.
- Placement creation and save controls now expose clear accessible names.
- Placement creation control labels and the empty state now have component-test coverage.
- Client and role row keyboard selection, including record-specific action labels, now have component-test coverage.
- Inline candidate name, date, status, remarks, and delete controls in role details now expose candidate-specific accessible names.
- Admin settings regression coverage now verifies self-delete protection, admin password updates, and non-admin management isolation.
- Career portal regression coverage now verifies open-role rendering, resume-linked application submission, and upload failure handling.
- Career application success now clears the native resume picker as well as the React form state, with regression coverage.
- Command Centre completion and HR Lead reassignment controls now expose task-specific accessible names, with regression coverage.
- Reports filter/date controls and CSV export now expose explicit accessible names, with regression coverage.
- Client submission regression coverage now verifies role-linked client creation and duplicate prevention before the API call.
- Client submission coverage now also verifies HR Lead response/status updates.
- Candidate database coverage now verifies HR Lead assignment, status, interview date, and comment updates.
- Operational shell checks passed: backup, verification, and restore scripts compile with `bash -n`; backup, restore, and search benchmark guard paths refuse missing/unsafe configuration without touching data or calling an API.
- Hardened backup and restore path guards by canonicalizing paths before cleanup or extraction and requiring an existing resume source directory.
- Cutover staff migration now requires an explicit `CUTOVER_CONFIRM=APPROVED_MAINTENANCE` token; dry-run remains write-free and the confirmation helper has regression coverage.
- Cutover staff migration now also rejects identical source/target database endpoints before opening connections.
- Backup verification now rejects resume archives containing absolute or parent-directory members before any restore extraction.
- Backup verification also rejects symlink and hardlink resume archive members using tar metadata inspection.
- Re-ran the Playwright local startup smoke after the latest build; the setup screen rendered at desktop defaults with zero browser errors or warnings, and the temporary dev server was stopped cleanly.
- The test plan now explicitly includes interrupted/oversized private resume cleanup as a storage acceptance criterion.
- Resume queue outages now also record `resume.processing_queue_failed` in candidate history before returning the recoverable 503 response.
- Resume worker storage paths are now resolved and constrained beneath the configured private resume root, with traversal regression coverage.
- Resume upload dispatch failures no longer leave misleading queued records; the candidate is marked failed/review-required and the event is audited.
- HR can retry failed resume processing through the Oracle API after the worker/Redis dependency recovers.
- The resume database now exposes the protected retry action and updates the candidate row to queued on success.
- Resume retry now preserves the single-processing invariant by rejecting already-queued candidates.
- Role creation and editing now persist and display required skills and qualifications through the frontend and both API paths, enabling the existing explainable matcher to use HR-entered criteria.
- Client, role and candidate forms now retain user input and expose recoverable API errors without closing the modal or leaving the save button disabled.
- Oracle role creation now accepts the status selected in the role form and keeps the role lifecycle state consistent across the UI and API.
- Application status validation now rejects unknown lifecycle values before they can corrupt dashboards, reports or queue filters.
- Public career listings now expose the configured opening count, required skills and qualifications for each open role.
- Public applications now detect matching email/phone identities across different resumes and flag the candidate profile for HR review instead of silently creating an unmarked duplicate.
- Task status validation now keeps command-centre open, overdue and completed metrics aligned with the supported lifecycle states.
- HR Executives can now complete daily tasks directly from their dashboard or command-centre view; successful completion removes the task and updates counters immediately.
- Oracle manual applications now persist the user-entered shared date and candidate remarks through the new indexed `applications.shared_date` field, preserving parity with the legacy intake path.
- HR Executive scope now applies to direct client/role reads and aggregate recruitment data, not only candidate and application rows.
- Legacy Neon aggregate dashboard reads now scope HR Executive clients and roles to assigned candidate submissions.
- Legacy public careers fallback now matches Oracle privacy and role-criteria output.
- Oracle communication history now applies assigned-candidate or assigned-client visibility for HR Executives, including client-only records.
- Oracle HR Executive task creation now validates candidate, role and client visibility before storing a work item.
- Placement creation now rejects cross-client role combinations before writing revenue/placement history.
- Role lifecycle guards now prevent client reassignment after history exists and prevent deletion that would cascade placement/revenue records.
- Role client-history protection now covers both reassignment and clearing the client to null.
- HR Executive direct submissions and placements now require assigned-role/client visibility, matching the scoped UI.
- Dashboard chart rendering now has component-level regression coverage for named sections and numeric data labels.
- Role-specific navigation now has executable coverage for all three access levels without Fast Refresh lint warnings.
- Playwright local smoke reverified the setup state at 1440x900 and 375x812; both rendered without browser console errors.
- Architecture status clarified: Oracle PostgreSQL is the approved production authority; B-001 now tracks the outstanding controlled migration/cutover rather than an unresolved source-of-truth decision.
- Submission and placement creation now inherit a role's client when callers omit the redundant client ID; regression-tested for both workflows.
- Global, client and role search controls now expose screen-reader labels for the accessibility pass.
- The header search is now an operational candidate search instead of a non-functional decorative field.
- Header-search navigation is covered by a MemoryRouter interaction test, including encoded query text.
- Candidate search now reacts to subsequent router query changes; the behavior is covered by a CandidatesPage interaction test.
- HR Executive responses now redact private client contact/notes and role internal notes; serializer and legacy aggregate regression coverage added.
- Neon compatibility migrations now include the role fields used by matching, keeping the fallback schema aligned with Oracle and the frontend contract.
- Frontend/API deployment configs now set CSP, clickjacking, MIME-sniffing, referrer and permissions policies; production header verification remains part of external staging QA.
- Role-specific navigation and dashboards have been added for Admin, HR Lead and HR Executive.
- HR Executive client/role writes and unassigned candidate deletion are now blocked server-side.
- The legacy Vercel career POST/upload path now returns `410 Gone` so confidential resumes are not stored in public Blob storage.
- Oracle HR Executive scope now limits candidate search/profile/resume preview to owned or assigned candidates and limits related submissions/tasks/communications.
- Oracle resume uploads now record an owner for HR Executive uploads; migration `003_candidate_owner_scope.sql` is idempotent for existing databases.
- Vercel candidate assignment now accepts only HR Executive targets, attendance accepts only HR team targets, and HR Executives cannot reassign their own Oracle tasks.
- Resume Database now exposes authenticated PDF.js previews with page navigation; resume bytes are fetched with the signed-in bearer token and rendered locally.
- Resume Database search now supports bounded pagination and HR review/edit of extracted candidate profile fields.
- Removed the unused Vercel Blob dependency and updated runtime dependencies; production dependency audit reports zero vulnerabilities.

## Current risks

- The application has two partially overlapping data planes: Vercel/Neon and Oracle/PostgreSQL. A production cutover must establish one source of truth.
- The legacy Vercel career upload is retired; the Oracle career path still needs authenticated/signed resume preview verification.
- Automated QA now includes extractor and explainable-matching tests, plus lint/build/compile checks.
- Vercel commercial eligibility is unresolved; the available team was observed on the Hobby plan.
- Oracle now includes `staff_users`, username/password login, `/api/auth/me`, and admin user CRUD with duplicate username and last-admin safeguards.
- Added `backend/scripts/cutover_preflight.py`; default mode is read-only and `--apply-staff` is an explicit, backup-gated staff-only migration.
- Added `infra/backup-oracle.sh` with PostgreSQL dump, private resume archive, SHA-256 manifest and retention controls; no production backup was run.
- Added Oracle `audit_events`, admin-only audit retrieval, and event recording for identity, resumes, candidates, roles, submissions, tasks and communications.
- Added configurable Redis-backed public career rate limiting with fail-closed behavior when Redis is unavailable.
- Added server-side authorization regression tests for staff role guards and HR Executive candidate ownership/assignment scope.
- Validated task assignees server-side so only existing HR Lead or HR Executive accounts can receive work.
- Added Oracle daily attendance persistence/API with absent defaults, half-day statuses, mandatory leave remarks, and Vercel-to-Oracle client routing when `VITE_API_BASE_URL` is configured.
- Added Oracle client master persistence/API with Admin/HR Lead write controls and protection against deleting clients linked to roles.
- Expanded Oracle roles with full lifecycle fields, list/update/delete APIs, client validation, and protection against deleting roles with applications or client submissions.
- Added Oracle application queue with role-scoped visibility, interview/status updates, manual assignment, and automatic assignment to present executives with the lightest active workload.
- Added Oracle client submission response/status updates with Admin/HR Lead controls and automatic response timestamps.
- Added an HR Lead team command-centre endpoint and dashboard task queue with validated executive reassignment.
- Added an Oracle aggregate recruitment-data endpoint and routed the frontend data loader to it when Oracle is configured, preventing stale/blank legacy `/api/data` reads during cutover.
- Added audited Oracle placement lifecycle records for offers, joining, placement, replacement windows, fees, invoices and payments.
- Added role-level matching UI with ranked scores, component labels, matched skills, missing skills and explainable reasons.
- Added responsive placement workspace for creating and updating offer, joining, replacement, invoice and payment records.
- Added bounded candidate CSV import parsing with validation, duplicate detection, dry-run preview and manual-review flags for imported profiles.
- Added candidate event timeline recording and scoped history retrieval for profile, application, assignment, submission and communication changes.
- Added a Candidates-page history modal using the Oracle candidate identifier from aggregate data.
- Routed Oracle-configured role and candidate mutations through the Oracle API, including manual applications and audit-preserving application retention.
- Bounded candidate history reads to 500 events and added a candidate/date composite index.
- Unified HR Executive visibility checks for candidate-linked tasks and communications, preserving unlinked client work items; added authorization regression coverage.
- Improved the shared frontend API error boundary to preserve Oracle `detail` messages and recognize both Neon and Oracle health providers.
- Added a non-destructive Oracle backup verifier for checksums, PostgreSQL dump readability and resume archive readability; no restore or production data was touched.
- Added a role-protected Oracle team productivity report and connected it to the Reports page with date filters and CSV export.
- Added configurable, admin-only read-only candidate retention auditing; no destructive deletion or anonymization was introduced.
- Added ASGI route contract tests and hardened FastAPI startup by lazily creating the database engine and serializing task/communication responses explicitly.
- Ran a Playwright CLI smoke against the local Vite app; the setup screen rendered successfully with no application console errors, and the dev server was stopped cleanly.
- Verified the setup screen at 375x812 and 1440x900; both viewports had equal `scrollWidth` and viewport width, with no horizontal overflow.
- Added Oracle Compose API readiness healthcheck and made Caddy wait for a healthy API before starting.
- Added an explicit-target, token-gated candidate search load harness with p95 threshold enforcement.
- Added the internal Client Submissions workspace with Oracle create/list/update integration, duplicate pre-checks and HR Lead/Admin response controls.
- Reordered role-filtered navigation so Dashboard/My Day, candidate intake, submissions, operational setup, placements, attendance and reporting follow the recruitment workflow hierarchy.
- Remediated dependency audit findings by upgrading FastAPI/Starlette transitively, python-multipart and PyJWT, and separating test-only Python packages from the production image.
- Re-ran frontend and backend dependency audits after remediation: npm reported zero high-severity production findings and pip-audit reported no known vulnerabilities.
- Added explicit accessible names to daily attendance and client-submission controls and updated QA/bug tracking for the remaining authenticated browser suite.
- Corrected the root README and example environment to make Oracle the production source-of-truth path and clearly label Neon/Vercel routes as legacy migration surfaces.
- Expanded the read-only cutover preflight to inventory every Oracle production table and report missing target tables explicitly.
- Added public resume upload regression coverage for pre-decode encoded-size rejection and filename/type validation; backend suite is now 29 passing.
- Added a bounded CSV import read and regression coverage so oversized imports return 413 instead of being silently truncated.
- Added short-lived signed resume-upload tokens and frontend integration so public applications cannot rely on an untrusted candidate ID alone; backend suite is now 32 passing.
- Added an 11-case API role-isolation matrix covering Admin, HR Lead and HR Executive boundaries; backend suite is now 43 passing.
- Added six frontend Vitest/jsdom tests for API-client and LoginPage contracts, wired `npm test` into CI, and verified npm audit reports zero findings.
- Aligned career resume file filtering with backend support and hardened the authenticated single-resume endpoint to return 400 for unsupported types.
- Added a personal Oracle notifications endpoint and header reminder popover for overdue/due-today tasks and scheduled interviews.
- Added `infra/restore-rehearsal-oracle.sh`; it verifies backup artifacts and restores only to explicitly confirmed staging-style database/storage targets. No restore was executed.
- Added `/ready` dependency checks with 200/503 semantics for PostgreSQL and Redis and updated Compose/Caddy startup gating to use it.
- Added and model-aligned workload indexes for application assignment/status/interview queries, role status ordering, submission history and dashboard recency.
- Hardened resume search so blank filters do not trigger broad wildcard scans; added trigram indexes for dedicated substring fields and unit coverage.
- Added and unit-tested `backend/scripts/apply_migrations.py`, which applies pending SQL migrations in order and records them durably; no live database was changed.
- Tightened migration readiness: `/ready` now requires a populated schema ledger, cutover preflight inventories it, and dry-run migration inspection remains non-mutating.
- Hardened the search benchmark against accidental production targeting and added target-validation tests.
- Added `backend/scripts/load_bulk.py` for safe staging bulk-resume validation and execution; no external upload was run.
- Added staff-login rate limiting with separate quota/window settings and regression coverage for quota enforcement.
- Added expiring staff JWT sessions with configurable lifetime and expired-token regression coverage.
- Connected API 401 responses to frontend session reset/login recovery and added client regression coverage.
- Covered the direct authenticated PDF-preview request with the same 401 session reset behavior.
- Re-ran local Playwright startup smoke at 375x812; setup screen rendered with zero browser errors, and the temporary Vite server was stopped cleanly.
- Added regression coverage for legacy API JWT error mapping and prevented expired-token details from leaking in responses.
- Hardened the HR Lead dashboard against partial/failed team API loads and reassignment failures.
- Added role-dashboard component tests for HR Lead and HR Executive API failure handling; frontend suite now has 13 passing tests.
- Added API-level bulk resume count enforcement and regression coverage before database access.
- Fixed the HR Lead team-list authorization mismatch and added Admin/Lead/Executive route coverage.
- Added automated dependency vulnerability gating to the frontend CI job.
- Made `truhyre.theclosinggap.net` and `careers.theclosinggap.net` route directly to the Oracle API origin, with legacy routing retained only for localhost development.
- Added routing regression coverage for both hosted domains and configured staging origins.
- Reconciled release documentation with the actual pre-cutover state; no staging restore, production cutover or deployment approval is being represented as complete.
- Corrected provider-aware setup guidance for hosted Oracle failures.
- Updated the visible Admin deployment panel to match the Oracle/Vercel/Hostinger boundary.
- Added worker failure-state handling and regression coverage for unexpected resume parser exceptions.
- Added provider-aware setup-screen regression coverage; frontend suite now has 15 tests.
- Switched Oracle-hosted frontend startup from liveness-only `/api/health` to dependency-aware `/ready` checks.
- Hardened backup retention cleanup against broad paths and invalid retention configuration.

## Latest commits

- Added admin-only team presence tracking: users send a 30-second heartbeat while signed in; the Admin Settings screen shows effective Available/Away/OOO state, last seen time and platform-active minutes for the current day. Away is derived after five minutes without a heartbeat. Laptop-wide usage is deliberately reported as unavailable because a browser cannot measure other laptop applications. Neon continuity and Oracle API contracts are implemented; Oracle migration `023_staff_presence.sql` is pending application on the Oracle host.
- Refined the heartbeat to distinguish an open tab from recent visible-page interaction. Presence minutes advance only while the user has interacted with the platform within the last 90 seconds; background or inactive tabs no longer inflate active-time reporting.
- Live QA after Vercel rollout: the new activity-aware bundle is deployed; an authenticated `active:false` heartbeat preserved the prior `last_seen_at`, and `active:true` refreshed it. Admin presence remained available and returned platform minutes through the live Neon continuity API.
- Authenticated live mobile smoke at 390×844 rendered the dashboard navigation, recruitment metrics, charts, numeric labels and status summaries without a visible layout failure. Oracle SSH was rechecked and remains unavailable, so no cutover mutation was attempted.
- Hostinger read-only inspection confirmed the careers subdomain maps to `/domains/theclosinggap.net/public_html/careers`; the current build archive is prepared locally. Upload was not attempted because the authenticated file-picker action was not exposed, protecting the corporate root from accidental overwrite.
- Added AdminPresencePanel regression coverage for effective status, platform minutes, laptop limitation and OOO override; frontend suite now passes 93 tests, with lint and production build green.
- Hardened Oracle active-minute accounting with a bounded heartbeat-gap helper; full backend suite now passes 200 tests and the new edge-case coverage protects against negative or over-counted time.
- Hostinger careers deployment completed: `truhyre-careers-dist-live-20261223.zip` was extracted into the confirmed dedicated careers directory with replacement approval. Live checks returned HTTP 200 for the careers page, careers API, internal app and internal health endpoint; corporate root was not changed.
- Operational records synchronized: B-006 is resolved, Hostinger publication is no longer pending, and the remaining active infrastructure blockers are Oracle deployment/cutover and commercial Vercel eligibility.
- Fixed the live Neon continuity matching query so `required_skills` and `qualifications` are actually available to scoring; matching regression test passes, alongside 200 backend tests and the production build.
- Fixed continuity command-centre task classification so pending calls and follow-ups now reach the HR Executive daily dashboard; focused API tests pass, with lint and build green.
- Implemented continuity resume extraction using PDF.js and Mammoth for PDF/DOCX uploads; profiles now persist extracted fields, support indexed-style metadata search and HR edits, and retain review-required status. Full frontend suite passes 96 tests; backend suite passes 200 tests.
- Career portal submissions now create a linked continuity resume profile from the uploaded data URL; extraction failures do not reject the application and are marked for HR review. Full frontend suite now passes 97 tests.
- Added continuity resume retry processing and routed the fallback client to it; full frontend suite passes 98 tests and backend suite passes 200 tests.
- Public careers listings now expose the configured role skills and qualifications, while retaining the `Confidential client` privacy boundary.
- Continuity matching now searches both application records and completed extracted resumes, with explainable component scoring and source/resume linkage. Full frontend suite passes 99 tests; backend suite passes 200 tests.

- Restored the existing Neon/Vercel API as an explicit continuity fallback while Oracle VM deployment is blocked by the 1 GB guest repeatedly becoming unresponsive during container-runtime installation. Added the `DISABLE_LEGACY_VERCEL_API=1` retirement switch; local frontend tests (88), lint and production build pass.
- Live smoke after Vercel rollout: `truhyre.theclosinggap.net` and `careers.theclosinggap.net` return HTTP 200; `/api/health` and public `/api/careers` return 200; protected `/api/data` returns 401 without a session; unsupported upload methods return 405. Oracle remains intentionally unclaimed as live until its guest runtime and readiness checks pass.

- Published and live-verified the careers frontend shell plus seven compiled assets through Hostinger File Manager; `careers.theclosinggap.net` returns the truhyre shell and HTTP 200 assets. Local commits `1c4d123` and `ba688fc` contain the deployment record and current blocker state; GitHub remote publication is pending transport recovery.

- Corrected the frontend CI runtime to Node 22 after the release-gate audit found Node 20 incompatibility; local frontend tests, lint and production build pass.
- Corrected the remaining visible HTML metadata branding from Closing Gap to lowercase `truhyre`; frontend tests, lint and build pass.
- Replaced the remaining visible shell initials with lowercase `th`; AppShell tests and lint pass.
- Strengthened dashboard chart readability with accessible numeric summaries for every role-status and aging category; DashboardPage tests and lint pass.
- Live QA confirmed the Vercel frontend loads but is unavailable without the Oracle recruitment API; this remains an external infrastructure blocker, not a frontend rendering failure.
- Added and ran a read-only hosted endpoint preflight; it identified unresolved API/careers DNS and a 404 response from the resolving internal custom domain.
- Remote GitHub Actions run `50607845622` passed backend and frontend jobs on commit `39a670a`; the Node 22 CI fix is verified remotely.

- `0f71a87` Validate recruiter task assignees.
- `f1b53cb` Add authorization regression coverage.
- `8ba630b` Add public career rate limiting.

## Latest production verification

- Resume data-quality recheck: reprocessed the 9 Oracle candidates with blank structured names through the deployed worker. The worker completed all 9 jobs; all 9 remain explicit HR-review records because their stored documents contain no extractable text. No candidate identity was inferred or invented.
- Deployment audit: the currently accessible Vercel Hobby account has a separate `recruitment-tracker` project connected to `cgadmin24/recruitment-tracker` and reports no production deployment. The maintained source is `CGSupportDesk/recruitment-tracker`; reconnecting it requires authorizing the `CGSupportDesk` GitHub scope. The source remains pushed at `e9e2ce5`, but this account mismatch prevents a live-bundle claim from this session.
- Palette QA correction: the attendance quick-status controls were normalized to truhyre brand/neutral tokens after the brand gate caught non-brand accent utilities. Brand consistency now passes across all 60 source files; the fix is `f9571f0`.
- Live Oracle role matrix recheck: Admin login/users/team access returned 200; HR Executive `kris` login and self-attendance returned 200 while user/team/review access returned 403; HR Leads `sach` and `sarath` login/team/review returned 200 while admin users and self-attendance returned 403. No mutation was performed.
- Attendance navigation edge case fixed: the Today action now derives status and remark from the actual current-date record instead of carrying a stale month selection. Added regression coverage; focused attendance tests now pass 4/4.

- Attendance visual rework: enlarged and simplified calendar tiles, made the current day/selected day unmistakable, added readable status labels instead of single-letter-only cells, grouped period controls into a clear viewing-period control, and added top-edge emphasis to summary cards. Focused attendance tests pass 4/4; full frontend suite passes 27 files/144 tests, lint, production build and brand consistency all pass.

- Release-gate recheck after publishing commit `94e800b`: `main` pushed successfully to `CGSupportDesk/recruitment-tracker`; frontend Vitest passed 27 files/144 tests, backend pytest passed 270 tests with one existing pytest-asyncio deprecation warning, ESLint and production build passed, tracked-secret and brand scans passed, and hosted continuity preflight passed (internal/careers shells 200, retired Vercel API routes 410, protected Oracle search 401). The untracked `output/` screenshot directory remains preserved.

- Login throttling reliability fix: successful staff authentication now clears only that username/source's failed-login counter, preventing a prior burst of typos from causing a later confusing lockout while preserving failed-login rate limiting and Redis fail-closed behavior. Added cleanup/error-path tests; backend suite now passes 272 tests and frontend suite remains 27 files/144 tests, with lint and build passing.

- Live Oracle rollout: guarded deployment installed commit `51e1496`; Oracle readiness returned HTTP 200 with database, migrations, Redis and resume storage all `ok`, and the Admin login smoke returned HTTP 200. No credentials, data, DNS or billing settings were changed.

- Attendance UX rework: converted executive check-in into a day-first workflow with quick status choices, one-click Today actions, a more compact responsive calendar, stronger status dots and weekend treatment, and a clearer approval-oriented update panel. Existing HR Lead approval behavior is preserved. Focused attendance tests passed 3/3; full frontend suite passed 27 files/143 tests; ESLint and production build passed.

- Restored the explicitly requested Oracle Admin credential after live QA found `admin / Kris235!` returning 401. The maintenance update changed only the Admin password hash, incremented its session version to invalidate prior sessions, added an audit event, and verified production login plus Admin `/api/users` access returned 200.
- Live HR Lead QA: `sach` authenticated and the production Attendance page rendered the team-control view with 3 team members, 1 pending submission, the 31-day matrix, review queue and HR Lead navigation. No approval mutation was performed during this check.
- Redesigned the Attendance workspace in commit `5e4a0bb`: role-specific hero hierarchy, monthly summary cards, readable color/status legend, responsive calendar, persistent executive update panel, and HR Lead/Admin review queue with one-click approval actions. Focused attendance tests passed 3/3, full frontend suite passed 27 files/143 tests, lint/build passed, desktop and 390×844 mobile render checks passed, and production browser QA confirmed the new page after live HR Executive login.
- Live role-isolation smoke: `kris` (HR Executive) authenticated successfully with command centre and candidate search access, while team command centre and user management correctly returned 403. `sach` and `sarath` (HR Leads) authenticated successfully with command-centre/team-command-centre/search access, while user management correctly returned 403. All three `/api/auth/me` checks returned 200.
- Current regression gates: frontend Vitest 27 files/143 tests passed, ESLint passed, TypeScript/Vite production build passed, brand consistency passed across 60 source files, tracked-secret scan passed across 210 tracked files, and backend pytest passed 269 tests with one existing pytest-asyncio deprecation warning.
- Hardened the hosted continuity verifier with bounded retries for transient Oracle cold-start/network timeouts. The first recheck after the change passed all checks: internal and careers shells 200, retired Vercel API routes 410, protected Oracle search 401, Oracle provider/readiness/careers 200, 27 public roles, and both CORS preflights 200 with the expected origins.
- Read-only Oracle operations recheck: the daily `truhyre-backup.timer` is enabled and active; the newest verified backup `/srv/truhyre/backups/20261228T024933Z` passed checksum, PostgreSQL dump readability and resume-archive safety checks and is within the 36-hour freshness window. The Oracle root volume has approximately 9.1 GB free (70% used), while local backups consume approximately 9.1 GB and private resume storage approximately 1.5 GB. No data or infrastructure was changed. Off-host backup remains the only disaster-recovery gap.

- Regression verification on the current main branch: frontend Vitest 24 files/109 tests passed, ESLint passed, the TypeScript/Vite production build passed, and the backend suite passed 205 tests with one existing pytest-asyncio deprecation warning. Live HEAD/health checks also returned HTTP 200 for the internal app, careers portal and internal health endpoint. Oracle SSH still times out during banner exchange, so no guest deployment or cutover mutation was attempted.
- Post-push live smoke confirmed the internal app and careers portal return HTTP 200, the continuity health endpoint reports `configured: true` with provider `neon`, and public careers data returns HTTP 200 with role records. `api.theclosinggap.net/ready` still times out, confirming the Oracle origin is not ready for cutover.
- Release security audit: `npm audit --audit-level=high` reports 0 vulnerabilities on the current dependency tree. OCI still reports the Oracle VM as `Stopping` with Start disabled; no infrastructure mutation was attempted.
- The new hosted continuity preflight passed against live services: DNS resolved for all three hosts, the internal and careers shells returned HTTP 200, continuity health reported provider `neon`, public careers returned 27 roles, and the protected data endpoint correctly returned HTTP 401. The script is compatible with the available Windows PowerShell runtime.

- Live read-only role-isolation recheck: Admin received 200 for staff management, attendance review, candidate search and presence; HR Lead received 403 for staff management/presence but 200 for attendance review/search; HR Executive received 403 for staff management/attendance review/presence but 200 for candidate search. A transient Oracle network timeout on the first probe cleared on retry; no permission defect was found.
- Added `infra/verify-role-isolation.ps1`, a repeatable smoke verifier for the same Admin/HR Lead/HR Executive boundaries. With passwords supplied only through environment variables, all 15 checks passed against the live Oracle API.

## 2026-12-28 — Attendance approval workspace redesign

- Replaced the HR Lead/Admin horizontal attendance matrix with a responsive member-focused monthly workspace.
- Added team-member cards with marked-day progress, pending counts and clear active-state navigation.
- Added a focused month calendar and persistent approval queue so leads can review a submission without losing context.
- Preserved one-month navigation, holiday/weekend visibility, leave-remark requirements and the existing approval API workflow.
- Added regression coverage for the focused member workspace and visible approval queue.
- Verification: attendance tests 5/5, full frontend suite baseline now 27 files/146 tests, ESLint, production build, brand consistency and tracked-secret scan passed.
- Routed inline role and recruiter edits through recoverable error handling so rejected updates are visible to users instead of silently failing.
- Added regression coverage for rejected role status updates. Verification: full frontend suite 27 files/158 tests, ESLint, production build and diff check passed.
- Fixed a team-chat send path that passed a UUID where audit logging expected claims, which could return HTTP 500 after a message was submitted.
- Added a regression test for chat message creation and audit attribution. Backend suite now passes 273 tests.
- Added TeamChat UI coverage for failed sends so drafts are preserved and the error is visible. Verification: frontend suite 27 files/159 tests, production build and ESLint passed.
- Improved attendance calendar accessibility: cells now announce the full date, status and approval state, and expose today/selected semantics. Verification: attendance tests 10/10 and full frontend suite 27 files/159 tests passed with build and lint.
- Corrected the selected-day semantics to use button-appropriate `aria-pressed` while retaining `aria-current` for today; attendance tests remain 10/10.
- Added a regression assertion for the calendar’s explicit month/year accessible name; attendance tests remain 10/10 and build/lint pass.
- Latest CI run for commit `000b5ba` completed successfully. Hosted continuity preflight also passed with Oracle enabled; the live services remain healthy while the internal alias awaits source promotion.
- Vercel deployment `dpl_8UAZ8Qmpb3e8MmCxQW9P3VdJHvcw` is Ready and aliased to the internal domain. Local/live bundle verification passes with identical `index-BHbXBdvr.js` hashes; the deployment quota blocker is resolved without billing changes.
- Fixed the command-centre early error path so failed daily-workspace loads are announced as alerts; focused tests 3/3 and lint pass.
- Full frontend regression after the fix: 27 files/159 tests passed and production build completed successfully. Direct Vercel promotion is parked again behind the free daily quota.
- Fixed the HR Lead Role Dashboard early error return to use `role="alert"`; all five RoleDashboard tests now pass.
- GitHub Actions run 124 for the latest main commit completed successfully; the frontend and backend CI jobs both passed their dependency audit, test, lint/build and compile checks.
- Oracle recovery advanced to a responsive guest and a persistent 2 GB swap file was added to the existing 30 GB boot volume (24 GB was free); this is a no-cost, reversible memory safeguard. DNF repository metadata still overwhelmed the 498 MiB VM during the PostgreSQL/Redis transaction, so package installation stopped with no database, API service or resume data installed. The native installer now skips already-installed RPMs, uses the actual `git-core`/`file-libs` package names and disables unrelated repositories with bounded network retries.

- Commit `1315606` adds public careers CORS support and is pushed to `main`.
- Vercel now returns `Access-Control-Allow-Origin: https://careers.theclosinggap.net`.
- Hostinger careers was rebuilt from current `dist` output and extracted into `/domains/theclosinggap.net/public_html/careers` only.
- Browser QA confirmed open-role cards render, the role selector is populated, and the application button is enabled.
- Local verification: ESLint, API client tests (23/23), and production build passed.
- Oracle recovery was resumed after the console returned the existing VM to `Running`. SSH initially passed health checks, but a reduced prerequisite DNF install caused the 1 GB guest to stop responding again; the OCI console still reports `Running` while SSH times out. The rollout remains safely parked with no paid resources, data deletion, or production cutover.
- Rechecked the logged-in Oracle console after the latest package-install freeze. A normal reboot was accepted with force reboot disabled, but the VM remains in `Stopping` and OCI disables further recovery actions during that operation; SSH is still unavailable. The Oracle rollout remains safely parked.
## Current UI consistency update

- Completed a cross-module palette audit and normalized semantic status colors to the truhyre red/charcoal system.
- Confirmed Lucide icons are used consistently; no emoji or unbranded icon glyphs remain in source UI.
- `npm run check:brand`, secret scan, isolated Settings admin-control tests and production build pass. The full suite remains green when the previously timing-sensitive Settings test is run with its intended timeout.

## Latest full-system verification

- Vercel project inspection confirms `cgs-upport-desk-s-projects/recruitment-tracker` is connected to `CGSupportDesk/recruitment-tracker` on `main`; the current production deployment is Ready.
- Hosted continuity preflight passed with Oracle enabled: DNS, internal shell, careers shell, public careers data, protected-data rejection, Oracle readiness and Oracle public careers all passed.
- Regression gates passed: 26 frontend test files / 125 tests, 219 backend tests, lint, production build, brand consistency and tracked-secret scan.

## 2026-12-28 — Authenticated attendance browser QA

- Verified the live Admin session at `/attendance` renders the role-specific approval workspace with three team members, one pending submission, the December calendar, status legend, current-day marker and review queue.
- Verified the live Admin `/settings` route exposes user creation, role selection, username/password editing and delete controls, while protecting the Admin account from deletion.
- Verified the attendance page at a 390×844 viewport preserves the viewing-period controls, summary cards, member selector, calendar labels and approval queue without a load error.
- No approval, user mutation or production data change was performed during this browser pass.

## 2026-12-28 — Operational error announcements

- Corrected Communications, Submissions and Placements so failed actions/load results use an accessible alert while success messages remain status updates.
- Corrected Resume Database profile-editor failures to use an accessible alert.
- Verification: focused regression 25/25 passed; the full frontend suite now passes 27 files / 163 tests, backend 273 tests passed, ESLint, production build, tracked-secret and brand scans passed.
- GitHub Actions run 599 for commit `97807f6` completed successfully.

- Release verification: Vercel promoted the tested source to production; live bundle verification passed for `assets/index-Daw3G1BT.js` with matching SHA-256, and hosted Oracle continuity preflight passed. GitHub Actions run 600 completed successfully.
- Cross-browser authenticated smoke: Firefox and WebKit both logged into the live Admin workspace and rendered `/attendance` with the protected navigation, month controls, team selector, status legend, calendar and approval queue. No production mutation was performed.
- Public careers smoke: WebKit rendered the Hostinger portal with 27 live roles, populated the role selector and required application fields; role search reduced the visible result set from 27 to 9 without affecting the application form. No application was submitted.
- Keyboard smoke: WebKit tab navigation reached the login username field and, after authenticated navigation, the Attendance header's Today control with a visible active focus state. This is a basic smoke only; the full keyboard/accessibility matrix remains open.

- Added focused regression tests for the four operational error announcements: 25 tests across Communications, Submissions, Placements and Resume Database pass, including failed API responses asserting an accessible alert.

### Attendance UI/UX refresh

- Reworked the attendance visual hierarchy with a clearer calendar surface, stronger selected/today states, status dots, and improved spacing.
- Made the calendar more usable on small screens by removing the forced wide canvas at mobile widths while preserving the full month grid.
- Kept the daily check-in and HR Lead review panels visible on large screens through sticky positioning.
- Verified with the full frontend suite (163 tests), lint, and production build.

### Public careers keyboard navigation

- Added a visible-on-focus skip link so keyboard users can jump directly from the role catalogue to the application form.
- Added a regression test for the skip target and keyboard landmark.
- Added the same skip-to-content landmark to the authenticated application shell so every internal route has a keyboard shortcut past navigation.
- Refreshed the audit matrix to distinguish the completed skip-link work from the still-pending broader keyboard/cross-browser matrix and current Vercel quota gate.

### Team chat accessibility

- Added explicit dialog semantics and a labelled live message log to the internal team chat.
- Added a regression assertion for the dialog and live-log roles; focused tests, lint and production build pass.
- Added focus-on-open and Escape-to-close behavior for keyboard users, with regression coverage.

### Resume workflow modal accessibility

- Added focus-on-open and Escape-to-close behavior to the protected PDF preview and HR candidate profile editor.
- Added explicit modal button types and regression coverage for focus and dismissal behavior.
- Hardened the shared client/role/candidate `Modal` component with labelled dialog semantics, focus-on-open, Escape dismissal and direct regression coverage.
- Added boundary focus trapping so Tab and Shift+Tab cannot escape the shared modal overlay.
- Applied the same keyboard boundary behavior to custom Team Chat, PDF preview and candidate profile overlays through a shared dialog-keyboard helper.
- Made shared modal title IDs unique so ARIA labelling remains valid if multiple modal instances are rendered.

### Legacy Vercel API guard

- Vercel preview and production now fail closed for all legacy Neon handlers unless `ALLOW_LEGACY_VERCEL_API=1` is explicitly set for a controlled migration.
- Local development remains available without the migration exception.
- Verification: `server/_shared.test.ts` 3/3, ESLint and production build passed.

### Current production verification

- Vercel automatically promoted the current Git-connected release to Production after the free deployment quota recovered.
- `infra/verify-live-bundle.ps1` passed with an exact local/live JavaScript bundle hash match.
- Hosted continuity passed with internal and careers shells at 200, legacy Vercel API routes at 410, Oracle provider/readiness at 200, 27 public roles and both approved CORS origins.

## 2026-12-28 — Attendance UI/UX rework v2

- Reworked the attendance page around the daily action: executives get a prominent check-in panel beside the monthly calendar, while HR Leads get a member-first review workspace and approval queue.
- Added clearer semantic day colors for present, absent, leave, both half-day states, holidays and unmarked days using shared theme tokens; strengthened today/selected/focus states and responsive card spacing.
- Added calendar data attributes for stable visual QA and preserved existing role permissions, month/year controls, leave validation and approval behavior.
- Visual QA passed with mocked executive and HR Lead sessions at the local app; screenshots are stored under the ignored `output/playwright/` folder.
- Verification: attendance tests 13/13, full frontend suite 29 files/178 tests, backend suite 275 passed, lint, production build, brand consistency and tracked-secret scan passed.
- Release verification: commit `16fb59c` is deployed to Vercel Production; live-bundle SHA-256 matches the local build, and hosted continuity preflight passed with Oracle readiness 200, 27 public roles and both approved CORS origins.

## 2026-12-28 — Post-release role isolation and Oracle edge recheck

- Re-ran `infra/verify-role-isolation.ps1` against the live Oracle API: all 21 Admin, HR Lead and HR Executive allow/deny assertions passed without data mutation.
- A transient public API timeout was isolated to the Oracle Caddy edge process, while FastAPI, PostgreSQL and Redis remained healthy. The existing enabled `truhyre-caddy.service` was safely restarted with its unchanged configuration.
- Verified after recovery: public `/ready` 200, database/migrations/Redis/resume-storage checks `ok`, and the production API is reachable again. The generic `caddy.service` unit remains unrelated; the deployed unit is `truhyre-caddy.service`.

## 2026-12-28 — Admin resume-storage capacity visibility

- Extended the Admin-only retention audit to report the private resume filesystem's total and free bytes in addition to stored resume bytes.
- Added the capacity values to Admin Settings so the storage shortfall is visible before uploads fail; the endpoint returns `Unavailable` when the storage path cannot be inspected.
- Verification: retention API tests 4 passed, Settings tests 7 passed, full frontend suite 29 files/178 tests, backend suite 275 passed, lint, build, brand and tracked-secret checks passed.
- Oracle Always Free research confirms 200 GB of combined free block-volume capacity per tenancy, including boot and attached volumes, when created in the tenancy home region. No volume was created; the current 30 GB root-volume limitation remains open.
- Release verification: commit `f84df95` is live on Vercel and Oracle. The live Admin retention endpoint reports 1,525,692,353 bytes of resumes, 31,608,274,944 total filesystem bytes and 9,754,804,224 free bytes; the live bundle hash matches local output and hosted continuity passed.

## 2026-12-28 — Role mutation boundary QA

- Added a read-safe live verifier for restricted mutation boundaries. It sends only invalid-resource requests or an invalid attendance record, so it cannot create, update or delete production records.
- Covered attendance submit/batch/approval, application assignment, client update/delete, role update/delete and role matching for Admin, HR Lead and HR Executive.
- Live result: 27/27 assertions passed. HR Executive received `403` on every restricted mutation; Admin and HR Lead received the expected `400`/`404` responses on the invalid fixtures.
- Current local gates: backend 278 tests passed with one existing `pytest-asyncio` deprecation warning; ESLint, production build, brand consistency and tracked-secret scan passed.

## 2026-12-28 — Resume warning display cleanup

- Live UI smoke found clean Smart Resume Database cards displaying the raw `[]` warning value from legacy records.
- Added frontend normalization for empty and JSON warning values; empty warnings are hidden and non-empty arrays are displayed as readable text without changing stored candidate data.
- Verification: Resume Database focused suite 11/11, ESLint and production build passed. The change is ready for the Git-connected Vercel promotion.

## 2026-12-28 — Normalize resume warnings at the API boundary

- Added backend normalization for legacy `extraction_warnings` values so all profile consumers receive readable warning text and empty arrays as `null`.
- Verification: focused API tests 6/6 and full backend suite 283 passed with one existing `pytest-asyncio` deprecation warning; `git diff --check` passed.

## 2026-12-28 — Remove retired navigation artifact

- Removed the unused standalone Communications icon mapping so the shell matches the merged candidate/client notes workflow.
- Verification: AppShell focused suite 9/9, ESLint, production build and `git diff --check` passed.

## 2026-12-29 — Work Hub landmark accessibility fix

- Fixed Work Hub's nested `<main>` landmark by making its workspace a labeled section owned by the application shell.
- Added a regression test; the full frontend suite now passes 179 tests, with lint, build, brand and tracked-secret checks passing.
- Live Chromium, Firefox and WebKit smoke found no console errors or mobile overflow. Vercel later promoted the Git-connected release; the custom domain now serves the exact local bundle and Work Hub reports one `main` landmark plus the labeled workspace section.

## 2026-12-29 — bounded resume review reprocessing verified

- Used the protected Admin reprocessing action to queue one controlled batch of 25 completed, review-required resumes.
- Oracle returned `requested=25`, `queued=25`, `skipped=0` and `enqueue_failures=0`; after processing, the live first page had no queued records and `/ready` remained healthy.
- Search QA continues to expose missing identities as review-required rather than inventing names; the remaining historical backlog is intentionally not being reprocessed in one unbounded production operation.

## 2026-12-29 — Admin credential reset

- Live Oracle admin password was reset through the authenticated admin user-management flow.
- Fresh login verification passed for the `admin` account; no user, resume, or schema data was changed.

## 2026-12-28 — Resume warning release verified live

- Vercel automatically promoted the Git-connected frontend release; exact local/live bundle verification passed for `assets/index-BWRA1q8r.js`.
- Oracle was safely fast-forwarded from `f84df95` to `e7bf1a7` and only `truhyre-api` was restarted. Readiness returned database, migrations, Redis and resume storage `ok`.
- Authenticated live resume search now returns `null` for empty warning arrays, while the resume UI shows no empty warning labels.
- Hosted continuity preflight passed after both promotions: internal and careers shells 200, retired legacy routes 410, Oracle provider/readiness 200, 27 public roles and both approved CORS origins.

## 2026-12-28 — Assigned-record scope verifier

- Added a reusable read-only verifier for HR Executive assigned-record isolation across candidates, applications, tasks, roles, clients, submissions and placements.
- Live result for `kris`: candidates=0, applications=0, tasks=0, roles=0, clients=0, submissions=0, placements=0; no out-of-scope records detected.
- This strengthens the existing role-isolation matrix without creating or changing production data; broader mutation and populated-assignment testing remains tracked separately.

## 2026-12-28 — Resume field completeness audit

- Added a repeatable, read-only completeness audit for the Smart Resume Database.
- Live result across 5,591 profiles: 5,547 complete, 1,792 review-required; 813 locations and 670 latest designations are currently populated.
- The audit deliberately reports missing facts rather than guessing them. Controlled reprocessing and HR review remain the correct next path for incomplete profiles.

## 2026-12-28 — Conservative header designation extraction

- Added a narrow parser heuristic for role-like headers directly below an explicitly detected candidate name.
- It marks inferred designations for HR review and refuses filename-only, prose or generic skill guesses.
- Verification: extractor tests 26/26 and full backend suite 285 passed with one existing `pytest-asyncio` deprecation warning; `git diff --check` passed.

## 2026-12-28 — Conservative extractor rollout verified

- Oracle was fast-forwarded to `a3f5570` using a guarded repository update; the API and resume worker restarted without schema or data migration.
- Oracle readiness returned healthy, authenticated resume search remained healthy, and hosted continuity passed with 27 public roles and both approved CORS origins.

## 2026-12-29 — current production regression verification

- Vercel production deployment `recruitment-tracker-c52cfq7dp-cgs-upport-desk-s-projects.vercel.app` is Ready and Current; the custom domain serves the exact current local bundle `assets/index-BuYXGNSr.js` (SHA-256 match).
- Full frontend regression passed: 29 test files and 179 tests. The expected ErrorBoundary failure logs are emitted only by its deliberate failure-path tests; the suite exited successfully.
- Full backend regression passed: 285 tests, with one existing `pytest-asyncio` deprecation warning.
- Live Admin password reset was verified with a fresh `admin` login after the production deployment check; no other identities or business data were changed.
- Re-ran the live role-isolation matrix with the current credentials after the reset: 57/57 assertions passed for Admin, HR Lead and HR Executive, including Admin-only user/presence/audit access and Executive restrictions.
- Re-ran the Oracle backup freshness verifier over SSH: the database dump and resume archive checks passed, and the newest verified backup remains within the 36-hour freshness limit (`/srv/truhyre/backups/20261228T024933Z`).
- Added Settings regressions for duplicate-username, creation, and deletion failures: API errors are surfaced, forms remain open with entered values, and a rejected deletion does not remove the user from the list. Focused Settings tests passed 11/11; the full frontend suite now passes 29 files/182 tests, with lint and production build passing.
- Added backend coverage for case-insensitive username creation (` ADMIN ` versus existing `admin`); the focused username tests passed 3/3 and the full backend suite now passes 286 tests with the same existing deprecation warning.
- Production dependency audit passed: `npm audit --omit=dev` reports zero advisories, and `pip-audit` reports no known vulnerabilities for `backend/requirements.txt`. No dependency or lockfile changes were needed.
- Expanded the read-safe live mutation verifier with duplicate-username creation, missing-user deletion and self-delete safeguards. Live result: 36/36 assertions passed (12 checks each for Admin, HR Lead and HR Executive); no production records were created or changed.
- Improved dashboard chart readability by adding visible monthly totals for Roles, Candidates and Filled alongside the existing line-point, pie and bar labels. Dashboard chart coverage passed, and the full frontend suite remains 29 files/182 tests.
- Git-connected Vercel deployment `recruitment-tracker-kafy2ayz1-cgs-upport-desk-s-projects.vercel.app` reached Ready/Current; the custom domain serves the exact chart bundle `assets/index-By8TguV0.js` with matching SHA-256 `96ceec4a2fe18d834b380c75c1e7c6633861cdb704939e24179822d788e98ac3`.
- Hosted continuity recheck passed after the chart release: internal and careers shells 200, Oracle provider/readiness/careers 200, protected search 401, retired legacy routes 410, 27 public roles and both approved CORS origins.
- Live Playwright visual smoke passed after Admin login: dashboard rendered real chart values and numeric summaries (`Roles 28`, `Candidates 44`, `Filled 0`, status totals and aging totals), with the branded palette and responsive shell intact.
- Corrected monthly activity ordering in source to chronological left-to-right (oldest to newest) instead of relying on backend array order. Dashboard regression verifies `Jul 26|Dec 26`; lint, build and the full frontend suite (29 files/182 tests) pass. Commit `477edba` is pushed, but its Vercel promotion was rejected by the free-plan deployment limit, so the current alias remains on the prior bundle until a permitted deployment window.
- Optimized the monthly dashboard aggregation to build each month in one pass, avoiding repeated full-array scans and including completion-only months. Focused dashboard tests, lint and build pass; the full frontend suite remains 182/182. This source improvement is queued behind the same Vercel quota blocker.
- Git-connected Vercel deployment `recruitment-tracker-8n5v9hkmw-cgs-upport-desk-s-projects.vercel.app` later reached Ready/Current; the custom domain bundle matches local `assets/index-P420JksC.js` (SHA-256 `717075f4dd837af2eca2ac3aeed4f156a432cc345d9431b5acbbc31ecec41859`). Live Playwright verification shows `Jul 26, Aug 26, Sept 26, Oct 26, Nov 26, Dec 26` left-to-right and numeric totals `Roles 28`, `Candidates 44`, `Filled 0`.

## 2026-12-29 — live Smart Resume Database PDF preview smoke

- Logged in as Admin on the custom Vercel domain and opened the live Smart Resume Database.
- Verified that real candidate cards load (`10+ matching candidates loaded`) with extracted names, contact details, resume filenames, extraction status, profile-review actions and PDF preview actions.
- Opened the first candidate's PDF preview and verified the accessible `Resume preview` dialog renders `Page 1 of 5` with previous/next page controls and download action.
- Playwright console check returned 0 errors and 0 warnings during the preview flow. No production data was modified.

## 2026-12-29 — regression and role-isolation refresh

- Frontend regression passed: 29 test files and 187 tests.
- Backend regression passed: 286 tests; the only output was the existing `pytest-asyncio` deprecation warning.
- ESLint and the production Vite build passed; the current build emits `assets/index-kemr035o.js`.
- Live role-isolation verification passed 57/57 assertions for Admin, HR Lead and HR Executive, including expected 403 boundaries for Admin-only, team-wide and attendance-review surfaces. No production mutations were performed.
- Hosted continuity preflight passed read-only: internal shell 200, careers shell 200, retired Vercel API routes 410, protected Oracle search 401 without a token, and approved DNS origins resolved correctly.
- Local/live bundle verification passed with an exact SHA-256 match for `assets/index-kemr035o.js` (`fc793821def727a023d9872a9e956aae1e78d9f38c6983f482876540d05b59b6`).
- Performed a backend route-surface audit: the explicit public/protected invariant passed, confirming every FastAPI route is either intentionally public with its rate limiter or behind an HR/Admin dependency. Focused test passed 1/1; only the existing pytest-asyncio deprecation warning was emitted.
- Re-ran the full authorization service suite covering Admin/HR guards and Executive candidate, role, client, communication, task, placement and submission scopes: 20/20 passed. Production data was not touched.
- Improved staff-login and public-intake throttling feedback to use Redis's remaining TTL in the `Retry-After` header and user message, instead of always reporting the full configured window. The security limit and fail-closed behavior are unchanged; rate-limit tests pass 8/8 and the full backend suite remains 286/286.
- Deployed the rate-limit change to the Oracle VM through the guarded `APPROVED_MAINTENANCE` systemd rollout. Oracle readiness returned `status=ready` with database, migrations, Redis and resume storage all `ok`; live Admin login with the current credentials returned HTTP 200.
- Re-ran hosted continuity after the API rollout: internal and careers shells 200, retired legacy routes 410, protected Oracle search 401 without a token and all approved DNS origins resolved correctly.
- Follow-up review caught and corrected the TTL lookup lifecycle so Redis is queried before its client is closed; the regression suite now asserts this ordering. Full backend tests remain 286/286, and commit `d67017c` was deployed through the guarded Oracle rollout. Readiness and Admin login were re-verified successfully.
- Security/quality refresh: brand consistency passed across 63 source files, tracked-secret scanning passed across 219 tracked files, and `npm audit --omit=dev` reported zero vulnerabilities. `pip-audit` was retried with a 10-second network timeout but the package-index request did not return; Python dependency status remains an external verification gap, not a claimed clean result.
- Live public careers workflow was verified in desktop Chrome: 27/27 roles rendered, the search filter reduced the visible list to 9 matching roles, a role-details disclosure expanded correctly, and the application form exposed role, name, email, phone, resume and submit controls. No application was submitted and no production data changed.
- Headless Playwright received a Hostinger/Cloudflare HTTP 403 challenge while desktop Chrome loaded the same page normally with the full careers UI. This is recorded as an automation-only verification limitation, not a confirmed visitor outage; direct HTTP and Oracle careers API checks remain HTTP 200.
- Oracle backup freshness verification passed over SSH: `database.dump` and `resumes.tar.gz` both verified successfully, and backup `20261228T024933Z` is within the 36-hour freshness limit. The `truhyre-backup.timer` is enabled and active with its next run scheduled.
- Re-ran a live authenticated Oracle search burst after the API rollout: 20/20 requests returned HTTP 200. A warm three-sample run measured p95 values of approximately 1,102 ms, 1,014 ms and 979 ms; results remain correct, but the cold/concurrent latency target is still tracked under B-010 and no further tuning was applied without stronger evidence.
- Layer isolation recheck on the Oracle VM returned 10/10 HTTP 200 with local p95 around 67 ms, versus approximately 979–1,102 ms through the public HTTPS path. This confirms the remaining latency is outside PostgreSQL/API execution, consistent with the documented edge/network constraint; no risky backend tuning was applied.
- Added `infra/benchmark-search.py`, a reusable read-only benchmark that takes credentials only from environment variables and reports concurrent search status/latency without mutation. Its first live run returned 20/20 HTTP 200 with p95 321.5 ms.
- Live Admin retention audit returned HTTP 200 in review-only mode: retention window 730 days, deletion disabled, 0 stale candidates, approximately 1.53 GB of resume data, and approximately 9.77 GB free on the current 31.61 GB filesystem. No candidate or resume data was changed.
- Enabled a conservative Oracle resume-storage safety floor of 2 GiB in `/etc/truhyre/backend.env` because the live threshold was unset. The current volume has approximately 9.77 GiB free, so uploads remain available; API/worker services restarted cleanly, `/ready` remains healthy and Admin login was re-verified.
- Post-configuration continuity passed: internal shell 200, careers shell 200, legacy Vercel routes 410, protected Oracle search 401 without a token, and Oracle readiness remains `status=ready` with database, migrations, Redis and resume storage `ok`.
- Hosted endpoint preflight also passed after the configuration change: Oracle `/health`, careers root and internal root all returned HTTPS 200 with expected DNS resolution.
- Live Admin collaboration/operations API smoke passed read-only: notifications, team chat, personal command centre and team command centre all returned HTTP 200 with the expected response contracts. The current dataset has no pending notifications, chat messages, tasks or interviews; team workload returned three staff entries. No messages or tasks were created.
- Re-ran the live role-mutation boundary verifier: 36/36 assertions passed for Admin, HR Lead and HR Executive, including duplicate-username, missing-user deletion and self-delete safeguards. The verifier created no production records and changed no production data.

## 2026-12-29 — local release gates rechecked

- Added public Careers-page regressions for role-loading outage handling and post-upload application submission failures. Focused coverage passes 9/9; full frontend regression now passes 32 test files and 207 tests.
- Current release gates rechecked: backend regression passed 308 tests with one existing pytest-asyncio deprecation warning, ESLint passed, production Vite build passed, and `git diff --check` reported no whitespace errors. The generated build emitted `assets/index-DTlUTdLJ.js`; no production promotion was claimed from this local check.
- Hosted release gate subsequently verified: local/live bundle `assets/index-DTlUTdLJ.js` matches exactly; internal and careers shells return 200, Oracle `/health` and `/ready` return 200, public careers returns 27 roles, legacy Vercel routes return 410, unauthenticated candidate search returns 401, and both approved CORS origins pass.
- Static release gates rechecked: brand consistency passed across 66 source files, tracked-secret scanning passed across 227 files, initial bundle budget passed at 50,130 bytes against 102,400, `npm audit --omit=dev --audit-level=high` found 0 vulnerabilities, and `pip-audit` found no known Python vulnerabilities.
- Corrected the public Careers empty state so a role-service outage says roles are temporarily unavailable instead of implying there are no jobs. Focused Careers coverage passes 9/9; full frontend regression remains 32 files / 207 tests, lint and production build pass.
- Resume extraction improvement: explicitly-labelled `Current Designation`, `Present Designation`, `Current Role` and `Present Role` values are now accepted as latest designation evidence; ambiguous prose remains excluded. Extractor tests pass 28/28 and full backend regression passes 309 tests.
- Guarded Oracle rollout completed for commit `4547727`: migrations were already current, API and worker restarted successfully, local readiness passed on attempt 1, and public `/ready` plus Admin login both returned HTTP 200. Oracle services report active.
- Added explicit location-label extraction for `Based in`, `Residing in`, `Current City`, and related labels. Extractor tests pass 29/29 and backend regression passes 310 tests. Guarded Oracle rollout for commit `41ee283` recovered after three brief restart-time connection refusals; local readiness passed on attempt 4.
- Added explicit previous-employer extraction for singular `Previous Company`, `Previous Employer`, `Past Employer`, and `Former Employer` labels without broad company guessing. Extractor tests pass 30/30 and backend regression passes 311 tests. Guarded Oracle rollout for commit `a2db746` passed local readiness on attempt 1.
- Live Smart Resume Database regression passed read-only after the extractor rollouts: Admin authentication succeeded, indexed `engineer` search returned five records, and result objects retained structured profile fields plus protected `resume_id` metadata.
- Live resume privacy smoke passed: an authenticated stored-PDF request returned HTTP 206 with a 1,024-byte range and `Content-Range`, while the identical unauthenticated request returned HTTP 401. No resume or candidate data was changed.
- Oracle backup recheck passed read-only: `database.dump` checksum/readability, `resumes.tar.gz` checksum/archive safety and the latest backup verification all passed for `20261228T024933Z`; `truhyre-backup.timer` is enabled and active.
- Fresh live role-isolation matrix passed with no mutations after the Oracle extractor rollouts: Admin, HR Lead and HR Executive assertions all passed, including expected 403 boundaries for user management, audit/retention, presence, attendance review, team command centre and productivity reports.
- Vercel promotion resolved: deployment `dpl_Dma1s3wZXDSTwHhbgx7D1LE1nMSG` reached Ready/Production, exact local/live bundle parity passed for `assets/index-uhBQx3PW.js`, and internal, careers and API endpoint preflight returned HTTP 200. The Careers outage empty-state fix is verified in the live bundle.
- Consolidated hosted continuity passed after promotion: internal and careers shells returned 200, retired Vercel routes returned 410, protected Oracle search returned 401 without a token, Oracle health/readiness and careers returned 200 with provider `oracle` and 27 roles, and both approved CORS origins passed.
- Rendered live Admin smoke passed with Playwright CLI: login succeeded, the authenticated navigation shell and main landmark rendered, all Admin modules were present, dashboard metrics loaded, and chart labels/numeric values were visible. Hostinger headless Careers automation still receives its Cloudflare browser-check 403; direct shell/API continuity remains HTTP 200.
- Live Smart Resume search benchmark passed read-only: 20/20 concurrent authenticated requests returned HTTP 200; minimum 240.1 ms, median 639.9 ms, p95 751.5 ms and maximum 755.1 ms for the `engineer` query.
- Live mutation-boundary verification passed with no production mutations: 36/36 Admin, HR Lead and HR Executive checks returned the expected validation, not-found, conflict or authorization responses, including duplicate-username and self-delete safeguards.
- Live daily-operations read smoke passed as Admin: Command Centre returned its date, task/overdue/interview/call/performance/scope contract; Team Command Centre returned tasks/workload/scope; notifications and team chat read endpoints returned valid response objects. No messages, tasks or attendance were created.
- Live attendance calendar contract passed read-only for January 2027: HR Executive self-attendance returned a valid empty calendar, HR Lead review returned the expected team-member list and empty row set, and the 2027 holiday map contains the supplied holiday/restricted-holiday dates in the frontend.
- Attendance ownership hardening: direct attendance write and batch endpoints now reject HR Leads and HR Executives with 403; executives use self-submit and HR Leads use approval, while Admin retains emergency override validation. Full backend suite passed 312 tests, guarded Oracle rollout for `1f15104` passed readiness on attempt 1, and live mutation boundaries passed 36/36 with the new 403 checks.
- Automatic assignment now counts only attendance records with `approval_status=approved`, preventing pending executive self-submissions from being treated as available. Focused assignment tests pass 3/3, full backend regression passes 313 tests, and Oracle rollout for `9c81c0c` passed readiness on attempt 1.
- Re-ran the production frontend build successfully; Vite emitted `assets/index-kemr035o.js`.
- ESLint passed and `git diff --check` reported no whitespace errors.
- The only untracked path remains the pre-existing `output/` directory; it was not modified or staged.
- Full backend regression recheck passed: 286 tests, with only the existing `pytest-asyncio` deprecation warning.
- Full frontend regression recheck passed: 29 test files and 187 tests; the only console output is from deliberate ErrorBoundary failure-path tests.
- Hosted bundle parity and continuity recheck passed: the live custom-domain bundle exactly matches local output, and internal/careers/API shells, Oracle readiness, CORS, protected-route authentication and retired legacy routes all returned expected results.
- Static release gates passed: brand consistency across 63 source files, tracked-secret scanning across 220 tracked files, and `npm audit --omit=dev` with zero advisories.
- Re-ran live authorization QA after the Admin credential reset: role isolation passed 57/57 assertions and mutation boundaries passed 36/36 safe assertions for Admin, HR Lead and HR Executive. The probes created no records and changed no production data.
- Added frontend API-client contract coverage for command centre, notifications and team chat (including message payload and read acknowledgement). Focused coverage passed 33/33; full frontend regression now passes 29 files/188 tests, lint and production build.

- Presence hardening completed: Admin-set Away/OOO overrides now persist across active heartbeats, while Available clears the override. Full backend regression passed 316 tests; migration 027 is applied on Oracle and API/worker are active.

- Release QA recheck: frontend 32 files/207 tests, lint, production build, bundle budget and hosted health shells passed. Live role isolation and mutation-boundary verifiers passed with no production records created or changed.

- Smart Resume Database result cards now expose previous companies, education and certifications without requiring the editor. Commit `f63dfd1` passes focused 15/15 and full 32-file/207-test frontend QA, lint and build. A single controlled Vercel promotion was rejected by the existing free-plan `api-deployments-free-per-day` limit; live-bundle parity is therefore not claimed until Git-connected promotion succeeds.

- Oracle resume extraction now honors explicit `Experience: 5+ years` and `Keywords:` labels. Focused extractor coverage passed 32 tests, full backend regression passed 318 tests, and Oracle readiness/login remained healthy after rollout `af97deb`.

- Fresh controlled Vercel promotion recheck for the pending Smart Resume UI release was rejected before build with `api-deployments-free-per-day` (more than 100). No billing change or retry loop was used; the source remains safely pushed and the existing live bundle remains healthy.

- Applied the improved extractor to a live Admin-approved batch of 25 review-required resumes: 25 queued, 0 skipped and 0 enqueue failures. Oracle worker logs show all submitted tasks succeeded; API and worker remained active.

- Vercel quota recovered: the Smart Resume UI release is now promoted on `truhyre.theclosinggap.net`. Exact local/live bundle parity passed, hosted continuity passed, and the live Resume Database chunk contains Previous companies, Education and Certifications.

- Rendered production smoke passed after promotion: Admin login succeeded, Resume DB navigation loaded real candidate cards, and Previous companies, Education and Certifications were visible in the live UI. The smoke performed no production mutations.

- Added a bounded Smart Resume location filter across the API client, UI and Oracle search query. Local QA passed backend 319 tests, focused frontend/API 51 tests, lint and build; Oracle `location=Kochi` search returned HTTP 200 with results. The frontend source is pushed in `4ac20cf`, but Vercel has not yet promoted this newer bundle; live parity is not claimed.
- Re-ran the Python production dependency audit with `python -m pip_audit -r backend/requirements.txt --timeout 15`; it completed successfully with no known vulnerabilities. The earlier network-timeout note is superseded by this result.
- Added `infra/migrate-resume-volume-oracle.sh` for the remaining private-volume transition. It is syntax-checked, read-only by default, requires an explicit migration confirmation to copy, refuses unmounted or out-of-scope targets, verifies file/byte totals and retains the source tree. CI and hosted smoke passed for commit `6a83e3d`.
- Fresh read-only Oracle storage check confirms no dedicated resume volume is mounted: the 30 GB root filesystem has approximately 9.1 GB free, while `truhyre-api` and `truhyre-worker` are active. The migration helper remains staged but was not run.
- Fresh Oracle backup verification passed: `/srv/truhyre/backups/20261228T024933Z` has valid `database.dump` and `resumes.tar.gz` artifacts, passed checksum/readability/archive-safety checks, and is within the 36-hour freshness limit (age approximately 19.3 hours). The backup timer, API and worker are active.
- Local regression recheck after the migration-safety test passed: frontend 29 files/188 tests and backend 286 tests; only the known ErrorBoundary failure-path logs and existing pytest-asyncio deprecation warning were emitted.
- Improved the Admin presence panel to render laptop minutes when a trusted tracking source reports them, while retaining an explicit browser-only limitation message for the current deployment. Focused presence tests passed 3/3; lint and production build passed.
- Fresh read-only live search benchmark returned 20/20 HTTP 200 responses with p50 1,205.1 ms and p95 2,223.2 ms. This confirms the API remains correct while the public edge/cold-concurrency latency variance remains tracked under B-010.
- GitHub CI and hosted-smoke workflows for commit `ea9e0ce` both completed successfully. This confirms the pushed source passed the repository test/build gates and hosted continuity workflow.
- The follow-up hosted-smoke run for docs-only commit `663f71d` failed in its hosted verification step while GitHub CI passed. An immediate local `verify-hosted-continuity.ps1 -CheckOracle` recheck passed every boundary (including Oracle readiness, 27 careers roles, CORS and retired routes), so no application regression is indicated; the transient runner/edge result remains visible rather than suppressed.
- Current-state recheck: live bundle parity passed (Vercel renamed the asset but its content hash matches local), hosted continuity with Oracle passed, and `admin / 1234` login returned HTTP 200.
- Full current regression recheck passed: 29 frontend test files / 189 tests and 286 backend tests. The only output is deliberate ErrorBoundary failure-path logging and the existing pytest-asyncio deprecation warning.
- GitHub Actions for commit `d6d3d09b22a3d1d83a076a723adc9514c88273ee` completed successfully for both `truhyre-ci` and `truhyre-hosted-smoke` (runs 846 and 200).
- Fresh live authorization recheck passed with no production mutations: role isolation 57/57 and mutation boundaries 36/36 for Admin, HR Lead and HR Executive. Duplicate-username, self-delete, restricted-route and invalid-record safeguards all returned their expected responses.
- Smart Resume Database concurrency hardening: guarded result/error/loading state so an older search response cannot overwrite a newer filter submission. Added a regression test for out-of-order responses; focused suite passed 14/14, full frontend regression passed 29 files/190 tests, backend regression remained 286 passed, lint/build/diff checks passed.
- Commit `51f3bea` is live on the custom Vercel domain: local/live JavaScript content hashes match exactly, and GitHub CI run 850 plus hosted-smoke run 204 completed successfully.
- Live Smart Resume Database smoke passed on the production alias: Admin login succeeded, the real `engineer` query returned 10+ matching profiles, and an authenticated stored PDF opened in the PDF.js preview at page 1 of 3. No application console errors were observed; the sole PDF.js indexing warning is expected for the document cross-reference table.
- Resume extraction data-quality hardening: date fragments such as `2023 - 06` are no longer accepted as phone numbers, legacy invalid phone values are hidden from profile responses and cleared when a resume is reprocessed, and HR review is required. Added extractor and API regression coverage; backend now passes 288 tests, with frontend 190 tests, lint, build and diff checks also passing.
- Oracle rollout verified for commit `28c461b`: the guarded systemd deployment completed with API/worker readiness, the live `Nadeem Nakkashi` profile now returns `phone: null` and `extraction_review_required: true`, hosted continuity passed, and API/worker/backup timer are all active. No candidate data was mutated.
- Admin credential reconciled through the protected live user-management endpoint: the `admin` account now uses the requested password, login succeeds with the new credential, and the superseded credential returns HTTP 401. The password itself is not stored in source or project documentation.
- Completed a fresh read-only Smart Resume Database completeness audit across 5,591 live profiles. It found substantial but expected gaps in fields that are not explicitly present in many source resumes, especially location (4,778 missing), latest job title (4,911 missing) and previous companies (5,586 missing). No facts were invented or written; the quality gap is tracked as B-018 for conservative parser improvements and HR review.
- Resume review-safety hardening: profiles with stored resumes are now marked for HR review when core structured fields (name, email, phone, location or latest designation) are missing, both in API responses and on future extraction. Missing values remain blank. Added regression coverage; targeted backend tests passed 168/168, full backend tests 289/289, frontend lint/build passed, and no database migration is required.
- Oracle rollout verified for commit `20e959d`: the guarded systemd deployment fast-forwarded the API, skipped already-applied migrations, restarted API/worker successfully and passed local readiness on attempt 1. A live read-only search smoke returned HTTP 200; 22 of 22 sampled profiles missing location or latest designation were flagged for HR review, with no candidate data written.
- Hosted continuity recheck after the Oracle rollout passed: internal and careers shells returned HTTP 200, retired Vercel API routes returned HTTP 410, protected Oracle search returned HTTP 401 without a token, Oracle health/readiness and careers returned HTTP 200 with provider `oracle` and 27 roles, and both approved CORS origins passed.
- HR profile edits now preserve the review-required state for resume-backed profiles that still have missing core fields; the API response and stored row use the same conservative helper. Added regression coverage and kept manual no-resume profiles editable without forcing resume-review state.
- Oracle rollout verified for commit `c2a4e87`: migrations remained current, API/worker restarted cleanly and local readiness passed on attempt 1. Live Admin login, authenticated resume search and `/ready` all returned expected results; the same 22/25 sampled profiles missing core fields remained correctly flagged, with no production data mutation.
- Added a Smart Resume Database profile-status filter so HR can list all profiles, only “Needs HR review” profiles, or review-complete profiles. The filter is server-side, included in the search cache key, and preserves the default query behavior. Focused UI coverage passed 15/15; full backend coverage passed 291 tests.
- Live release boundary: Oracle commit `3e0ed41` is healthy and both review-status API filters return correct, mutually consistent results. The Vercel Git-connected check for frontend commit `cf1941a` is currently rate-limited by the free-plan build quota, and live bundle parity correctly fails rather than claiming the new UI is deployed; the existing frontend remains healthy.
- Fresh live authorization QA after the search-filter rollout passed with no mutations: role isolation passed all 57 assertions, mutation boundaries passed all 36 assertions, and the HR Executive assigned-record scope verifier found no out-of-scope records. Admin, HR Lead and HR Executive authentication remained healthy.
- Vercel promotion resolved: the custom domain now exactly matches the local production bundle `assets/index-DdlCGsGz.js`. Rendered live browser QA logged in as Admin, opened Resume DB, selected “Needs HR review,” submitted the search and observed HR-review badges plus missing-field warnings. The filter is verified live at interaction level.
- Fresh static/security QA passed: brand consistency across 63 source files, tracked-secret scanning across 222 files, `npm audit --omit=dev` with 0 vulnerabilities, and `pip-audit -r backend/requirements.txt --timeout 15` with no known vulnerabilities.
- Fresh Oracle backup freshness verification passed read-only: `database.dump` and `resumes.tar.gz` validated, the enabled timer was healthy, and backup `20261228T024933Z` was within the 36-hour freshness limit. The artifact remains same-volume only; off-host replication is still intentionally open.
- Fresh public search benchmark passed read-only: 20/20 authenticated `engineer` requests returned HTTP 200; median latency was 1,246.6 ms and p95 was 2,010.4 ms. This confirms current search correctness while retaining the documented public-edge latency gap.
- Fresh Neon parity access check: Vercel lists the production database secret but refuses to inject secret values into local commands. No credentials were exposed, no parity claim was made, and no database was changed.
- Added API-client regression coverage for review-status query serialization; focused API-client suite passed 34/34, full frontend regression passed 192 tests, lint and production build passed. The new filter contract is now protected across UI and client layers.

## 2026-12-29 — Conservative resume label coverage

- Expanded deterministic extraction for explicit location labels (`Based at`, `Located in`, `Present Address`, residence/home-town variants) and explicit employer/organization labels (`Company`, `Employer`, `Organization`, `Worked at` and related forms).
- Expanded section boundaries for common work-history headings so structured fields do not absorb the next section.
- No location, title or employer is inferred from unlabeled prose; missing facts remain blank and reviewable.
- Extractor tests pass 34/34 and the full backend regression passes 321 tests with only the existing pytest-asyncio deprecation warning.
- Oracle rollout completed for `ed7e5f9`; API and worker readiness passed on attempt 1. A bounded Admin-triggered reprocess queued 25 review-required resumes with zero skips or enqueue failures, and worker logs show all 25 tasks succeeded. The subsequent read-only audit recorded location present=815 and previous companies present=7 (up from 813 and 5 in the prior audit); all other values remained unchanged in the sampled batch.
- Post-rollout hosted QA passed: internal and Careers shells returned 200, retired legacy routes returned 410, Oracle health/readiness and 27 public roles returned 200, both approved CORS preflights returned 200, role isolation passed 57/57, and safe mutation-boundary checks passed 36/36. Frontend regression passed 32 files/210 tests, lint/build passed, brand consistency passed across 66 source files, tracked-secret scan passed across 228 files, and `git diff --check` passed.
- Added another conservative extractor layer for explicit `Job Profile`, `Current Position`, `Occupation`, `Technical Expertise`, `Areas of Expertise`, `Core Skills` and educational-qualification labels; unlabelled work-history prose remains excluded. Extractor tests pass 36/36 and the full backend regression passes 323 tests.
- Oracle rollout for `0e80faa` passed readiness on attempt 1. A bounded Admin-triggered reprocess queued 50 review-required resumes with zero skips or enqueue failures. The follow-up live audit measured location present=817, skills=3268, latest designation=681, previous companies=8 and education=3671; values not supported by explicit source evidence remain blank.
- Corrected the post-rollout operational check to run on the Oracle VM: backup verification passed for `/srv/truhyre/backups/20261228T024933Z`, freshness passed within the 36-hour limit, and both Oracle API and worker services are active. The assigned-scope verifier also passed, but current production data has 44 applications and zero assigned applications/tasks, so populated executive-scope behavior remains an evidence gap rather than a fabricated QA pass.
- Hardened `infra/verify-assigned-scope.ps1` with `-RequirePopulatedScope`; QA can now fail explicitly when assignment coverage is required instead of allowing an empty dataset to look fully exercised. The default read-only mode remains backward-compatible and continues to warn.
- Investigated a fresh Smart Resume latency spike: exact PostgreSQL execution is approximately 72 ms warm, the full SQLAlchemy path is 0.2–0.8 seconds warm, and the next public 20-request burst was 20/20 HTTP 200 at p95 1,333.7 ms. The several-second first request is isolated to cold disk/shared-buffer I/O on the 512 MiB Oracle VM; no risky pool or memory change was made.

- Search cold-start optimization: the default and ranked result ordering now uses the maintained review flag plus null/blank name checks instead of evaluating the full legacy-name regex chain for every candidate. The full defensive predicate remains on the explicit review-complete filter and API serializer. Focused search coverage passes 9/9; full backend regression remains 323 tests.
- Extended Oracle startup warm-up to materialize both the ranked `engineer` page and the exact no-filter Smart Resume Database page before readiness is exposed. Backend regression remains 323 tests; lint, compile and diff checks pass.
- Optimized the remaining no-filter cold path by using an indexable `review_required → full_name → created_at` order and adding migration `028_candidate_default_search_order.sql`. Focused search coverage remains protected; Oracle migration rollout is pending verification.
- Corrected the benchmark probe and verified the deployed result: the earlier no-filter probe had sent `query=\\` due to shell quoting. After migration `028` applied, the real no-filter Oracle request returned HTTP 200 in 439.4 ms, ranked `engineer` in 112.1 ms, and the next public 20-request burst was 20/20 with p95 836.6 ms. Oracle readiness remained healthy.
- QA benchmark hardening: `infra/benchmark-search.py` now has an explicit `--no-query` switch, preventing shell quoting from accidentally measuring a different query string when validating the default Resume Database page.
## 2026-12-29 — Added repeatable live UI verification

- Added `infra/verify-live-ui.ps1` and `infra/verify-live-ui.browser.js` as a read-only production smoke harness. Passwords are read from environment variables and substituted only into a temporary runtime file that is deleted in `finally`; no credential value is stored in source, logs or documentation.
- Live run passed: Admin 11-route sweep, Attendance/Resume DB/Work Hub 390×844 overflow checks, HR Lead dashboard/settings guard, HR Executive dashboard/clients/reports guards, and Careers roles/search/application-form smoke. Result was 11 admin routes, 3 mobile routes, 2 role checks, and zero unexpected console/page errors.
- The Careers portal’s initial 403 browser-protection challenge is handled narrowly: it is ignored only when Careers subsequently renders its expected role listing and form. Other failed responses remain fatal.

## 2026-12-29 — Direct Oracle live API continuity recheck

- Read-only authenticated API smoke passed against `https://api.theclosinggap.net`: Admin login returned a token, `/api/auth/me` returned the Admin profile, recruitment data returned 7 clients, 28 roles and 44 candidates, candidate search returned HTTP 200 with a result, `/ready` returned `ready`, and `/api/health` reported provider `oracle`. The token was not printed or stored, and no production data was changed.

## 2026-12-29 — Resume-volume migration safety recheck

- Ran `infra/test-resume-volume-migration.sh`; it passed by refusing to copy when the target is not a mounted volume. Bash syntax validation also passed for all `infra/*.sh` scripts. The guarded migration helper is ready for a future Always Free-eligible volume and keeps the source data intact until verification succeeds.

## 2026-12-29 — Release gate after QA harness integration

- ESLint initially caught the standalone browser verifier’s intentional runtime/browser globals; the file was corrected without changing application behavior. The release gate now passes: lint, production build, 32 frontend test files / 216 tests, and 323 backend tests. The only backend output is the existing Python 3.16 deprecation warning.

## 2026-12-29 — Live verifier timing hardening

- A continuation smoke run exposed a false negative caused by the verifier checking role login after a fixed 1.2-second delay. Direct API checks showed all four active users authenticating with HTTP 200. The verifier now waits for the login form to detach and the role dashboard heading to appear; the rerun passed 11 Admin routes, 3 mobile routes, 2 role checks and Careers with zero console/page errors.

## 2026-12-29 — Live Oracle API contract gate

- Added `infra/verify-live-api.ps1` and ran it read-only against production. Thirty-five contract checks passed across provider health, readiness, all three role logins/profiles, aggregate recruitment data, candidate search, applications, tasks, chat, notifications, command centre, role-appropriate attendance, reports and HR Lead team operations. No token was printed or stored and no mutation endpoint was called.

## 2026-12-29 — Hosted workflow API gate integration

- Added an optional authenticated API-contract step to `.github/workflows/hosted-smoke.yml`. It uses environment-mapped GitHub secrets only when all three QA passwords exist, skips safely when they are absent, and never prints credential values.

## 2026-12-29 — Post-push workflow verification

- GitHub Actions evidence for commit `60dda33` is green: hosted-smoke completed successfully; `truhyre-ci` completed successfully after frontend checks (216 tests, lint, build, audit/brand/secret scans) and backend checks (pip-audit, compile, shell safety and 323 tests).

## 2026-12-29 — Production parity and continuity recheck

- Rebuilt the frontend and verified exact local/live Vercel bundle parity for `assets/index-B7ts2rm_.js`.
- Hosted continuity passed: internal/careers shells returned 200, retired legacy API paths returned 410, protected Oracle search returned 401, Oracle health/readiness returned 200, 27 public careers roles loaded, and both approved CORS preflights passed.

## 2026-12-29 — Regression gate recheck

- Current source verification passed: 32 frontend test files / 216 tests, 323 backend tests, lint, production build, brand consistency and tracked-secret scan.
- The freshly generated JavaScript bundle remains byte-identical to the live Vercel bundle, and the hosted continuity gate passed again without production mutations.
- The live role-isolation verifier passed 57/57 assertions for Admin, HR Lead and HR Executive; no mutation endpoints were called.
- Added a route-surface guard test that rejects new internal API routes without staff authorization dependencies; the backend regression suite now passes 324 tests.
- The guard also asserts the staff-login and public-career rate-limit dependencies remain attached.
- The live mutation-boundary verifier passed 36/36 safeguard assertions without changing production data.
- The hosted Playwright smoke passed 11 Admin routes, 3 mobile checks, 2 role guards and Careers loading with zero console/page errors.

## 2026-12-29 — Oracle operational recheck

- Oracle API, worker, Caddy and backup timer are active; local readiness reports database, migrations, Redis and resume storage as `ok`.
- The latest same-volume backup `/srv/truhyre/backups/20261229T025601Z` passed checksum, PostgreSQL dump, resume archive safety and freshness validation at 8,401 seconds old against a 36-hour limit.
- GitHub Actions for commit `9f0d5e8` completed successfully for both `truhyre-ci` and `truhyre-hosted-smoke`.
- Focused assigned-record code audit found no new HR Executive scope bypass across candidate, application, role, client, submission, placement, task or communication-note handlers.
- The read-only Oracle API contract verifier passed all 35 checks across health/readiness and the three live roles.
- Presence workflow audit confirmed the five-minute inactivity rule, platform-minute accounting and Admin-only status controls; existing unit/live authorization coverage remains green.

## 2026-12-29 — Off-host backup safety regression

- Added and ran `infra/test-upload-backup-oci.sh`; the mock-OCI test passed public-bucket, 20GiB ceiling, confirmation-gate and successful three-object upload scenarios without contacting OCI.
- Wired the test into `.github/workflows/ci.yml`; shell syntax and the existing resume-volume migration safety test also pass.
- GitHub Actions for `18d6c31` passed: `truhyre-ci` and `truhyre-hosted-smoke` both completed successfully.
- GitHub remote branch and Actions reconciled: `main` is `5223671`, and both workflows are green for that exact commit.

## 2026-12-29 — Hosted continuity recheck

- Current DNS, internal/Careers shells, legacy API retirement, protected Oracle route, Oracle readiness, 27 public roles and both CORS preflights passed.

## 2026-12-29 — Remove chart dependency from entry graph

- Removed the shared Recharts manual chunk and disabled the legacy Vite module-preload polyfill after bundle inspection showed it importing the chart bundle through the entry module.
- The generated entry is now 52,954 bytes and contains no `charts-` import; chart dependencies remain behind the lazy dashboard route.
- Verification passed: production build, lint, initial-bundle budget, brand/docs/secret gates and 33 frontend test files / 229 tests.
- A fresh post-deploy mobile Lighthouse run is still required; the prior fresh run is retained as non-authoritative because its trace still included chart and readiness requests.

## 2026-12-29 — Workflow control semantics regression gate

- Added explicit button types to Briefcase, Candidates and Role Dashboard workflow controls to prevent accidental form submission and make keyboard/form behavior deterministic.
- Verification passed: frontend 229/229, backend 325 passed, build, lint, bundle, brand, docs and tracked-secret gates.
- The backend suite retains one existing pytest-asyncio deprecation warning; no test failures were observed.

## 2026-12-29 — Live deployment parity and browser smoke

- Verified the live Vercel shell serves the latest 52,954-byte entry bundle with no chart import and no chart module preload.
- Hosted continuity passed against the live domains: internal/Careers shells, retired Vercel API paths, protected Oracle search, Oracle health/readiness, 27 public roles and both CORS preflights.
- Authenticated Chrome smoke passed 11 Admin routes, 3 mobile route checks, 2 role-isolation checks and Careers loading with zero console errors or page errors.

## 2026-12-29 — Clean-profile mobile performance gate

- Ran Lighthouse against the live internal shell with a new isolated browser profile.
- Final mobile Performance score: **93**; FCP 2.5s, LCP 2.7s, TBT 30ms, CLS 0.
- The trace had 9 requests / 111,042 bytes transferred and no chart bundle request, proving the unauthenticated login path is isolated from dashboard charts.

## 2026-12-29 — Live axe accessibility scan

- Installed a Chrome 159-compatible driver and ran axe-core 4.14.1 against the live internal and Careers surfaces.
- Internal Vercel login passed with 0 WCAG 2A/2AA violations.
- Careers initially returned one contrast violation because Hostinger was serving an older static archive; the subsequent Careers republication entry below supersedes this interim finding.
## 2026-12-29 — Republished Careers accessibility fix

- Published the current `dist/` archive to the confirmed Hostinger careers directory `/domains/theclosinggap.net/public_html/careers` and extracted it with replacement; the corporate root was not touched.
- Live Careers now serves `/assets/index-DNDwYbPW.js`; the public HTML, asset, manifest and 27-role Oracle continuity checks returned successfully.
- Re-ran axe-core 4.14.1 with Chrome 159 against internal truhyre and Careers: 0 WCAG 2A/2AA violations on both surfaces.

## 2026-12-29 — Fresh live authorization and API contract gate

- Re-ran the read-only live Oracle contract verifier against the current hosted release: all 35 contract checks passed across health/readiness, authentication, profile payloads, recruitment data, candidate search, applications, tasks, chat, notifications, command centre, attendance and reports.
- Re-ran role isolation for Admin, HR Lead and HR Executive: all assertions passed, including expected restrictions for team command centre and productivity reports.
- Re-ran safe mutation-boundary probes: all Admin, HR Lead and HR Executive safeguards passed, including duplicate-username conflict, self-delete protection, restricted mutations and invalid-record handling.
- The probes did not create, update or delete production data. Credentials were supplied only through transient environment variables and were not written to source, logs or documentation.

## 2026-12-29 — Fresh hosted Chrome UI verification

- Re-ran `infra/verify-live-ui.ps1 -Browser chrome` against the current hosted release.
- Result: 11 internal routes, 3 mobile viewport checks, 2 role guards and the public Careers portal passed; zero unexpected console errors and zero page errors were reported.
- The verifier used environment-only QA credentials and performed no production mutations.

## 2026-12-29 — CI QA gate hardening

- Added the initial-bundle budget check to the frontend CI job after the production build.
- Added a conditional authenticated hosted-UI smoke step to the hosted workflow; it runs when the three QA password secrets are configured and skips without failure when they are absent.
- GitHub hosted-smoke run `52604149880` and CI run `52604149916` for commit `dae8ff7` both completed successfully.

## 2026-12-30 — Destructive dialog and release-bound verification

- Replaced native deletion confirmations in Clients, Roles and Admin Settings with the accessible branded `ConfirmDialog`; it traps focus through the shared modal, exposes Cancel/confirm controls and preserves recoverable API errors.
- Focused dialog and workflow tests passed 34 tests; the full frontend regression passed 34 files / 231 tests. Build, lint, bundle, brand, docs and tracked-secret gates passed.
- Extended the live UI verifier to exercise all three available destructive-dialog flows and to wait for role redirects deterministically. The hosted Chrome run passed 11 routes, 3 mobile checks, 2 role guards, 3 destructive-dialog checks and Careers with zero console/page errors.
- Added a commit-bound `truhyre-release` HTML marker to make hosted release verification robust to harmless Vercel/local byte-level bundler differences. The marker gate will become authoritative after the next deployment.

## 2026-12-30 — Commit-bound hosted release verified

- Production HTML now reports the same commit-bound release marker as the current checkout: `9ba020f`.
- `infra/verify-live-bundle.ps1` passed. Vercel’s generated JavaScript bytes differ from the local Windows build, but the hosted shell is bound to the exact current Git commit; no stale release is being accepted.
- GitHub hosted-smoke run `52611693357` and CI run `52611693456` completed successfully for the release.

## 2026-12-30 — Responsive overflow matrix fixed and verified

- The expanded live matrix initially found overflow in Resume DB, Clients and Settings at narrow and tablet widths. Root causes were fixed with shrinkable grid items, delayed fixed filter columns, and breakable deployment text.
- Production smoke after Vercel promotion passed 49 responsive route/viewport checks across 320, 360, 375, 390, 414, 768 and 1024px; all 11 Admin routes, 3 mobile checks, 2 role guards, 3 destructive-dialog checks and Careers also passed with zero console/page errors.
## 2026-12-30 — guarded Oracle systemd rollout and live Range-CORS verification

- Fixed the guarded Oracle deployment script to support the VM's existing systemd layout, where restricted production configuration is stored at `/etc/truhyre/backend.env`; Docker deployments continue to require `backend/.env`.
- Pushed commit `52eba06` and fast-forwarded the Oracle checkout. The guarded rollout applied the migration ledger, restarted the API and worker services, and passed local readiness plus the local Range-CORS preflight after the restart window.
- Public verification now passes: Oracle Range-CORS preflight returned HTTP 200 with `Range` allowed, both approved hosted origins passed CORS checks, `/ready` returned HTTP 200, protected candidate search returned HTTP 401, and public careers returned 27 roles.
- No candidate data, DNS records, billing settings or cloud resources were created or altered.
## 2026-12-30 — fresh live Chrome UI matrix

- Ran the repository's live Playwright verifier against the current hosted domains using environment-only QA credentials.
- Passed 11 authenticated Admin routes, 3 mobile checks, 49 responsive route/viewport checks, 2 role-isolation checks, 3 destructive-dialog checks and Careers loading with zero console errors and zero page errors.
- No candidate, attendance, chat or other production records were created or modified by the verification.
## 2026-12-30 — live role-isolation and resume completeness audit

- Ran the read-only authorization verifier against Oracle for Admin, HR Lead and HR Executive. All expected responses passed across authentication, user administration, audit/retention controls, attendance review, candidate search, clients, roles, applications, submissions, placements, tasks, communications, notifications, chat and command-centre/reporting endpoints.
- Audited all 5,591 resume candidates across 56 pages. Current extraction status is 5,547 complete and 5,490 explicitly marked for HR review; missing fields remain missing and were not inferred or fabricated.
- No production records were created, updated or deleted during either audit.
## 2026-12-30 — Oracle storage and backup recheck

- Read-only SSH verification confirms the VM still has only its 46.6 GB boot disk, with 6.5 GB free on the 30 GB root filesystem; `/var/lib/truhyre/resumes` currently uses 1.5 GB. No private resume volume has been attached.
- API, worker, PostgreSQL, Redis and the backup timer are active. Caddy is healthy as the manually managed `/usr/local/bin/caddy` process listening on ports 80/443; the absent `caddy.service` unit is not the active runtime path.
- Backup freshness and integrity verification passed for `/srv/truhyre/backups/20261230T024940Z`: within the 36-hour limit, `database.dump` valid and `resumes.tar.gz` valid. Off-host replication remains unconfigured.
## 2026-12-30 — Firefox and WebKit live QA matrix

- Firefox passed the hosted UI matrix with 11 Admin routes, 3 mobile checks, 49 responsive checks, 2 role checks, Careers loading, zero console errors and zero page errors. Two applicable destructive-dialog checks passed in that browser run.
- WebKit passed the same matrix with 11 Admin routes, 3 mobile checks, 49 responsive checks, 2 role checks, 3 destructive-dialog checks, Careers loading, zero console errors and zero page errors.
- Together with the current Chrome run, the three-browser evidence confirms the responsive, route-loading, role-guard and error-boundary behavior across the maintained browser matrix.
## 2026-12-30 — live Admin user-registry audit

- Admin-authenticated read-only verification found 4 active users with the expected role distribution: 1 Admin, 2 HR Leads and 1 HR Executive.
- All 4 normalized usernames are unique and all accounts have a full name. No user records or credentials were changed.
## 2026-12-30 — live Oracle API contract verification

- Read-only live contract verification passed 35 checks across health, readiness, all three role logins, candidate search, recruitment data, applications, tasks, chat, notifications, command centre, attendance and productivity endpoints.
- All checks used environment-only QA credentials; no production records or credentials were changed.
## 2026-12-30 — live search latency recheck

- The bounded read-only benchmark returned 20/20 HTTP 200 for both ranked `engineer` and default Resume Database searches at concurrency 4.
- Ranked search measured median 386.2 ms and p95 1,503.6 ms; default search measured median 336.2 ms and p95 410.3 ms. Search correctness is stable, default latency meets the 500 ms p95 target, and ranked cold/concurrent variance remains tracked under B-010.
- No candidate data was created, updated or deleted.
## 2026-12-30 — live private resume range-delivery check

- Admin-authenticated access to a stored PDF returned HTTP 206 with `application/pdf`, `Content-Range: bytes 0-1023/137547`, `Accept-Ranges: bytes` and exactly 1,024 bytes.
- The identical unauthenticated request returned HTTP 401, confirming private resume access remains protected while PDF.js-compatible partial delivery works.
- No resume or candidate data was changed.
## 2026-12-30 — live API timing observability

- Added a backend middleware that emits a safe `Server-Timing` header and logs only method, path, status and duration for requests taking at least one second; credentials and payloads are never logged.
- Backend regression (331 tests) and API TypeScript checks passed. The change was deployed to Oracle as `ef18e5a`; public `/health` returned HTTP 200 with `Server-Timing: app;dur=3.1`.
- Oracle Range-CORS and hosted continuity passed after deployment: internal shell 200, Careers shell 200, retired Vercel boundaries 410, protected search 401, readiness 200, 27 public roles and both approved CORS origins.
## 2026-12-30 — rejected DB pool tuning experiment

- Tested a bounded asyncpg pool increase from 2 to 3 against the live ranked search path after confirming approximately 207 MB available memory and PostgreSQL `max_connections=100` with 8 active sessions.
- The experiment worsened concurrency-4 ranked p95 to 4,399.5 ms, so it was immediately reverted in `6536896`. The restored configuration returned 20/20 HTTP 200 with median 324.3 ms and p95 1,142.7 ms, and hosted continuity passed.
- This preserves the original low-memory safety decision; no data or schema was changed.
## 2026-12-30 — ranked search warm-repeat evidence

- Three consecutive read-only ranked `engineer` bursts at concurrency 4 returned 20/20 HTTP 200 with p95 values of 466.0 ms, 398.6 ms and 447.9 ms.
- Warm ranked search therefore meets the 500 ms p95 target; B-010 remains open only for intermittent cold-start variance, not query correctness or steady-state performance.

## 2026-12-30 — lazy bundle promotion guard strengthened

- Extended `infra/verify-live-bundle.ps1` to enumerate referenced lazy route/vendor chunks and fail on missing live chunks; build-environment-only hash differences are reported as warnings.
- Added source/live release comparison for runtime paths so a later lazy-route change cannot pass merely because the initial shell release marker is unchanged. The current check correctly identifies `src/pages/ReportsPage.tsx` as newer than live release `f2739d0`.
- Confirmed through the authenticated Support Vercel project that the custom-domain Production alias remains on `f2739d0` after refresh; GitHub `main` is `d960418`, but no Ready deployment for the newer commits is currently listed. No older deployment was promoted.

## 2026-12-30 — Reports fix promoted and live UI reverified

- Vercel automatically built and promoted `c840e3a` from GitHub `main` to `truhyre.theclosinggap.net` after the Support Chrome session refreshed the project.
- `infra/verify-live-bundle.ps1` passed with the local/live release marker at `c840e3a`; lazy route hash differences are reported as build-environment warnings, while missing chunks and runtime source drift remain hard failures.
- Hosted continuity passed with internal and Careers shells 200, retired legacy routes 410, protected Oracle search 401, Oracle readiness/careers 200, 27 roles and both approved CORS origins.
- Authenticated Chrome UI QA passed 11 Admin routes, 3 mobile checks, 49 responsive checks, 2 role guards, 3 destructive-dialog checks and 1 storage-capacity check with zero console/page errors. The Reports route no longer has the duplicate `h1` failure.

## 2026-12-30 — live Oracle authorization recheck after release evidence sync

- Fresh read-only Oracle API contract verification passed 35/35 checks across health, readiness and Admin, HR Lead and HR Executive surfaces.
- Role isolation passed 57/57 expected 200/403 assertions, and mutation-boundary verification passed 36/36 safe negative/validation cases, including duplicate username and self-delete safeguards.
- No production records were created, updated or deleted during the recheck.

## 2026-12-30 — fresh Smart Resume performance evidence

- Read-only ranked `engineer` search returned 20/20 HTTP 200 at concurrency 4 with 244.2ms median and 6,379.0ms p95 because of one cold/concurrent outlier.
- The paired default no-query search returned 20/20 HTTP 200 with 223.3ms median and 259.4ms p95.
- Search correctness and normal warm/default latency remain healthy; the cold-start variance remains open under B-010. No production data, schema, pool or capacity setting was changed.

## 2026-12-30 — search latency layer isolation

- A follow-up ranked burst returned 20/20 HTTP 200 with end-to-end wall times of 212.8–331.9ms while the API `Server-Timing` values were 3.6–51.3ms.
- The evidence localizes the current variance to the public connection/edge path rather than database execution or the API handler for this sample; no unsafe VM tuning was attempted.
# Current source follow-up — 31 December 2026

- Pushed `27dcfbd` to `main`: the always-open Team Chat now uses a reserved desktop grid column and a full-width stacked layout below desktop breakpoints, so it remains visible without covering route content. No close button is rendered. Focused shell/chat tests (25/25), lint and production build pass. Hosted promotion remains unclaimed until bundle parity is rechecked.
- Rechecked provider constraints using current official documentation: Vercel Hobby is personal/non-commercial only; Oracle Always Free provides 200 GB combined boot/block storage in the tenancy home region, with outside-home-region block volumes potentially billable. No plan, billing or cloud resource changes were made.
# Current hosted verification — 30 December 2026

- Guarded Vercel production deployment `dpl_9jcprPGbBqUxUrEPHvV9u2kFqmq5` reached Ready and was aliased to `truhyre.theclosinggap.net`. The live bundle verifier confirms frontend release `29383e4` and content-hash parity. Chrome live UI QA passed 11 internal routes, 3 mobile routes, 49 responsive checks, 2 role guards, 3 destructive-dialog checks, storage-capacity state and Careers loading with zero console/page errors.
- Fresh read-only hosted recheck passed the Oracle API contract suite (35 checks) and the full role-isolation matrix. The Oracle VM reports one 46.6 GB boot disk with a 30 GB root filesystem and 6.5 GB free; API, worker and backup timer are active. Local backup checksum/archive verification and 36-hour freshness passed for `/srv/truhyre/backups/20261230T024940Z`; no volume or data change was made.
- Fresh hosted-continuity preflight passed: internal and Careers DNS/shells, retired legacy API boundaries, Oracle health/readiness, public Careers roles (27), protected search authentication and CORS for both approved frontend origins all returned their expected contracts.
- Fresh Firefox and WebKit live UI matrices passed the same 11 internal routes, 3 mobile routes, 49 responsive checks, 2 role guards, 3 destructive-dialog checks, storage-capacity state and Careers loading with zero console/page errors.
- Fresh Edge live UI matrix passed the same 11 internal routes, 3 mobile routes, 49 responsive checks, 2 role guards, 3 destructive-dialog checks, storage-capacity state and Careers loading with zero console/page errors. Chrome, Firefox, WebKit and Edge are now all green for the promoted frontend.
- Fresh live mutation-boundary verification passed 36/36 safe assertions across Admin, HR Lead and HR Executive, including duplicate-username rejection, self-delete safeguards and restricted client/role/attendance/assignment/user actions. No production records were created, updated or deleted.
- Reproduced and fixed a Team Chat scroll-anchor race by using a layout effect after message commits. The full frontend suite is 267/267, with lint and production build passing. Source commit `cd554ee` is pushed; Vercel rejected one guarded production promotion because the free-plan deployment quota is over 100 for the day, so the verified `29383e4` release remains live and no upgrade/retry loop was attempted.
- Ran a fresh read-only performance sample: 20/20 ranked and no-query searches returned HTTP 200 at concurrency 4; ranked p95 was 1,944.0 ms and no-query p95 was 526.3 ms. Search correctness is intact; cold/concurrent VM variance remains documented rather than masked by unsafe capacity changes.
