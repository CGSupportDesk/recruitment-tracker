# Production Readiness Report

## Current engineering checkpoint — 232aa79

- The local release gate passes all 19 checks on source commit `00d494d`: 289 frontend tests across 35 files, 359 backend tests, lint, production build, API typing, bundle/security checks and backup/restore/OCI safety checks.
- Team Chat source QA is synchronized around the current no-margin-shift contract: a fixed unread bubble, persistent incoming-message alerts and a fixed responsive opened popup that is outside the page grid.
- The latest read-only hosted continuity pass confirms internal/Careers shells 200, Oracle health 200, 27 public roles, protected search 401, retired legacy routes 410 and both CORS origins. `/ready` is 503 only for `resume_storage_capacity: unavailable`.
- Oracle resume capacity, off-host disaster recovery, formal UAT/beta and broader accessibility/performance/device certification remain open release-readiness items.

## Historical engineering checkpoint — 31 December 2026

- Local release evidence is current: 284 frontend tests across 35 files and 357 backend tests pass, with lint, production build, API typing, security/bundle checks, dependency audit and backup/restore/OCI safety checks green.
- The dashboard accessibility improvement in `54eb85c` is verified locally but is not claimed live. `infra/verify-live-bundle.ps1` reports the custom alias remains source-bound to `7447d52`; GitHub’s Vercel status reports `upgradeToPro=build-rate-limit`. No paid upgrade or repeated production deployment attempt was made.
- Hosted continuity remains healthy in read-only verification: internal and Careers shells return 200, Oracle health returns 200, 27 public roles are available, CORS and legacy/protected route boundaries pass. Oracle `/ready` remains capacity-gated only by the missing 50 GiB private resume volume.

## Ready evidence

Frontend tests, build, lint, core hosted smoke, role isolation, API contracts, indexed search and protected preview have passed in recorded evidence. Branding and responsive UI improvements are now represented in source and assets.

The latest source release gate passed all 17 checks: 267 frontend tests and 346 backend tests, including the admin-only read-only retention-review CSV export, failed resume-intake retry preservation, role-scoped candidate-search cache reuse/invalidation, failed-login quota isolation by source, request-order protection against stale Team Chat refreshes, hidden-tab polling pause and immediate foreground refresh for the always-open Team Chat, immediate presence recovery on tab return, client-side attendance batch validation, one-action HR Lead attendance approval, batch-failure queue preservation, pre-database approval validation and HR Executive authorization, visibility-aware and near-bottom-aware Team Chat refresh, the corrected non-overlapping sibling-dock layout for always-open Team Chat, flex-filled chat-column layout, labelled-card fallbacks for narrow operational tables, wider desktop shell margins, non-boxed keyboard focus for clickable data rows, refined Attendance selection/focus states, recoverable Admin Settings loading, role-first resume-backed candidate intake, candidate-page/dashboard/notification/attendance/submission recovery, role/client workflow feedback, explicit legacy-API TypeScript contract checking, the all-handler legacy-API guard invariant, the 50 GiB storage-capacity default and the responsive dashboard chart-label correction. The current initial bundle is 84,260 bytes against the 102,400-byte budget. Build/lint/brand/landmark/secret checks, bundle budget, Python compilation and backup/restore safety passed in the release gate. Vercel deployment `dpl_99SWR8W4r3cwWNwjBBNTZGy4hgr5` is Ready/Production Current and aliases the custom domain; Oracle API/worker release `7b028a1` remains verified by API-contract and role-isolation checks. Conservative extractor labels are live for new or reprocessed resumes. Existing profiles remain unchanged until an approved bounded reprocess and/or HR review.

## Not ready / blocked

Production readiness is not fully approved: Oracle storage capacity and off-host disaster recovery remain unresolved, formal UAT/beta is not executed, and remaining accessibility/performance/device coverage is incomplete beyond the recorded matrices. The Team Chat scrolling improvement is live and verified; a live Chrome check measured zero main/chat overlap at stacked and 1440×900 desktop layouts with no close control. The promoted Attendance runtime also passed a read-only HR Executive interaction check without rectangular selection-ring classes. Local backup verification and a disposable staging restore rehearsal have passed. These are release blockers, not hidden assumptions.
