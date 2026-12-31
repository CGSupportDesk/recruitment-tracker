# Changelog

## Unreleased

- Accessibility: corrected inactive desktop/mobile navigation links from the light brand token to the readable `brand-700` token after live contrast QA found a 2.09:1 “Roles” label on the white shell navigation.
- UX: converted Dashboard quick actions to in-app navigation so moving to Roles, Candidates, Resume DB or My Day does not reload the workspace or discard the active session; added regression coverage for all four destinations.
- QA: expanded the authenticated UX/UI verifier to audit the HR Lead and HR Executive dashboards for accessibility landmarks, text contrast and 390px horizontal overflow; the live matrix now passes 12 Admin routes, 51 responsive checks, 2 role-dashboard checks, 3 destructive dialogs, Careers loading and zero page/console errors.
- Accessibility: added a live route-level contrast audit and darkened sky, teal, amber and rose status text tokens to meet small-text contrast on their soft surfaces. The audit also handles the shell’s fixed gradient header correctly.
- Accessibility: promoted slate-300 calendar labels to the readable muted token so Attendance weekday initials remain visible at compact sizes.
- QA: updated the live UX/UI verifier to match the approved floating Team Chat contract: it now checks a fixed, viewport-fitting popup and no layout column/overflow instead of the retired in-flow side-column contract. The authenticated matrix passed 12 routes, 49 responsive checks, 2 role guards, 3 destructive dialogs, Careers loading and zero page/console errors.
- Accessibility: strengthened shared muted and small-label text colours, including slate-400 metadata and dashboard KPI supporting copy, so text remains readable on white panels and dark brand gradients.
- Dashboard: candidate-status donut labels now show each status name and count outside the slices with visible connector lines; zero-value slices are omitted from the donut while the complete summary remains below it.
- UX: compacted the selected-role detail panel into a responsive metadata grid, reduced vertical padding, and kept long skills/qualification values readable with full-value tooltips.
- UI: refreshed the shared colour system with red as the primary brand anchor and coordinated coral, teal, sky, amber, violet, cyan and lime accents for dashboards, statuses and supporting surfaces. Dashboard KPI cards and charts now use deliberate, labelled colour roles; Team Chat keeps its fixed bubble layout with a high-contrast unread badge.

## 2026-12-31

- QA: current release-gate rerun passed all 19 checks with 290 frontend tests across 35 files and 363 backend tests; the new client-side chat retry-timing regression is included.
- Security: added Redis-backed burst protection to authenticated Team Chat writes (120 messages per source per minute by default), with fail-closed Redis handling and 429 retry guidance. Focused rate-limit/authorization QA and the full 19-check release gate pass.
- UX: Team Chat now opens as a fixed popup above the floating bubble instead of joining the page grid, so opening it never changes route margins or resizes tables and forms. Unread badges and persistent incoming-message alerts remain unchanged. Focused TeamChat/AppShell QA passes 31/31; lint and production build pass.
- QA: rechecked the live Hostinger Careers root and `/roles` route; both return HTTP 200 with the required browser security headers.

## 2026-12-31

- Security: production Vercel deployments can no longer re-enable the retired Neon/Vercel data plane through `ALLOW_LEGACY_VERCEL_API`; controlled migration exceptions remain limited to local/preview environments.
- CI: GitHub frontend/backend CI and hosted smoke completed successfully for `b19dba6`.

## 2026-12-31

- Security: narrowed the legacy Vercel compatibility exception to explicit preview deployments; ambiguous Vercel environments now fail closed as well.
- QA: full release gate passed 19/19 after the guard refinement, with 289 frontend and 359 backend tests passing.

## 2026-12-31

- QA: re-ran the complete 19-check release gate successfully: 286 frontend tests, 359 backend tests, lint, build, API typing, bundle/security checks and backup/restore/OCI safety. The current Team Chat bubble/unread-alert/no-overlap contract remains covered.

## 2026-12-31

- Release: GitHub CI and hosted smoke are green for `8b2707b`; Vercel production parity is verified on `truhyre.theclosinggap.net` with matching runtime content.

## 2026-12-31

- CI/security: refreshed vulnerable transitive lockfile entries for `js-yaml` and `minimatch`. Clean `npm ci`, `npm audit --audit-level=high` and the full 19-check release gate now pass.

## 2026-12-31

- Resume extraction: added conservative explicit-label support for present/current location and recent job-title variants, with regression coverage and no change to the no-invention rule.

## 2026-12-31

- UX: narrowed the attendance team-selector focus treatment to keyboard-visible focus only, preventing mouse clicks from adding a full section highlight while preserving keyboard accessibility.

## 2026-12-31

- Security/audit: Admin team-presence overrides now create a `presence.updated` audit event containing the actor, target staff member and selected status. Added regression coverage for the persisted response and audit record.

## Unreleased

- UX: removed the large mouse-focus rings from shared fields, global candidate search and Briefcase controls. Keyboard focus remains visibly marked with the brand-accessible state. AppShell focused QA passes 22/22 and the full frontend suite passes 286 tests.
- UX: when Team Chat opens below the visible mobile route, it now scrolls into view with a bounded smooth reveal while preserving the no-overlap layout. Focused TeamChat/AppShell QA passes 30/30 and the full frontend suite passes 285 tests.
- UX: corrected Team Chat so only the unread bubble floats; opening it now reserves a desktop side column and stacks below content on smaller screens, preventing the popup from covering tables, forms or other route sections. Focused TeamChat/AppShell QA passes 29/29, the full frontend suite passes 284 tests, lint and production build pass.
- QA: added a strictly public `-PublicOnly` hosted UI verifier mode for login/Careers/accessibility/responsive checks when authenticated QA passwords are unavailable; it never bypasses or replaces the authenticated role matrix.
- QA: added three bounded Careers-load retries and narrow Hostinger challenge-response classification; public-only smoke now passes in Chrome, Firefox, WebKit and Edge while persistent Careers failures remain fatal.
- UI: workflow status badges now use semantic truhyre accents instead of rendering nearly every state in the same red treatment. Focused Badge QA passes 9/9 and the full frontend suite passes 283 tests; the runtime content hash is live through connected deployment `3d8d929`.
- Release QA: reran the complete 19-check gate; 279 frontend tests across 35 files and 357 backend tests passed in 155.4 seconds. Live bundle verification passed for `truhyre.theclosinggap.net`, including the floating Team Chat bubble, unread count and persistent message alerts. No production data or infrastructure was changed.

- QA: corrected the hosted Team Chat geometry verifier so intentional DOM sibling placement beside `<main>` is not mistaken for a layout column; fixed-position, no-column and overflow checks remain. Corrected live UI verification passes 12 routes, 3 mobile routes, 49 responsive checks, 2 role guards, 3 destructive-dialog checks and Careers loading with zero internal console/page errors.
- Hosted verification: Vercel deployment `dpl_J5gsycmsGgXWdCsMYDaYzmzwyDm7` is Ready/Production Current and aliased to `truhyre.theclosinggap.net`; live bundle parity passes, Oracle API contracts pass 35/35 and role isolation passes 57/57.
- Accessibility QA: the hosted UI verifier now executes the global reduced-motion rule and confirms animation/transition durations are reduced to 0.01ms or less under the preference; the full live Chrome matrix remains green.
- Release QA: the complete local 19-check gate passes after the verifier update with 274 frontend tests and 354 backend tests; lint, build, API typing, security and recovery-safety checks are green.
- Performance: memoized the AppShell Team Chat incoming-message handler so alert renders do not restart the 15-second polling effect; added regression coverage for refresh stability. Focused TeamChat/AppShell QA passes 27/27 and the full frontend suite passes 274 tests across 35 files.
- Added “Use existing profile” to role intake. Recruiters can search the Smart Resume Database and link a stored resume-backed profile to a role without re-uploading the resume. The backend records the source, enforces HR Executive scope, rejects resume-less profiles and duplicate role links, and returns a clear existing-resume status. Roles QA passes 9/9; the complete release gate passes 19/19 with 270 frontend and 354 backend tests.
- QA: aligned the hosted Team Chat verifier with the named dialog contract used by the component and unit tests; it no longer expects the retired complementary-region role.
- UI: removed the obsolete 1024–2200px table-card override tied to the retired permanent chat dock, restoring full desktop table headers and workspace usage while retaining responsive cards for narrow containers and phones.
- Verified the desktop table release is live on Vercel deployment `dpl_FNiDDLcMzAhFzjfsZ4WdsoBCC7Ka`, Production Current, custom-domain aliased and source-bound to `2421338`.
- Accessibility: notification badges now expose their visible count in the notification button's accessible name, with regression coverage.
- Release traceability: source commit `9064cd1` is pushed to `main`; focused AppShell QA, lint, production build and documentation checks pass. Vercel production remains documented separately until the commit is observed in the current deployment.
- UX: Team Chat incoming-message alerts now persist until opened or explicitly dismissed, so a short-lived toast cannot cause a missed message. Messages arriving while the popup is open are visible in the conversation without creating a redundant alert; focused TeamChat/AppShell QA passes 26/26 and the complete 19-check release gate passes with 273 frontend and 354 backend tests.
- QA: made the live Oracle API verifier compatible with Windows PowerShell 5.1 and re-ran the read-only matrices: 35/35 API contract checks and 57/57 role-isolation assertions pass across all three staff roles.
- Verified the role-intake release is live on Vercel deployment `dpl_AR9Hh3SJ73LNHs5VBUBwbWDxXqk5`, Production Current, custom-domain aliased and source-bound to `7d8a8cc`.

- Improved Team Chat popup accessibility without changing its floating-bubble layout: opening moves focus to the composer, Escape closes the popup and returns focus to the bubble, and initial page load no longer steals focus. Focused TeamChat/AppShell QA passes 23/23; the full frontend suite passes 269 tests across 35 files.
- Added baseline API security response headers (`nosniff`, frame denial, strict referrer policy and a restrictive permissions policy) with regression coverage. The complete local release gate passes all 19 checks in 97.9 seconds with 268 frontend tests and 353 backend tests; the latest source is not yet live because Vercel's free-tier daily deployment quota remains exhausted.
- Added a direct “Open team chat” action and an explicit “more new messages” summary when several alerts arrive. Local focused QA/build checks pass (22 focused, 269 full frontend tests); Vercel promotion remains pending the free-tier daily deployment quota and is not claimed live.
- Promoted `dc4c932` as Vercel deployment `dpl_H51jZz6ntDQRPULAM9GVjTwdcfTb`; exact live bundle binding and hosted continuity passed for `truhyre.theclosinggap.net`.
- Fixed the Team Chat notification race where multiple messages received in one poll could overwrite each other. Distinct incoming messages now remain as separate in-app alerts (up to three visible alerts), with unread counts still preserved on the bubble; focused TeamChat/AppShell QA passes 21/21.
- Hardened the initial-bundle gate to scan emitted entry JavaScript for database connection URLs, provider hosts, private-key headers and known credential prefixes. The production build, bundle guard and tracked-secret scan all pass without exposing values.
- Fixed hosted continuity CI so scheduled/push checks recognize the documented Oracle `resume_storage_capacity: unavailable` condition while still failing on database, migration, Redis, storage, provider, careers or CORS failures. Manual strict readiness checks remain available without the exception.
- Applied the same guarded capacity-only readiness handling to the authenticated Oracle API verifier, so enabling QA credentials will still exercise all three roles instead of failing before authentication.
- Added Team Chat duplicate-notification regression coverage so repeated polls cannot re-toast the same message. The frontend suite now passes 266 tests across 35 files; the full release gate remains green with 352 backend tests.
- Re-ran the complete release gate after the chat regression: all 19 checks passed in 99.2 seconds, including 268 frontend tests, 352 backend tests, lint, production build, API typing, bundle security and recovery-safety checks.
- Vercel auto-promoted the latest `main` build as deployment `dpl_HjCY4eak49bbZtYfcFbKnkB8Fin7`, Ready/Production Current and aliased to `truhyre.theclosinggap.net`; the hosted build remains Oracle-routed.
- Restored the complete local release gate on Windows by selecting Git Bash instead of the WSL launcher and making backup verification fall back from the Microsoft Store `python3` alias to a working interpreter. All 19 checks pass: 264 frontend tests, 352 backend tests, lint, build, API typing, bundle budget, security scans and backup/recovery/OCI safety.
- Verified the latest production alias is Ready on Vercel deployment `dpl_G8H3Kxfwc7rPn2sttDif1Yp58c2A`. Read-only Oracle checks remain healthy except for the planned 50 GiB resume-capacity gate on the 30 GiB root volume; no infrastructure or billing change was made.
- Added shell-level regression coverage for the in-app Team Chat message toast; AppShell QA passes 15/15 and the frontend suite now contains 265 tests.
- Updated the live browser QA verifier for the floating Team Chat design, including bubble accessibility, fixed popup geometry, bubble dismissal and layout-overflow checks.

- Reworked Team Chat into a floating branded bubble and popup so it no longer changes page margins or hides operational tables. Added unread-count badges, one-click read acknowledgement and in-app new-message toast notifications with sender/message previews. Focused TeamChat/AppShell QA passes 18/18; lint and production build pass.
- Promoted the floating Team Chat source commit `79e5f54` to Vercel production deployment `dpl_4bUR7z7TnXxwJfYtsBeu3chf7dpe`, Ready and aliased to `truhyre.theclosinggap.net`.
- Fixed the Windows release-gate shell selection so backup/recovery safety scripts use installed Git Bash rather than the WSL launcher; the backup-cleanup safety test passes and Linux/CI behavior remains unchanged.

- Added a release-gate check that prevents future Vercel compile failures by verifying the build-only `@neondatabase/serverless` compatibility dependency remains declared while retired handlers still import it. Frontend regression (271 tests), backend regression (352 tests), lint, production build, API typing and security checks passed. The aggregate gate was stopped by a Windows isolated-VM timeout in backup-cleanup safety, which remains an environment-only QA blocker.

- Vercel build diagnosis confirmed the retired fail-closed handlers still require `@neondatabase/serverless` at compile time; the dependency is restored as build-only compatibility. Source `6661807` passes the complete 18-check gate (271 frontend, 352 backend), while the corrected promotion is waiting on Vercel’s `api-deployments-free-per-day` reset.

- Added an Admin-only, read-only Audit activity panel in Settings backed by `/api/v1/audit-events`, with bounded API retrieval, accessible table semantics and public-intake versus authenticated-staff attribution. The complete release gate passes 18/18 with 271 frontend and 352 backend tests; lint and production build pass.

- Retained `@neondatabase/serverless` as a build-only compatibility dependency because retired Vercel handler files still import it before their production fail-closed guard; it is not used by the hosted Oracle browser data path.

- Frontend startup now uses Oracle `/health` liveness instead of the strict `/ready` deployment gate, preventing capacity-only 503s from creating noisy browser errors while preserving readiness enforcement in release/continuity checks. Source `d700e8a` passed the complete 18-check gate (270 frontend, 352 backend); Vercel promotion is pending the free-plan daily deployment quota reset.

- Repaired the live UI verifier to preserve authenticated SPA sessions across internal route checks instead of using full-page navigation that discarded `sessionStorage`. The fresh Chrome gate passed 12 internal routes, 3 mobile checks, 49 responsive checks, 2 role guards, 3 destructive-dialog checks, Careers loading and zero console/page errors; the known resume-capacity readiness gate is reported explicitly.

- Fresh authenticated read-only Chrome smoke passed across the 12 primary internal routes: Dashboard, My Day, Work Hub, Candidates, Resume DB, Submissions, Roles, Clients, Placements, Attendance, Reports and Settings. No horizontal overflow was observed at the tested desktop viewport and browser diagnostics returned zero errors or warnings; no production data was mutated.

