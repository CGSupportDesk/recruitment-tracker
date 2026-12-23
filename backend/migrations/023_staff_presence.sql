create table if not exists staff_presence (
  user_id uuid primary key references staff_users(id) on delete cascade,
  status varchar(16) not null default 'available' check (status in ('available', 'away', 'ooo')),
  last_seen_at timestamptz,
  active_seconds_today integer not null default 0,
  active_date date not null default current_date,
  updated_at timestamptz not null default now()
);

create index if not exists staff_presence_last_seen_idx on staff_presence(last_seen_at);
