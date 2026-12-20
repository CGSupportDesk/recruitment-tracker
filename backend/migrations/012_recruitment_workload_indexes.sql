-- Index the queue and dashboard predicates used by the recruitment workflow.
create index if not exists ix_applications_assigned_status on applications(assigned_to, status);
create index if not exists ix_applications_assigned_interview on applications(assigned_to, interview_date);
create index if not exists ix_applications_created on applications(created_at desc);
create index if not exists ix_roles_status_received on roles(status, received_date desc);
create index if not exists ix_client_submissions_submitted_at on client_submissions(submitted_at desc);
