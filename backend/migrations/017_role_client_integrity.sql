-- Protect role/client history from dangling client references.
do $$
begin
  if exists (
    select 1
    from roles r
    left join clients c on c.id = r.client_id
    where r.client_id is not null and c.id is null
  ) then
    raise exception 'Cannot add role client foreign key: orphaned role client_id values exist';
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'roles'::regclass
      and conname = 'roles_client_id_fkey'
  ) then
    alter table roles
      add constraint roles_client_id_fkey
      foreign key (client_id) references clients(id) on delete restrict;
  end if;
end $$;

create index if not exists ix_roles_client_id on roles(client_id);
