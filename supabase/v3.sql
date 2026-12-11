-- Hoardling 1.3: the Debt book (personal IOUs) and Tavern tabs (shared group bills).
-- Run after schema.sql, v2.sql and v2-push.sql. Safe to run again.

------------------------------------------------------------------
-- Debt book: who owes you, and what they've paid back. Private to you.
------------------------------------------------------------------
create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 40),
  note text not null default '' check (char_length(note) <= 120),
  currency text not null default 'PHP' check (char_length(currency) between 2 and 4),
  created_at timestamptz not null default now()
);
create index if not exists debts_owner on public.debts (owner);

create table if not exists public.debt_entries (
  id uuid primary key default gen_random_uuid(),
  debt_id uuid not null references public.debts(id) on delete cascade,
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('lend', 'repay')),
  amount numeric(14,2) not null check (amount > 0 and amount < 1000000000000),
  note text not null default '' check (char_length(note) <= 80),
  created_at timestamptz not null default now()
);
create index if not exists debt_entries_debt on public.debt_entries (debt_id, created_at);
create index if not exists debt_entries_owner on public.debt_entries (owner);

alter table public.debts enable row level security;
alter table public.debt_entries enable row level security;
revoke all on public.debts, public.debt_entries from anon;
grant select, insert, update, delete on public.debts, public.debt_entries to authenticated;

drop policy if exists "own debts" on public.debts;
create policy "own debts" on public.debts for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
drop policy if exists "own debt entries" on public.debt_entries;
create policy "own debt entries" on public.debt_entries for all to authenticated
  using (owner = (select auth.uid()))
  with check (owner = (select auth.uid()) and exists (select 1 from public.debts d where d.id = debt_id and d.owner = (select auth.uid())));

------------------------------------------------------------------
-- Tavern tabs: one person buys for the group, everyone owes an equal share.
-- The person who made the tab manages everything; the others can read it and log their own payments.
------------------------------------------------------------------
create table if not exists public.tabs (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 40),
  currency text not null default 'PHP' check (char_length(currency) between 2 and 4),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  invite_code text not null unique,
  fronted_by uuid,  -- the tab_people row of whoever paid up front (abono)
  closed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.tab_people (
  id uuid primary key default gen_random_uuid(),
  tab_id uuid not null references public.tabs(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 30),
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (tab_id, user_id)
);
create index if not exists tab_people_user on public.tab_people (user_id);

do $$ begin
  alter table public.tabs add constraint tabs_fronted_by_fkey foreign key (fronted_by) references public.tab_people(id) on delete set null;
exception when duplicate_object then null; end $$;

create table if not exists public.tab_items (
  id uuid primary key default gen_random_uuid(),
  tab_id uuid not null references public.tabs(id) on delete cascade,
  label text not null check (char_length(trim(label)) between 1 and 60),
  amount numeric(14,2) not null check (amount > 0 and amount < 1000000000000),
  created_at timestamptz not null default now()
);
create index if not exists tab_items_tab on public.tab_items (tab_id);

create table if not exists public.tab_payments (
  id uuid primary key default gen_random_uuid(),
  tab_id uuid not null references public.tabs(id) on delete cascade,
  person_id uuid not null references public.tab_people(id) on delete cascade,
  amount numeric(14,2) not null check (amount > 0 and amount < 1000000000000),
  note text not null default '' check (char_length(note) <= 80),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists tab_payments_tab on public.tab_payments (tab_id, created_at);

create or replace function public.is_tab_owner(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from tabs where id = t and created_by = auth.uid())
$$;
create or replace function public.is_tab_member(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from tabs where id = t and created_by = auth.uid())
      or exists (select 1 from tab_people where tab_id = t and user_id = auth.uid())
$$;
create or replace function public.my_tab_person(t uuid, p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from tab_people where id = p and tab_id = t and user_id = auth.uid())
$$;
create or replace function public.tab_open(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from tabs where id = t and not closed)
$$;

create or replace function public.new_tab_code() returns text
language plpgsql volatile set search_path = public as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  code text;
begin
  loop
    code := 'T';
    for i in 1..5 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from tabs where invite_code = code);
  end loop;
  return code;
end $$;

create or replace function public.create_tab(p_name text, p_currency text, p_my_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  insert into tabs (name, currency, created_by, invite_code)
  values (coalesce(nullif(trim(p_name), ''), 'Tavern tab'), coalesce(nullif(p_currency, ''), 'PHP'), auth.uid(), new_tab_code())
  returning id into t;
  insert into tab_people (tab_id, name, user_id) values (t, coalesce(nullif(trim(p_my_name), ''), 'Me'), auth.uid());
  return t;
end $$;

-- what someone sees before joining: the tab's name and the names nobody has claimed yet
create or replace function public.tab_preview(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r tabs;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into r from tabs where invite_code = upper(trim(p_code));
  if r.id is null then raise exception 'No tavern tab has that code'; end if;
  return jsonb_build_object('id', r.id, 'name', r.name, 'member', is_tab_member(r.id),
    'open_names', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name) order by created_at)
                            from tab_people where tab_id = r.id and user_id is null), '[]'::jsonb));
