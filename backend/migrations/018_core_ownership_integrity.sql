-- Protect candidate and recruitment ownership references from dangling IDs.
do $$
begin
  if exists (select 1 from candidates c left join staff_users u on u.id = c.owner_id where c.owner_id is not null and u.id is null)
     or exists (select 1 from applications a left join roles r on r.id = a.role_id where a.role_id is not null and r.id is null)
     or exists (select 1 from applications a left join staff_users u on u.id = a.assigned_to where a.assigned_to is not null and u.id is null)
     or exists (select 1 from recruiter_tasks t left join staff_users u on u.id = t.assignee_id where t.assignee_id is not null and u.id is null)
  then
    raise exception 'Cannot add ownership foreign keys: orphaned core ownership values exist';
  end if;

  if not exists (select 1 from pg_constraint where conrelid = 'candidates'::regclass and conname = 'candidates_owner_id_fkey') then
    alter table candidates add constraint candidates_owner_id_fkey foreign key (owner_id) references staff_users(id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'applications'::regclass and conname = 'applications_role_id_fkey') then
    alter table applications add constraint applications_role_id_fkey foreign key (role_id) references roles(id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'applications'::regclass and conname = 'applications_assigned_to_fkey') then
    alter table applications add constraint applications_assigned_to_fkey foreign key (assigned_to) references staff_users(id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'recruiter_tasks'::regclass and conname = 'recruiter_tasks_assignee_id_fkey') then
    alter table recruiter_tasks add constraint recruiter_tasks_assignee_id_fkey foreign key (assignee_id) references staff_users(id) on delete restrict;
  end if;
end $$;
