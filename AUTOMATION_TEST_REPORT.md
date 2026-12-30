# Automation Test Report

Latest frontend regression: **35 test files, 265 tests passed** after adding request-order protection so a slow older Team Chat refresh cannot overwrite a newer conversation, alongside explicit hidden-tab polling and immediate foreground refresh coverage for the always-open Team Chat, immediate presence recovery when a user returns to a visible tab, near-bottom-aware Team Chat scrolling so background refreshes follow the latest message without interrupting older-message reading, and refined Attendance selection/focus states. Client-side validation for empty, duplicate and oversized attendance approval batches, failure-path coverage that preserves the HR Lead pending queue, one-action HR Lead approval, visibility-aware Team Chat refresh, the true non-overlapping desktop sibling dock, recoverable loading states, role-first resume-backed candidate intake and friendly unsupported-resume validation also remain covered. The latest backend regression run passed **343 tests** with one existing pytest-asyncio deprecation warning, including role-scoped candidate-search cache reuse/invalidation and failed-login quota isolation by source. The production build, ESLint and initial bundle check passed; the initial bundle is 83,657 bytes against the 102,400-byte budget. Brand consistency, tracked-secret scan and documentation artifact gate passed in the same release gate. Runtime commit `6ccc280` is verified live by the release-marker and bundle verifier; the backend cache optimization and login test update are pending their guarded Oracle rollout.

The public career intake now has a multipart upload contract (`/api/careers/upload-multipart`) with a compatibility fallback to the existing data-URL contract only when the new route is not deployed. Focused QA passed 164 backend route tests and 46 frontend/API-career tests; the complete release gate remains the required follow-up before production promotion.

Hardened `infra/verify-live-bundle.ps1` so documentation/test-only commits do not create a false runtime-parity failure. The verifier still fails when frontend runtime files changed after the live release; the current custom-domain recheck passed with the multipart client marker present.

The follow-up storage safety recheck passed **4/4** backend storage tests. It covered partial-file cleanup after oversized and interrupted uploads, refusal below the configured free-space threshold, and rejection of storage paths outside the private resume root. The documentation artifact gate also passed with 35 files, 59 test cases and 12 traceability rows.

The QA case repository now contains 59 rows with the full execution schema, and `npm run check:docs` validates both the required header set and the column count for every row. A hosted read-only Playwright route audit at 390×844 covered all 12 authenticated routes with one named main landmark, no unnamed controls, no page-level overflow and no console errors. The 2027 attendance selector rendered January holiday labels for New Year Day and Republic Day.

The latest autonomous release-gate recheck reproduced the 35-file / 240-test frontend result, the 331-test backend result, and passing documentation, landmark, brand, secret, bundle and infrastructure safety checks. The aggregate gate completed all 16 checks. The existing pytest-asyncio deprecation warning is non-blocking. OCI quota/home-region capacity was not claimed as re-verified because the authenticated Oracle Console was not open in the available browser session.

After the Vercel quota window recovered, production release `20c8401` was deployed and aliased to `truhyre.theclosinggap.net`. The live Chrome verifier passed 11 authenticated routes, 3 mobile checks, 49 responsive checks, 2 role guards, 3 destructive-dialog checks and Careers with zero console/page errors; the five table-caption checks now pass live.

Cross-browser follow-up: WebKit exposed a lazy-route import failure under the repeated responsive loop. Release `3625652` makes the role dashboard and Settings core imports eager, adds route-fallback settling to the verifier, and passes the full Chrome, Firefox and WebKit matrices with zero console/page errors. The entry bundle remains within budget at 101,916 bytes against 102,400 bytes.

After the Vercel quota window recovered, production release `20c8401` was deployed and aliased to `truhyre.theclosinggap.net`. The live Chrome verifier passed 11 authenticated routes, 3 mobile checks, 49 responsive checks, 2 role guards, 3 destructive-dialog checks and Careers with zero console/page errors; the five table-caption checks now pass live.

The same pass also ran Python bytecode compilation plus the repository's backup-failure cleanup, resume-volume migration/capacity guard, restore-rehearsal safety and OCI backup-uploader safety scripts; all passed.

Added `npm run check:release`, a fixed-order fail-fast runner for the local release gate. It invokes the existing frontend, backend, API TypeScript, pinned-requirements dependency, documentation, security and infrastructure checks without changing production state; `TRUHYRE_FULL_PY_AUDIT=1` enables the full Python dependency resolver, and hosted credential-gated checks remain separate. The latest end-to-end run passed all 16 checks in 147.7 seconds.

Hosted recheck passed continuity and the live alias serves the latest verified source release; `infra/verify-live-bundle.ps1` confirms release-marker parity and content-hash parity. Read-only Clients QA at 390×844 rendered the exact server rollups with no page overflow or console errors.

Local dependency-audit follow-up: `python -m pip_audit --version` is available at version 2.10.1, and the isolated pinned-requirements scan (`--no-deps --disable-pip`) completed with **No known vulnerabilities found** for `backend/requirements-dev.txt`. The dependency-resolution path was not used for this local result; GitHub CI remains configured to run the full `pip-audit` command.

The Resume Database performance refinement passed its focused regression at **20/20**: the PDF engine is not invoked on route load and is invoked only after the user opens a PDF preview. Production build, lint and entry-bundle checks also passed.

Local production-preview shell preflight passed for `/`, `/roles`, `/brand/truhyre-mark.svg` and `/site.webmanifest`; all returned HTTP 200 and the static assets returned their expected content types.

Dependency hygiene: `npm audit --audit-level=high` found 0 vulnerabilities and `pip-audit -r backend/requirements-dev.txt` reported no known vulnerabilities.

Current hosted continuity preflight passed: internal shell 200, careers shell 200, retired compatibility endpoints 410, protected Oracle candidate search 401, Oracle health/readiness 200, 27 public career roles, and CORS 200 for both approved origins. Authenticated live browser smoke then passed on Chrome, Firefox and WebKit: 11 internal routes, 3 mobile routes, 2 role checks, Careers loaded, and zero console/page errors.

After the nested Admin dashboard lazy-load deployment, authenticated Chrome smoke was rerun live with the same 11-route/3-mobile/2-role result and zero console/page errors.

The maintained Playwright verifier audits duplicate DOM IDs, unnamed form fields, unnamed dialogs, incomplete data tables (caption/header structure), document language and heading hierarchy on every authenticated route in addition to its existing landmark, control-name, image-alt, keyboard-entry, destructive-dialog and responsive-overflow checks. Its source passes `node --check` and ESLint. The latest authenticated production run is recorded above for commit `3625652`: Chrome, Firefox and WebKit each passed the route, responsive, role-guard and Careers checks with zero console/page errors.
