alter table candidates add column if not exists owner_id uuid;
create index if not exists candidates_owner_id_idx on candidates(owner_id);
