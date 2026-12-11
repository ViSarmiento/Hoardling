
-- ======================================================================
-- Version 2: savings goals, challenges, contribution split, pet care,
-- withdrawal reasons, comments, reactions and push notifications.
-- Safe to re-run.
-- ======================================================================

-- ---------- new hoard settings ----------
alter table public.hoards
  add column if not exists goal_name        text not null default '' check (char_length(goal_name) <= 40),
  add column if not exists challenge        text check (challenge in ('52week', 'daily')),
  add column if not exists challenge_amount numeric(14,2) check (challenge_amount > 0 and challenge_amount < 1000000),
  add column if not exists challenge_start  date,
  add column if not exists split_asked      boolean not null default false,
  add column if not exists split_on         boolean not null default false,
  add column if not exists split_amount     numeric(14,2) check (split_amount > 0 and split_amount < 1000000000),
  add column if not exists split_period     text not null default 'month' check (split_period in ('week', 'month')),
  add column if not exists fed_at           timestamptz,
  add column if not exists fed_by           uuid,
  add column if not exists played_at        timestamptz,
  add column if not exists played_by        uuid;

grant update (goal_name, challenge, challenge_amount, challenge_start, split_asked, split_on, split_amount, split_period)
  on public.hoards to authenticated;

-- ---------- why coins came out ----------
alter table public.entries
  add column if not exists tag text not null default '' check (tag in ('', 'emergency', 'goal', 'bills', 'treat', 'oops', 'other'));

-- ---------- feeding and playing (shared by the whole party) ----------
create or replace function public.care_for(h uuid, kind text) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare t timestamptz := now(); last timestamptz;
begin
  if not is_member(h) then raise exception 'You are not in this hoard'; end if;
  perform pg_advisory_xact_lock(hashtext('care' || h::text));
  if kind = 'feed' then
    select fed_at into last from hoards where id = h;
    if last > t - interval '4 hours' then raise exception 'Already full! Try again in a little while.'; end if;
    update hoards set fed_at = t, fed_by = auth.uid() where id = h;
  elsif kind = 'play' then
    select played_at into last from hoards where id = h;
    if last > t - interval '2 hours' then raise exception 'Too tired to play again just yet.'; end if;
    update hoards set played_at = t, played_by = auth.uid() where id = h;
  else
    raise exception 'Unknown action';
  end if;
  return t;
end $$;

