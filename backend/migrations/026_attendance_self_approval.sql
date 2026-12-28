-- Executive self-marking and HR Lead approval workflow.
-- Existing HR-entered records remain approved for backwards compatibility.

alter table staff_attendance
  add column if not exists approval_status varchar(16) not null default 'approved',
  add column if not exists approved_by uuid references staff_users(id) on delete set null,
  add column if not exists approved_at timestamptz,
  add column if not exists approval_remark text;

alter table staff_attendance
  drop constraint if exists staff_attendance_approval_status_check;

alter table staff_attendance
  add constraint staff_attendance_approval_status_check
  check (approval_status in ('pending', 'approved', 'rejected'));

create index if not exists staff_attendance_approval_status_date_idx
  on staff_attendance (approval_status, attendance_date);
