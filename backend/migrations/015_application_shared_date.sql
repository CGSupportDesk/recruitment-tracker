alter table applications add column if not exists shared_date date;

update applications
set shared_date = created_at::date
where shared_date is null;

alter table applications alter column shared_date set default current_date;
alter table applications alter column shared_date set not null;

create index if not exists ix_applications_shared_date on applications(shared_date);
