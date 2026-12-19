create table if not exists audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action varchar(80) not null,
  entity_type varchar(80) not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_events_actor_idx on audit_events(actor_id);
create index if not exists audit_events_entity_idx on audit_events(entity_type, entity_id);
create index if not exists audit_events_created_at_idx on audit_events(created_at desc);
