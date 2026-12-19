-- Keep usernames unique regardless of casing for admin-managed accounts.
create unique index if not exists profiles_username_lower_idx on public.profiles (lower(username));
