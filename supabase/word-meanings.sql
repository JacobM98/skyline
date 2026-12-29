-- Exact word meanings (25 Dec 2026). Run in Supabase → SQL Editor before deploying the "meaning" function. Safe to run again.
-- Every meaning the AI gives is kept here, so each word in each sentence is only ever paid for once.
-- No reader is recorded: only the word, where it is, and what it means there.
create table if not exists public.word_meanings (
  key     text        primary key,
  src     text        not null,
  word    text        not null,
  passage text        not null,
  meaning text        not null,
  made_at timestamptz not null default now()
);
-- Which of the dictionary's meanings fits too (29 Dec 2026): its place in the list the page sent, or null if none does.
alter table public.word_meanings add column if not exists pick smallint;
-- How many meanings have been asked of the AI each day, for the daily limit.
create table if not exists public.word_lookups (
  day date primary key default current_date,
  n   integer not null default 0
);
-- No policies, so nobody can read or change either from a browser. Only the function can.
alter table public.word_meanings enable row level security;
alter table public.word_lookups  enable row level security;
revoke all on public.word_meanings, public.word_lookups from anon, authenticated;
grant select, insert, update, delete on public.word_meanings, public.word_lookups to service_role;

-- Counts one more for today and says whether that's still within the limit. One statement, so two at once can't both take the last.
create or replace function public.take_lookup(most integer) returns boolean
language sql set search_path = '' as $$
  with t as (
    insert into public.word_lookups as l (day, n) values (current_date, 1)
    on conflict (day) do update set n = l.n + 1 where l.n < most
    returning 1)
  select exists (select 1 from t);
$$;
revoke all on function public.take_lookup(integer) from public, anon, authenticated;
grant execute on function public.take_lookup(integer) to service_role;