- Git-connected Vercel deployment `dpl_J4MHwSH2G97axoECjkMtoMEmSzdF` promoted commit `9354fb8` to Production Current. Live bundle verification and browser QA confirmed the full-width shell, labelled candidate cards, 45 visible comment fields and no horizontal document overflow.
- Re-ran the complete 18-check release gate after promotion: 270 frontend tests and 352 backend tests passed, with lint, build, API typing, security scans and recovery-safety checks green.
- Reworked the desktop workspace margins: the shell now fills the available viewport without an artificial max-width, stays in one desktop row beside the permanent Team Chat, and dense tables use labelled cards through 2200px so right-side fields remain readable. Focused shell tests pass 14/14; lint and production build pass.
- Oracle guarded rollout reached source commit `b4aaf5e` and restarted both services successfully, but its readiness gate remains failed because the private resume path has only a 30 GB root volume against the required 50 GiB capacity. No infrastructure or billing change was made.
- Optimized ranked resume search ordering so PostgreSQL can use the GIN full-text index before applying deterministic review/name tie-breakers. A read-only Oracle plan for the sampled `engineer` query improved from 3643 ms to 206 ms; added a regression guard for the ordering.
- Hardened the Team Chat API schema to trim messages and reject whitespace-only content before database persistence. Added regression coverage; backend tests now pass 352/352. Oracle runtime source is deployed; readiness remains gated only by the undersized resume volume.
- Re-ran the complete 18-check release gate after the workspace promotion: 270 frontend tests and 348 backend tests passed, along with lint, production build, API typing, bundle budget, security scans and recovery-safety checks.
- Promoted the shared workspace margin correction in Vercel production deployment `dpl_3WJRrfYbCvbk3cLhahDF3akpKVWb`. The shell now uses a 2200px maximum width, reduced outer margins and a 304px Team Chat dock so dense sections keep their right-side fields visible; the live bundle verifier and read-only browser QA passed.
- Added a staging-only synthetic bulk resume benchmark with explicit live-host refusal, environment-only credentials and request/file latency reporting. No production or staging data was created during verification.
- Verified the legacy continuity presence heartbeat elapsed-time clamp already accumulates correctly and remains capped at 60 seconds per heartbeat. Added a static release-gate invariant; the full gate now passes 18 checks.
- Added Admin presence regression coverage for automatic Away versus the manual Admin override. Presence component QA passes 5/5 and the complete frontend suite now passes 270 tests across 35 files.
- Verified local/live bundle parity after the latest promotion: `infra/verify-live-bundle.ps1` passed, the live runtime is bound to `e9e5b96`, and the subsequent `8e1ab4c` documentation-only commit caused no frontend runtime drift.
- Added dashboard regression coverage for explicit empty states across monthly activity, candidate status, role status and aging charts; zero-valued KPI and summary metrics remain visible. Dashboard QA passes 2/2 and the full frontend suite now passes 268 tests across 35 files.
- Added role-intake coverage for the resume-required guard: candidate profiles cannot be created from the role workspace without a PDF/DOCX resume. Roles QA passes 8/8 and the complete frontend suite now passes 269 tests across 35 files.
- Added backend coverage for each client-sharing checklist flag, proving the API rejects submissions when either JD sharing or interview-tip sharing is unchecked. The full 17-check release gate passes with 269 frontend tests and 348 backend tests.
- Re-ran the release gate after the checklist API coverage; all 17 checks remained green, including lint, build, API typing, bundle budget, security and recovery safety checks.
- Re-ran current hosted QA: Chrome passed 11 internal routes, 3 mobile routes, 49 responsive checks, role guards, destructive-dialog checks, storage-capacity state and Careers loading with zero console/page errors; the Oracle API verifier passed 35/35 read-only contract checks across all three roles.
- Added a shared `min-width: 0` rule for workspace grids and child sections so long labels and controls wrap within the available page column instead of pushing content underneath Team Chat. Focused layout QA passed 33/33, lint and production build passed; commit `007a5cd` is pushed.
- Re-ran the full 17-check release gate after the workspace overflow fix: 267 frontend tests and 346 backend tests passed, with no new warnings beyond the known test-path logging and pytest-asyncio deprecation notice.
- Promoted the workspace margin/overflow fix through the connected Vercel deployment `dpl_4F13AK4nG1fQQ9tdEYguuw7ywziD`; live 1900×1000 and 390×844 Candidate-page screenshots confirm the right-side fields remain visible and Team Chat stays in a separate column.
- Fixed the Settings admin password-form accessibility warning by associating each password input with its username through a visually-hidden `autocomplete="username"` field. Focused Settings QA passed 15/15; source commit `638780c` is pushed, while live promotion awaits Vercel’s free deployment quota reset.
- Full 17-check release gate re-run after the Settings fix passed with 267 frontend tests and 346 backend tests.
- Added explicit native `name` attributes to the login username and password fields for browser autofill and accessibility compatibility. Focused LoginPage QA passed 3/3, lint and production build passed; commit `c49ea03` is pushed. Live promotion remains pending the Vercel free daily deployment quota reset.
- Re-ran the complete 17-check release gate after the login form hardening: 267 frontend tests and 346 backend tests passed, with lint, production build, API typing, bundle budget, secret scan, dependency audit and backup/restore/OCI safety all green.
- Re-ran the complete 17-check release gate after the dashboard coverage: 268 frontend tests and 346 backend tests passed, with lint, production build, API typing, bundle budget, secret scan, dependency audit and backup/restore/OCI safety all green.
- Reworked shared workspace margins so the permanent Team Chat column cannot hide the right side of dense operational pages. The chat dock now reserves 280–320px, and Candidates, Roles, Clients, Reports, Admin presence and Settings tables switch to labelled cards below 1320px of actual content width. Release gate: 17/17 checks, 267 frontend tests and 346 backend tests passed. Source commits `f557fc7` and `259b0ea` are pushed; Vercel promotion is waiting on the free-plan daily deployment quota.
- Fixed live dashboard chart clipping beside the always-open Team Chat: chart cards now allow grid shrinking, the status donut uses a responsive radius with no overflowing external labels, and numeric status summaries remain visible. Focused Dashboard QA, lint and production build pass.
- Corrected the Oracle backend README to reference the current migration inventory through `029`.
- Added the legacy-API guard invariant to the GitHub CI frontend job so every push and pull request checks all Vercel handlers, not only local release-gate runs.
- Strengthened the backend route-authentication contract so it requires an actual `require_hr`, `require_admin` or `current_claims` dependency instead of accepting an unrelated database dependency; explicitly allowlisted the multipart public-career upload and re-ran all 346 backend tests.
- Extended the responsive table fallback to Admin presence, Settings user management and retention review, with labelled cells and regression coverage so fixed-width operational sections do not clip beside the always-open Team Chat.
- Added a release-gate invariant that every Vercel API handler must call the fail-closed legacy API guard; the check covers all 12 handlers.
- Full release gate re-run after the responsive hardening, guard addition and storage-capacity default: 267 frontend tests and 346 backend tests passed across all 17 checks.
- Added an immediate presence heartbeat when a signed-in tab becomes visible again, so an active user returns to Available without waiting for the next 30-second heartbeat interval; regression coverage confirms the refresh is visibility-aware.
- Promoted the presence responsiveness update to Vercel runtime `6ccc280`; the live bundle verifier confirms commit binding and no frontend runtime drift.
- Re-ran the read-only candidate-search benchmark: all 40 ranked/no-query requests succeeded; warm ranked and no-query p95 remained below 500 ms, while one cold ranked outlier remains documented as an Oracle Always Free VM variance.
- Added a Team Chat regression proving hidden tabs do not poll and foregrounding refreshes immediately; the complete 16-check release gate passes with 264 frontend and 341 backend tests.
- Protected Team Chat refresh ordering so a slow older request cannot overwrite a newer conversation; focused chat QA passed 11/11 and the complete release gate passed with 265 frontend and 341 backend tests.
- Re-ran live Oracle contract and role-isolation QA after promotion: 35/35 API checks and all expected Admin, HR Lead and HR Executive authorization outcomes passed without mutations.
- Re-ran the authenticated Chrome live UI matrix after promotion: all internal routes, mobile checks, responsive checks, role guards, destructive dialogs, storage-capacity state and Careers loading passed with zero console/page errors.
- Re-ran the live UI matrix in Firefox and WebKit; both browser engines passed the full route/responsive/role/Careers checks with zero console/page errors.
- Extended the private Smart Resume search cache to 10 seconds with role/user scoping and mutation invalidation; backend regression now passes 342 tests, including cache reuse and invalidation coverage.
- Added failed-login quota isolation coverage proving the same username from separate sources cannot consume one another’s login quota; full backend regression now passes 343 tests.
- Guardedly promoted Oracle backend commit `2460a15`: applied migration 029, restarted API/worker, passed readiness and Range-CORS, then verified 35/35 live API contracts, role isolation and 20/20 ranked/no-query search requests.
- Refined Attendance calendar, status and team-member selection states to use slim brand accents instead of large rectangular focus/selection rings, while retaining visible keyboard focus.
- Replaced the full rectangular browser focus outline on keyboard-focused data rows with a slim truhyre brand accent, preserving a clear focus indicator without making an entire table row look like a selected panel.
- Added near-bottom-aware Team Chat scrolling: new messages follow the conversation when the user is already at the latest message, while reading older messages is not interrupted by background refreshes. Added regression coverage.
- Extended the hosted Playwright UI verifier to assert persistent Team Chat visibility, no close control, sibling-dock structure and zero geometric overlap at desktop and mobile widths.
- Added shared client-side validation for empty, duplicate and oversized attendance approval batches before network submission.
- Fixed attendance approval batch validation to reject duplicate records before database work; added explicit HR Executive authorization coverage.
- Added regression coverage confirming a failed batch attendance approval preserves the pending queue and re-enables retry.
- Added a single HR Lead “Approve all pending” attendance action for the selected month, while retaining individual approve/return controls for exceptions.
- Added visibility-aware Team Chat polling inside the always-open component so new messages refresh in the visible panel without duplicate discarded shell requests.
- Corrected the always-open Team Chat shell layout so the chat is a true reserved sibling column on large screens and stacks below the workspace on smaller screens; added regression coverage to prevent overlaying main content.
- Added recoverable Admin Settings loading with an in-panel retry action that preserves the workspace when the users or retention audit request fails.
- Changed Team Chat from a fixed overlay to an always-open responsive layout dock: desktop reserves a sticky right column, smaller screens place it below the workspace, and the close control is removed.
- Added an in-panel Retry action for Oracle candidate-page failures, preserving the candidate queue while a transient application-list request recovers.
- Added in-panel retry recovery for Attendance load failures in both executive self-attendance and HR Lead approval workflows, with regression coverage for each role.
- Added in-panel retry recovery for Command Centre and role-specific dashboard load failures, with regression coverage for HR Executive and HR Lead recovery paths.
- Added an in-panel Retry action for notification-service failures, with recovery coverage that restores reminders without affecting Team Chat.
- Added an in-panel Retry action for Team Chat load failures, while preserving unsent drafts for send failures.
- Added confirmation feedback when an Admin changes a team member's availability override, with regression coverage for the refreshed presence table.
- Added a recoverable Retry action for Client Submission history load failures and clear recovery state after a successful reload.
- Distinguished regular and restricted holidays in the attendance calendar with separate brand-aligned colors, legend entries and calendar metadata.
- Added visible success feedback to role creation, role/candidate deletion, and adding candidates to roles through both standard and resume-backed intake.
- Added visible success feedback to client and role creation, client deletion, and client updates in the Clients workspace.
- Added consistent success feedback to the role-specific dashboards for HR Executive task completion and HR Lead task assignment/creation.
- Added visible success feedback when a Command Centre task is completed, so the task removal and metric update are confirmed to the user.
- Added positive save feedback to inline Candidate and Role workspace edits, so assignment, status, interview date, comments and role updates visibly confirm when they succeed while existing error handling remains intact.
- Completed the dashboard chart status audit: Candidates by Status now includes every pipeline state (New through On Hold), keeps visible numeric summaries for each status and omits zero-value pie labels to avoid clutter while retaining complete counts below.
- Widened the shared internal workspace and the Careers, Login and Briefcase canvases so desktop pages use available horizontal space with tighter shell margins while preserving mobile breakpoints.
- Added regression coverage for the role intake resume dropzone and unsupported-file validation; the frontend suite now passes 243 tests.
- Added role-first resume intake: HR can add a candidate to a role with one resume-backed form, the Oracle API stores the private resume, queues background profile extraction, deduplicates by resume identity and creates the role link without losing the candidate from the Smart Resume Database. Profiles remain searchable for future roles even when their current role status is not Selected. Updated the role workspace copy and regression coverage.
- Removed the oversized focus ring from the navigated main landmark and Careers application container. Keyboard focus remains visible on interactive controls, while non-interactive page panels no longer show a rectangular border after selection or route changes.
- Added a mandatory client-sharing checklist to client submissions: HR must confirm both “JD shared” and “Interview tips shared” before the UI enables submission, and the Oracle/legacy API rejects any bypass. Existing history remains readable with false/unverified defaults; new migration `029_client_submission_sharing_checklist.sql` adds the fields.
- Hardened the Neon-to-Oracle cutover preflight so the explicit staff-migration write guard canonicalizes PostgreSQL schemes, default ports and trailing slashes, and rejects URLs without a database name; added regression coverage and re-ran the 16-check release gate (337 backend tests passed).
- Hardened live bundle verification to inspect referenced lazy route chunks and to fail when frontend runtime source changed after the live release marker. Local/Vercel chunk hashes may differ by build environment, but missing chunks and source/live release drift are now blocking signals.
- Verified the Git-connected Vercel promotion of `c840e3a`: lazy-bundle/source-drift verification, hosted continuity and the authenticated Chrome UI matrix all passed; the Reports heading fix is confirmed live with zero console/page errors.
- Re-ran live Oracle QA after the release-evidence synchronization: API contracts 35/35, role isolation 57/57 and mutation boundaries 36/36 passed without production mutations.
- Fixed the Reports route’s heading contract and regression coverage after live Chrome QA detected the shared page heading was not being surfaced correctly in the promoted runtime; the route now relies on the single shared shell `h1` and keeps its visible section title as `h2`.
- Fixed the Oracle Range-CORS verifier to use an explicit HTTP OPTIONS client; Windows PowerShell no longer misreports a healthy HTTP 200 preflight as an empty-status failure.
- Added conservative `Currently Based In`, `Residing At`, `Most Recent Role`, `Latest Position` and related explicit resume labels with regression coverage; no unlabeled-prose inference was introduced.
- Expanded conservative resume extraction for explicit `Based out of`, `Living in`, `Place of residence`, `Work location`, `Most recent designation`, `Latest role`, `Current job title` and related labels; added regression coverage without inferring from unlabelled prose.
- Promoted the conservative extractor update to Oracle commit `20edf92`; migrations were current, readiness and Range-CORS passed on the first attempt, and live API/role-isolation verification passed without changing production records.
- Extended the live UI verifier to assert that Admin Settings renders a recognized resume-capacity state (`Met`, `Not met`, or `Not verified`) instead of only checking that the route loads; the live Edge run passed with one storage-capacity assertion.
- Added backend regression coverage for unavailable resume-storage capacity telemetry; retention audit responses now remain explicitly non-compliant when the disk cannot be measured.
- Corrected the Admin Settings storage card so missing capacity telemetry is shown as `Not verified` rather than falsely marked `Met`; added a regression test and an accessible status notice explaining that the 50 GB requirement remains unproven until the private volume is measured.
- Added a shared route-aware page heading inside the main landmark and a regression contract requiring exactly one visible page `h1`; live Edge QA now passes the full browser verifier with zero console/page errors.
- Hardened `infra/verify-live-bundle.ps1` so test/spec-only commits after a live runtime release do not create false promotion failures; commit-bound bundle verification now passes against the promoted `19986d8` runtime.
- Added API request observability: safe `Server-Timing` response headers and slow-request logs containing only method, path, status and duration; deployed to Oracle as `ef18e5a` and verified through hosted continuity.
- Remote verification for `b61af4a` passed both GitHub workflows: `truhyre-ci` and `truhyre-hosted-smoke` completed successfully after the Oracle rollout-gate change.
- Hardened `infra/deploy-oracle.sh` to require a successful local readiness check and a configured-origin `Range` CORS preflight before declaring the API rollout healthy.
- Remote verification for `db029e4` passed both GitHub workflows: `truhyre-ci` and `truhyre-hosted-smoke` completed successfully.
- Added an explicit `tsconfig.api.json` type-check to the release gate and CI so legacy Vercel handler imports and fail-closed compatibility code are validated in clean installs.
- Hardened Oracle CORS for authenticated PDF.js range previews by allowing `Range` requests and exposing `Accept-Ranges`, `Content-Range` and `Content-Length`; preflight and ranged-response regressions pass.
- Retained `@neondatabase/serverless` for the explicitly controlled legacy migration path after verifying that legacy handlers import the client before their fail-closed 410 guard; Oracle remains the active production boundary.
- Lazy-loaded the Admin-only Settings route so login and everyday operational routes no longer carry its 18.7 KB module; the initial bundle is now 81,580 bytes against the 102,400-byte budget, with the full frontend suite still at 239 passing tests.
- Added a readiness success regression proving a mounted resume volume that meets both free-space and 50 GiB total-capacity gates returns healthy; the full backend suite now passes 331 tests.
- Simplified the server-driven capacity-status rendering in the eager Settings route, recovering initial-bundle headroom while preserving the Admin compliance display; the release gate remains green at 102,123/102,400 bytes.
- Wired the Admin Settings resume-storage card to the server-provided capacity target and compliance result, with a compatibility fallback for older API responses; focused Settings/retention tests and the full release gate pass.
- Added explicit Smart Resume search-cache invalidation after API-side candidate changes and asynchronous worker extraction, with a shared cache service and regression coverage; backend regression now passes 330 tests.
- Added a separate `/ready` resume-storage-capacity check and `MIN_RESUME_TOTAL_BYTES` configuration so the 50 GiB requirement can be enforced after an approved volume is mounted without confusing total capacity with free-space headroom.
- Hardened live-bundle verification to distinguish documentation/test-only history from frontend runtime changes; the current custom-domain verifier now passes while still rejecting unpromoted runtime changes.
- Rolled the multipart public career upload route to Oracle through the guarded systemd deployment path; migrations were current, readiness passed on the first attempt, and a no-file contract check returned 422 without creating candidate data.
- Added a multipart public career resume-upload endpoint with bounded chunk validation and shared transactional persistence; the frontend prefers it and falls back only when an older API deployment returns 404. Focused tests, lint, TypeScript build and the full release gate pass.
- Re-ran the autonomous release gate after the upload change: frontend 35 files / 239 tests, backend 328 tests, all 15 checks passed in 136.7 seconds; the existing pytest-asyncio deprecation warning remains non-blocking.
- Bounded the Oracle recruitment bootstrap payload to 500 rows by default (maximum 1,000) and added exact grouped client role/application totals, preventing thousands of candidate rows from loading during workspace startup while keeping Client totals correct; added backend and Clients UI regression coverage.
- Formalized `TEST_CASES.csv` into a 23-column execution repository covering identity, module/submodule, requirement linkage, scenario, preconditions, test data, steps, expected/actual result, status, environment, browser/device, automation, date, defects and evidence; the project-docs gate now rejects malformed or incomplete rows.
- Re-ran the hosted Playwright audit at 390px across all 12 authenticated routes: one named `main` per route, no unnamed buttons/links/inputs, no page-level horizontal overflow and no console errors. The 2027 attendance selector rendered January holidays including New Year Day and Republic Day.
- Re-ran the autonomous release gate: frontend 35 files / 238 tests, backend 326 tests, documentation/landmark/brand/secret/bundle checks and infrastructure safety scripts passed. The existing pytest-asyncio deprecation warning remains non-blocking.
- Added `npm run check:release`, a fixed-order fail-fast local release gate; its latest end-to-end run passed all 15 checks in 137.8 seconds.
- Strengthened the live UI verifier with document-language and visible heading-hierarchy checks alongside its existing landmark, control, dialog, table, image-alt and duplicate-ID audits.
- Split PDF rendering out of the shared vendor chunk and added a bundle-gate assertion that PDF, document-conversion and chart route chunks are not preloaded on the login entry path; the shared vendor chunk fell from 820KB to 376KB while the initial entry stayed within budget.
- Deferred the PDF.js import until a Resume Database preview is opened; added a regression contract proving the engine is not loaded on route entry and that preview loading remains authenticated.
- Re-ran the full frontend regression after the deferred preview change: 35 files / 237 tests passed, with lint and production build green.
- Recorded hosted continuity and current platform evidence: the Vercel free-plan build-rate window later cleared and the current production alias now serves `8dfe723` with verified release-marker/content-hash parity; no paid upgrade was made.
- Recorded the Oracle capacity evidence gap because no authenticated OCI Console window was available for a read-only quota/home-region check; no cloud resource was changed.
- Added a CI `check:landmarks` gate that statically verifies every application `main` landmark has an accessible name, protecting the login/Careers regression fix.
- Named the public Careers page `main` landmark after the same live structural audit found it unnamed; Careers, LoginPage, bootstrap and AppShell landmark coverage now pass in focused tests.
- Named the public login page `main` landmark after a live browser check found it was present but unnamed; LoginPage, bootstrap and AppShell landmark coverage now pass in focused tests.
- Expanded the requirements traceability matrix from 8 to 11 rows to explicitly cover accessibility, security and performance gates, while preserving honest partial and blocked statuses; documentation artifact check passes.
- Named the loading, API-outage, setup-required and authenticated-shell `main` landmarks so screen-reader users can distinguish bootstrap and workspace content regions; focused landmark/AppShell tests (22) pass.
- Added semantic `main` landmarks to loading, API-outage and setup-required screens so every bootstrap state has a consistent accessible page structure; focused tests, full frontend regression (35 files / 236 tests), lint and production build pass.
- Marked shared data-load and API-startup failures as assertive alerts so screen readers announce recovery-required errors, while preserving the existing retry action; the full frontend regression remains 35 files / 236 tests.
- Hardened CSV exports against spreadsheet formula injection by neutralizing formula starters in untrusted text while preserving ordinary signed numbers; added regression coverage. Full frontend regression now passes 35 files / 236 tests.
- Added route-change focus management to the authenticated shell: keyboard and assistive-technology users now land on the main content landmark after internal navigation instead of remaining on the clicked navigation control. Added regression coverage; focused AppShell tests (11), lint and production build pass.
- Added accessible relationships for Team Chat and Notifications overlays, including `aria-controls`, dialog naming and Escape-to-close behavior for notifications. Full frontend regression now passes 34 files / 234 tests.
- Added a shared reduced-motion media query that suppresses non-essential animation and transitions for users who request less motion, while preserving visible focus and state feedback.
- Replaced native `window.confirm` deletion prompts in Clients, Roles and Admin Settings with the branded accessible `ConfirmDialog`, preserving the existing API calls and error recovery while adding focus-trap/busy-state regression coverage. Frontend now passes 34 files / 234 tests.
- Fixed shared modal focus behavior so a parent rerender no longer steals focus from an active input; initial focus, Escape close, focus restoration and Tab trapping remain covered by regression tests.
- Strengthened hosted UI QA with direct destructive-dialog interaction checks and added a commit-bound `truhyre-release` marker so Vercel builds can be verified even when byte-level minification differs across build environments.
- Verified production marker parity for commit `9ba020f`; hosted-smoke and full CI completed successfully, and the marker-aware bundle gate passed against `truhyre.theclosinggap.net`.
- Refreshed dependency hygiene after the local toolchain repair: `npm audit --audit-level=high` found 0 vulnerabilities and `pip-audit` found no known Python vulnerabilities.
- Expanded the maintained QA case repository from the original smoke seed to 57 risk-based cases across product workflows and non-functional controls; 50 are evidenced PASS, while PARTIAL, NOT EXECUTED and BLOCKED states remain explicit.
- Fixed responsive overflow found by the expanded live matrix in Resume DB, Clients and Settings; the hosted Chrome verifier now passes 49 route/viewport checks across 320px through 1024px with zero horizontal overflow.
- Re-ran the live Oracle authorization gate against the current release: 35/35 API contract checks, role isolation and mutation-boundary verification passed for Admin, HR Lead and HR Executive without production mutations.
- Re-ran the hosted Chrome UI verifier: 11 internal routes, 3 mobile checks, 2 role guards and Careers passed with zero console/page errors.
- Hardened CI with the initial-bundle budget gate and a conditional authenticated hosted-UI smoke step. GitHub CI and hosted-smoke both passed for `dae8ff7`.
- Normalized button semantics across core workflows so standalone actions cannot accidentally submit a surrounding form, while login and public application actions explicitly remain `type="submit"`; frontend regression, lint and build pass.
- Re-ran dependency and secret hygiene: npm audit found 0 vulnerabilities, Python pip-audit reported no known vulnerabilities, and tracked-secret scanning passed across 271 tracked files.
- Re-ran live hosted continuity: internal and careers shells, Oracle health/readiness, protected route boundaries, public career roles and approved CORS origins passed; authenticated browser smoke remains environment-gated.
- Completed the authenticated browser matrix on Chrome, Firefox and WebKit: 11 internal routes, 3 mobile routes, 2 role checks, Careers loaded, and zero console/page errors.
- Used a Lighthouse baseline to fix the login main landmark, low-contrast helper text and missing `robots.txt`; the live score recheck is scheduled after deployment.
- Improved startup hygiene by preventing the chart vendor chunk from being module-preloaded before an authenticated dashboard route is opened; dashboard chart loading remains lazy and route-scoped. Mobile Lighthouse remains under target and is documented as open rather than overstated.
- Added an Oracle-hosted login fast path that renders unauthenticated access immediately while readiness refreshes in the background; added regression coverage for the pending-readiness state.
- Nested-lazy-loaded the Admin chart dashboard so Recharts stays out of the initial login and non-Admin dashboard graph.
- Re-ran live Chrome smoke after deployment; all covered routes, mobile checks and role checks passed with zero console/page errors.
- Added an enterprise audit and QA documentation set covering application inventory, design system, brand guidelines, test strategy/cases, traceability, defect register, security, performance, accessibility, browser/device compatibility, deployment and production readiness.
- Added original truhyre SVG logo variants, favicon/manifest wiring and replaced the sidebar placeholder mark with the branded logo asset; local runtime asset checks return HTTP 200.
- Validated the change with production build, ESLint, brand consistency, tracked-secret scan and 33 frontend test files / 228 passing tests.
- Follow-up validation also passed 325 backend tests and the initial bundle budget check (53.3KB against 102.4KB).
- Added a deterministic `check:docs` repository gate and wired it into CI to prevent missing QA, traceability and brand artifacts.
- Added verified 16/32/48/192/512px PNG brand exports and updated manifest/app icon references to use the raster assets.
- Completed a route-wide live UI/UX inspection across all internal modules and recorded responsive, branding, accessibility, chart-label and empty-state verification evidence.
- Added explicit labels to the Submission and Placement creation forms, improving hierarchy and mobile clarity without changing pipeline behavior; focused tests, lint and build pass.
- Improved Reports hierarchy with visible filter labels and responsive result cards for mobile widths; report filtering and CSV export behavior is unchanged, and focused tests, lint and build pass.
- Updated remaining integrated Work Hub labels from “Closing Gap” to `truhyre` so the module uses the same product identity as the rest of the application.
- Made Roles and Candidates responsive at phone widths: dense tables now become labeled cards so status, assignments, resume actions and history remain visible without horizontal clipping; focused tests, lint and build pass.
- Refined the Smart Resume Database hierarchy and responsive candidate cards: page context now leads the workspace, operational filters are grouped below it, and long profile content/actions wrap safely without changing behavior; full frontend tests, lint and build pass.
- Redesigned the login experience with a premium responsive hero/card layout, stronger hierarchy and branded security cues while preserving authentication and throttling behavior; full frontend tests, lint and build pass.
- Re-ran backup and migration safety regressions: OCI uploader, failed-backup cleanup, restore-rehearsal guards and resume-volume capacity guards all passed without cloud or production-data mutations.
- Separated public Careers browsing rate limits from application/resume-upload limits; focused tests pass 29/29 and the full backend suite passes 325/325. Deployed through the guarded Oracle rollout at `18a8599` and verified with 35/35 live API checks plus hosted continuity.
- Confirmed current head `bbe8fed`: live Oracle contract verification passed 35/35 and both GitHub release workflows completed successfully.
- Re-ran the read-only Smart Resume completeness audit across 5,591 profiles; incomplete fields remain review-required and no missing resume facts are invented or changed.
- Confirmed GitHub Actions `truhyre-ci` and `truhyre-hosted-smoke` completed successfully for commit `3386c91`.
- Ran a live read-only Smart Resume benchmark: ranked and default searches returned 20/20 HTTP 200; default p95 was 282.3 ms and ranked median was 216.2 ms, with a documented cold-start outlier.
- Hardened the live UI verifier with unique default Playwright sessions; Firefox and WebKit smoke passed the full route, mobile, role-guard and Careers matrix with zero console/page errors.
- Rechecked Oracle operations over SSH: API, worker, Caddy and the backup timer are active; the latest database/resume backup passed verification and freshness remains within the 36-hour limit.
- Re-ran dependency and secret hygiene checks: JavaScript production dependencies have 0 reported vulnerabilities, Python requirements have no known vulnerabilities, and the tracked-secret scan passed across 237 files.
- Re-ran the static and hosted release gate: ESLint, production build, hosted continuity and Chrome smoke passed; the browser matrix covered 11 internal routes, 3 mobile routes, 2 role guards and Careers with zero console/page errors.
- Re-verified the requested Admin credential through Oracle and reran the live authorization gate: 35/35 API contracts, 57/57 role-isolation assertions and 36/36 mutation-boundary assertions passed without production mutations.
- Re-ran hosted continuity: all DNS/shell, legacy-retirement and protected-route checks passed across Vercel, Hostinger Careers and Oracle.
- Added a repository-level pytest configuration so backend QA runs consistently from root or `backend/`; 324 tests pass in both locations.
- Rechecked the live staff registry and logins: all four intended accounts authenticate with the expected Admin, HR Lead and HR Executive roles; no credentials or user records were modified.
- Recorded the current Vercel deployment boundary: the tested notes-language source is pushed, but one controlled promotion was quota-rejected; the existing production alias remains healthy and unchanged.
- Simplified embedded contact-note language in Work Hub and record details; the underlying linked audit storage is unchanged. Focused tests, lint and build pass.
- Re-ran simplified-navigation QA: App routing, role navigation, Briefcase and embedded contact-note tests passed 22/22; standalone Communications remains redirected and hidden from navigation.
- Re-ran Dashboard chart QA: monthly chronology, numeric summaries and labeled status/aging charts passed with shared brand colors.
- Rechecked the live Admin retention audit: 5,591 candidates, zero stale candidates, approximately 1.53GB of resumes and 7.78GB free; deletion remains disabled and review-only.
- Re-ran the release static gate: lint, production build, npm audit, pip-audit and the tracked-secret scan all passed.
- Re-ran login throttling coverage: backend rate-limit tests passed 8/8 and Login UI tests passed 3/3, including retry guidance and successful-login counter clearing.
- Re-ran bulk resume intake safety coverage: backend archive/import tests passed 12/12 and Oracle-aware frontend/API/Smart Resume tests passed 55/55 without production uploads.
- Rechecked the live Oracle services and disk headroom: API, worker, Caddy and backup timer are active, no recent warning-level service logs were found, and the current root volume remains below the planned 50GB+ resume-capacity requirement.
- Re-ran hosted UI smoke in Firefox and WebKit; both passed internal, mobile, role-guard and Careers checks with zero console/page errors.
- Ran the live read-only Smart Resume benchmark: ranked and default searches both returned 20/20 HTTP 200; initial p95 was 3,692.0ms and 308.3ms, while a warm ranked rerun reached 282.9ms p95, confirming cold-start variance without changing production data.
- Re-ran backup safety tests and verified the live Oracle backup timer plus the latest database/resume backup; all checks passed without modifying production data.
- Audited frontend mutation routing across the active recruitment modules; hosted domains resolve to Oracle and no active page bypasses the Oracle API layer.
- Re-ran the complete regression gate: 228 frontend tests, 324 backend tests, 35 live Oracle contract checks, role isolation and mutation-boundary checks all passed; Vercel and Oracle readiness returned HTTP 200. Rendered Chrome smoke also passed 11 internal routes, 3 mobile routes, 2 role guards and Careers with zero console/page errors.
- Re-ran focused attendance QA: 16/16 tests passed for the 2027 calendar, one-day submission, leave validation, HR Lead approval/return and current-month navigation.
- Re-ran the Oracle backup freshness gate: database dump and resume archive checks passed, and the latest backup is within the 36-hour freshness limit.
- Re-ran production dependency security checks: JavaScript reports 0 vulnerabilities and Python requirements report no known vulnerabilities; no credentials were found in tracked source.
- Smart Resume bulk-upload status now identifies failed filenames for partial-success recovery; full frontend QA now passes 33 files / 228 tests, lint and build pass.
- Recorded the Careers retry source release and deployment boundary: source is tested and pushed, but Vercel's free-plan daily deployment quota currently prevents promotion; the visitor-facing change is not claimed live.
- Added an in-page Careers role retry action for transient role-loading failures, with regression coverage proving recovery without losing page context; full frontend QA now passes 33 files / 227 tests.
- Ran the read-only Smart Resume benchmark: ranked and no-query searches both returned 20/20 HTTP 200; p95 was 1,754.2ms and 228.0ms respectively, with cold-start variance retained as an open infrastructure observation.
- Added a current Edge run to the hosted browser matrix; all internal, mobile, role-guard and Careers checks passed with zero console/page errors.
- Extended the current hosted UI smoke across Firefox and WebKit; both browsers passed all internal, mobile, role-guard and Careers checks with zero console/page errors.
- Strengthened the Careers failure-state regression to verify submitted candidate details and the selected resume remain available for retry after an application error.
- Re-ran hosted continuity: all three DNS targets, Vercel/Hostinger shells, legacy 410 boundaries, Oracle readiness, protected search, 27 public roles and both CORS preflights passed.
- Added Smart Resume upload failure coverage so rejected uploads preserve the loaded results and expose a retryable error; full frontend QA now passes 33 files / 226 tests, lint and build pass.
- Re-ran the read-only Smart Resume completeness audit across 5,591 profiles with no page errors; incomplete fields remain review-required rather than being fabricated.
- Verified the Smart Resume production path directly: authenticated search returned a result and its linked private resume preview returned HTTP 206 for a bounded byte-range request.
- Re-ran the hosted Chrome functional smoke: all 11 internal routes, including Smart Resume, 3 mobile routes, 2 role guards and Careers passed with zero console/page errors.
- Added Admin password-update failure coverage so the error is visible and the entered value remains available for retry; full frontend QA now passes 33 files / 225 tests, lint and build pass.
- Re-ran the full regression and live authorization gates: frontend 224 tests, backend 324 tests, lint, production build, 35 Oracle API contract checks, role isolation and mutation boundaries all passed; no production data was changed.
- Re-ran the hardened hosted UI smoke in Firefox and WebKit; both passed all internal, mobile, role-guard and Careers checks with zero console/page errors.
- Rechecked Oracle operations and backup recovery evidence: all services are active, the latest database/resume backup passed checksums and readability, and freshness is within the 36-hour limit.
- Hardened the hosted UI verifier against a transient session/bootstrap race on mobile route navigation by retrying one missing main landmark; the full Chrome smoke passed with zero console/page errors.
- Added shared recruitment-data mutation tests for refresh-on-success, error propagation/data preservation and disabled loading; the full frontend suite now passes 33 files / 224 tests.
- Re-ran live role-isolation and mutation-boundary QA successfully for all three roles; assigned-scope verification passed but reported no populated Executive relationships, so no synthetic production records were created.
- Promoted the modal accessibility fix to the Vercel production alias; hosted Chrome smoke passed with zero console/page errors. Exact generated-entry parity remains pending because a forced clean rebuild was refused by Vercel’s free-plan daily deployment limit.
- Improved the shared modal accessibility lifecycle by restoring focus to the opening control after close; focused and full frontend regression suites pass.
- Verified the Admin credential update with a fresh live login and re-ran the hosted release checks: 35 Oracle API contract checks, 11 internal routes, 3 mobile routes, 2 role guards and Careers passed with zero browser console/page errors.
- Extended hosted browser QA to Firefox and WebKit; both passed 11 internal routes, 3 mobile routes, 2 role guards and Careers with zero console/page errors.
- Re-ran hosted Chrome smoke: 11 internal routes, 3 mobile routes, 2 role guards and Careers loaded with zero console/page errors.
- Re-ran the consolidated release gate: frontend 220 tests, backend 324 tests, lint, production build, brand/secret scans and all backup/restore safety tests passed.
- Added a CI regression for failed backups: a forced `pg_dump` failure must leave no partial timestamp directory behind.
- Added a CI safety regression for staging restores: production-looking database targets, invalid restore roots and missing staging confirmation are all refused before restore work begins.
- Fixed cutover preflight parsing for standard `postgres://` legacy database URLs and added regression coverage; focused cutover tests pass 19/19.
- Re-ran live Oracle authorization QA: 35 API contract checks and all 57 role-isolation assertions passed for Admin, HR Lead and HR Executive with no production mutations.
- Hardened the Oracle resume-volume migration helper with free-space checks and checksum verification; the source tree remains retained for rollback and both unmounted-target and insufficient-capacity safety regressions pass.
- Stabilized the default frontend regression command with a 15-second Vitest test timeout; the full 32-file / 220-test suite now passes under parallel jsdom load, with lint and production build green.
- Re-ran read-only live QA against Oracle: role mutation boundaries passed 36/36; Smart Resume search returned 20/20 HTTP 200 for both `engineer` and no-query bursts. At concurrency 4, `engineer` p95 was 1,554.6ms and no-query p95 was 362.7ms; no production data changed.
- Re-ran the live Chrome smoke after the current release: 11 Admin routes, 3 mobile routes, 2 role guards and public Careers passed with zero console/page errors; no production data was changed.
- Verified documentation follow-up `a5d1279`: `truhyre-ci#1078` and `truhyre-hosted-smoke#433` both completed successfully.
- Verified mutation-coverage commit `a399d48`: `truhyre-ci#1077` and `truhyre-hosted-smoke#432` are successful for the current source, with frontend/backend jobs green and hosted smoke passing.
- Added frontend failure-path coverage for placement lifecycle updates and client-response saves; rejected mutations now have regressions proving the selected record/editor remains available for retry. Full frontend suite now passes 32 files / 220 tests; lint passes.
- Verified the runtime-maintenance push `b3ef0a2`: `truhyre-ci#1075` completed successfully in 59 seconds and `truhyre-hosted-smoke#430` completed successfully in 24 seconds; the hosted run no longer reports the deprecated Node 20 action warning.
- Updated the GitHub Actions workflow dependencies to the current Node 24-compatible major releases (`checkout@v7`, `setup-node@v7`, `setup-python@v7`) to remove the deprecated Node 20 runtime warning from CI. The workflow files pass whitespace validation; hosted verification will run on push.
- Added Roles workspace regression coverage for candidate status updates and safe deletion failure handling; the candidate row remains visible when the API rejects deletion. Full frontend suite now passes 32 files / 218 tests.
- Added HR Lead command-centre regression coverage for team-task creation, including trimmed title, selected assignee, due-date serialization, API payload and immediate queue insertion. Full frontend suite now passes 32 files / 217 tests.
- Rechecked Oracle operations over SSH: API, worker, Caddy and backup timer are active; the latest verified backup `20261229T025601Z` passed checksums, PostgreSQL dump readability, resume-archive safety and the 36-hour freshness gate at approximately 3.1 hours old. Resume storage remains 1.5GB on the current boot-volume layout; no data was changed.
- Re-ran the read-only Smart Resume benchmark against Oracle: no-query and `engineer` bursts returned 20/20 HTTP 200; cold-burst p95 ranged from 755.0ms to 1,547.4ms, while immediate warm repeats fell to 223.8ms and 394.3ms. The documented single-micro cold-start variance remains open; no production tuning or data mutation was performed.
- Added conservative live accessibility assertions to the cross-browser verifier: one `main` landmark per internal route, accessible names for interactive controls, `alt` attributes on images and keyboard/programmatic focus on the skip link after login. Chrome, Firefox and WebKit all passed the new checks with zero console/page errors.
- Hardened `infra/verify-live-ui.ps1` with explicit Chrome, Firefox, WebKit and Edge selection and a 1-second lazy-route stabilization window. The current read-only live smoke passed in Firefox, WebKit and Chrome: 11 Admin routes, 3 mobile routes, 2 role guards, Careers loading and zero console/page errors in each browser.
- Re-ran the current local and live quality gate: 32 frontend test files / 218 tests and 324 backend tests passed; Oracle API contracts passed all 35 checks, and the browser smoke passed 11 Admin routes, 3 mobile routes, 2 role guards and Careers with zero console/page errors.
- Reconciled GitHub `main` at `38f4da9` with both `truhyre-ci` and `truhyre-hosted-smoke` completed successfully for that exact commit.
- Re-ran hosted continuity on the current domains: internal and Careers shells returned 200, retired legacy paths returned 410, protected Oracle search returned 401, Oracle health/readiness and 27 public roles returned 200, and both approved CORS origins passed.
- The earlier `5223671` release gate also completed successfully; it is retained as historical CI evidence below.
- GitHub Actions verified commit `18d6c31`: both `truhyre-ci` and `truhyre-hosted-smoke` completed successfully, including the new mock-OCI backup safety regression.
- Added `infra/test-upload-backup-oci.sh`, a mock-OCI safety regression proving the optional off-host uploader rejects public buckets, projected usage over 20 GiB and missing confirmation, while allowing only the explicitly confirmed mocked upload; CI now runs it without contacting OCI.
- Audited the Admin-only presence workflow: browser heartbeats count platform activity, visible-but-idle tabs stop adding minutes, manual Available/Away/OOO controls remain protected, and the effective status resolves to Away after five minutes without a heartbeat.
- Re-ran the authenticated Oracle API contract gate with all three current roles: 35 checks passed across health/readiness, profiles, recruitment data, search, applications, tasks, chat, notifications, command centre, attendance, reports and team operations.
- Completed a focused code audit of assigned-record authorization across candidates, applications, roles, clients, submissions, placements, tasks and communication notes; each inspected HR Executive path applies the expected ownership/assignment predicate, with no new bypass found.
- GitHub Actions completed successfully for the latest operational documentation push `9f0d5e8`; both `truhyre-ci` and `truhyre-hosted-smoke` are green.
- Rechecked Oracle operations over SSH: `truhyre-api`, worker, Caddy and backup timer are active; `/ready` reports database, migrations, Redis and resume storage `ok`; backup verification passed checksums, PostgreSQL dump readability, resume-archive safety and the 36-hour freshness limit.
- Re-ran the hosted Playwright smoke with the current credentials: 11 Admin routes, 3 mobile overflow routes, 2 role guards and public Careers loading passed with zero console/page errors.
- Re-ran the live mutation-boundary verifier with the current credentials: all 36 invalid/safeguard assertions passed for Admin, HR Lead and HR Executive, with no production records created, updated or deleted.
- Tightened the API route-surface guard to require `staff_login_rate_limit` on staff login and `public_career_rate_limit` on both public careers endpoints, preventing future removal of the public abuse controls.
- Added a backend route-surface regression test requiring every non-public `/api` endpoint to declare `require_hr` or `require_admin`; explicitly public health/career/login boundaries remain covered by their approved controls. Backend suite now passes 324 tests.
- Re-ran the live role-isolation matrix with the current staff credentials: all 57 Admin, HR Lead and HR Executive authorization assertions passed, including Admin-only settings/audit/presence access, Lead team/report access and Executive restrictions.
- Re-ran the current regression and hosted release gate: 32 frontend test files / 216 tests, 323 backend tests, lint, production build, brand consistency and tracked-secret scans passed; the fresh local bundle still matches the live Vercel bundle and hosted continuity passed all checks.
- Rechecked production parity after the latest workflow changes: local/live Vercel bundle hashes match exactly (`assets/index-B7ts2rm_.js`), and hosted continuity passed DNS, portal shells, legacy API retirement, Oracle health/readiness, 27 public roles and both CORS origins.
- Verified the post-push GitHub Actions runs for `60dda33`: hosted-smoke succeeded; `truhyre-ci` succeeded with frontend audit/brand/secret checks, 216 frontend tests, lint/build, Python dependency audit, shell checks and 323 backend tests.
- Wired the authenticated Oracle API contract verifier into the hosted smoke workflow as a secret-safe optional step; it runs when QA credentials are configured and skips cleanly otherwise.
- Added `infra/verify-live-api.ps1`, a read-only Oracle API contract verifier. It passed 35 checks across health/readiness and Admin, HR Lead and HR Executive authentication, profile, recruitment data, search, applications, tasks, chat, notifications, command centre, attendance, reports and team operations.
- Hardened the live UI verifier to wait for the login form to detach and role-specific dashboard content to render instead of relying on a fixed 1.2-second delay. The rerun passed 11 Admin routes, 3 mobile routes, 2 role checks and Careers with zero console/page errors; direct API login for all four active users also returned HTTP 200.
- Fixed lint integration for the standalone Playwright browser verifier by declaring its intentional runtime/browser globals; lint, production build, frontend tests (216) and backend tests (323) now pass together.
- Revalidated the private resume-volume preparation path: the migration safety test refuses an unmounted target, all infrastructure shell scripts pass syntax validation, and no production storage was changed.
- Rechecked the live Oracle API without mutations: Admin authentication/profile, recruitment data (7 clients, 28 roles, 44 candidates), indexed candidate search, readiness and provider health all returned expected results.
- Added `infra/verify-live-ui.ps1` plus its browser script for repeatable, read-only production UI QA. It reads credentials from environment variables, verifies all eleven Admin routes, mobile overflow, HR Lead/HR Executive authorization guards and Careers loading, and cleans up its runtime script. The live run passed with zero unexpected console/page errors; the known Careers protection challenge is tolerated only after successful portal load.
- Ran live role-specific dashboard smoke: HR Lead received the team dashboard and was redirected away from Admin Settings; HR Executive received the personal dashboard and was redirected away from Clients and Reports.
- Ran a read-only Smart Resume Database smoke: live candidate cards loaded, profile review opened, and a private PDF preview opened successfully without changing or downloading data.
- Ran a read-only Careers smoke: 27 roles loaded, `network` filtering narrowed the list to 9 roles, role details opened, and the application form rendered without submitting candidate data.
- Ran an authenticated live Admin route smoke across all eleven internal workspaces: HTTP 200 responses, expected content, no outage/error-boundary states, and zero console/page errors.
- Rechecked mobile layout at 390×844 for Attendance, Resume DB and Work Hub; all three pages passed the horizontal-overflow gate.
- Added semantic table-header regression assertions for the active Candidates, Clients, Roles, Reports and Settings workspaces; the full frontend suite now passes 32 files / 216 tests.
- Re-ran the backend release suite: 323 tests passed with one existing Python 3.16 deprecation warning.
- Re-ran the read-only Smart Resume completeness audit across 5,591 profiles; current missing-field counts and HR-review totals are documented without inventing or mutating candidate data.
- Rechecked Oracle runtime capacity: API, worker, Caddy and backup timer are active; root storage has 7.8 GB free, resumes use 1.5 GB and backups use 11 GB. No data movement or deletion was performed.
- Revalidated Oracle backups: the enabled timer produced `/srv/truhyre/backups/20261229T025601Z`, which passed checksum, dump readability, archive safety and 36-hour freshness checks.
- Rechecked the default Smart Resume search with a read-only 20-request burst: all requests returned HTTP 200 with a 267.2 ms p95 at concurrency 4; higher-concurrency cold-start variance remains documented.
- Rechecked all Dashboard charts for visible labels and numeric context; the chart regression passed 1/1 with empty-state handling intact.
- Revalidated the embedded communication workflow: the retired standalone route redirects correctly and candidate/client note integration passed 24 focused tests.
- Rechecked the Python dependency audit with the repository requirements and a bounded timeout; the local tool remained silent/hung, so no clean Python-audit result is claimed and no dependencies were changed.
- Confirmed the standalone `pip-audit` executable is not installed on the local PATH; the Python audit limitation is environmental rather than a dependency change.
- Re-ran security and backend release gates: brand consistency, tracked-secret scanning and JavaScript dependency audit passed; backend suite passed 323 tests.
- Added Work Hub client-link regression coverage for timeline notes and candidate/client mutual selection; full frontend coverage now passes 32 files / 215 tests.
- Added Work Hub timeline mutation coverage for candidate-linked notes and failed-save draft preservation; full frontend coverage now passes 32 files / 214 tests.
- Added Work Hub mutation regression coverage for follow-up task creation and task-service failure recovery; full frontend coverage now passes 32 files / 212 tests.
- Re-ran the complete release gate: 32 frontend test files / 210 tests, 323 backend tests and hosted Oracle continuity all passed.
- Re-ran live role-isolation and mutation-boundary QA after the Admin credential update: 57/57 and 36/36 assertions passed without production mutations.
- Re-applied the requested live Admin password through the protected Oracle user-management API and verified login success before and after the update; the credential value is not stored in project files or logs.
- Git-connected Vercel promotion is now live for the Smart Resume role-filter release; exact bundle parity passed and rendered Admin QA confirmed role selection and filtered candidate results.
- Rechecked live Oracle role matching and authorization boundaries: role recommendations returned HTTP 200, and the 57-assertion Admin/HR Lead/HR Executive matrix passed.
- Fixed the Oracle role-filter 500 caused by PostgreSQL `DISTINCT` ordering by using a correlated application-existence check; live role search now returns candidates successfully and the full backend suite passes 319 tests.
- Improved Smart Resume role filtering to include unlinked resume profiles matching the selected role title, while retaining linked applications and preventing duplicate candidate rows. Added backend regression coverage.
- Added a Smart Resume Database role selector backed by Oracle roles, with request serialization and regression coverage. Full frontend suite passes 32 files / 210 tests; lint and production build pass.
- Reset the live Oracle Admin password to the user-requested credential through the maintenance recovery path, revoked prior Admin sessions, recorded the audit event, and verified fresh login success. No password value is stored in source or documentation.
- Added Careers-page regression coverage for open-role loading failures, disabled submission when roles are unavailable, and application API failures after a successful resume upload. Focused coverage passes 9/9; full frontend suite passes 32 files / 207 tests.
- Verified the resulting Git-connected production release: the custom Vercel bundle matches local output and hosted continuity, Oracle readiness, legacy-route retirement and CORS checks all pass.
- Rechecked static safety gates: brand consistency, tracked-secret scan, bundle budget, JavaScript dependency audit and Python dependency audit all passed.
- Corrected the Careers portal empty state to distinguish a temporary role-service outage from a genuinely empty job board, with regression coverage.
- Extended conservative resume extraction for explicit current/present designation and role labels, with regression coverage.
- Rolled the extractor change out to Oracle through the guarded systemd deployment; migrations were current, API/worker are active, readiness is healthy and Admin login was reverified.
- Added conservative parsing for explicitly-labelled location variants and rolled it out to Oracle; the service recovered normally after a brief restart window and readiness passed on attempt 4.
- Added conservative parsing for explicitly-labelled previous-company and employer variants and rolled it out to Oracle; readiness passed on attempt 1.
- Rechecked the live Smart Resume Database with an authenticated indexed search; structured profile fields and protected resume metadata remain available.
- Revalidated protected PDF range delivery: authenticated preview returned HTTP 206/1,024 bytes and unauthenticated access returned HTTP 401.
- Revalidated the Oracle backup artifact and timer read-only; database and private-resume archives passed verification and the daily timer remains enabled/active.
- Re-ran live role-isolation QA after the backend rollouts; Admin, HR Lead and HR Executive access boundaries all passed without production mutations.
- Vercel automatically promoted the queued Careers release; the custom domain now serves the exact current bundle and hosted endpoint preflight passes.
- Re-ran full hosted continuity after promotion; DNS, Oracle readiness, protected authentication, legacy-route retirement, careers roles and CORS boundaries all passed.
- Rechecked the live Admin UI with a rendered browser smoke; navigation, dashboard metrics and labelled chart numbers rendered correctly. The known Hostinger Cloudflare automation challenge remains separate from the passing public shell/API checks.
- Re-ran the authenticated Smart Resume search burst: 20/20 requests returned HTTP 200 with p95 latency of 751.5 ms.
- Re-ran live mutation-boundary QA; all 36 safeguards passed without creating or changing production records.
- Rechecked the live Daily HR Command Centre, Team Command Centre, notifications and chat read contracts without production mutations.
- Rechecked January 2027 attendance self/review contracts and the complete supplied 2027 holiday map without writing attendance data.
- Enforced attendance ownership server-side: HR Leads can approve but cannot directly mark records, HR Executives self-submit, and Admin retains emergency overrides. Oracle rollout and 36-check live mutation QA passed.
- Automatic candidate assignment now requires approved attendance, so pending self-submissions cannot qualify an executive as available.
- Added shared-component regression coverage for role-specific navigation and status/aging badges; frontend verification now passes 32 files / 203 tests.
- Added RolesPage regression coverage for role filtering/status changes, candidate creation, explainable matching, and deletion error recovery; frontend verification now passes 30 files / 195 tests.
- Added a configured free-space guard to resume writes; uploads now fail safely with HTTP 503 and rollback when the private volume is below its safety threshold.
- Added an Admin Settings warning when the reported Oracle resume volume is below the planned 50 GB minimum; the warning is read-only and does not block or delete uploads.
- Removed the standalone Communications module from navigation and redirected its legacy route to Candidates.
- Merged lightweight contact notes into candidate history and selected client details so recruiters can record a call, WhatsApp, email, meeting or general note without leaving the record.
- Removed the unused standalone Communications page and its obsolete test; communication persistence remains available through the compact record-details component.
- Introduced a shared UI/UX design pass across the application shell and core controls with accessible complementary accents, consistent sizing, stronger focus states and responsive navigation.
- Improved the HR Lead attendance queue with direct approve/return actions, reducing the common review flow to one click while retaining the detailed calendar review.
- Reordered the HR Lead attendance workspace so pending approvals are surfaced beside the team selector before the monthly calendar.

