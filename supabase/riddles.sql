-- Answers to riddles (1 Jan 2027). Run in Supabase → SQL Editor before deploying the "riddle" function. Safe to run again.
-- Every answer the AI judges is kept here, so each is only ever paid for once. No reader is recorded: only the riddle, the answer and the verdict.
create table if not exists public.riddle_answers (
  key     text        primary key,
  riddle  text        not null,
  guess   text        not null,
  correct boolean     not null,
  made_at timestamptz not null default now()
);
-- How many answers have been judged by the AI each day, for the daily limit.
create table if not exists public.riddle_checks (
  day date primary key default current_date,
  n   integer not null default 0
);
-- No policies, so nobody can read or change either from a browser. Only the function can.
alter table public.riddle_answers enable row level security;
alter table public.riddle_checks  enable row level security;
revoke all on public.riddle_answers, public.riddle_checks from anon, authenticated;
grant select, insert, update, delete on public.riddle_answers, public.riddle_checks to service_role;

-- Counts one more for today and says whether that's still within the limit. One statement, so two at once can't both take the last.
create or replace function public.take_riddle_check(most integer) returns boolean
language sql set search_path = '' as $$
  with t as (
    insert into public.riddle_checks as l (day, n) values (current_date, 1)
    on conflict (day) do update set n = l.n + 1 where l.n < most
    returning 1)
  select exists (select 1 from t);
$$;
revoke all on function public.take_riddle_check(integer) from public, anon, authenticated;
grant execute on function public.take_riddle_check(integer) to service_role;
