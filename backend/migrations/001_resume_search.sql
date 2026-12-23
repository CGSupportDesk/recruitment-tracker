create extension if not exists pg_trgm;

create table if not exists candidates (
  id uuid primary key default gen_random_uuid(),
  full_name varchar(255),
  email varchar(320),
  email_normalized varchar(320),
  phone varchar(64),
  phone_normalized varchar(64),
  location varchar(255),
  skills text,
  experience_years integer check (experience_years between 0 and 80),
  job_titles text,
  previous_companies text,
  education text,
  certifications text,
  keywords text,
  extracted_text text,
  extraction_status varchar(32) not null default 'queued',
  extraction_review_required boolean not null default false,
  extraction_warnings text,
  owner_id uuid,
  resume_fingerprint char(64) not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists resumes (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references candidates(id) on delete cascade,
  original_filename varchar(255) not null,
  storage_key varchar(512) not null unique,
  mime_type varchar(128) not null,
  size_bytes integer not null,
  fingerprint char(64) not null unique,
  created_at timestamptz not null default now()
);

create table if not exists applications (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references candidates(id) on delete cascade,
  role_id uuid,
  source varchar(32) not null default 'career_portal',
  status varchar(64) not null default 'New',
  assigned_to uuid,
  interview_comments text,
  interview_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists candidate_events (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references candidates(id) on delete cascade,
  event_type varchar(64) not null,
  payload jsonb not null,
  created_by uuid,
  created_at timestamptz not null default now()
);

alter table candidates add column if not exists search_document tsvector generated always as (
  to_tsvector(
    'simple'::regconfig,
    coalesce(full_name, '') || ' ' ||
    coalesce(email, '') || ' ' ||
    coalesce(phone, '') || ' ' ||
    coalesce(location, '') || ' ' ||
    coalesce(skills, '') || ' ' ||
    coalesce(experience_years::text, '') || ' ' ||
    coalesce(job_titles, '') || ' ' ||
    coalesce(previous_companies, '') || ' ' ||
    coalesce(education, '') || ' ' ||
    coalesce(certifications, '') || ' ' ||
    coalesce(keywords, '') || ' ' ||
    coalesce(extracted_text, '')
  )
) stored;

create index if not exists candidates_search_document_gin on candidates using gin(search_document);
create index if not exists candidates_name_trgm on candidates using gin(full_name gin_trgm_ops);
create index if not exists candidates_email_normalized_idx on candidates(email_normalized);
create index if not exists candidates_phone_normalized_idx on candidates(phone_normalized);
create index if not exists candidates_owner_id_idx on candidates(owner_id);
create index if not exists applications_candidate_idx on applications(candidate_id);
create index if not exists applications_assigned_to_idx on applications(assigned_to);
