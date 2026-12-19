-- Oracle/PostgreSQL client master records used by recruitment roles and submissions.
create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  client_name varchar(255) not null,
  onboarding_date date not null,
  contact_person varchar(255),
  contact_email varchar(320),
  contact_phone varchar(64),
  client_status varchar(32) not null default 'Active' check (client_status in ('Active', 'Inactive', 'On Hold')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ix_clients_status on clients(client_status);
create index if not exists ix_clients_onboarding_date on clients(onboarding_date desc);
