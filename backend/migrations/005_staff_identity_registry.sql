create table if not exists staff_users (
  id uuid primary key default gen_random_uuid(),
  username varchar(120) not null,
  full_name varchar(255) not null,
  password_hash varchar(255) not null,
  role varchar(32) not null check (role in ('admin', 'hr_lead', 'hr_executive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists staff_users_username_lower_idx on staff_users(lower(username));