## 28 December 2026 — login cooldown UX

- Added a visible login retry countdown after a throttled attempt and prevented repeated submissions until the cooldown expires.

## 28 December 2026 — bounded startup health latency

- Bounded the Oracle startup readiness probe to 8 seconds so transient upstream slowness reaches the login fallback sooner.
- Preserved the longer timeout budgets for ordinary reads, mutations and resume uploads.

## 28 December 2026 — post-resilience role isolation recheck

- Revalidated all 21 role-isolation assertions against Oracle; Admin, HR Lead and HR Executive access boundaries remain correct.

## 28 December 2026 — Oracle startup resilience

- Prevented a transient Oracle `/ready` timeout from blanking the entire internal app.
- Hosted users now see the login screen and can retry authentication normally; the fallback does not bypass authentication or authorization.

## 28 December 2026 — attendance calendar accessibility semantics

- Added proper grid-cell semantics and selected-state metadata to attendance calendar dates.
- Preserved existing date selection behavior and responsive layout.

## 28 December 2026 — attendance workspace UX simplification

- Removed the redundant HR Lead member dropdown and made the team cards the single selection surface.
- Added clearer selected/reviewing state, pending counts and completion progress for the selected member.
- Updated the attendance regression test to match the simplified workflow.

## 28 December 2026 — post-promotion role isolation

