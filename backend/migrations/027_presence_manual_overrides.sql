alter table staff_presence
  add column if not exists manual_status varchar(16);

alter table staff_presence
  drop constraint if exists staff_presence_manual_status_check;

alter table staff_presence
  add constraint staff_presence_manual_status_check
  check (manual_status is null or manual_status in ('away', 'ooo'));
