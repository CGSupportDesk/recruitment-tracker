-- Move app access from email identities to admin-managed usernames.
alter table public.profiles add column if not exists username text;

update public.profiles
set username = case
  when lower(coalesce(email, '')) in ('admin@theclosinggap.net', 'admin@closinggap.in') then 'admin'
  else lower(split_part(coalesce(email, ''), '@', 1))
end
where username is null;

update public.profiles set role = 'hr_executive' where role = 'staff';
alter table public.profiles alter column username set not null;
alter table public.profiles alter column email drop not null;
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('admin', 'hr_lead', 'hr_executive'));
create unique index if not exists profiles_username_lower_idx on public.profiles (lower(username));

-- Existing admin credentials remain unchanged; the admin identity is now username=admin.
