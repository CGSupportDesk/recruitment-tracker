-- Offer, joining, placement, replacement and revenue lifecycle.
create table if not exists placements (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references candidates(id) on delete cascade,
  role_id uuid not null references roles(id) on delete cascade,
  client_id uuid,
  status varchar(32) not null default 'Offer extended' check (status in ('Offer extended', 'Offer accepted', 'Joined', 'Placed', 'Replacement required', 'Exited')),
  offer_date date,
  joining_date date,
  placement_date date,
  replacement_until date,
  salary numeric(14, 2) check (salary is null or salary >= 0),
  fee_amount numeric(14, 2) check (fee_amount is null or fee_amount >= 0),
  invoice_number varchar(128),
  invoice_status varchar(32) not null default 'Not invoiced' check (invoice_status in ('Not invoiced', 'Draft', 'Sent', 'Partially paid', 'Paid', 'Overdue')),
  invoice_date date,
  payment_due_date date,
  payment_received_date date,
  payment_amount numeric(14, 2) check (payment_amount is null or payment_amount >= 0),
  notes text,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (candidate_id, role_id)
);

create index if not exists ix_placements_status on placements(status);
create index if not exists ix_placements_client on placements(client_id);
create index if not exists ix_placements_payment_due on placements(payment_due_date);
