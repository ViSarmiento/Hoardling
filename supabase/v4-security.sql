-- Hoardling 1.3.1: security hardening.
-- Run this once in the Supabase SQL editor after v3.sql. Safe to run again.
--
-- What it closes:
--   * Invite and tab codes can no longer be guessed by brute force: 10 wrong codes in 15 minutes locks that account out of joining for a while.
--   * Members can no longer pick the time a coin, comment or payment was logged (no backdating to fake streaks or challenges).
--   * Members can no longer flood a jar or tab: at most 30 coins, 20 comments and 30 payments a minute per person.
--   * A payment logged by a member stays "waiting" until the tab owner confirms it, so nobody can fake paying their share.
--   * Tab owners can only change a tab's name, currency, who paid up front and whether it is settled; payments and people must belong to the same tab.
--   * Goals and currencies are limited to sane values (no "NaN" goal, no made-up currency that breaks the screen).

-- ---------- 1. brute-force lock on invite and tab codes ----------
create table if not exists public.code_tries (
  user_id uuid not null,
  at timestamptz not null default now()
);
create index if not exists code_tries_user_at on public.code_tries (user_id, at);
alter table public.code_tries enable row level security;   -- no policies: only the functions below touch it
revoke all on public.code_tries from anon, authenticated;

create or replace function public.code_gate() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if (select count(*) from code_tries where user_id = auth.uid() and at > now() - interval '15 minutes') >= 10 then
    raise exception 'Too many wrong codes. Wait 15 minutes, then try again.';
  end if;
end $$;

create or replace function public.code_miss() returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into code_tries (user_id) values (auth.uid());
  delete from code_tries where at < now() - interval '1 day';
end $$;
revoke all on function public.code_gate(), public.code_miss() from public, anon, authenticated;

-- A wrong code now returns null instead of an error, so the wrong try is remembered (an error would undo it).
create or replace function public.join_hoard(p_code text, p_display_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare h uuid;
begin
  perform code_gate();
  select id into h from hoards where invite_code = upper(trim(p_code));
  if h is null then perform code_miss(); return null; end if;
  if not exists (select 1 from members where hoard_id = h and user_id = auth.uid())
     and (select count(*) from members where hoard_id = h) >= 30 then
    raise exception 'That hoard is full (30 members)';
  end if;
  insert into members (hoard_id, user_id, display_name, role) values (h, auth.uid(), trim(p_display_name), 'member')
  on conflict (hoard_id, user_id) do update set display_name = excluded.display_name;
  return h;
end $$;

create or replace function public.tab_preview(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare r tabs;
begin
  perform code_gate();
  select * into r from tabs where invite_code = upper(trim(p_code));
  if r.id is null then perform code_miss(); return null; end if;
  return jsonb_build_object('id', r.id, 'name', r.name, 'member', is_tab_member(r.id),
    'open_names', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name) order by created_at)
                            from tab_people where tab_id = r.id and user_id is null), '[]'::jsonb));
end $$;

