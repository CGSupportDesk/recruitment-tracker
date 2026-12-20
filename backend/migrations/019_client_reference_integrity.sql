-- Protect client-linked recruitment history from dangling client references.
do $$
begin
  if exists (
    select 1 from client_submissions s
    left join clients c on c.id = s.client_id
    where s.client_id is not null and c.id is null
  ) or exists (
    select 1 from placements p
    left join clients c on c.id = p.client_id
    where p.client_id is not null and c.id is null
  ) or exists (
    select 1 from recruiter_tasks t
    left join clients c on c.id = t.client_id
    where t.client_id is not null and c.id is null
  ) or exists (
    select 1 from communications m
    left join clients c on c.id = m.client_id
    where m.client_id is not null and c.id is null
  ) then
    raise exception 'Cannot add client reference foreign keys: orphaned client_id values exist';
  end if;

  if not exists (select 1 from pg_constraint where conrelid = 'client_submissions'::regclass and conname = 'client_submissions_client_id_fkey') then
    alter table client_submissions add constraint client_submissions_client_id_fkey foreign key (client_id) references clients(id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'placements'::regclass and conname = 'placements_client_id_fkey') then
    alter table placements add constraint placements_client_id_fkey foreign key (client_id) references clients(id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'recruiter_tasks'::regclass and conname = 'recruiter_tasks_client_id_fkey') then
    alter table recruiter_tasks add constraint recruiter_tasks_client_id_fkey foreign key (client_id) references clients(id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'communications'::regclass and conname = 'communications_client_id_fkey') then
    alter table communications add constraint communications_client_id_fkey foreign key (client_id) references clients(id) on delete restrict;
  end if;
end $$;

create index if not exists ix_client_submissions_client_id on client_submissions(client_id);
create index if not exists ix_recruiter_tasks_client_id on recruiter_tasks(client_id);
create index if not exists ix_communications_client_id on communications(client_id);