- Revalidated all 21 Admin, HR Lead and HR Executive authorization assertions after the attendance release promotion; all passed.

## 28 December 2026 — release gate recheck

- Backend test suite passed: 275 tests.
- Tracked-secret scan passed across 215 tracked files.
- High-severity dependency audit found 0 vulnerabilities.
- No additional Vercel deployment was attempted after the documented free-plan quota rejection.

## 28 December 2026 — attendance selection accessibility

- Exposed selected team-member and approval-queue states with `aria-pressed` and added regression coverage.

## 28 December 2026 — attendance feedback states

- Separated success and error feedback semantics on attendance actions; successful submissions now use a status announcement and confirmation icon.

## 28 December 2026 — attendance loading state

- Added a branded loading overlay for executive and HR Lead month fetches so the calendar no longer appears empty while data is loading.
- Added regression coverage for the loading announcement while preserving the calendar structure.
- Coverage now explicitly exercises both role-specific loading paths.

## 28 December 2026 — attendance legend clarity

- Split the attendance legend into explicit `1st half` and `2nd half` entries so the calendar's half-day colors are unambiguous.
- Added regression coverage for both legend labels.

## 28 December 2026 — role-isolation recheck

- Revalidated all 21 live Admin, HR Lead and HR Executive authorization assertions against Oracle; all passed without mutating data.

## 28 December 2026 — Oracle backup freshness recheck

- Revalidated the latest Oracle database/resume backup, restore-list safety and 36-hour freshness guard; all passed.

## 28 December 2026 — attendance review workspace rework

- Reworked the HR Lead attendance workspace into a tighter team roster with clearer selected-member context, completion summary and pending indicators.
- Kept the approval queue visible beside the calendar at laptop widths, reducing scrolling between a submission and its decision controls.
- Preserved the brand palette, month/year navigation, status legend, mandatory leave remarks and existing attendance APIs.

## 28 December 2026 — verified Vercel promotion recovery

- The current Vercel production alias automatically promoted after the free-plan window recovered.
- Exact bundle verification and hosted continuity both passed; the internal frontend is now verified live against the current checkout.

## 28 December 2026 — off-host backup configuration audit

- Confirmed that OCI Object Storage upload tooling/configuration is not present on the Oracle VM; same-volume backups remain the only configured recovery copy.

## 28 December 2026 — Oracle resume-storage capacity check

- Rechecked Oracle private resume storage and readiness: 1.5 GB used, 9.1 GB free on the 30 GB volume, with the storage guard healthy.
- Documented that no separate 50 GB+ private resume volume is currently mounted; no cloud resource or billing change was made.

## 28 December 2026 — Oracle runtime service verification

- Confirmed the API, worker, PostgreSQL, Redis and configured Caddy reverse-proxy units are healthy on Oracle.
- Documented the generic `caddy.service` distinction to avoid a false-positive service alert.

## 28 December 2026 — role-isolation verification

- Re-ran the live role matrix against Oracle; all 21 expected Admin, HR Lead and HR Executive responses passed.

## 28 December 2026 — brand-system release repair

- Replaced non-brand attendance status utilities with approved truhyre brand and neutral tokens.
- Added the shared `brand-300` token used by attendance focus and pending-review states.
- GitHub CI and hosted smoke passed; Vercel promotion remains deferred by the free-plan daily deployment limit.

## 28 December 2026 — attendance accessibility and continuity QA

- Corrected the executive attendance calendar's accessible heading relationship and added a regression assertion.
- Revalidated hosted continuity across Vercel, Hostinger careers and Oracle: all required shell, readiness, legacy-retirement, auth-boundary and CORS checks passed.

## 28 December 2026 — Oracle backup verification

- Rechecked the enabled Oracle backup timer and latest verified backup.
- Checksums, PostgreSQL restore-list validation, resume archive safety and 36-hour freshness all passed.

## 28 December 2026 — attendance UX and cutover guard release

- Refined the attendance page with a branded hero, clearer period controls, stronger calendar hierarchy and a prioritized daily action/review panel.
- Preserved the executive self-submit, mandatory leave remark and HR Lead approval workflow while improving responsive presentation.
- Hardened cutover preflight with PostgreSQL URL validation and source/target staff username conflict detection before write mode.
- Pushed as `eb36103`; Vercel production promotion and exact live-bundle verification passed.

## 28 December 2026 — client and role empty-state UX

- Added clear empty and filtered-result states to Clients and Roles instead of leaving blank tables with no explanation.
- Empty databases now offer a direct first-client/first-role action, reducing dead ends for new HR workspaces.
- Added workflow coverage for both states; the full frontend suite now passes 154 tests.
- Delete failures for clients, roles and role candidates now render an actionable in-page error instead of becoming silent unhandled promise rejections; the full frontend suite now passes 156 tests.
- Candidate assignment, status, interview-date and comment updates now use the same recoverable error path; the full frontend suite now passes 157 tests.

## 28 December 2026 — attendance navigation promotion

- The attendance review navigation polish from commit `840fd30` was automatically promoted to the Vercel production alias after the GitHub push.
- Live bundle verification passed with an exact local/live JavaScript hash match, and hosted endpoint preflight passed for the Oracle API, careers portal and internal portal.
- Added regression coverage for the HR Lead Today shortcut; the full frontend suite now passes 152 tests.

## 28 December 2026 — attendance review navigation polish

- Added a one-click Today control to the HR Lead review header so reviewers can return to the current month without manually changing two selectors.
- Selecting an approval-queue item now navigates to that submission’s month and member, and stale selection details clear when the review context changes.
- Focused attendance coverage remains 9 tests; the full frontend suite passes 151 tests, with build and lint green.

## 28 December 2026 — attendance calendar copy correction

- Updated the HR Lead attendance guidance to name the currently selected calendar year instead of always saying “2027 holidays.”
- Kept 2027 in the year selector even after the current year advances, and added regression coverage for both behaviors; the full frontend suite now passes 151 tests.

## 28 December 2026 — Oracle operations recheck

- Verified the latest private backup, resume archive safety, backup freshness and systemd service state on Oracle without modifying production data.
- API readiness remains healthy across database, migrations, Redis and resume storage.
- Read-only hosted endpoint preflight passed for the Oracle API, careers portal and internal truhyre portal.

## 28 December 2026 — attendance workspace visual refinement

- Reworked the attendance surface into a calmer, brand-aligned workspace with a compact white header, clearer month controls and stronger separation between the calendar, status legend and action panel.
- Increased calendar cell legibility, added approval state text to marked days, improved selected-day focus and added quick team-member cards for HR Lead review without removing the accessible selector.
- Kept the single-month flow, 2027 holiday visibility, executive self-marking, mandatory leave remarks and HR Lead approval workflow unchanged.
- Added regression coverage for quick member switching and marked-day approval labels; focused attendance tests (7), full frontend tests (149), production build, lint and brand consistency checks pass.
- Removed the unused legacy lead-calendar implementation from the production bundle so the attendance module has one maintained interaction model.
- Verified the promoted page in an authenticated live browser session at desktop and 390×844 mobile widths; member switching, 2027 holiday rendering and zero-console-error behavior passed.
- Re-ran the 21-assertion live role-isolation matrix after promotion; all expected 200/403 outcomes passed for Admin, HR Lead and HR Executive.

