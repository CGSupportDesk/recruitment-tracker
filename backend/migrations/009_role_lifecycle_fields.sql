-- Complete Oracle role fields used by the internal recruitment workflow.
alter table roles add column if not exists received_date date not null default current_date;
alter table roles add column if not exists budget varchar(128);
alter table roles add column if not exists openings integer not null default 1;
alter table roles add column if not exists priority varchar(16) not null default 'Medium';
alter table roles add column if not exists internal_notes text;
alter table roles add column if not exists completion_date date;

alter table roles drop constraint if exists roles_openings_positive;
alter table roles add constraint roles_openings_positive check (openings > 0);
alter table roles drop constraint if exists roles_priority_valid;
alter table roles add constraint roles_priority_valid check (priority in ('Low', 'Medium', 'High', 'Urgent'));

create index if not exists ix_roles_received_date on roles(received_date desc);
create index if not exists ix_roles_status on roles(status);
