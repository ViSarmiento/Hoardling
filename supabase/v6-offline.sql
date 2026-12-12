-- Hoardling 1.5: entries made offline.
-- Run once in the Supabase SQL editor after updating the app. Safe to re-run.
-- The app works without it (offline entries are then dated when they reach the server), but with it
-- an entry made offline keeps the time it was made, and a change sent twice on a bad connection is saved once.

-- ---------- 1. the phone may choose the id of a new entry or comment ----------
-- A queued change gets its id on the phone, so comments and reactions made offline can point at an entry
-- that hasn't reached the server yet, and sending the same change twice fails the second time instead of
-- saving it twice. Ids are random UUIDs; a clash with someone else's row is simply refused.
grant insert (id) on public.entries to authenticated;
grant insert (id) on public.comments to authenticated;

-- ---------- 2. an entry made offline keeps the time it was made ----------
-- Up to 3 days back, never in the future (a minute of leeway for phone clocks). Anything outside that
-- window gets the server's time, as before. synced_at records when the server actually got it.
alter table public.entries add column if not exists synced_at timestamptz not null default now();
grant insert (created_at) on public.entries to authenticated;

create or replace function public.entry_time() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.synced_at := now();
  if new.created_at is null or new.created_at > now() + interval '1 minute' or new.created_at < now() - interval '3 days' then
    new.created_at := now();
  end if;
  return new;
end $$;
drop trigger if exists entry_time on public.entries;
create trigger entry_time before insert on public.entries for each row execute function public.entry_time();
create index if not exists entries_user_synced on public.entries (user_id, synced_at);

-- ---------- 3. the flood limit counts when entries reach the server ----------
-- (so an entry dated earlier still counts towards the 30-a-minute limit)
create or replace function public.slow_down() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int; cap int;
begin
  if tg_table_name = 'entries' then
    cap := 30; select count(*) into n from entries where user_id = auth.uid() and synced_at > now() - interval '1 minute';
  elsif tg_table_name = 'comments' then
    cap := 20; select count(*) into n from comments where user_id = auth.uid() and created_at > now() - interval '1 minute';
  else
    cap := 30; select count(*) into n from tab_payments where created_by = auth.uid() and created_at > now() - interval '1 minute';
  end if;
  if n >= cap then raise exception 'Slow down a little! Try again in a minute.'; end if;
  return new;
end $$;
