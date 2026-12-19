alter table candidates add column if not exists availability_status varchar(32) default 'Unknown';

create table if not exists roles (
  id uuid primary key default gen_random_uuid(),
  client_id uuid,
  title varchar(255) not null,
  required_skills text,
  min_experience_years integer check (min_experience_years between 0 and 80),
  location varchar(255),
  qualifications text,
  description text,
  status varchar(32) not null default 'Open',
  created_at timestamptz not null default now()
);

create table if not exists client_submissions (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references candidates(id) on delete cascade,
  role_id uuid not null references roles(id) on delete cascade,
  client_id uuid,
  submitted_by uuid,
  submitted_at timestamptz not null default now(),
  candidate_summary text,
  resume_id uuid references resumes(id) on delete set null,
  client_response text,
  response_status varchar(64) not null default 'Awaiting response',
  response_at timestamptz,
  unique (candidate_id, role_id)
);

create index if not exists client_submissions_client_idx on client_submissions(client_id);
create index if not exists client_submissions_submitted_by_idx on client_submissions(submitted_by);

create table if not exists recruiter_tasks (
  id uuid primary key default gen_random_uuid(),
  title varchar(255) not null,
  task_type varchar(64) not null,
  assignee_id uuid,
  candidate_id uuid references candidates(id) on delete set null,
  client_id uuid,
  role_id uuid references roles(id) on delete set null,
  due_at timestamptz,
  status varchar(32) not null default 'Open',
  notes text,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists recruiter_tasks_assignee_due_idx on recruiter_tasks(assignee_id, due_at);
create index if not exists recruiter_tasks_status_idx on recruiter_tasks(status);

create table if not exists communications (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid references candidates(id) on delete set null,
  client_id uuid,
  channel varchar(32) not null check (channel in ('call', 'whatsapp', 'email', 'meeting', 'note')),
  direction varchar(16) not null default 'outbound' check (direction in ('inbound', 'outbound', 'internal')),
  summary text not null,
  contact_at timestamptz not null default now(),
  external_reference varchar(255),
  created_by uuid,
  created_at timestamptz not null default now()
);

create index if not exists communications_candidate_contact_idx on communications(candidate_id, contact_at desc);
create index if not exists communications_client_contact_idx on communications(client_id, contact_at desc);
