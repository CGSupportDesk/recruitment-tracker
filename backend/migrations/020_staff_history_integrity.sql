-- Preserve attendance ownership and historical staff attribution during account lifecycle changes.
do $$
begin
  if exists (
    select 1 from staff_attendance a
    left join staff_users u on u.id = a.user_id
    where u.id is null
  ) or exists (
    select 1 from audit_events e
    left join staff_users u on u.id = e.actor_id
    where e.actor_id is not null and u.id is null
  ) or exists (
    select 1 from candidate_events e
    left join staff_users u on u.id = e.created_by
    where e.created_by is not null and u.id is null
  ) or exists (
    select 1 from staff_attendance a
    left join staff_users u on u.id = a.marked_by
    where a.marked_by is not null and u.id is null
  ) or exists (
    select 1 from client_submissions s
    left join staff_users u on u.id = s.submitted_by
    where s.submitted_by is not null and u.id is null
  ) or exists (
    select 1 from placements p
    left join staff_users u on u.id = p.created_by
    where p.created_by is not null and u.id is null
  ) or exists (
    select 1 from recruiter_tasks t
    left join staff_users u on u.id = t.created_by
    where t.created_by is not null and u.id is null
  ) or exists (
    select 1 from communications c
    left join staff_users u on u.id = c.created_by
    where c.created_by is not null and u.id is null
  ) then
    raise exception 'Cannot add staff history foreign keys: orphaned staff references exist';
  end if;

  if not exists (select 1 from pg_constraint where conrelid = 'staff_attendance'::regclass and conname = 'staff_attendance_user_id_fkey') then
    alter table staff_attendance add constraint staff_attendance_user_id_fkey foreign key (user_id) references staff_users(id) on delete restrict;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'audit_events'::regclass and conname = 'audit_events_actor_id_fkey') then
    alter table audit_events add constraint audit_events_actor_id_fkey foreign key (actor_id) references staff_users(id) on delete set null;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'candidate_events'::regclass and conname = 'candidate_events_created_by_fkey') then
    alter table candidate_events add constraint candidate_events_created_by_fkey foreign key (created_by) references staff_users(id) on delete set null;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'staff_attendance'::regclass and conname = 'staff_attendance_marked_by_fkey') then
    alter table staff_attendance add constraint staff_attendance_marked_by_fkey foreign key (marked_by) references staff_users(id) on delete set null;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'client_submissions'::regclass and conname = 'client_submissions_submitted_by_fkey') then
    alter table client_submissions add constraint client_submissions_submitted_by_fkey foreign key (submitted_by) references staff_users(id) on delete set null;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'placements'::regclass and conname = 'placements_created_by_fkey') then
    alter table placements add constraint placements_created_by_fkey foreign key (created_by) references staff_users(id) on delete set null;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'recruiter_tasks'::regclass and conname = 'recruiter_tasks_created_by_fkey') then
    alter table recruiter_tasks add constraint recruiter_tasks_created_by_fkey foreign key (created_by) references staff_users(id) on delete set null;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'communications'::regclass and conname = 'communications_created_by_fkey') then
    alter table communications add constraint communications_created_by_fkey foreign key (created_by) references staff_users(id) on delete set null;
  end if;
end $$;
