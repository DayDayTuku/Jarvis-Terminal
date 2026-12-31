begin;
create table public.jarvis_handles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,24}$')
);
alter table public.jarvis_handles enable row level security;
grant select, insert, update(username) on public.jarvis_handles to authenticated;
create policy own_handle on public.jarvis_handles to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- Restrict the earlier prototype profile editor if installed.
do $$ begin
  if to_regclass('public.profiles') is not null and exists (
    select 1 from pg_policies where schemaname='public' and tablename='profiles'
      and policyname='profiles own update'
  ) then
    revoke update on public.profiles from authenticated, anon, public;
    grant update(username,display_name) on public.profiles to authenticated;
  end if;
end $$;
commit;
