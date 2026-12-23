create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references staff_users(id) on delete restrict,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_created_at_idx on chat_messages(created_at desc);
create index if not exists chat_messages_sender_id_idx on chat_messages(sender_id);

create table if not exists chat_reads (
  user_id uuid primary key references staff_users(id) on delete cascade,
  last_read_at timestamptz not null default now()
);