## 28 December 2026 — login throttle recovery guidance

- Login API errors now preserve the server-provided `Retry-After` value for HTTP 429 responses, so users see an exact retry window instead of an opaque lockout message.
- Oracle rate-limit responses now include the same retry-window text server-side, so the guidance remains useful even before a frontend bundle promotion.
- Added regression coverage for throttled login feedback; the full frontend suite now passes 148 tests.

## 28 December 2026 — attendance workspace UX rework

- Reworked the attendance page around a focused review flow: compact month calendar, clear member selector, completion summary and a scrollable approval queue.
- Reduced calendar density while preserving month/year navigation, brand status colors, holiday visibility, leave remarks and approval actions.
- Updated attendance workflow tests; all 146 frontend tests, lint and production build pass.

## 28 December 2026

- Re-ran the live Oracle role-isolation matrix for all three roles after the resume-search deployment; all expected 200/403 outcomes passed with no production mutations.
- Hardened Smart Resume Database identity safety and ranking: phone, date, address, title and placeholder extraction artifacts now require HR review and no longer outrank real candidate names; live Oracle search was verified for broad and `engineer` queries.
- Verified the promoted attendance redesign in an authenticated live browser session: the Admin matrix, status legend, pending queue and month controls render correctly with zero console errors or warnings.
- Aligned the attendance status treatments with the shared truhyre brand/slate token system after the release gate caught non-brand semantic utilities; attendance tests, lint, build and brand guard now pass.
- Fixed a Smart Resume Database data-quality gap: missing, punctuation-only or otherwise unusable extracted names are now always surfaced as requiring HR review, while the original stored data and resume linkage remain unchanged; deployed to Oracle as `0867575`.

- Added a role-gated “Reprocess review batch” action to Smart Resume Database for Admin/HR Lead users, bounded to 25 resumes per request and covered by UI/API tests; frontend now passes 140 tests.
- Preserved displayable filename-derived resume names with an explicit HR-review flag instead of discarding them when role words appear in the filename; backend suite now passes 265 tests.
- Fixed Smart Resume Database default ordering so named profiles appear before unnamed review-required rows instead of making the first page appear blank; backend suite now passes 264 tests.
- Rolled the smart-resume identity display fix to the live Oracle VM at `f01a36f` and verified Admin login, named profile search, readiness and hosted continuity.
- Fixed smart resume search presentation for legacy punctuation-only and zero-width extracted names; invalid identities now render as needing HR review, with 153 focused and 263 full backend tests passing.
- Renamed role-dashboard metric tone semantics from legacy non-brand names to explicit truhyre brand names without changing the approved visual palette; focused tests, brand guard, lint and build pass.
- Extended the palette guard globally so raw hex colors outside the shared token files fail validation; all 60 source files pass. Re-ran frontend tests (137/137), lint, build and hosted Oracle continuity successfully.
- Audited shared icon, gradient and chart styling across all modules; confirmed the truhyre palette/Lucide system is applied consistently and added Dashboard coverage for all visible numeric chart labels, including zero-value categories.
- Expanded careers portal regression coverage for missing-resume validation and location filtering; frontend tests now pass 137 cases.
- Rechecked the public careers contract directly: careers host HTTP 200, required security headers present, Oracle API returned 27 public roles, and no candidate data was mutated.
- Increased the hosted continuity smoke workflow to run every six hours for faster detection of API, CORS, DNS and portal regressions; checks remain read-only.
- Verified the monitoring release in GitHub Actions; frontend and backend jobs both passed.
- Rechecked production promotion: Vercel still rejects the latest release before build due to the free-plan daily deployment limit; the existing alias remains healthy and unchanged for the queued JavaScript fix.
- Aligned the Oracle bulk-resume UI with the 25-file API limit and added a clear client-side validation message; frontend coverage is now 135 passing tests.
- Fixed the bounded bulk-resume loader to scan nested folders and added regression coverage; backend tests now pass 263 tests. Revalidated the local archive in validation-only mode with 5,549 unique supported files and no upload.
- Centralized Briefcase neutral surfaces, muted text and toggle colors into the shared truhyre visual-token system so the integrated module no longer carries local palette values.
- Hardened the brand-consistency guard so new raw hex colors in Briefcase styles fail validation instead of silently diverging from the shared palette.
- Pushed the visual-token refactor as `0badc81`; Vercel's free-plan daily deployment quota currently prevents promotion, with no billing or production-data change.
- Re-ran authenticated mobile QA at 390×844 across all 13 internal routes: zero unnamed enabled controls, zero horizontal overflow, and zero browser errors or warnings.
- Added explicit accessible names to the three Admin Settings new-user form controls found by the route-wide UI audit; full frontend tests, lint, build and brand guard pass.
- Promoted commit `92f2509` to the Vercel production alias and verified the live bundle contains the three new-user accessible names.
- Verified the Settings accessibility fix live after Vercel's quota window recovered; the current production bundle contains the new label and fresh authenticated Admin Settings QA reported zero console errors or warnings.
- Fixed gzip negotiation to respect `q=0` and wildcard preferences; deployed and verified both compressed and explicitly uncompressed live search responses, with backend coverage now at 262 tests.
- Rechecked Oracle backup health and capacity: the daily timer is enabled, the latest run succeeded, freshness verification passed, the verified artifact is ~1.3 GB, resume storage is ~1.5 GB and 9.1 GB remains free on the VM.
- Ran the consolidated release gate: zero high-severity npm vulnerabilities, secret scan passed across 209 files, brand guard/lint/build passed, 134 frontend tests and 260 backend tests passed, and hosted Oracle continuity passed.
- Fixed and deployed the compression cache-safety header merge so live JSON responses retain both CORS and encoding variance (`Vary: Origin, Accept-Encoding`); backend regression now passes 260 tests.
- Rechecked frontend promotion after the Settings accessibility fix; Vercel rejected the explicit production deploy before build because the free team exceeded its daily deployment limit. The existing Ready alias remains untouched and the source change stays pushed in Git.
- Fixed the four unlabeled password-form username helpers found during the live Settings keyboard/accessibility audit; added regression coverage and pushed the verified frontend change as `1a6c654`.
- Fixed the bulk-resume load harness dry-run so it is genuinely offline and credential-free; added regression coverage and kept real upload benchmarking gated to staging.
- Repeated the post-idle concurrent search benchmark after JSON compression: two 10-request bursts returned 20/20 HTTP 200 with p95 latencies of 368.5 ms and 405.2 ms, passing the 500 ms cold-burst target and resolving the tracked search-latency blocker.
- Added and deployed JSON-only gzip compression for large API responses, excluding resume preview binaries; a live 25-result search shrank by 67.6% while returning HTTP 200, and the full hosted continuity preflight passed afterward.
- Completed a fresh authenticated runtime sweep across all 13 internal routes at desktop and 390×844 mobile widths; every route loaded, none overflowed, and the browser reported zero errors or warnings.
- Re-ran the Oracle-enabled hosted continuity preflight after the visual-system release: hosted shells are 200, retired compatibility routes are 410, protected search is 401, Oracle readiness/provider are healthy, 27 public roles are available, and both CORS contracts pass.
- Reverified the public careers portal: 27 roles render, the role search filter returns 11 of 27 for `Senior`, empty-form submission is blocked by native validation, and the browser console is clean after a transient Hostinger browser-check retry.
- Re-ran the shared visual-system guard across all 60 source files and the production build; the truhyre red/ink palette remains consistent for icons, gradients, overlays and chart surfaces.
- Verified the latest Vercel release live: the Admin dashboard exposes the Candidates by Status numeric/accessible labels and the browser console is clean.
- Added and ran a read-only Oracle backup freshness check; the daily timer is active and the newest complete backup passed verification at 10,629 seconds old against a 36-hour threshold.
- Standardized accessible numeric labels for Candidates by Status chart summaries and extended chart regression coverage; frontend tests, lint, build and brand guard pass.
- Extended the hosted continuity verifier with approved-origin CORS preflight checks; the full Oracle-enabled preflight now validates both frontend origins as part of the release gate.
- Completed an authenticated 390×844 mobile audit across all 13 internal routes with no horizontal overflow and zero browser console errors or warnings.
- Hardened hosted CORS defaults, added approved/disallowed preflight tests, and deployed the API to Oracle; both hosted origins return 200, unapproved origins return 400, and Oracle readiness remains healthy.
- Rechecked authenticated dashboard, Resume DB, Clients and 390×844 responsive rendering in Firefox and WebKit; zero console errors in both, with WebKit's three benign shared-chunk preload warnings recorded explicitly.
- Rechecked the live Admin session after an old browser log showed historical CORS failures: current CORS preflight and authenticated presence, notifications, chat, users, retention and readiness requests returned 200, with a fresh console containing zero errors and warnings.
- Unified icons, overlays and gradients across modules with shared truhyre red/ink/panel tokens; verified brand guard, lint, build and 134 frontend tests, then pushed commit `bff4655` to `main`.
- Hardened local backup creation against failed-run leftovers and timestamp collisions; verified the latest complete backup remains readable and safe.
- Re-ran hosted continuity and Vercel release checks after the candidate-name safety deployment; both passed without infrastructure or billing changes.
- Hardened Smart Resume Database display safety for legacy phone-only, heading and icon-glyph names; deployed and verified the affected live search flow.
- Applied candidate-name display safety across matching, aggregate recruitment data, interview tasks and command-centre payloads, then reverified the live API.
- Added regression coverage for the API display filter, extractor artifacts and worker cleanup; backend suite now passes 255 tests.
- Verified the Vercel release for the scheduled hosted-smoke workflow completed successfully.
- Added a daily scheduled hosted smoke workflow with mandatory Oracle readiness checks, while retaining manual verification.
- Confirmed the Vercel check for the hosted continuity release passed successfully without a plan or billing change.
- Corrected the hosted continuity verifier to assert the retired 410 compatibility routes and validate protected data, provider health and readiness directly against Oracle; the live preflight now passes.
- Verified the live Oracle provider/readiness state and confirmed both hosted bundles target the Oracle API without a legacy Neon origin literal.
- Rechecked the live Oracle, internal Vercel and careers surfaces plus authenticated Admin read contracts; all smoke checks returned HTTP 200 without mutating production data.
- Re-ran the complete frontend/backend regression gate after the visual consistency pass: 134 frontend tests and 252 backend tests passed.
- Re-verified the shared brand guard across all 60 source files, including icon-library and gradient-token enforcement.
- Added a reproducible root `npm run test:backend` QA command.
- Added regression coverage for the Admin Settings retention review list and verified the production build.
- Completed an authenticated live browser regression sweep across every internal route.
- Confirmed chart labels/numbers, mobile no-overflow behavior and a clean browser console on the production alias.
- Improved safe recovery for scanned resumes whose filename is a single non-generic name, while preserving HR-review warnings and rejecting generic filenames.
- Added conservative repair of legacy non-name extraction artifacts during resume reprocessing, protecting plausible human-edited names.
- Recorded authenticated Firefox/WebKit route QA and a complete internal endpoint authorization-surface audit.
- Added live fail-closed authorization and CORS preflight evidence to the QA record.
- Recorded public careers role-listing, form-validation, console and security-header verification.
- Added an HR-review marker for documents with explicit job-description signals.
- Clarified scanned/unreadable resume warnings and kept OCR optional because the constrained Oracle runtime has no OCR engine installed.
- Rechecked security-header parity across the internal and careers production surfaces and Oracle readiness.
- Verified the live Admin user list never exposes password fields or password hashes.
- Completed a disposable live create/update/password/delete workflow test for Admin user management.
- Confirmed the live Attendance screen uses one batch-save action for the full team.
- Fixed the presence idle boundary so users become Away at five minutes without a heartbeat.
- Added explicit Admin-only presence route and UI regression coverage.
- Re-ran the consolidated backend/frontend, brand, secret, lint and production-build regression gate successfully.
- Expanded role-isolation regression coverage for role matching and bulk resume review reprocessing.
- Tuned the Oracle PostgreSQL planner for the Always Free VM and verified the live candidate search now uses its GIN index by default.
- Re-ran the complete backend/frontend, brand, secret, lint and production-build release gate successfully after the tuning.
- Fixed legacy private-use icon glyphs appearing as candidate names; affected profiles are now cleared and explicitly marked for HR review when no reliable name can be extracted.
- Fixed and deployed the Settings page mobile grid overflow; wide user/presence tables now stay within scroll containers.
- Re-ran the complete backend/frontend, brand, secret, lint and production-build gate successfully after the Settings release.

## 2026-12-28 — Recovered compact filename/contact names

- Added conservative parsing for compact filename markers and explicit contact delimiters; 24 affected records were reprocessed successfully.
- Fourteen profiles remain blank because their source text/files do not provide a reliable identity signal.

## 2026-12-28 — Fixed Oracle readiness storage floor

- Adjusted the native deployment default from a 10 GiB to a 1 GiB free-space floor so the Always Free API does not go offline while private storage remains usable.
- Restored readiness to HTTP 200 after the guarded rollout and verified all required services/checks healthy.
- Re-ran the guarded rollout successfully; Oracle is synchronized to `ce19183`.

## 2026-12-28 — Recovered explicit text-header names

- Added conservative parsing for explicit `Name:` and resume-heading name lines.
- Reprocessed the remaining 42 blank-name records successfully; the queue drained with 34 records still requiring manual review.

## 2026-12-28 — Resume search load verification

- Bounded 100-request authenticated search check passed at concurrency 10: 100/100 successful, P95 526.8 ms.

## 2026-12-28 — Oracle service and search smoke verification

- Verified all three Oracle service units and readiness checks.
- Verified authenticated candidate search across name, skill, location, designation and empty-query paths.

## 2026-12-28 — Dependency security audit

- Frontend npm audit and backend pip-audit both report no known high-severity vulnerabilities.

## 2026-12-28 — Authenticated route smoke QA

- Verified all internal Admin routes and the 390×844 mobile dashboard against the live Oracle-backed deployment with no browser console errors or warning messages.

## 2026-12-28 — Recovered explicit single-name resume filenames

- Resume extraction now accepts a cautious single name after a clear `Resume`, `CV` or `Profile` filename marker and keeps the result flagged for HR review.
- Oracle was deployed and 53 targeted review-required resumes were reprocessed successfully across two bounded batches; the queue drained with no failures.

## 2026-12-28 — Extracted inline resume fields

- Added safe extraction for inline location and position/designation labels found in contact lines and structured resume fields.
- Reprocessed 27 matching Oracle profiles successfully and verified populated location/title data on the live database.

## 2026-12-25 — Standardized palette and icon treatment

- Added shared truhyre brand gradient, soft surface gradient and icon tile styles.
- Applied the shared treatment to the app shell, dashboard metric cards and Daily HR Command Centre.
- Completed the bounded Oracle resume reprocessing run: the queue drained with 5,537 complete profiles; 1,002 remain explicitly flagged for HR review and 101 have no reliable name source.

## 2026-12-25 — Added bounded bulk resume reprocessing

- Added a protected, capped endpoint to queue review-required resume extraction in batches while preserving HR edits and recording audit events.
- Live data audit identified 1,011 review-required profiles and 105 blank names for controlled reprocessing.

## 2026-12-25 — Published resume reprocessing UI release

- Verified the Vercel production bundle includes the HR reprocessing action and Oracle readiness remains healthy.

## 2026-12-25 — Exposed resume reprocessing in the HR interface

- Added a visible `Reprocess extraction` action for review-required profiles in the Smart Resume Database.

## 2026-12-25 — Added explicit resume reprocessing for HR review records

- HR can explicitly requeue completed, review-required resumes after extractor improvements; normal retry behavior remains limited to failed resumes.
- Added regression coverage for the opt-in path.

## 2026-12-25 — Fixed adaptive-login response regression

- Refresh the staff ORM record after an adaptive password rehash commit, preventing an async `MissingGreenlet` response failure on first login after rehash.
- Backend regression, lint and production build pass.

## 2026-12-25 — Removed stale provider wording

- Updated the Settings deployment panel so non-production continuity mode no longer presents obsolete Neon branding; hosted Oracle routing remains unchanged.

## 2026-12-28 — Reduced Oracle API connection pressure

- Bound the Oracle API async PostgreSQL pool to two fixed connections with no overflow for the constrained Always Free VM.
- Live authenticated search QA after deployment returned 10/10 successful requests with p50 707.6 ms and p95 807.0 ms, improving the prior post-idle burst while keeping the unresolved cold-start target documented.

## 2026-12-28 — Revalidated consolidated release gates

- Re-ran the complete backend and frontend test suites: 251 backend tests and 133 frontend tests passed.
- Brand consistency, tracked-secret scanning, ESLint and the production TypeScript/Vite build all passed.

## 2026-12-28 — Recovered ten resume import payloads

- Corrected the worker so valid extracted names are stored when a new candidate starts without a name; added regression coverage.
- Recovered nine multipart-wrapped PDFs and one nonstandard but valid DOCX package in memory, imported them into Oracle private storage, and verified all ten completed extraction.
- Left two encrypted/non-DOCX source files blocked pending clean copies rather than attempting unsafe recovery.

## 2026-12-28 — Isolated public search latency

- Compared public, Caddy-local and API-local search timings. The API process remains within 172 ms p95 locally; the remaining public cold-burst delay is documented as network/edge overhead rather than a database regression.

## 2026-12-28 — Unified Briefcase typography

- Standardized the integrated Briefcase module on the shared Montserrat font stack and added a source guard against standalone module fonts.
- Revalidated frontend tests, brand consistency, lint and the production build.
- Published and verified the change on the current Vercel production alias; the live bundle matches the local build hash.

## 2026-12-28 — Improved retention review

- Added an admin-only, bounded stale-candidate review list with last-activity dates to Settings.
- Kept the retention endpoint strictly read-only; no candidate data is deleted or anonymized automatically.

## 2026-12-28 — Reverified local backups

- Re-ran the complete Oracle backup verifier successfully against the latest database/resume artifact; off-host replication remains intentionally unconfigured.

## 2026-12-28 — Revalidated deployed role isolation

- Ran a live 17-check HR Lead/HR Executive permission smoke against Oracle, then removed the disposable QA accounts. All checks passed and no test accounts remain.

## 2026-12-25 — Improved resume-name recovery and login latency

- Recover cautious single-token names from numeric duplicate-copy filenames and add regression coverage.
- Centralize bcrypt hashing with adaptive rehashing for the resource-constrained Oracle VM; existing hashes are upgraded only after successful authentication.
- Backend regression now passes 227 tests.

## 2026-12-25 — Revalidated full application QA

- Frontend regression: 27 files / 133 tests passed; backend regression: 224 tests passed.
- ESLint, production build, brand-consistency guard and tracked-secret scan passed.
- Live smoke checks passed for Oracle readiness, public careers, internal truhyre, Hostinger careers and the corporate root.

## 2026-12-25 — Published careers security-header baseline

- Published the careers-only `public/.htaccess` through Hostinger into `/domains/theclosinggap.net/public_html/careers`.
- Verified the live careers root and `/roles` route return HTTP 200 with HSTS, CSP, `nosniff`, frame, referrer and permissions headers.
- Confirmed the corporate root remains unchanged.

## 2026-12-25 — Published unified palette release

- Centralized chart and label colors in `src/lib/theme.ts` so dashboard visualizations cannot drift from the truhyre brand palette.
- Normalized integrated Briefcase accents and gradients to the same brand tokens while retaining neutral readability colors.
- Pushed to GitHub and verified the Vercel production deployment is Ready and current; live internal shell, Oracle readiness and careers shell all return HTTP 200.

## 2026-12-25 — Prevented unreliable resume names

