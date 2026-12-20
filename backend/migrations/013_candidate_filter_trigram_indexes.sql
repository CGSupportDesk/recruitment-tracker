-- Accelerate the dedicated substring filters used by the resume database.
create extension if not exists pg_trgm;
create index if not exists candidates_skills_trgm on candidates using gin(skills gin_trgm_ops);
create index if not exists candidates_job_titles_trgm on candidates using gin(job_titles gin_trgm_ops);
create index if not exists candidates_previous_companies_trgm on candidates using gin(previous_companies gin_trgm_ops);
