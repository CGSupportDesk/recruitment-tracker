-- Do not allow direct role deletion to erase client submissions or placement history.
do $$
begin
  if exists (
    select 1 from client_submissions s
    left join roles r on r.id = s.role_id
    where s.role_id is not null and r.id is null
  ) or exists (
    select 1 from placements p
    left join roles r on r.id = p.role_id
    where p.role_id is not null and r.id is null
  ) then
    raise exception 'Cannot add role history foreign keys: orphaned role_id values exist';
  end if;

  if not exists (select 1 from pg_constraint where conrelid = 'client_submissions'::regclass and conname = 'client_submissions_role_id_fkey') then
    alter table client_submissions add constraint client_submissions_role_id_fkey foreign key (role_id) references roles(id) on delete restrict;
  else
    if exists (
      select 1 from pg_constraint
      where conrelid = 'client_submissions'::regclass
        and conname = 'client_submissions_role_id_fkey'
        and confdeltype = 'c'
    ) then
      alter table client_submissions drop constraint client_submissions_role_id_fkey;
      alter table client_submissions add constraint client_submissions_role_id_fkey foreign key (role_id) references roles(id) on delete restrict;
    end if;
  end if;

  if not exists (select 1 from pg_constraint where conrelid = 'placements'::regclass and conname = 'placements_role_id_fkey') then
    alter table placements add constraint placements_role_id_fkey foreign key (role_id) references roles(id) on delete restrict;
  else
    if exists (
      select 1 from pg_constraint
      where conrelid = 'placements'::regclass
        and conname = 'placements_role_id_fkey'
        and confdeltype = 'c'
    ) then
      alter table placements drop constraint placements_role_id_fkey;
      alter table placements add constraint placements_role_id_fkey foreign key (role_id) references roles(id) on delete restrict;
    end if;
  end if;
end $$;