- Resume extraction no longer promotes phone-like values or section headings such as `EXPERIENCE SUMMARY` to candidate names.
- Added focused regression tests and deployed the fix to the Oracle API/worker through the guarded rollout script.

## 2026-12-25 — Removed obsolete accent aliases

- Removed unused legacy color aliases from the shared stylesheet instead of relying on compatibility remapping.
- Extended the brand guard to scan CSS as well as React/TypeScript source for non-brand gradients and accent utilities.
- Verified 27 frontend test files / 131 tests, lint, brand guard, production build and diff checks.

## 2026-12-25 — Enforced one truhyre icon and accent language

- Normalized legacy status accents across all modules to the shared `brand-*` and `slate-*` tokens.
- Kept every icon on Lucide with a consistent current-color stroke treatment; no page-specific icon library or decorative accent remains.
- Extended the brand consistency guard to fail on legacy accent utilities outside the central stylesheet.
- Verified brand guard, lint, 27 frontend test files / 131 tests and the production build.

## 2026-12-25 — Normalized dashboard chart palette

- Replaced the remaining amber/green chart fills and labels with the truhyre red, ink and neutral palette.
- Renamed dashboard KPI tone variants to brand-oriented names and extended the brand guard to reject unbranded chart colors.

## 2026-12-25 — Unified visual palette across modules

- Normalized dashboard, command-centre, shell and Briefcase decorative accents to the truhyre red brand family.
- Removed remaining amber/green decorative icon treatments; semantic status badges remain distinct for clarity.
- Added a regression guard for brand gradients and tracked secrets; frontend verification passes 25 files / 122 tests.
- Added `public/.htaccess` for Hostinger careers security headers and SPA fallback; publication remains dependent on the next authorized Hostinger upload.

## 2026-12-25 — Added tracked-secret CI guard

- Added `npm run check:secrets` to reject tracked production `.env` files, private-key files and common API-key formats.
- The guard passes across 195 tracked files and now runs in GitHub Actions.

## 2026-12-25 — Completed tracked-secret scan

- Scanned tracked Git content for the supplied credential markers, production `.env` files and private-key files; no matches were found.
- `.env.example` remains the only tracked environment template.

## 2026-12-25 — Added navigation palette regression test

- Added an AppShell test covering inactive desktop and mobile navigation token classes so slate-blue icons cannot return unnoticed.
- Frontend suite now passes 25 files / 122 tests, plus lint, brand guard and production build.

## 2026-12-25 — Refreshed QA baseline documentation

- Updated active test-plan references from the earlier 215-test backend baseline to the current verified 219-test baseline.
- Historical entries remain unchanged for traceability.

## 2026-12-25 — Fixed Linux CI brand-guard portability

- Normalized source paths in `check-brand-consistency.mjs` so the intentional CSS compatibility aliases are handled consistently on Windows and Linux.
- GitHub Actions run `51653144366` passed both frontend and backend jobs on commit `88d6ebe`.

## 2026-12-25 — Dependency security recheck

- `npm audit --audit-level=high` reports zero vulnerabilities.
- `pip-audit -r backend/requirements.txt` reports no known vulnerabilities for the pinned backend requirements.
- A separate global Python-environment audit was excluded because its findings were outside this repository's dependency manifest.

## 2026-12-25 — Added brand-consistency guard

- Added `npm run check:brand` to catch emoji icons, retired Briefcase colors and non-brand decorative gradient tokens before release.
- The guard passes across all 56 frontend source files.

## 2026-12-25 — Unified dashboard gradient palette

- Replaced remaining amber/rose/emerald decorative gradients in dashboard metric surfaces with shared truhyre brand gradients.
- Status badges and indicators retain semantic colors; non-status gradients and icon accents now stay within the visual system.
- Frontend lint, 121 tests and production build pass.

## 2026-12-25 — Made Command Centre brand tokens explicit

- Replaced remaining decorative `sky`/`violet` utility names in the Command Centre with explicit truhyre brand tokens; status colors remain semantic.
- Frontend lint, 121 tests, production build and diff checks pass. The change is pushed as `fd9f737` and awaits the existing Vercel quota reset.

## 2026-12-24 — Hardened staff cutover preflight

- Normalized `postgresql+asyncpg://` URLs inside the read-only Neon-to-Oracle preflight so it matches the deployment runtime configuration.
- Added regression coverage while preserving the explicit maintenance confirmation required for staff writes.
- Full backend QA passes (`219 passed`).

## 2026-12-24 — Unified Briefcase hero palette

- Replaced the remaining teal/blue Briefcase role gradient with shared truhyre brand tokens so icons, accents and gradients stay within the red/ink/white visual system.
- Promoted the verified build to `truhyre.theclosinggap.net` as Vercel deployment `dpl_E69XpuasFruM5TKqdbVWSRyCSjaq`.
- Tightened the hosted continuity preflight to require explicit legacy compatibility metadata and Oracle authoritative-provider metadata.

## 2026-12-24 — Completed icon consistency sweep

- Replaced the final Briefcase emoji headings with Lucide icons and aligned section headings through the shared Briefcase styling.
- Confirmed no emoji icon sources remain in the frontend modules; lint, 121 frontend tests and the production build pass.

## 2026-12-24 — Marked legacy health surface explicitly

- Added legacy and authoritative-provider metadata to the compatibility `/api/health` response so Neon continuity cannot be mistaken for the Oracle production data plane.

## 2026-12-24 — Corrected Oracle rollout automation

- Updated the guarded Oracle deploy script to support the active systemd runtime and `/var/lib/truhyre/resumes`, while retaining explicit Docker mode support.
- Added safe-directory handling and a local migration/readiness check so future deployments use the same verified path as the live VM.
- Exercised the guarded script on the live Oracle VM successfully after correcting repository ownership handling.

## 2026-12-24 — Safer resume-name recovery

- Added a conservative filename fallback for resumes whose extracted text does not expose a clear name.
- Filename-derived names are explicitly marked for HR review; ambiguous filenames remain blank rather than being invented.
- Added a bounded, confirmation-gated operator utility for reprocessing existing complete profiles that have an attached resume but no name.
- Worker tests and the full backend suite pass (`218 passed`).

## 2026-12-24 — Final palette consistency pass

- Replaced the remaining blue and fuchsia decorative accents in the clients, careers and global canvas surfaces with the shared truhyre red palette.
- Verified lint, 121 frontend tests, production build and whitespace checks before promoting deployment `dpl_9hZjgimnMGWbV7KDUpEiVQW29wk1`.

## 2026-12-24 — Promoted Oracle-routed frontend

- Promoted deployment `dpl_6PN8RYUm9oADaYgSjBZKQwQPCog3` to the internal Vercel alias after the prior free-quota rejection.
- Verified the live bundle embeds the Oracle API origin and hosted continuity checks pass.

## 2026-12-24 — Guarded Oracle backup scheduling

- Added a guarded systemd timer installer for daily local PostgreSQL and private-resume backups.
- Documented explicit confirmation, retention controls and the fact that local backups remain separate from unresolved off-host disaster recovery.
- Verified a complete scheduled backup run after normalizing the asyncpg database URL for `pg_dump`; database and resume archive checksums passed.
- Scheduled backups now self-verify their manifest, PostgreSQL dump and resume archive before returning success; the second end-to-end run passed.

## 2026-12-24 — Unified palette guardrails

- Standardized shared shell, navigation, buttons, table headers, icon tiles and Briefcase structural gradients around the truhyre brand palette.
- Normalized legacy blue/violet/fuchsia/sky/orange/teal utility accents to brand red; retained green and amber only for semantic success and warning states.
- Standardized dashboard chart series colors and replaced Briefcase emoji icons with Lucide icons.
- Removed remaining blue/violet role-dashboard and status-badge source accents; normalized ring and dark-text variants.

## 2026-12-24 — Briefcase workflow alignment

- Reworked the integrated HR Briefcase to mirror the supplied standalone reference workflow.
- Added structured AI guidebook parsing and rendering for role learning, glossary, objections, interviews, screening, scorecard and quiz content.
- Kept AI credentials server-side and fact-preserving fallback behavior intact.

## 2026-12-24 — Scoped data recovery

- Added a `Retry loading data` action to route-level aggregate-data error states so temporary API failures can recover without a full page reload or logout.
- Added regression coverage; frontend tests now pass 121 tests across 25 files.

## 2026-12-24 — In-place API recovery

- Replaced the temporary-unavailable page's full reload retry with an in-place API health/profile bootstrap retry and visible `Retrying...` state.
- Added regression coverage for recovering from a transient Oracle/API outage; frontend tests now pass 120 tests.

## 2026-12-24 — Security and regression gates

- Re-ran frontend and backend dependency audits with no reported vulnerabilities.
- Full backend regression suite passed 215 tests.

## 2026-12-24 — Hosted Oracle careers preflight

- Extended `infra/verify-hosted-continuity.ps1 -CheckOracle` to validate the direct Oracle public career-role API, not only readiness and the legacy continuity boundary.
- The strengthened preflight passed with 27 roles returned from both the hosted continuity check and `api.theclosinggap.net`.

## 2026-12-24 — Background polling optimization

- Paused notification and team-chat polling while the browser tab is hidden, while preserving presence heartbeats and refreshing immediately when the tab becomes visible.
- Added regression coverage for hidden-tab polling. Frontend tests, lint and production build pass; the change is committed as `1933abe` and the Vercel production deployment is queued because the free daily deployment quota was exhausted.

## 2026-12-24 — Backup restore rehearsal

- Made the Oracle restore rehearsal independent of executable-bit preservation by invoking the backup verifier with Bash.
- Completed a guarded disposable restore: 5,581 candidate rows and 5,537 resume files restored successfully, then the temporary database and storage directory were removed.
- Updated the operational records; off-host backup storage remains the only open backup-readiness item.

## 2026-12-24 — Resume worker dependency repair

- Replaced the incompatible Celery 5.4/Redis 5.2 combination with the tested Celery 5.7/Redis 6.4 contract required by the current Kombu Redis transport.
- Removed the redundant `celery[redis]` extra so the pinned packaging dependency remains resolvable in CI and on the constrained Oracle VM.
- Synchronized Oracle and verified the resume worker registers `truhyre.process_resume` and stays active after restart.
- Added a regression test covering the pinned/runtime dependency contract.

## 2026-12-24 — AI endpoint failure containment

- Hardened the authenticated AI assist endpoint so unexpected provider or prompt-contract exceptions return the deterministic local fallback instead of an unhandled HTTP 500/CORS-looking browser failure.
- Added API regression coverage for the unexpected-exception path; the complete backend suite passes with 214 tests.

## 2026-12-24 — Briefcase live QA repair

- Live QA found Oracle still running a pre-Briefcase backend checkout; synchronized the Oracle service to `main` while preserving its pre-existing operational changes in a recoverable git stash. Guidebook, CV match, LinkedIn, quiz and Guidebook Q&A modes now return the supported fallback/AI responses instead of HTTP 500.
- Fixed Briefcase profile clearing so all fields, toggles and screening answers reset together.
- Fixed whole-word skill detection so `java` is not falsely counted inside `javascript`.
- Verified the deployed guidebook and CV-match flow in a real browser with a clean console after the Oracle service restart.

## 2026-12-24 — Briefcase rebuilt from supplied source

- Reworked the integrated `/briefcase` module to follow the supplied `HR Briefcase — Closing Gap` source: seven source-aligned tabs for Job Description, Guidebook, CV Match, Candidate Profile, Ask the Guidebook, LinkedIn Post and Recruiter Quiz.
- Added the source-inspired palette, typography hierarchy, role hero, skills/glossary/title cards, explainable match view, editable profile preview, scorecard controls, recruiter chat, quiz actions and LinkedIn draft editing.
- Preserved truhyre integrations for private quick notes, candidate/client timeline notes, follow-up tasks and server-side AI assistance with a clearly labelled fallback.
- Added responsive layouts and regression coverage for the existing note-polishing workflow; full frontend tests, lint and production build pass.

## 2026-12-24 — Empty optional environment handling

- Configured Pydantic settings to ignore empty environment values and honor field-name initialization alongside deployment aliases, so optional Groq keys cannot overwrite explicit test/deployment values with blank strings, while unconfigured AI assistance still fails closed.

## 2026-12-24 — CI dependency compatibility fix

- Aligned the pinned Redis client with Celery 5.4's supported range (`redis<6`) so the backend CI environment can install dependencies and run its test/audit gates.

## 2026-12-24 — Protected resume access from candidate queue

- Included private resume identifiers and display metadata in Oracle application responses without exposing storage paths, and added an authenticated download action to the candidate pipeline for resumes stored on Oracle.
- Added a regression test for downloading a protected Oracle resume from the candidate queue; full frontend and backend suites remain green.

## 2026-12-24 — Hosted readiness preflight contract fix

- Corrected `infra/verify-hosted-continuity.ps1 -CheckOracle` to accept the live Oracle readiness contract (`status: "ready"`) as well as the older `ready: true` shape. The full hosted continuity preflight now passes with Oracle readiness enabled.

## 2026-12-24 — Protected resume preview production fix

- Fixed the Vercel Content-Security-Policy `connect-src` directive to allow PDF.js `blob:` previews created from authenticated Oracle resume responses. Production QA now renders the protected three-page PDF with zero console errors; security-header and Resume Database tests pass.

## 2026-12-24 — Oracle admin user mutation QA fix

- Fixed the hosted Oracle admin user edit/password/delete client contract to call `/api/users/{id}` instead of the legacy query-string route. Live production QA verified role editing, HR Lead and HR Executive login surfaces, admin-only route guards, and cleanup of temporary QA accounts. Frontend baseline is now 115 passing tests.

## 2026-12-24 — Admin identity input hardening

- Trim admin-created and edited full names/usernames before API submission, reject whitespace-only identities in the UI, preserve admin-entered passwords exactly, and add regression coverage for the create/edit edge cases. Frontend baseline is now 115 passing tests.

- Oracle recovery completed: opened guest HTTP/HTTPS firewall services, obtained the public API certificate, verified `/ready` and `/api/health`, seeded the requested Admin account on the empty Oracle identity table, and switched hosted production routing defaults to the verified Oracle API origin.

- Added guarded Groq AI assistance for Briefcase note polishing with ordered primary/fallback keys, server-side-only secrets, and continuity/Vercel API support. Added fallback and fail-closed tests; live Vercel deployment remains pending valid deployment credentials.

- Hardened the native Oracle rollout for the 1 GB Always Free VM: package installation is now one bounded DNF transaction at a time with a configurable timeout and pre-install memory/disk diagnostics, reducing the risk of another guest-wide freeze during recovery.
- Added a repeatable hosted continuity preflight covering DNS, both portal shells, health/provider configuration, public career records, protected API rejection and optional Oracle readiness; verified it live with 27 public roles returned.
- Refined the native Oracle installer for the constrained guest: it skips installed RPMs, uses Oracle Linux package names, disables unrelated repositories and bounds repository retries. Recovery documentation records the no-cost 2 GB swap safeguard and the still-pending PostgreSQL/Redis installation.

## 2026-12-24 — Admin credential form QA

- Hardened the admin user-management password controls with standard username/password autofill metadata, explicit per-user form association, and regression coverage. Full frontend and backend suites remain green after the live QA fix.

## 2026-12-23 — Resume access and import readiness

- Added authenticated `Download resume` actions for stored DOCX/non-PDF resumes and the PDF.js preview modal in Resume DB. Both paths use the protected resume-content endpoint and never expose storage paths.
- Added regression coverage for DOCX access and validated the supplied archive in dry-run mode: 5,641 supported files, 5,549 unique files, 92 exact duplicates, and 1,525,767,868 bytes. No upload was performed while Oracle remained unreachable.

## 2026-12-23 — Careers discovery and deep-link UX

- Added public role search, location filtering, visible role counts, compact expandable role details, a sticky application panel, and accessible loading/error feedback to reduce clicks and scanning effort on the careers portal (commit `946beb8`).
- Fixed the authenticated-profile boot race so admin-only deep links do not redirect to the dashboard before the session profile is loaded.
- Verified the careers bundle live on Hostinger and smoke-tested admin login plus labelled dashboard chart values on Vercel.

## 2026-10-11

- Made the Resume Database load profiles automatically when opened, added continuity-mode support to the initial view, and replaced the Oracle-only empty-state copy with an actionable message (commit `907c0e6`).
- Refreshed the role-specific dashboards with a clearer visual hierarchy: Admin, HR Lead and HR Executive views now use distinct colour-coded metric cards and priority sections while preserving their existing permissions and workflows (commit `4236bf5`).
- Added server-side candidate search across name, email, phone, role and owner for both Oracle and continuity API paths, with paginated result totals and debounced search from the Candidates screen (commit `66ca818`).
- Fixed a live continuity regression where `/api/careers` returned HTTP 500 against an older Neon roles schema missing `required_skills` and `qualifications`; added a safe fallback, deployed commit `0cf4b2e`, and verified the hosted endpoint returns HTTP 200 with the client identity boundary intact.

- Initiated a controlled graceful reboot of the Oracle Always Free API VM after NSG ingress was verified but guest ports and SSH remained unresponsive; force reboot was not selected. API smoke verification remains pending the OCI instance returning to `Running`.

