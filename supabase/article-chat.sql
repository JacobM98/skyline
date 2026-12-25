-- The essay chat (25 Dec 2026). Run once in Supabase → SQL Editor, before turning on the "talk" function.
-- Only counts are kept, for the daily limits: never what anyone wrote.
-- who is 'all' for everyone together, or a scrambled form of a reader's internet address that can't be turned back into it.
create table if not exists public.chat_counts (
  day date    not null default current_date,
  who text    not null,
  n   integer not null default 0,
  primary key (day, who)
);
-- No policies, so nobody can read or change it from a browser. Only the function can.
alter table public.chat_counts enable row level security;
revoke all on public.chat_counts from anon, authenticated;
grant select, insert, update, delete on public.chat_counts to service_role;

-- Counts one more message for today. Answers 'ok', or 'reader' or 'all' for whichever limit has been reached.
-- Earlier days are deleted as it goes.
create or replace function public.take_chat(reader text, most_reader integer, most_all integer) returns text
language plpgsql set search_path = '' as $$
begin
  delete from public.chat_counts where day < current_date;
  insert into public.chat_counts as c (day, who, n) values (current_date, reader, 1)
    on conflict (day, who) do update set n = c.n + 1 where c.n < most_reader;
  if not found then return 'reader'; end if;
  insert into public.chat_counts as c (day, who, n) values (current_date, 'all', 1)
    on conflict (day, who) do update set n = c.n + 1 where c.n < most_all;
  if not found then return 'all'; end if;
  return 'ok';
end;
$$;
revoke all on function public.take_chat(text, integer, integer) from public, anon, authenticated;
grant execute on function public.take_chat(text, integer, integer) to service_role;