end $$;

-- join by code: either claim a name the owner already added, or add yourself
create or replace function public.join_tab(p_code text, p_person uuid, p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select id into t from tabs where invite_code = upper(trim(p_code));
  if t is null then raise exception 'No tavern tab has that code'; end if;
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

create or replace function public.leave_tab(t uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if is_tab_owner(t) then raise exception 'The owner can delete the tab instead'; end if;
  update tab_people set user_id = null where tab_id = t and user_id = auth.uid();
end $$;

create or replace function public.new_tab_code_for(t uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not is_tab_owner(t) then raise exception 'Only the tab owner can change the code'; end if;
  c := new_tab_code();
  update tabs set invite_code = c where id = t;
  return c;
end $$;

alter table public.tabs enable row level security;
alter table public.tab_people enable row level security;
alter table public.tab_items enable row level security;
alter table public.tab_payments enable row level security;
revoke all on public.tabs, public.tab_people, public.tab_items, public.tab_payments from anon;
grant select, delete on public.tabs to authenticated;
grant update (name, currency, fronted_by, closed) on public.tabs to authenticated;
grant select, insert, update, delete on public.tab_people, public.tab_items to authenticated;
grant select, insert, update, delete on public.tab_payments to authenticated;

drop policy if exists "tab members read" on public.tabs;
create policy "tab members read" on public.tabs for select to authenticated using (is_tab_member(id));
drop policy if exists "tab owner edits" on public.tabs;
create policy "tab owner edits" on public.tabs for update to authenticated using (is_tab_owner(id)) with check (is_tab_owner(id));
drop policy if exists "tab owner deletes" on public.tabs;
create policy "tab owner deletes" on public.tabs for delete to authenticated using (is_tab_owner(id));

drop policy if exists "tab members read people" on public.tab_people;
create policy "tab members read people" on public.tab_people for select to authenticated using (is_tab_member(tab_id));
drop policy if exists "tab owner manages people" on public.tab_people;
create policy "tab owner manages people" on public.tab_people for all to authenticated using (is_tab_owner(tab_id)) with check (is_tab_owner(tab_id));

drop policy if exists "tab members read items" on public.tab_items;
create policy "tab members read items" on public.tab_items for select to authenticated using (is_tab_member(tab_id));
drop policy if exists "tab owner manages items" on public.tab_items;
create policy "tab owner manages items" on public.tab_items for all to authenticated using (is_tab_owner(tab_id)) with check (is_tab_owner(tab_id));

drop policy if exists "tab members read payments" on public.tab_payments;
create policy "tab members read payments" on public.tab_payments for select to authenticated using (is_tab_member(tab_id));
drop policy if exists "members log own payment" on public.tab_payments;
create policy "members log own payment" on public.tab_payments for insert to authenticated
  with check (created_by = (select auth.uid()) and (is_tab_owner(tab_id) or (my_tab_person(tab_id, person_id) and tab_open(tab_id))));
drop policy if exists "tab owner edits payments" on public.tab_payments;
create policy "tab owner edits payments" on public.tab_payments for update to authenticated using (is_tab_owner(tab_id)) with check (is_tab_owner(tab_id));
drop policy if exists "tab owner deletes payments" on public.tab_payments;
create policy "tab owner deletes payments" on public.tab_payments for delete to authenticated using (is_tab_owner(tab_id));

revoke execute on function public.is_tab_owner(uuid), public.is_tab_member(uuid), public.my_tab_person(uuid, uuid), public.tab_open(uuid),
  public.new_tab_code(), public.create_tab(text, text, text), public.tab_preview(text), public.join_tab(text, uuid, text),
  public.leave_tab(uuid), public.new_tab_code_for(uuid) from public, anon;
grant execute on function public.is_tab_owner(uuid), public.is_tab_member(uuid), public.my_tab_person(uuid, uuid), public.tab_open(uuid),
  public.create_tab(text, text, text), public.tab_preview(text), public.join_tab(text, uuid, text),
  public.leave_tab(uuid), public.new_tab_code_for(uuid) to authenticated;

-- live updates for everyone looking at the same tab
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.tab_payments; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.tab_items;    exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.tab_people;   exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.tabs;         exception when duplicate_object then null; end;
  end if;
end $$;