- Added an inline warning and regression coverage for candidate assignment when the HR team directory is unavailable; candidate review remains usable during the partial outage.
- Added a visible global notification error state and regression coverage so notification outages are not presented as an empty reminder list.
- Added one-year HSTS headers to the Vercel frontend and Oracle Caddy API proxy configuration.
- Added a retryable startup-unavailable screen and regression coverage so API outages are not misreported as missing database configuration.
- Added active-staff validation to protected Oracle dependencies so deleted accounts and stale role claims cannot continue using unexpired JWTs; backend regression coverage now has 133 passing tests.
- Added staff session-version migration and password-reset revocation; the backend regression baseline is now 134 passing tests.
- Added a protected-GET authentication matrix covering all internal Oracle read surfaces; backend coverage now stands at 156 passing tests.
- Re-ran browser smoke at desktop and 375x812 mobile widths after startup-state changes; both rendered cleanly with zero console errors.
- Added transactional resume-artifact cleanup on database persistence failure, with private-path containment and regression coverage; backend baseline is now 158 passing tests.
- Hardened bulk resume intake so one unexpected file failure is reported without aborting the remaining batch; backend baseline is now 159 passing tests.
- Added rollback on resume-storage failure after candidate flush, preventing incomplete candidates from contaminating subsequent bulk uploads; backend baseline is now 160 passing tests.
- Bounded personal task and team-command-centre API reads while preserving full workload aggregates; backend baseline is now 161 passing tests.
- Added a production fail-closed guard to every legacy Vercel/Neon API handler; Oracle remains the only default production API boundary, and frontend regression coverage is now 67 passing tests.
- Hardened backup resume archive verification to reject special filesystem members; backend baseline is now 165 passing tests.
- Bounded primary staff, client, role, submission, placement, notification and command-centre list reads to protect database and API response performance; aggregate recruitment data and application-queue completeness were preserved pending pagination.
- Bounded and ordered public career-role listings to protect public response size; backend baseline is now 167 passing tests.
- Optimized the admin retention audit to aggregate candidate counts in PostgreSQL, avoiding per-candidate activity materialization.
- Fixed concurrent public duplicate applications to return a clean 409 conflict after transaction rollback; backend baseline is now 168 passing tests.
- Applied the same concurrency-safe duplicate handling to HR manual applications; backend baseline is now 169 passing tests.
- Added an authorized single-application Oracle read and switched candidate updates to use it, avoiding full application-queue downloads; baselines are now 68 frontend and 170 backend tests.
- Streamed job-match candidate reads and retained only the top recommendations to reduce matching memory use; backend baseline is now 171 passing tests.
- Added opt-in application-queue pagination with total metadata and frontend query support; baselines are now 69 frontend and 172 backend tests.
- Wired Oracle application pagination into the Candidates screen with 50-row pages, status filtering and navigation controls.
- Added Candidates screen pagination regression coverage; frontend baseline is now 70 passing tests.
- Added opt-in client-submission pagination and wired the Submissions screen to page through 50 records at a time; frontend baseline is now 72 passing tests.
- Added opt-in placement pagination and wired the Placements screen to page through 50 records at a time with total counts and navigation controls; baselines are now 73 frontend and 173 backend tests.
- Added Placements screen regression coverage for next-page navigation and the disabled final-page control; frontend baseline is now 74 passing tests.
- Added Clients screen regression coverage for initial detail loading, filtering, creation, deletion confirmation and recoverable API errors; frontend baseline is now 78 passing tests.
- Added Daily HR Command Centre regression coverage for metrics, task completion, scheduled interviews and recoverable load errors; frontend baseline is now 81 passing tests.
- Added role workflow regression coverage for status updates and explainable matching output; frontend baseline is now 82 passing tests.
- Added role and candidate creation workflow regression coverage; frontend baseline is now 83 passing tests.
- Added automated Vercel and Caddy security-header tests; backend baseline is now 175 passing tests.
- Added App-level route authorization coverage for Clients access and HR Executive redirection; frontend baseline is now 85 passing tests.
- Documented the paginated application, client-submission and placement API contracts in the Oracle backend README.
- Revalidated the search and bulk-resume benchmark CLI help and staging safety guards; no production benchmark was run.
- Added accessible alert/status semantics to Login and Admin Settings feedback states and verified their existing regression tests.
- Moved staff bearer-token storage from persistent localStorage to sessionStorage and added a regression guard against persistent-token authentication.
- Verified the live Oracle API process smoke: `/health` is healthy and `/ready` fails closed when local PostgreSQL/Redis/migrations are unavailable.
- Fixed resume reprocessing so uncertain extraction cannot erase existing HR-reviewed profile fields; backend baseline is now 176 passing tests.
- Added accessible names to candidate search, status, assignment, interview date, comments and history controls in the candidate database table.
- Expanded the Oracle authorization matrix regression tests to cover HR Executive attempts to create, update or delete clients as well as roles.
- Fixed application assignment transitions across both HR update routes so adding an assignee moves `New` to `Assigned`, and clearing an assignee moves `Assigned` back to `New`; added state-transition regression coverage.
- Hardened HR Executive task updates to enforce candidate, role and client visibility together, preventing updates to out-of-scope linked task contexts.
- Fixed the non-paginated applications queue path by declaring its bounded `limit` parameter; default queue reads are now regression-tested.
- Full backend regression baseline is now 179 passing tests after task-scope and applications-queue fixes.
- Serialized failed-resume retries with a database row lock to prevent duplicate extraction jobs from concurrent retry requests.
- Hardened Oracle Compose operations with restart policies, Redis health checks and healthy Redis dependency gating for API and worker services.
- Serialized migration operators with a PostgreSQL advisory lock to prevent concurrent schema-ledger races.
- Made concurrent duplicate resume uploads return a clean conflict and remove the just-written private artifact in both internal and public intake paths.
- Fixed a career-portal timing race so valid signed upload tokens remain usable after background extraction completes, even when the resume yielded no email or phone identifier.
- Full backend regression baseline is now 182 passing tests.
- Bounded candidate search query and skill filter lengths at the API boundary to reduce oversized search requests.
- Admin user creation now rejects whitespace-only full names before writing an account.
- Added migration 017 to enforce role-to-client referential integrity and fail fast when pre-existing orphaned role references are detected.
- Prevented deletion of staff accounts that still own candidates, applications or recruiter tasks; reassignment is now required first.
- Added migration 018 to enforce database-level foreign keys for candidate owners, application roles/assignees and recruiter-task assignees.
- Added migration 019 to enforce restrictive client foreign keys for submissions, placements, recruiter tasks and communications, with fail-fast orphan detection and supporting indexes.
- Hardened client deletion to reject linked recruitment history across roles, submissions, placements, tasks and communications; added regression coverage.
- Added migration 020 for staff attendance ownership and historical attribution integrity; attendance prevents account deletion while nullable audit/creator references are cleared safely with `ON DELETE SET NULL`.
- Added migration 021 to replace cascading role deletion on client submissions and placements with restrictive foreign keys, preserving recruitment history during direct or concurrent deletes.
- Added API-boundary validation for task and communication candidate/client/role references, preventing invalid IDs from becoming database errors.
- Added complete Admin user editing for full name, username, access level and optional password, with audit logging, session revocation and frontend regression coverage.
- Fixed the Oracle API image so it includes deployment scripts, and added a guarded manual Oracle rollout script with migration execution and readiness checks.
- Added anonymous-access regression coverage for private candidate search and resume-content endpoints.
- Re-ran the Python runtime dependency audit successfully; `pip-audit` reported no known vulnerabilities.
- Forced the two production portal hostnames to use the approved Oracle API origin even if a stale or incorrect Vercel API variable is present; added routing regression coverage.
- Added `AUDIT_MATRIX.md`, mapping each major requirement to current evidence and explicitly separating local verification from external release-gate work.
- Closed an HR Executive scope gap in manual application creation by requiring the selected role to be visible/assigned; added regression coverage.
- Added explicit accessible names to resume upload/search filters, profile editor fields, pagination, PDF preview controls and per-candidate actions.
- Added accessible names to client/role status filters, role lifecycle controls and Admin user-password actions.
- Added route regression coverage for self-delete and last-admin deletion safeguards; backend suite now has 107 passing tests.
- Added explicit expired career-application-token coverage; backend suite now has 108 passing tests.
- Corrected explainable matching so missing candidate location data receives no location points and is called out in the match reasons.
- Made ranked candidate search pagination deterministic with a stable candidate-name tie-breaker after full-text relevance.
- Updated the backlog scope inventory to include the newly verified manual-application and placement authorization paths.
- Added role-isolation coverage for HR Executive access to team command-centre and productivity-report endpoints; backend suite now has 110 passing tests.
- Added candidate timeline events for background resume extraction completion and failure outcomes.
- Hardened private resume writes to remove partial files and empty candidate directories after size-limit or stream/disk failures; added storage cleanup tests.
- Extended conservative resume extraction to populate explicitly labeled location, skills, job titles, previous companies, education and certifications without guessing unlabeled values.
- Added conservative section-heading extraction for common multi-line `SKILLS` and `EDUCATION` resume layouts.
- Made client and role row action labels identify the specific record being edited or deleted.
- Made client and role table rows keyboard-operable with Enter and Space for accessible record selection.
- Added accessible names to placement creation and save controls.
- Added a placement-page regression test for labeled creation controls and the empty state.
- Added client/role keyboard-selection regression tests for Enter, Space, and record-specific action labels.
- Added candidate-specific accessible names to inline role-detail controls.
- Added admin-settings regression coverage for self-delete protection, password updates, and non-admin isolation.
- Added career-portal regression coverage for resume-linked applications and upload failures.
- Reset the career resume picker after successful submission to avoid showing a stale file selection.
- Added task-specific accessible names to personal completion and team reassignment controls.
- Added explicit accessible names to Reports filters, date range controls, and CSV export.
- Verified Oracle backup, restore, and load-benchmark safety guards without performing an external operation.
- Canonicalized Oracle backup and restore paths before cleanup/extraction to prevent `..` or symlink redirection.
- Required an explicit maintenance confirmation token before the cutover preflight can migrate staff accounts.
- Added an identical-source/target endpoint guard to the cutover staff migration.
- Added resume archive member-path validation to the backup verifier.
- Extended resume archive validation to reject symlink and hardlink members.
- Added client-submission workflow tests for role-linked creation and duplicate prevention.
- Added client-response/status update coverage for HR Leads.
- Added candidate pipeline update coverage for assignment, status, interview date, and comments.
- Added a candidate timeline event when resume processing cannot be queued because the worker dependency is unavailable.
- Hardened admin user creation so a concurrent duplicate-username insert is returned as a clear `409 Conflict` instead of an unhandled database error; added regression coverage.
- Added private resume byte-range responses (`206 Partial Content`) with invalid-range handling (`416`) so PDF.js can request only the preview bytes it needs.
- Applied fail-closed Redis rate limiting to the public careers role listing as well as upload and submission endpoints.
- Updated manual HR applications to detect and reuse existing candidates by normalized email or phone, prevent duplicate role applications, and preserve HR Executive ownership scope.
- Validated client submissions against existing roles, clients, role/client relationships and candidate-owned resumes before insert.
- Added indexed role-specific candidate search through the Oracle applications join and exposed the API-client role filter contract.
- Switched the internal PDF preview to PDF.js URL/range loading with authenticated headers instead of downloading the complete resume Blob first.
- Added content-signature validation for uploaded PDFs and DOCX packages so filename/MIME spoofing is rejected before storage and processing.
- Prevented candidate profile edits from assigning an email or phone number already belonging to another candidate.
- Fixed worker duplicate detection to compare only identifiers actually extracted, avoiding false matches against missing phone/email values; made worker tests independently runnable.
- Added Python dependency auditing to the backend GitHub Actions job to match the documented QA gates.
- Hardened the resume worker against storage-key path traversal and missing-file reads before extraction.
- Added explicit resume-queue failure handling: uploads are marked failed for HR review, audited, and return a clear temporary-unavailable response when Celery cannot accept the job.
- Added a protected HR resume-processing retry endpoint for failed resumes, with candidate-scope checks, storage validation and audit logging.
- Added a visible “Retry processing” action to the HR resume database for failed resume extractions.
- Restricted resume retry to failed records so already-queued jobs cannot be duplicated.
- Restored role required-skills and qualification fields across the role form, Oracle/legacy API payloads and recruitment data so candidate matching receives the criteria entered by HR.
- Fixed client, role and candidate form failures so API errors remain visible and the form can be retried instead of leaving the save action stuck.
- Preserved the selected status when creating Oracle roles instead of silently defaulting every new role to Open.
- Constrained manual application and application-update statuses to the supported candidate lifecycle values.
- Fixed the public careers portal to show each role's configured opening count and published matching criteria instead of hard-coding one opening.
- Added email/phone duplicate detection to public career applications, preserving the application while flagging the new profile for HR review and audit.
- Constrained task status updates to the command-centre lifecycle states used by overdue and productivity calculations.
- Added visible task-completion actions to the HR Executive and shared daily command-centre views, with live metric updates and recoverable API errors.
- Added application `shared_date` migration `015` and mapped Oracle manual candidate dates/remarks so the role-side intake form no longer silently drops those fields.
- Restricted HR Executive client and role list/aggregate reads to records connected to their assigned applications, closing an aggregate-data scope leak.
- Closed the same aggregate-dashboard scope gap in the legacy Neon route by limiting HR Executive clients and roles to assigned candidate submissions.
- Aligned the legacy public careers fallback with Oracle by keeping client identities confidential and publishing required skills and qualifications.
- Closed an Oracle communication-history scope gap: HR Executives can now access client-only notes only for clients linked to their assigned roles.
- Restricted HR Executive task creation to visible candidates, roles and clients instead of allowing arbitrary unlinked task references.
- Added placement integrity validation so the selected client must match the role's client before a placement is recorded.
- Protected recruitment history by blocking role-client moves after applications/submissions and role deletion while placements exist.
- Closed the null-client edge case so historical roles cannot have their client association cleared.
- Enforced HR Executive role/client visibility at direct client-submission and placement creation APIs, closing a UI-bypass path.
- Added a DashboardPage regression test covering all four chart sections and six numeric label contracts.
- Added role-specific navigation regression coverage for Admin, HR Lead and HR Executive menus, and separated navigation policy from the shell component for clean Fast Refresh checks.
- Reverified local desktop/mobile browser smoke with zero console errors.
- Normalized omitted client IDs on submissions and placements to the role's client, preserving complete client history.
- Added explicit accessible names to the global, client and role search controls instead of relying on placeholder text.
- Made the header candidate search functional: submit navigates to the candidate database and preserves the query filter.
- Added an interaction regression test for header-search navigation and URL encoding.
- Fixed same-route search updates so the candidate filter refreshes when the URL query changes without a page reload.
- Redacted client contact/notes and role internal notes from HR Executive direct and aggregate responses while retaining assigned client/role names.
- Added the missing Neon role-matching columns so the legacy-compatible role API can persist required skills and qualifications safely.
- Added baseline security headers and a restrictive CSP to the Vercel frontend and Oracle Caddy API proxy configuration.

## 2026-12-20

- Added continuity documentation, initial audit, roadmap and QA plan.
- Recorded database, Vercel eligibility, infrastructure-access and resume privacy blockers.
- Preserved production safety boundaries: no DNS, billing or destructive production changes.
- Added role-specific dashboards/navigation and server-side role restrictions.
- Retired the legacy Vercel career upload/application endpoint to prevent public resume storage.
- Added a favicon and completed local browser smoke verification of the setup screen.
- Added Oracle candidate ownership and HR Executive visibility enforcement across resume intelligence and related workflows.
- Added GitHub Actions CI for frontend and backend validation.
- Prevented duplicate Oracle career applications for the same candidate and role.
- Added private PDF.js resume previews with page navigation and removed the unused Blob dependency.
- Runtime dependency audit now reports zero production vulnerabilities.
- Added paginated resume search and HR editing for extracted candidate profiles.
- Added Oracle staff identity registry, username/password login, and admin user management APIs.
- Added a read-only Neon/Oracle cutover preflight and explicit staff-account migration utility.
- Added Oracle backup/recovery tooling for PostgreSQL and private resume storage.
- Added Oracle audit-event storage and admin-only audit history for key recruitment operations.
- Added Redis-backed rate limiting for public career intake.
- Added authorization regression coverage for Admin, HR Lead and HR Executive access boundaries.
- Restricted task assignment and reassignment to existing HR Lead and HR Executive accounts.
- Added Oracle daily HR attendance API and cutover-aware frontend routing.
- Added Oracle client master API with role-linked deletion protection.
- Added Oracle role lifecycle API and migration for complete recruitment role fields.
- Added Oracle application processing and availability-aware assignment endpoints.
- Added Oracle client submission response tracking with timestamped status changes.
- Added HR Lead team task visibility and reassignment controls.
- Added Oracle aggregate recruitment-data loading for cutover-safe dashboards.
- Added Oracle placement, replacement, invoice and payment lifecycle APIs.
- Added explainable candidate matching controls to the roles page.
- Added placement and revenue management workspace.
- Added secure candidate CSV import with dry-run validation and duplicate detection.
- Added candidate timeline events and history retrieval across recruitment operations.
- Added candidate history access from the Candidates page.
- Routed Oracle-configured role and candidate mutations to the Oracle data plane.
- Added bounded, indexed candidate timeline retrieval.
- Unified HR Executive scope enforcement for candidate-linked tasks and communications.
- Surfaced FastAPI validation and authorization details through the shared frontend API client.
- Added non-destructive Oracle backup artifact verification and documented the recovery sequence.
- Added Oracle-backed Team Productivity reporting with date-range filtering and CSV export.
- Added admin-only candidate retention auditing with configurable inactivity threshold and no destructive action.
- Added Oracle ASGI route tests and FastAPI-compatible task/communication response serialization.
- Recorded a successful local Playwright startup smoke check.
- Added mobile and desktop viewport overflow evidence to the QA record.
- Added API readiness healthchecking to the Oracle Compose deployment.
- Added a bounded staging candidate-search benchmark with p95 target enforcement.
- Added the Client Submissions workspace with duplicate prevention and client response tracking.
- Reordered the role-filtered navigation around daily recruitment workflow priority.
- Remediated backend dependency vulnerabilities and separated development/test requirements from runtime packages.
- Verified the remediated dependency set with npm audit and pip-audit.
- Improved accessibility labels for attendance and client-submission workflows.
- Clarified Oracle production setup and legacy Neon migration boundaries in the root documentation.
- Expanded Neon-to-Oracle preflight coverage to the complete production schema.
- Hardened public career resume intake by validating filename/type before decoding and rejecting oversized base64 payloads before decode allocation.
- Prevented oversized candidate CSV imports from being silently truncated at the configured upload boundary.
- Bound public career applications to short-lived signed resume-upload tokens, preventing client-supplied candidate IDs from changing unrelated profiles.
- Expanded API role-isolation regression coverage across admin-only user/audit controls, HR Lead attendance/role controls and HR Executive assignment restrictions.
- Added Vitest/jsdom frontend tests for API-client auth/error contracts and LoginPage success/error states, wired into CI; remediated the resulting npm dependency audit to zero findings.
- Fixed Admin user password-update and delete requests to use the FastAPI path-parameter contract instead of an unsupported query-string ID.
- Aligned the career file picker with the supported PDF/DOCX formats and converted invalid authenticated resume uploads into explicit 400 responses.
- Added signed in-app notifications for overdue/due-today tasks and scheduled interviews, refreshed every minute from the Oracle API without external messaging.
- Added a guarded Oracle staging restore-rehearsal script that requires explicit staging confirmation and rejects production-like targets.
- Added a public `/ready` dependency-readiness endpoint for PostgreSQL and Redis and wired the Compose API healthcheck to it; `/health` remains liveness-only.
- Added migration `012_recruitment_workload_indexes.sql` for assignment queues, interview schedules, role status, submissions and dashboard ordering.
- Normalized whitespace-only candidate search filters and added migration `013_candidate_filter_trigram_indexes.sql` for skills, job titles and previous companies.
- Added an explicit transaction-safe migration runner with a `schema_migrations` ledger; API startup remains schema-mutation-free.
- Made `/ready` verify the migration ledger and added the ledger to cutover preflight; migration `--dry-run` now avoids creating schema state.
- Added an explicit staging-target guard to the search load benchmark; non-staging hosts now require a deliberate override.
- Added a bounded bulk-resume intake harness with file/type/size validation, dry-run mode, per-file failure reporting and the same non-staging target guard.
- Added configurable fail-closed Redis rate limiting to staff login to reduce password-guessing bursts.
- Documented staff-login rate-limit settings in the backend environment template and operator README.
- Added configurable staff JWT expiry with `iat`/`exp` claims and rejected expired sessions in API authorization.
- Added frontend expired-session handling that clears stale tokens and returns the app to login after a 401 response.
- Applied the same expired-session recovery to authenticated PDF resume previews.
- Corrected legacy Vercel API JWT failures to return generic 401 responses instead of 500 errors.
- Added explicit HR Lead dashboard loading, error and task-reassignment states so failed team requests are not rendered as empty data.
- Added component regression tests for HR Lead and HR Executive dashboard failure states.
- Added a server-side maximum bulk-resume file count to prevent direct API callers bypassing intake limits.
- Allowed HR Leads to load the scoped HR team list required by attendance and team-command-centre workflows while keeping full user management Admin-only.
- Added the high-severity npm audit gate to frontend CI.
- Prevented approved hosted portals from silently falling back to incomplete legacy Vercel/Neon API routes when the Oracle API variable is missing.
- Added unit coverage for hosted Oracle API routing and localhost fallback behavior.
- Clarified the master plan and README so release-gate language does not imply that the unexecuted production cutover or restore rehearsal is complete.
- Made the setup screen identify Oracle versus Neon correctly when a configured API is unavailable or incomplete.
- Replaced stale Neon/Vercel deployment instructions in Admin Settings with Oracle API guidance and secret-handling rules.
- Added a setup-screen regression test to preserve provider-specific deployment guidance.
- Made Oracle-hosted startup use the dependency-aware `/ready` gate before showing the internal login screen.
- Added destructive-cleanup guards to the Oracle backup script for backup paths and retention values.
- Hardened the resume worker so unexpected extraction exceptions produce a reviewable failed profile instead of leaving it stuck in processing.
## Unreleased

