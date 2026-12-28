# truhyre Requirement-to-Evidence Audit

This matrix records what is verified in the current repository and what still requires an approved external environment. Local green tests do not count as production cutover evidence.

| Requirement | Current evidence | Status |
| --- | --- | --- |
| Admin, HR Lead and HR Executive roles | Oracle authorization helpers, route guards and backend role-isolation tests | Verified locally |
| Admin username/password user management | Oracle staff API, duplicate-username constraint handling, full name/username/role/password editing, session revocation, ownership/attendance-safe deletion, historical attribution constraints and admin CRUD tests | Verified locally |
| Candidate database and resume extraction | Oracle migrations, worker, extractor, private storage, transactional artifact cleanup, resilient bulk intake, reviewed-field preservation, duplicate-upload conflict cleanup, serialized retry transitions and 197 backend tests | Verified locally |
| Indexed candidate search | PostgreSQL FTS/trigram migrations, weighted profile-field ranking, bounded query/skill filters, search service and benchmark safety tests | Implemented; staging benchmark pending |
| Explainable job matching | Matching service/API, components, missing skills, streamed candidate ranking and frontend contract | Verified locally |
| Career portal intake | Public role/upload/application endpoints, rate limits, signed application token tests, completed-extraction token timing coverage and concurrent duplicate-conflict rollback coverage | Verified locally; hosted E2E pending |
| Client submissions and duplicate prevention | Relationship validation, unique role history, restrictive role/client history foreign keys, opt-in pagination and submission tests | Verified locally |
| Client lifecycle and linked history integrity | Client deletion checks roles, submissions, placements, tasks and communications; migration 019 adds fail-fast orphan preflight and restrictive client foreign keys | Verified locally |
| Staff lifecycle and attendance history integrity | Migration 020 protects attendance ownership with `ON DELETE RESTRICT`, nulls nullable historical attribution on account deletion, and API regression coverage blocks deletion when attendance exists | Verified locally |
| Role lifecycle and recruitment history integrity | Migration 021 fails fast on orphaned role history and replaces cascading role deletion with restrictive foreign keys for submissions and placements | Verified locally |
| Tasks, communications and command centre | Scoped APIs, pre-insert candidate/client/role validation, opt-in paginated application queue, bounded task/team reads with complete workload aggregates, full candidate/role/client task-context authorization, paginated Communication History UI, role dashboards, direct application lookup and regression coverage, including Executive denial of team views | Verified locally |
| Attendance and mandatory leave remarks | Oracle migration 026, executive self-submit API with schema-level leave validation, HR Lead/Admin approval matrix, 2027 holiday calendar, frontend/API regression coverage and live Oracle review contract | Verified locally, hosted API and authenticated desktop/mobile browser QA |
| Reports, placements, revenue and invoice tracking | Oracle models/API, report filter/export coverage, placement create/update UI coverage, 50-row placement pagination and frontend pages | Verified locally; data-volume testing pending |
| Private resume preview | Authenticated endpoint, path containment, byte ranges and PDF.js integration | Verified locally |
| Security headers and dependency audit | `vercel.json`, Caddyfile, active-staff/session-version validation, protected-GET auth matrix, npm audit and pip-audit with no findings | Verified locally and hosted headers/continuity |
| Data privacy and retention | Admin-only read-only retention audit API and panel, PostgreSQL-aggregated stale counts, configurable `CANDIDATE_RETENTION_DAYS`, no automatic deletion | Partially verified; policy/legal hold approval still required |
| Cutover write safety | Explicit maintenance confirmation, PostgreSQL URL validation, distinct source/target validation, source/target username collision checks, canonical backup/restore paths, role/client and core ownership orphan preflight and focused policy tests | Verified locally; controlled migration still pending |
| Responsive/accessibility behavior | Desktop/mobile startup smoke, live attendance QA at desktop and 390×844, zero browser errors/warnings, critical control labels, public-careers skip link and authenticated-shell skip link | Partial; broader authenticated keyboard/cross-browser matrix remains pending |
| Oracle as single production source of truth | Oracle architecture, migrations, hosted-domain routing and production fail-closed guards on legacy Vercel handlers | Incomplete; controlled migration pending |
| Production deployment | `truhyre.theclosinggap.net` and `careers.theclosinggap.net` return HTTP 200; Oracle DNS resolves to the VM, `/health` and `/ready` are healthy, CORS passes for both approved origins, and the guarded Oracle rollout is live. The current Vercel alias is Ready, but `infra/verify-live-bundle.ps1` currently reports a hash mismatch because the latest source promotion was rejected by the free-plan daily deployment limit. | Partially verified; latest frontend promotion and commercial eligibility remain outstanding |
| Backup restoration and performance targets | Guarded scripts, tested archive-member safety and load harness exist | Incomplete; approved staging execution pending |

## Release gate

The goal remains active until all incomplete or blocked rows have authoritative external evidence, especially Oracle data migration, staff identity migration, staging E2E, backup restoration, performance measurements, Vercel commercial eligibility and repository publication.