-- ---------- comments and reactions on ledger entries ----------
create table if not exists public.comments (
  id         uuid primary key default gen_random_uuid(),
  entry_id   uuid not null references public.entries(id) on delete cascade,
  hoard_id   uuid not null references public.hoards(id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body       text not null check (char_length(trim(body)) between 1 and 120),
  created_at timestamptz not null default now()
);
create index if not exists comments_hoard_idx on public.comments (hoard_id, created_at);

create table if not exists public.reactions (
  entry_id   uuid not null references public.entries(id) on delete cascade,
  hoard_id   uuid not null references public.hoards(id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  emoji      text not null check (emoji in ('🎉', '💰', '🔥', '👏', '❤️', '😂')),
  created_at timestamptz not null default now(),
  primary key (entry_id, user_id, emoji)
);
create index if not exists reactions_hoard_idx on public.reactions (hoard_id);

create or replace function public.entry_in(e uuid, h uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from entries where id = e and hoard_id = h);
$$;

alter table public.comments  enable row level security;
alter table public.reactions enable row level security;
revoke all on public.comments, public.reactions from anon, authenticated;
grant select, insert, delete on public.comments, public.reactions to authenticated;

drop policy if exists "members read comments" on public.comments;
drop policy if exists "members comment" on public.comments;
drop policy if exists "remove own comment or as owner" on public.comments;
create policy "members read comments" on public.comments for select to authenticated using (is_member(hoard_id));
create policy "members comment" on public.comments for insert to authenticated
  with check (user_id = auth.uid() and is_member(hoard_id) and entry_in(entry_id, hoard_id));
create policy "remove own comment or as owner" on public.comments for delete to authenticated
  using (user_id = auth.uid() or is_owner(hoard_id));

drop policy if exists "members read reactions" on public.reactions;
drop policy if exists "members react" on public.reactions;
drop policy if exists "remove own reaction" on public.reactions;
create policy "members read reactions" on public.reactions for select to authenticated using (is_member(hoard_id));
create policy "members react" on public.reactions for insert to authenticated
  with check (user_id = auth.uid() and is_member(hoard_id) and entry_in(entry_id, hoard_id));
create policy "remove own reaction" on public.reactions for delete to authenticated using (user_id = auth.uid());

-- ---------- push notification subscriptions (one per device) ----------
create table if not exists public.push_subs (
  endpoint   text primary key check (endpoint like 'https://%' and char_length(endpoint) < 1000),
  user_id    uuid not null references auth.users(id) on delete cascade,
  p256dh     text not null check (char_length(p256dh) < 200),
  auth       text not null check (char_length(auth) < 100),
  tz         text not null default 'UTC',
  prefs      jsonb not null default '{"money":true,"growth":true,"party":true,"comments":true,"reminders":true}',
  created_at timestamptz not null default now()
);
create index if not exists push_subs_user_idx on public.push_subs (user_id);
alter table public.push_subs enable row level security;
revoke all on public.push_subs from anon, authenticated;
grant select on public.push_subs to authenticated;
drop policy if exists "see own devices" on public.push_subs;
create policy "see own devices" on public.push_subs for select to authenticated using (user_id = auth.uid());

create or replace function public.save_push_sub(p_endpoint text, p_p256dh text, p_auth text, p_tz text, p_prefs jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare clean jsonb := '{}'; k text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  foreach k in array array['money', 'growth', 'party', 'comments', 'reminders'] loop
    clean := clean || jsonb_build_object(k, coalesce((p_prefs ->> k)::boolean, true));
  end loop;
  delete from push_subs where endpoint = p_endpoint;
  insert into push_subs (endpoint, user_id, p256dh, auth, tz, prefs)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth,
          case when exists (select 1 from pg_timezone_names where name = p_tz) then p_tz else 'UTC' end, clean);
end $$;

create or replace function public.drop_push_sub(p_endpoint text) returns void
language sql security definer set search_path = public as $$
  delete from push_subs where endpoint = p_endpoint and user_id = auth.uid();
$$;

-- bookkeeping so each event and each reminder is only sent once
create table if not exists public.push_sent (key text primary key, at timestamptz not null default now());
create table if not exists public.reminder_log (
  user_id uuid not null, hoard_id uuid not null, kind text not null, sent_on date not null,
  primary key (user_id, hoard_id, kind, sent_on)
);
alter table public.push_sent enable row level security;
alter table public.reminder_log enable row level security;
revoke all on public.push_sent, public.reminder_log from anon, authenticated;

-- ---------- message helpers ----------
create or replace function public.money_txt(v numeric, c text) returns text
language sql immutable set search_path = public as $$
  select case c when 'GP' then to_char(round(v), 'FM999,999,999,990') || ' gp'
    else (case c when 'PHP' then '₱' when 'USD' then '$' when 'EUR' then '€' when 'GBP' then '£' when 'JPY' then '¥' else '' end)
      || case when v = trunc(v) then to_char(v, 'FM999,999,999,990') else to_char(v, 'FM999,999,999,990.00') end end;
$$;

create or replace function public.stage_of(xp numeric, goal numeric) returns int
language sql immutable set search_path = public as $$
  select case when xp >= goal then 5 when xp >= goal * .75 then 4 when xp >= goal * .45 then 3
              when xp >= goal * .2 then 2 when xp >= goal * .05 then 1 else 0 end;
$$;

create or replace function public.stage_name(sp text, st int) returns text
language sql immutable set search_path = public as $$
  select (case sp
    when 'dragon'  then array['Pearl egg', 'Wyrmling', 'Drakelet', 'Young dragon', 'Great dragon', 'Elder wyrm']
    when 'wolf'    then array['Moonstone egg', 'Pup', 'Cub', 'Young wolf', 'Dire wolf', 'Frost alpha']
    else                array['Cinder egg', 'Chick', 'Fledgling', 'Firebird', 'Phoenix', 'Sunborn phoenix'] end)[st + 1];
$$;

-- days in a row (in a time zone) with at least one deposit, and whether today already has one
create or replace function public.hoard_streak(h uuid, tz text, who uuid default null)
returns table(streak int, today_done boolean)
language plpgsql stable security definer set search_path = public as $$
declare today date := (now() at time zone tz)::date; d date; n int := 0; days date[];
begin
  select array_agg(distinct (created_at at time zone tz)::date order by (created_at at time zone tz)::date desc) into days
  from entries where hoard_id = h and amount > 0 and (who is null or user_id = who)
    and created_at > now() - interval '400 days';
  today_done := coalesce(today = any(days), false);
  d := case when today_done then today else today - 1 end;
  while days is not null and d = any(days) loop n := n + 1; d := d - 1; end loop;
  streak := n; return next;
end $$;

-- builds the notification for an event in the app, and who should get it
create or replace function public.push_compose(p_actor uuid, p_hoard uuid, p_type text, p_ref uuid, p_extra text default '')
returns table(endpoint text, p256dh text, auth text, title text, body text, tag text, url text)
language plpgsql security definer set search_path = public as $$
declare
  h hoards; who text; e entries; c comments; pref text; t text; b text; tg text;
  targets uuid[]; xp1 numeric; bal1 numeric; st0 int; st1 int; dedupe text; inserted int;
  reason text;
begin
  select * into h from hoards where id = p_hoard;
  if h.id is null then return; end if;
  select display_name into who from members m where m.hoard_id = p_hoard and m.user_id = p_actor;
  if who is null then return; end if;
  dedupe := p_type || ':' || coalesce(p_ref::text, p_hoard::text) || ':' || coalesce(p_extra, '') || ':' || p_actor::text;
  if p_type in ('split', 'challenge') then dedupe := dedupe || ':' || to_char(now(), 'YYYYMMDDHH24MI'); end if;
  insert into push_sent (key) values (dedupe) on conflict do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then return; end if;
  tg := 'hoard-' || p_hoard;

  if p_type = 'test' then
    targets := array[p_actor]; pref := null; t := 'Notifications are on';
    b := 'You''ll hear when your party adds coins and when ' || h.pet_name || ' grows.';
  elsif p_type = 'entry' then
    select * into e from entries x where x.id = p_ref and x.hoard_id = p_hoard and x.user_id = p_actor
      and x.created_at > now() - interval '15 minutes';
    if e.id is null then return; end if;
    select coalesce(sum(greatest(amount, 0)), 0), coalesce(sum(amount), 0) into xp1, bal1
      from entries x where x.hoard_id = p_hoard and (x.created_at, x.id) <= (e.created_at, e.id);
    st1 := stage_of(xp1, h.goal); st0 := stage_of(xp1 - greatest(e.amount, 0), h.goal);
    select array_agg(m.user_id) into targets from members m where m.hoard_id = p_hoard and m.user_id <> p_actor;
    if e.amount > 0 then
      pref := 'money'; t := h.pet_name || '''s hoard';
      b := who || ' added ' || money_txt(e.amount, h.currency) || case when e.note <> '' then ' · ' || e.note else '' end;
      if bal1 >= h.goal and bal1 - e.amount < h.goal then
        pref := 'growth'; t := '🏆 Goal reached' || case when h.goal_name <> '' then ': ' || h.goal_name else '!' end;
      elsif st1 > st0 then
        pref := 'growth';
        t := case when st0 = 0 then '🥚 ' || h.pet_name || ' hatched!' else '✨ ' || h.pet_name || ' grew into a ' || stage_name(h.species, st1) || '!' end;
      end if;
    else
      reason := case e.tag when 'emergency' then 'an emergency' when 'goal' then 'the goal' when 'bills' then 'bills'
                           when 'treat' then 'a treat' when 'oops' then 'an oops' else '' end;
      pref := 'money'; t := h.pet_name || '''s hoard';
      b := who || ' took out ' || money_txt(-e.amount, h.currency) || case when reason <> '' then ' for ' || reason else '' end
           || case when e.note <> '' then ' · ' || e.note else '' end;
    end if;
  elsif p_type = 'join' then
    if not exists (select 1 from members m where m.hoard_id = p_hoard and m.user_id = p_actor and m.joined_at > now() - interval '15 minutes') then return; end if;
    select array_agg(m.user_id) into targets from members m where m.hoard_id = p_hoard and m.user_id <> p_actor;
    pref := 'party'; t := 'A new party member!'; b := who || ' joined ' || h.pet_name || '''s hoard.';
  elsif p_type = 'comment' then
    select * into c from comments x where x.id = p_ref and x.hoard_id = p_hoard and x.user_id = p_actor and x.created_at > now() - interval '15 minutes';
    if c.id is null then return; end if;
    select * into e from entries x where x.id = c.entry_id;
    select array_agg(distinct u) into targets from (
      select e.user_id as u union select x.user_id from comments x where x.entry_id = c.entry_id) s
      where u <> p_actor and exists (select 1 from members m where m.hoard_id = p_hoard and m.user_id = u);
    pref := 'comments'; t := '💬 ' || who || ' commented';
    b := '“' || c.body || '” on ' || money_txt(abs(e.amount), h.currency) || case when e.note <> '' then ' · ' || e.note else '' end;
  elsif p_type = 'reaction' then
    if not exists (select 1 from reactions r where r.entry_id = p_ref and r.user_id = p_actor and r.emoji = p_extra and r.hoard_id = p_hoard) then return; end if;
    select * into e from entries x where x.id = p_ref;
    if e.user_id = p_actor then return; end if;
    targets := array[e.user_id]; pref := 'comments';
    t := who || ' reacted ' || p_extra;
    b := 'to your ' || money_txt(abs(e.amount), h.currency) || case when e.note <> '' then ' · ' || e.note else '' end;
  elsif p_type = 'split' then
    if not h.split_on then return; end if;
    select array_agg(m.user_id) into targets from members m where m.hoard_id = p_hoard and m.user_id <> p_actor;
    pref := 'party'; t := 'Splitting the saving';
    b := who || ' set everyone''s share to ' || money_txt(h.split_amount, h.currency) || ' a ' || h.split_period || '.';
  elsif p_type = 'challenge' then
    if h.challenge is null then return; end if;
    select array_agg(m.user_id) into targets from members m where m.hoard_id = p_hoard and m.user_id <> p_actor;
    pref := 'party'; t := 'A new challenge!';
    b := who || ' started the ' || case h.challenge when '52week' then '52-week challenge' else money_txt(h.challenge_amount, h.currency) || '-a-day challenge' end || '.';
  else
    return;
  end if;

  return query
    select s.endpoint, s.p256dh, s.auth, t, b, tg, '/?hoard=' || p_hoard::text
    from push_subs s where s.user_id = any(targets) and (pref is null or coalesce((s.prefs ->> pref)::boolean, true));
end $$;

-- reminders, run every hour by pg_cron; each person hears at about 7 pm their time
create or replace function public.push_reminders()
returns table(endpoint text, p256dh text, auth text, title text, body text, tag text, url text)
language plpgsql security definer set search_path = public as $$
declare
  r record; s record; lt timestamp; today date; idle int; per_start date; per_end date; mine numeric;
  t text; b text; k text;
begin
  for r in
    select distinct ps.user_id, ps.tz, m.hoard_id from push_subs ps
    join members m on m.user_id = ps.user_id
    where coalesce((ps.prefs ->> 'reminders')::boolean, true)
  loop
    lt := now() at time zone r.tz; today := lt::date;
    if extract(hour from lt) <> 19 then continue; end if;
    select * into s from hoards where id = r.hoard_id;
    k := null;
    -- 1. behind on your share near the end of the period
    if s.split_on and s.split_amount > 0 then
      per_start := case s.split_period when 'week' then date_trunc('week', lt)::date else date_trunc('month', lt)::date end;
      per_end := case s.split_period when 'week' then per_start + 6 else (per_start + interval '1 month' - interval '1 day')::date end;
      select coalesce(sum(amount), 0) into mine from entries e where e.hoard_id = s.id and e.user_id = r.user_id and e.amount > 0
        and (e.created_at at time zone r.tz)::date between per_start and per_end;
      if mine < s.split_amount and per_end - today <= 2 then
        k := 'split'; t := 'Your share for ' || s.pet_name;
        b := 'You''ve added ' || money_txt(mine, s.currency) || ' of your ' || money_txt(s.split_amount, s.currency)
             || ' this ' || s.split_period || '. ' || (per_end - today + 1) || ' day(s) left.';
      end if;
    end if;
    -- 2. a streak that ends tonight
    if k is null then
      select st.streak into idle from hoard_streak(s.id, r.tz) st where not st.today_done and st.streak >= 2;
      if found and idle is not null then
        k := 'streak'; t := '🔥 Keep the ' || idle || '-day streak alive';
        b := 'Nobody has added to ' || s.pet_name || '''s hoard today yet. One coin keeps it going.';
      end if;
    end if;
    -- 3. a quiet jar
    if k is null then
      select floor(extract(epoch from now() - max(created_at)) / 86400) into idle from entries e where e.hoard_id = s.id and e.amount > 0;
      if idle >= 3 and idle % 3 = 0 then
        k := 'idle'; t := s.pet_name || ' misses you';
        b := 'Nobody has added coins in ' || idle || ' days. *stares at the jar*';
      end if;
    end if;
    -- 4. hungry pet
    if k is null and (s.fed_at is null or s.fed_at < now() - interval '2 days')
       and not exists (select 1 from reminder_log l where l.user_id = r.user_id and l.hoard_id = s.id and l.kind = 'hungry' and l.sent_on > today - 3) then
      k := 'hungry'; t := s.pet_name || ' is hungry';
      b := 'Open Hoardling and tap Feed. It''s free!';
    end if;
    if k is not null then
      insert into reminder_log values (r.user_id, s.id, k, today) on conflict do nothing;
      if found then
        return query select ps.endpoint, ps.p256dh, ps.auth, t, b, 'remind-' || s.id::text, '/?hoard=' || s.id::text
          from push_subs ps where ps.user_id = r.user_id and ps.tz = r.tz and coalesce((ps.prefs ->> 'reminders')::boolean, true);
      end if;
    end if;
    -- 5. Sunday round-up
    if extract(isodow from lt) = 7 then
      select coalesce(sum(amount), 0), count(distinct user_id) into mine, idle from entries e
        where e.hoard_id = s.id and e.amount > 0 and e.created_at > now() - interval '7 days';
      insert into reminder_log values (r.user_id, s.id, 'weekly', today) on conflict do nothing;
      if found then
        return query select ps.endpoint, ps.p256dh, ps.auth, s.pet_name || '''s week',
          case when mine > 0 then money_txt(mine, s.currency) || ' added by ' || idle || case when idle = 1 then ' person' else ' people' end || ' this week.'
               else 'A quiet week. A few coins would make a big difference.' end,
          'week-' || s.id::text, '/?hoard=' || s.id::text
          from push_subs ps where ps.user_id = r.user_id and ps.tz = r.tz and coalesce((ps.prefs ->> 'reminders')::boolean, true);
      end if;
    end if;
  end loop;
  delete from push_sent where at < now() - interval '2 days';
  delete from reminder_log where sent_on < current_date - 30;
end $$;

-- removes subscriptions the push service says are gone (service only)
create or replace function public.push_forget(p_endpoint text) returns void
language sql security definer set search_path = public as $$ delete from push_subs where endpoint = p_endpoint; $$;

-- ---------- who may call what ----------
revoke execute on function public.care_for(uuid, text), public.entry_in(uuid, uuid), public.save_push_sub(text, text, text, text, jsonb),
  public.drop_push_sub(text), public.hoard_streak(uuid, text, uuid) from public, anon;
grant execute on function public.care_for(uuid, text), public.entry_in(uuid, uuid), public.save_push_sub(text, text, text, text, jsonb),
  public.drop_push_sub(text) to authenticated;
revoke execute on function public.hoard_streak(uuid, text, uuid) from authenticated;
revoke execute on function public.push_compose(uuid, uuid, text, uuid, text), public.push_reminders(), public.push_forget(text)
  from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.push_compose(uuid, uuid, text, uuid, text), public.push_reminders(), public.push_forget(text) to service_role;
  end if;
end $$;

-- ---------- live updates for the new tables ----------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.comments;  exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.reactions; exception when duplicate_object then null; end;
  end if;
end $$;
