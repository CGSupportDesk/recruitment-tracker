# truhyre Progress

## Current baseline

Last verified in this session:

- React/Vite frontend builds successfully.
- ESLint passes.
- Python backend modules compile.
- Existing internal Vercel API routes cover Neon-backed clients, roles, candidates, attendance, auth and user administration.
- Oracle backend contains queued PDF/DOCX extraction, full-text/trigram search, matching, submissions, tasks and communications.
- Career hostname routing and Oracle public career endpoints have been added.
- Admin password update, deletion safeguards and username uniqueness have been added.
- Role-specific navigation and dashboards have been added for Admin, HR Lead and HR Executive.
- HR Executive client/role writes and unassigned candidate deletion are now blocked server-side.
- The legacy Vercel career POST/upload path now returns `410 Gone` so confidential resumes are not stored in public Blob storage.
- Oracle HR Executive scope now limits candidate search/profile/resume preview to owned or assigned candidates and limits related submissions/tasks/communications.
- Oracle resume uploads now record an owner for HR Executive uploads; migration `003_candidate_owner_scope.sql` is idempotent for existing databases.

## Current risks

- The application has two partially overlapping data planes: Vercel/Neon and Oracle/PostgreSQL. A production cutover must establish one source of truth.
- The legacy Vercel career upload is retired; the Oracle career path still needs authenticated/signed resume preview verification.
- Automated QA now includes extractor and explainable-matching tests, plus lint/build/compile checks.
- Vercel commercial eligibility is unresolved; the available team was observed on the Hobby plan.

## Latest commits

- `fd26f2e` Admin user password and deletion controls.
- `bb385a0` Split career portal and Oracle API hosting preparation.
- `175fb40` Persistent chart labels and values.
