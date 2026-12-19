# Changelog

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
