-- Hoardling: database schema for Supabase.
-- Run this once in your project: Supabase dashboard > SQL Editor > New query > paste > Run.
-- Safe to re-run: it drops and recreates the functions and policies, and keeps your data.

-- ============ tables ============
create table if not exists public.hoards (
  id          uuid primary key default gen_random_uuid(),
  name        text not null default 'Our hoard' check (char_length(name) between 1 and 40),
  species     text not null check (species in ('dragon', 'wolf', 'phoenix')),
  pet_name    text not null check (char_length(pet_name) between 1 and 24),
  goal        numeric(14,2) not null check (goal > 0),
  currency    text not null default 'PHP' check (currency in ('PHP','USD','EUR','GBP','JPY','GP')),
  invite_code text not null unique,
  created_by  uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now()
);

create table if not exists public.members (
  hoard_id     uuid not null references public.hoards(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 24),
  role         text not null default 'member' check (role in ('owner', 'member')),
  joined_at    timestamptz not null default now(),
  primary key (hoard_id, user_id)
);

create table if not exists public.entries (
  id         uuid primary key default gen_random_uuid(),
  hoard_id   uuid not null references public.hoards(id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  amount     numeric(14,2) not null check (amount <> 0 and abs(amount) < 1000000000),
  note       text not null default '' check (char_length(note) <= 80),
  created_at timestamptz not null default now()
);
create index if not exists entries_hoard_idx on public.entries (hoard_id, created_at desc);
create index if not exists members_user_idx on public.members (user_id);

-- ============ helpers ============
create or replace function public.is_member(h uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where hoard_id = h and user_id = auth.uid());
$$;

create or replace function public.is_owner(h uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from hoards where id = h and created_by = auth.uid());
$$;

create or replace function public.new_invite_code() returns text
language plpgsql volatile set search_path = public as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  code text;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from hoards where invite_code = code);
  end loop;
  return code;
end $$;

-- ============ actions (called from the app) ============
create or replace function public.create_hoard(
  p_name text, p_species text, p_pet_name text, p_goal numeric, p_currency text, p_display_name text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare h uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if (select count(*) from members where user_id = auth.uid()) >= 20 then
    raise exception 'You are already in 20 hoards';
  end if;
  insert into hoards (name, species, pet_name, goal, currency, invite_code, created_by)
  values (coalesce(nullif(trim(p_name), ''), 'Our hoard'), p_species, trim(p_pet_name), p_goal, p_currency, new_invite_code(), auth.uid())
  returning id into h;
  insert into members (hoard_id, user_id, display_name, role) values (h, auth.uid(), trim(p_display_name), 'owner');
  return h;
end $$;

create or replace function public.join_hoard(p_code text, p_display_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare h uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select id into h from hoards where invite_code = upper(trim(p_code));
  if h is null then raise exception 'No hoard has that invite code'; end if;
  if not exists (select 1 from members where hoard_id = h and user_id = auth.uid())
     and (select count(*) from members where hoard_id = h) >= 30 then
    raise exception 'That hoard is full (30 members)';
  end if;
  insert into members (hoard_id, user_id, display_name, role)
  values (h, auth.uid(), trim(p_display_name), 'member')
  on conflict (hoard_id, user_id) do update set display_name = excluded.display_name;
  return h;
end $$;

create or replace function public.new_code_for(h uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not is_owner(h) then raise exception 'Only the hoard owner can change the invite code'; end if;
  c := new_invite_code();
  update hoards set invite_code = c where id = h;
  return c;
end $$;

-- no taking out more than is in the jar
create or replace function public.check_balance() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.amount < 0 then
    perform pg_advisory_xact_lock(hashtext(new.hoard_id::text));
    if (select coalesce(sum(amount), 0) from entries where hoard_id = new.hoard_id) + new.amount < 0 then
      raise exception 'Not enough coins in the jar';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists entries_balance on public.entries;
create trigger entries_balance before insert on public.entries for each row execute function public.check_balance();

-- ============ permissions ============
alter table public.hoards  enable row level security;
alter table public.members enable row level security;
alter table public.entries enable row level security;

revoke all on public.hoards, public.members, public.entries from anon, authenticated;
grant select, delete on public.hoards to authenticated;
grant update (name, species, pet_name, goal, currency) on public.hoards to authenticated;
grant select, delete on public.members to authenticated;
grant update (display_name) on public.members to authenticated;
grant select, insert, delete on public.entries to authenticated;

revoke execute on function public.create_hoard(text,text,text,numeric,text,text), public.join_hoard(text,text),
  public.new_code_for(uuid), public.is_member(uuid), public.is_owner(uuid), public.new_invite_code() from public, anon;
revoke execute on function public.check_balance() from public, anon, authenticated;  -- runs only as the trigger
grant execute on function public.create_hoard(text,text,text,numeric,text,text), public.join_hoard(text,text),
  public.new_code_for(uuid), public.is_member(uuid), public.is_owner(uuid) to authenticated;

drop policy if exists "members read hoard" on public.hoards;
drop policy if exists "members edit hoard" on public.hoards;
drop policy if exists "owner deletes hoard" on public.hoards;
create policy "members read hoard"  on public.hoards for select to authenticated using (is_member(id));
create policy "members edit hoard"  on public.hoards for update to authenticated using (is_member(id)) with check (is_member(id));
create policy "owner deletes hoard" on public.hoards for delete to authenticated using (created_by = auth.uid());

drop policy if exists "members see party" on public.members;
drop policy if exists "rename yourself" on public.members;
drop policy if exists "leave or remove" on public.members;
create policy "members see party" on public.members for select to authenticated using (is_member(hoard_id));
create policy "rename yourself"   on public.members for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "leave or remove"   on public.members for delete to authenticated
  using ((user_id = auth.uid() and role <> 'owner') or (is_owner(hoard_id) and user_id <> auth.uid()));

drop policy if exists "members read ledger" on public.entries;
drop policy if exists "members add coins" on public.entries;
drop policy if exists "remove own or as owner" on public.entries;
create policy "members read ledger"    on public.entries for select to authenticated using (is_member(hoard_id));
create policy "members add coins"      on public.entries for insert to authenticated with check (user_id = auth.uid() and is_member(hoard_id));
create policy "remove own or as owner" on public.entries for delete to authenticated using (user_id = auth.uid() or is_owner(hoard_id));

-- ============ live updates ============
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table public.entries; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.members; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.hoards;  exception when duplicate_object then null; end;
  end if;
end $$;