create or replace function public.join_tab(p_code text, p_person uuid, p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  perform code_gate();
  select id into t from tabs where invite_code = upper(trim(p_code));
  if t is null then perform code_miss(); return null; end if;
  if exists (select 1 from tab_people where tab_id = t and user_id = auth.uid()) then return t; end if;
  if p_person is not null then
    update tab_people set user_id = auth.uid() where id = p_person and tab_id = t and user_id is null;
    if found then return t; end if;
    raise exception 'Someone already took that name. Pick another or add yours.';
  end if;
  if (select count(*) from tab_people where tab_id = t) >= 60 then raise exception 'That tab is full (60 people)'; end if;
  insert into tab_people (tab_id, name, user_id) values (t, coalesce(nullif(trim(p_name), ''), 'Friend'), auth.uid());
  return t;
end $$;
grant execute on function public.join_hoard(text, text), public.tab_preview(text), public.join_tab(text, uuid, text) to authenticated;
revoke execute on function public.join_hoard(text, text), public.tab_preview(text), public.join_tab(text, uuid, text) from anon;

-- ---------- 2. only the columns the app needs are writable ----------
-- (ids, owners, timestamps and invite codes are set by the database, never by the phone)
revoke insert, update on public.entries, public.comments, public.reactions,
  public.tabs, public.tab_people, public.tab_items, public.tab_payments from authenticated;
grant insert (hoard_id, amount, note, tag) on public.entries to authenticated;
grant insert (hoard_id, entry_id, body) on public.comments to authenticated;
grant insert (hoard_id, entry_id, emoji) on public.reactions to authenticated;
grant update (name, currency, fronted_by, closed) on public.tabs to authenticated;
grant insert (tab_id, name), update (name) on public.tab_people to authenticated;
grant insert (tab_id, label, amount), update (label, amount) on public.tab_items to authenticated;

-- ---------- 3. payments wait for the owner ----------
alter table public.tab_payments add column if not exists confirmed boolean not null default true;
grant insert (tab_id, person_id, amount, note), update (amount, note, confirmed) on public.tab_payments to authenticated;

create or replace function public.tab_payment_rules() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from tab_people where id = new.person_id and tab_id = new.tab_id) then
    raise exception 'That person is not on this tab';
  end if;
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
    new.created_at := now();
    new.confirmed := is_tab_owner(new.tab_id);   -- a member's own payment waits for the owner
  end if;
  return new;
end $$;
drop trigger if exists tab_payment_rules on public.tab_payments;
create trigger tab_payment_rules before insert or update on public.tab_payments
  for each row execute function public.tab_payment_rules();

create or replace function public.tab_front_rules() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.fronted_by is not null and not exists (select 1 from tab_people where id = new.fronted_by and tab_id = new.id) then
    raise exception 'That person is not on this tab';
  end if;
  return new;
end $$;
drop trigger if exists tab_front_rules on public.tabs;
create trigger tab_front_rules before update on public.tabs
  for each row execute function public.tab_front_rules();

-- ---------- 4. no flooding ----------
create or replace function public.slow_down() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int; cap int;
begin
  if tg_table_name = 'entries' then
    cap := 30; select count(*) into n from entries where user_id = auth.uid() and created_at > now() - interval '1 minute';
  elsif tg_table_name = 'comments' then
    cap := 20; select count(*) into n from comments where user_id = auth.uid() and created_at > now() - interval '1 minute';
  else
    cap := 30; select count(*) into n from tab_payments where created_by = auth.uid() and created_at > now() - interval '1 minute';
  end if;
  if n >= cap then raise exception 'Slow down a little! Try again in a minute.'; end if;
  return new;
end $$;
drop trigger if exists slow_down on public.entries;
create trigger slow_down before insert on public.entries for each row execute function public.slow_down();
drop trigger if exists slow_down on public.comments;
create trigger slow_down before insert on public.comments for each row execute function public.slow_down();
drop trigger if exists slow_down on public.tab_payments;
create trigger slow_down before insert on public.tab_payments for each row execute function public.slow_down();
create index if not exists entries_user_at on public.entries (user_id, created_at);
create index if not exists comments_user_at on public.comments (user_id, created_at);
create index if not exists tab_payments_by_at on public.tab_payments (created_by, created_at);

revoke all on function public.tab_payment_rules(), public.tab_front_rules(), public.slow_down() from public, anon, authenticated;

-- ---------- 5. sane values ----------
alter table public.hoards drop constraint if exists hoards_goal_max;
alter table public.hoards add constraint hoards_goal_max check (goal < 1000000000000);
alter table public.tabs drop constraint if exists tabs_currency_check;
alter table public.tabs add constraint tabs_currency_check check (currency in ('PHP', 'USD', 'EUR', 'GBP', 'JPY', 'GP'));
alter table public.debts drop constraint if exists debts_currency_check;
alter table public.debts add constraint debts_currency_check check (currency in ('PHP', 'USD', 'EUR', 'GBP', 'JPY', 'GP'));
