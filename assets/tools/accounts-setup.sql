-- Strivium accounts (20 Dec 2026). Run once in Supabase → SQL Editor.
-- One row per saved item, using the same names the site already uses in the browser
-- (e.g. recall:<slug> = your answers, recall-score:<slug> = your score).
create table if not exists public.progress (
  user_id    uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  key        text        not null check (char_length(key) <= 120),
  value      jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.progress enable row level security;
-- The project doesn't expose new tables to the API automatically, so say who may use this one (the policies below still
-- limit each reader to their own rows; anon is only there so the daily keep-awake ping gets an empty answer, not an error).
grant select, insert, update, delete on public.progress to authenticated;
grant select on public.progress to anon;

-- Each reader can only ever see and change their own rows.
create policy "own rows: read"   on public.progress for select to authenticated using ((select auth.uid()) = user_id);
create policy "own rows: add"    on public.progress for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own rows: change" on public.progress for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows: remove" on public.progress for delete to authenticated using ((select auth.uid()) = user_id);

-- Keep updated_at as the server's time of the last change (devices pull "everything changed since I last looked").
create or replace function public.touch_progress() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists progress_touch on public.progress;
create trigger progress_touch before insert or update on public.progress
  for each row execute function public.touch_progress();
create index if not exists progress_user_updated on public.progress (user_id, updated_at);

-- "Delete my account" in Settings: removes the sign-in and (via the cascade) every saved row.
create or replace function public.delete_me() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;
