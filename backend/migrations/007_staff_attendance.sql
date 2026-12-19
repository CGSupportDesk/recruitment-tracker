-- Oracle/PostgreSQL daily HR attendance ledger.
create table if not exists staff_attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  attendance_date date not null,
  status varchar(32) not null check (status in ('Present', 'Absent', 'Half day - first half', 'Half day - second half', 'Leave')),
  remark text,
  marked_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, attendance_date),
  check (status <> 'Leave' or length(trim(coalesce(remark, ''))) > 0)
);

create index if not exists ix_staff_attendance_date on staff_attendance(attendance_date desc);
create index if not exists ix_staff_attendance_user_date on staff_attendance(user_id, attendance_date desc);