- Added frontend regression coverage for the resume database's HR review/edit, failed extraction retry, and PDF preview workflows.
- Updated the verified frontend regression baseline to 46 passing tests.
- Closed a placement authorization gap by requiring HR Executive access to both the candidate and the assigned role for placement reads and updates.
- Updated the verified backend regression baseline to 120 passing tests.
- Closed the equivalent client-submission stale-access gap by requiring HR Executive access to both the candidate and assigned role when listing submissions.
- Updated the verified backend regression baseline to 121 passing tests.
- Centralized HR Executive task visibility checks across task lists, notifications, and the daily command centre, including candidate, role, and client scope.
- Updated the verified backend regression baseline to 122 passing tests.
- Prevented inaccessible duplicate-resume uploads from disclosing an existing candidate ID to HR Executives.
- Updated the verified backend regression baseline to 123 passing tests.
- Hardened public career duplicate handling so existing candidate IDs and application tokens are never returned to a duplicate uploader; duplicate application identity checks are enforced.
- Updated the verified backend regression baseline to 124 passing tests.
- Fixed local/staging career resume uploads to use the Oracle `/api/careers/upload` endpoint instead of the retired legacy upload path.
- Updated the verified frontend regression baseline to 47 passing tests.
- Added route-level coverage for rejecting signed public-career applications whose contact identity does not match the existing candidate.
- Updated the verified backend regression baseline to 125 passing tests.
- Added deterministic profile-field boosts to candidate search ranking while preserving indexed PostgreSQL full-text filtering.
- Updated the verified backend regression baseline to 126 passing tests.
- Added frontend attendance workflow coverage for mandatory leave remarks and successful daily saves.
- Updated the verified frontend regression baseline to 49 passing tests.
- Added placement workflow coverage for creating records from applications and saving lifecycle/invoice fields.
- Updated the verified frontend regression baseline to 51 passing tests.
- Fixed Client-wise Role Summary filter leakage and added date-filter/CSV-export regression coverage.
- Updated the verified frontend regression baseline to 52 passing tests.
- Added role-scoped Communication History UI and API client contracts for candidate/client notes, channels, directions and searchable timeline entries.
- Added backend communication-route regression coverage for client-note persistence, audit-event creation and required target validation.
- Bounded communication-history reads to 100 records by default and 500 maximum, with API-client query-contract coverage.
- Added a staff-payload regression check confirming password hashes and plaintext password fields are never returned.
- Closed HR Executive placement client-scope leakage and added a regression test for unauthorized client attachment.
- Added minimum-length validation for the JWT signing secret.
- Re-verified npm and Python dependency audits with no known vulnerabilities reported.
- Re-ran the exact CI npm audit command including development dependencies; no vulnerabilities were reported.
- Added offset pagination and a Load more workflow to communication history so bounded reads do not hide older records.
- Corrected local setup guidance to remove stale Neon branding and verified the mobile setup screen in browser smoke.
- Added an Admin-only read-only retention audit panel showing stale candidate count, retention window and resume storage usage.
- Added backend success-path coverage for retention counts, resume storage bytes and disabled destructive actions.
- Re-ran Oracle backup, verification and restore safety checks with expected fail-closed behavior.
- Decoupled Admin user management from the optional retention-audit request so a retention-service failure cannot hide user controls.
- Made the HR Lead command centre resilient to partial API outages, preserving team/task visibility when attendance fails.
- Made the placement workspace resilient to application-queue outages, preserving existing placement visibility.
- Prevented Reports from showing stale Team Productivity rows after a failed or unavailable refresh.
- Updated the verified frontend regression baseline to 54 passing tests.
- Updated GitHub Actions frontend CI from Node 20 to Node 22 to match the supported Vitest, Vite and PDF.js runtime requirements.
- Verified the Node 22 CI correction remotely: GitHub Actions run `50607845622` passed backend and frontend jobs.
- Updated the HTML metadata description to use the all-lowercase `truhyre` brand consistently.
- Replaced the remaining visible `CG` shell avatar with the lowercase `th` truhyre mark.
- Added explicit numeric summaries beneath role-status and aging charts so zero-value categories remain visible outside the chart canvas.

- Added admin-only Team availability monitoring with Available, Away and OOO states, five-minute inactivity detection, platform-active minutes, and a clear browser limitation for laptop-wide usage.
- Added authenticated presence heartbeats for the Neon continuity API and Oracle API, including daily active-time rollover and admin status overrides.
- Added migration `023_staff_presence.sql` for Oracle PostgreSQL and expanded frontend/backend regression coverage.
- Improved presence accuracy: active minutes now require recent visible-page interaction, while inactive/background tabs stop advancing time and become Away after the five-minute threshold.
- Added Admin Team availability component tests covering status display, platform minutes, laptop-tracking limitation and OOO override refresh behavior.
- Hardened Oracle presence minute accounting with a bounded elapsed-time helper and regression tests for missing, future and long heartbeat gaps.
- Published the current careers portal build to Hostinger at `/domains/theclosinggap.net/public_html/careers` after explicit replacement approval; live careers page and API smoke checks returned HTTP 200.
- Fixed continuity candidate matching to load required skills and qualifications before calculating explainable match scores; added a regression test for the selected scoring inputs.
- Fixed the continuity Daily Command Centre to return pending call, interview-confirmation, feedback-collection and client-follow-up tasks instead of an always-empty list.
- Added live continuity resume extraction for PDF and DOCX uploads, structured profile fields, searchable metadata, HR review edits and safe uncertainty warnings when Oracle is unavailable.
- Linked careers portal applications to the continuity resume profile pipeline, preserving the application id, extracted profile and duplicate-profile review warning.
- Added a Neon continuity retry endpoint for failed resume extraction so the Resume Database retry action works before Oracle cutover.
- Restored public careers role skills and qualifications while continuing to hide client identity.
- Upgraded continuity job matching to include extracted resume profiles and explainable skill, title, experience, location, qualification and missing-skill components.

## 2026-12-23 — Careers portal CORS fix

- Added explicit CORS headers and `OPTIONS` handling to the continuity careers API for `careers.theclosinggap.net`.
- Rebuilt and replaced only the Hostinger careers directory; live browser QA now renders open roles and enables the application form.
## 2026-12-24 — Palette consistency pass

- Normalized semantic success, attention, error and out-of-office states to the truhyre red/ink palette across every module.
- Preserved slate neutrals for structure and readability; all gradients, dashboard chart colors and Briefcase accents remain brand-derived.
- Verified the full source palette with `npm run check:brand` and rebuilt the production bundle.

## 2026-12-28 — Attendance UX rework

- Reworked the attendance workspace around the daily check-in action rather than a dense form.
- Added quick Present, Absent, first-half, second-half and Leave choices with accessible pressed states.
- Added one-click Today/Open today actions, a compact responsive calendar, stronger status indicators and clearer daily approval context.
- Preserved the mandatory leave remark validation and HR Lead approval workflow.
- Corrected quick-status accents to use only the shared truhyre brand and neutral palette.
- Refined the calendar again with larger date tiles, full status labels, clearer Today/Selected treatment, stronger summary-card accents and a grouped viewing-period control.
- Verification: attendance tests 4/4, full frontend suite 27 files/144 tests, ESLint, production build and brand consistency all passed.

## 2026-12-28 — Login throttle recovery

- Clear the failed-login counter for the authenticated username and source after a successful staff login.
- Preserve per-account failed-login protection and fail-closed Redis behavior.
- Added cleanup and Redis-error regression coverage; backend suite passes 272 tests.

## 2026-12-28 — Attendance approval workspace redesign

- Replaced the dense HR Lead/Admin attendance grid with a responsive member-focused monthly review workspace.
- Added member progress cards, clearer pending counts, a focused calendar and a persistent approval queue.
- Kept the existing role permissions, approval actions, holiday calendar and mandatory leave remarks intact.
- Added regression coverage for the focused member workspace and visible approval queue.
- Frontend regression suite baseline: 27 files / 146 tests; lint, build, brand and secret scans passed.

## 2026-12-28 — Recoverable inline role edits

- Routed role status, candidate name/date/status and recruiter remarks edits through visible error handling.
- Failed inline edits now show a recoverable alert instead of disappearing silently.
- Added regression coverage for rejected role status updates.
- Verification: frontend suite 27 files/158 tests, ESLint and production build passed.

## 2026-12-28 — Fixed team-chat audit failure

- Corrected team-chat message creation to pass authenticated staff claims into audit logging.
- Added a regression test covering message persistence, sender serialization and audit attribution.
- Verification: backend suite 273 tests passed.

## 2026-12-28 — Team-chat failure-state QA

- Added frontend regression coverage ensuring a failed chat send keeps the draft and shows a readable error.
- Verification: frontend suite 27 files/159 tests, production build and ESLint passed.

## 2026-12-28 — Attendance calendar accessibility states

- Added accessible month/year/status context to every calendar cell.
- Exposed today and selected-day state through `aria-current` and `aria-selected`.
- Updated attendance regression coverage for the richer calendar labels.
- Verification: attendance tests 10/10, frontend suite 27 files/159 tests, production build and ESLint passed.
- Calendar day controls use `aria-pressed` for selected state and `aria-current="date"` for today.
- Added an explicit month/year accessible name to each attendance calendar grid.
- Hosted continuity preflight passed with Oracle enabled: internal shell 200, careers shell 200, Oracle readiness 200, 27 public career roles and both approved CORS origins verified.
- Vercel production deployment is now aligned with the verified source; live-bundle hash verification passed on `truhyre.theclosinggap.net`.
- Command Centre initial-load failures now expose a proper accessible alert; regression coverage added.
- Verification after the fix: frontend suite 27 files/159 tests and production build passed.
- Role-specific dashboard early-load failures now expose accessible alerts for both HR Executive and HR Lead branches; focused tests 5/5 passed.

### 2026-12-28 — Legacy Vercel API fail-closed guard

- Tightened the legacy API guard so Vercel preview and production deployments both return `410` by default.
- Kept local development available and required an explicit `ALLOW_LEGACY_VERCEL_API=1` exception for controlled migration work.
- Added regression coverage for local, preview-blocked and explicit-exception behavior.
- Verification: focused guard tests 3/3, lint and production build passed.

### 2026-12-28 — Production release verification

- Vercel automatically promoted the current Git-connected build to Production after the quota window recovered.
- The live `truhyre.theclosinggap.net` bundle exactly matches the current local build (`assets/index-DTYEG_dw.js`).
- Hosted continuity passed: internal shell 200, retired Vercel API paths 410, Oracle health/readiness 200, 27 public career roles and approved CORS origins verified.

### 2026-12-28 — Attendance page UI/UX rework v2

- Rebuilt the attendance visual hierarchy for daily use: one clear check-in action for executives and one clear approval queue for HR Leads.
- Refined the calendar tiles, status color coding, selected/today states, focus treatment, member cards and responsive spacing using the shared truhyre theme.
- No attendance API contracts or role permissions changed.
- Verification: 29 frontend test files / 178 tests, 275 backend tests, lint, build, brand and secret checks passed.
- Release verification: Vercel Production is Ready for commit `16fb59c`; the live bundle content hash matches local output and the hosted continuity preflight passed.

### 2026-12-28 — Admin storage-capacity visibility

- Added live private-resume filesystem total/free capacity to the Admin retention audit and Settings panel.
- Kept the endpoint admin-only and fail-safe when the storage path cannot be inspected; no upload, deletion or infrastructure behavior changed.
- Verification: full frontend suite 178 tests, backend suite 275 tests, lint, build, brand and secret scans passed.
- Release verification: commit `f84df95` is deployed to Vercel and Oracle; the live Admin endpoint returns total/free capacity metrics, and the hosted continuity preflight passes.

## 2026-12-28 — Role mutation boundary QA

- Added `infra/verify-role-mutation-boundaries.ps1` to exercise restricted write boundaries without changing production data.
- The verifier covers attendance submissions/approvals, application assignment, client edits/deletion, role edits/deletion and role matching for Admin, HR Lead and HR Executive.
- Live verification passed all 27 role/mutation assertions; HR Executive restrictions returned `403` and invalid-resource checks for permitted roles returned the expected validation/not-found responses.
- Full backend regression remains green at 278 tests; lint, production build, brand consistency and tracked-secret scans passed.

## 2026-12-28 — Resume warning display cleanup

- Clean resume profiles no longer display the raw empty JSON warning array (`[]`).
- Legacy plain-text warnings remain supported, while JSON warning arrays now render as readable messages.
- Added regression coverage; the Resume Database suite passes 11 tests, with lint and the production build passing.

## 2026-12-28 — Normalize resume warnings at the API boundary

- Oracle candidate profile responses now convert legacy JSON warning arrays to readable text and return `null` for empty arrays.
- Plain-text warnings remain backward-compatible, so existing manual-review records are preserved.
- Added API regression coverage; the full backend suite passes 283 tests.

## 2026-12-29 — Admin credential reset

- Reset the live `admin` account through the protected admin user-management endpoint as requested.
- Verified the new credential with a fresh login against the Oracle API; the password itself is intentionally not stored in the repository.

## 2026-12-28 — Remove retired navigation artifact

- Removed the unused standalone Communications icon mapping from the application shell; contact notes remain embedded in candidate and client details.
- Verified the shell/navigation focused suite (9 tests), lint and production build.

## 2026-12-29 — Preserve Admin presence overrides

- Added a durable presence override field so Admin-set Away/OOO statuses survive active browser heartbeats.
- Selecting Available clears the override and restores the automatic five-minute idle rule.
- Added migration 027 and regression coverage; Oracle rollout completed with readiness HTTP 200.

## 2026-12-28 — Assigned-record scope verifier

- Added `infra/verify-assigned-scope.ps1`, a read-only live check that compares HR Executive applications, tasks, roles, clients, submissions and placements against the authenticated assignment context.
- Live verification for `kris` passed with zero out-of-scope records across all seven surfaces.

## 2026-12-28 — Resume field completeness audit

- Added `infra/audit-resume-field-completeness.ps1` for a paginated, read-only audit of extracted profile fields.
- Live audit covered 5,591 profiles: 5,547 extraction-complete and 1,792 flagged for review. It records missing fields without inventing resume details.
- Current completeness evidence: 813 locations and 670 latest-designation values are present; missing values remain explicitly reviewable in the HR profile editor.

## 2026-12-28 — Conservative header designation extraction

- Resume parsing now recognizes a role-like line immediately below an explicitly detected name as a possible latest designation.
- The inferred value is always flagged for HR review; filename fallback, free-form prose and generic skill lines are excluded.
- Added extractor regression coverage; full backend suite passes 285 tests.
- Oracle rollout verified: API and resume worker are running commit `a3f5570`, readiness and hosted continuity checks pass.

## 2026-12-29 — Conservative resume label coverage

- Added deterministic parsing for explicit location variants such as `Based at`, `Located in`, `Present Address`, `Residence` and `Hometown`.
- Added deterministic parsing for explicit company/employer/organization variants, including inline contact-line labels.
- Added common employment-history headings to section boundaries so extracted values stop at the next resume section.
- No broad guessing or fabricated candidate facts was introduced. Extractor coverage passes 34 tests; full backend coverage passes 321 tests.
- Oracle API/worker rollout passed readiness on attempt 1. A bounded reprocess of 25 review-required resumes completed with zero enqueue failures; the subsequent read-only audit measured two additional explicit locations and two additional explicit employers.
- Post-release QA passed hosted continuity, role isolation (57/57), mutation boundaries (36/36), 32 frontend test files/210 tests, lint, production build, brand consistency and tracked-secret scanning. The only test output remains the intentional ErrorBoundary failure-path logging and the existing pytest-asyncio deprecation warning.

## 2026-12-29 — Additional explicit resume labels

- Added deterministic parsing for explicit job-profile/position/occupation, technical-expertise/core-skills and educational-qualification labels.
- Unlabelled work-history prose is still not promoted into structured fields.
- Extractor coverage passes 36 tests and the full backend suite passes 323 tests.
- Oracle readiness passed after rollout; a bounded 50-resume review reprocess completed with zero enqueue failures. The live audit measured additional explicit location, skills, title, employer and education values without fabricating missing facts.

## 2026-12-29 — Reduce cold Smart Resume ordering cost

- Simplified first-page search ordering to use the persisted review flag and null/blank name checks.
- Retained full legacy-name validation for review-complete filtering and response serialization.
- This avoids applying multiple regular expressions to every candidate on the constrained Oracle VM while preserving the safety boundary.
- Verification: focused search tests pass 9/9; full backend suite passes 323 tests.

## 2026-12-29 — Warm the default Resume Database page

- Oracle API startup now warms both the common ranked search and the no-filter first page used when HR opens Smart Resume Database.
- Readiness is exposed only after those bounded read-only queries have materialized, reducing the chance that the first user pays the cold disk-read cost.
- Verification: full backend suite passes 323 tests; compile, lint and diff checks pass.

## 2026-12-29 — Index default Resume Database ordering

- Changed the no-filter first-page order to `extraction_review_required`, `full_name`, then newest record.
- Added migration `028_candidate_default_search_order.sql` for the matching composite index.
- This removes the remaining computed-name ordering from the default cold path while retaining review safeguards in API serialization and review-complete filtering.

## 2026-12-29 — Make search benchmark default-path explicit

- Added `--no-query` to the read-only search benchmark so the default Resume Database request is measured without a query parameter.
- This avoids ambiguous empty-string/shell-escaping probes in future latency QA.

## 2026-12-29 — Keep charts off the login entry graph

- Removed the shared Recharts manual chunk and disabled Vite's legacy module-preload polyfill.
- The generated entry no longer imports the chart bundle; charts remain route-lazy with the dashboard.
- Verification: build, lint, bundle, brand, docs and secret gates passed; frontend suite passed 229/229.

## 2026-12-29 — Harden workflow button semantics

- Added explicit `type` attributes to remaining multiline Briefcase, Candidates and Role Dashboard controls.
- This prevents accidental submits when controls are rendered within or near forms and improves predictable keyboard behavior.
- Verification: frontend 229/229, backend 325 passed, build, lint, bundle, brand, docs and secret checks passed.

## 2026-12-29 — Verify deployed parity and hosted smoke

- Confirmed the live Vercel entry bundle matches the 52,954-byte optimized source entry and does not import the chart chunk.
- Hosted continuity and authenticated Chrome smoke passed across internal routes, role guards, mobile checks and the Careers portal with zero console/page errors.

## 2026-12-29 — Verify clean mobile performance

- Ran Lighthouse with a new isolated profile against the live shell.
- Mobile Performance scored 93 with FCP 2.5s, LCP 2.7s, TBT 30ms and CLS 0.
- Confirmed 9 requests / 111,042 bytes transferred and no dashboard chart request on the unauthenticated path.

## 2026-12-29 — Accessibility scan and Careers contrast fix

- Corrected Careers muted text to meet WCAG AA contrast.
- Deployed the source fix to the Vercel project and verified the internal login with axe-core: 0 violations.
- Identified that Hostinger Careers still served an older static archive at that checkpoint; the later publication entry records resolution.

## 2026-12-29 — Published Careers contrast fix

- Republished the current Careers `dist/` output to Hostinger's dedicated careers document root and verified the new hashed bundle live.
- Re-ran live axe-core 4.14.1 against truhyre and Careers: both pages returned 0 WCAG 2A/2AA violations.

- Strengthened the maintained live UI verifier to catch duplicate IDs, unnamed form fields/dialogs and incomplete table semantics across every audited route; syntax validation passed, while a fresh authenticated execution remains environment-gated.
