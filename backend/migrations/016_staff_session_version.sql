alter table if exists staff_users
  add column if not exists session_version integer not null default 1;

alter table if exists staff_users
  drop constraint if exists staff_users_session_version_positive;

alter table if exists staff_users
  add constraint staff_users_session_version_positive check (session_version > 0);
