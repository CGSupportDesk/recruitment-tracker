-- Require the recruiter to confirm both client-preparation materials before
-- a new candidate submission is created. Existing history stays readable and
-- is intentionally marked false until HR can verify it.
alter table client_submissions
  add column if not exists jd_shared boolean not null default false,
  add column if not exists interview_tips_shared boolean not null default false;
