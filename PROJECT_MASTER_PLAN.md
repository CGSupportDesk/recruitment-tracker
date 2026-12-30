# truhyre Project Master Plan

## Product objective

Build truhyre as a secure recruitment-agency operating system for Beyond Closing Gap Pvt Ltd. The product must make the next action obvious for each role: Admin controls the organisation, HR Leads coordinate the team and pipeline, and HR Executives complete assigned recruitment work.

## Highest-priority delivery objective

The immediate objective is a fully functional website, end to end: the public careers portal, authenticated internal application and Oracle API must be reachable, integrated, persistent and verified through QA. Stabilize and prove the existing workflows before expanding feature scope.

## Approved hosting boundary

- `theclosinggap.net`: existing Hostinger corporate site; leave unchanged.
- `careers.theclosinggap.net`: public careers portal on Hostinger, using the Oracle API for roles and applications.
- `truhyre.theclosinggap.net`: authenticated internal application on Vercel.
- `api.theclosinggap.net`: FastAPI, PostgreSQL, Redis/Celery and private resume storage on Oracle Always Free.

Production DNS, billing, credentials, destructive data operations and high-impact cutovers require explicit authorization.

## Role architecture

### Admin

Organisation-wide visibility and control: users, passwords, access levels, clients, roles, candidates, attendance, reports, settings and audit history.

### HR Lead

Team and pipeline coordination: assignments, attendance, workload, candidate review, matching, interviews, submissions, tasks and team reports. No user or system administration.

### HR Executive

Execution workspace: assigned candidates, personal tasks, calls, interviews, resume uploads, communication history and personal performance. No team administration or cross-user data access.

## Delivery phases

1. Foundation audit, RBAC, security baseline and project continuity files.
2. Role-specific navigation and dashboards.
3. Candidate master database, resume processing, private previews and search.
4. Roles, explainable matching, assignments and recruitment pipeline.
5. Client submissions, communications, tasks, interview and follow-up workflows.
6. Attendance, productivity, reports, revenue/invoice/payment tracking.
7. Import/export, audit logs, backups, privacy controls and operational monitoring.
8. End-to-end QA, performance testing, deployment readiness and controlled release.

## Definition of ready for production

No known critical security or data-integrity defect; role isolation tested; migrations reproducible; private files verified; backup/restore tested; smoke and regression suites passing; Oracle/Vercel/Hostinger boundaries documented; performance targets measured; deployment approvals recorded. This is a release gate, not a current status claim: off-host backup storage, performance target validation, controlled data cutover, commercial Vercel eligibility and production approvals remain pending until the evidence is recorded in `PROGRESS.md` and `DEPLOYMENT.md`.

## Current delivery state

The authenticated internal application, public careers portal and Oracle API are live and integrated. Production verification has confirmed Admin login, role-aware dashboard data, labeled charts, integrated Recruiter Work Hub, Clients, Smart Resume Database pagination across 5,581 records, Oracle readiness and private resume storage. The latest verified Vercel production deployment `dpl_AR9Hh3SJ73LNHs5VBUBwbWDxXqk5` includes the non-overlapping floating Team Chat bubble/popup, wider desktop margins, container-aware responsive tables across operational modules and reusable resume-profile intake for roles. The remaining release-gate work is controlled legacy-path retirement, safe migration/onboarding of the remaining staff identities, off-host backup storage, measured performance validation, accessibility/cross-browser QA and commercial Vercel eligibility; these are tracked explicitly rather than being treated as complete by intent.
