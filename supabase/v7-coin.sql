-- Hoardling 1.6: the Master of Coin, and tavern payments made offline.
-- Run once in the Supabase SQL editor after updating the app. Safe to re-run.
-- Without it the app still works, but the Master of Coin keeps your plan on this phone only,
-- and a tavern payment made offline gets a new id from the server when it's sent.

-- ---------- 1. the Master of Coin's book: one private page per person ----------
-- Your pay rhythm, needs, pouches and coin log, kept as one document. Only you can read or change it:
-- not your party, not the jar owner. The phone keeps a copy and sends changes when it's online.
create table if not exists public.coin_books (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  book jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  synced_at timestamptz not null default now(),
  constraint coin_book_object check (jsonb_typeof(book) = 'object'),
  constraint coin_book_size check (pg_column_size(book) < 262144)   -- a book is a few KB; 256 KB stops abuse
);

alter table public.coin_books enable row level security;
revoke all on public.coin_books from anon;
revoke all on public.coin_books from authenticated;
grant select, delete on public.coin_books to authenticated;
grant insert (user_id, book, updated_at), update (user_id, book, updated_at) on public.coin_books to authenticated;

drop policy if exists "own coin book" on public.coin_books;
create policy "own coin book" on public.coin_books for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- A change made offline on one phone must not overwrite a newer change made on another phone.
-- updated_at is when the change was made (on the phone); an older one is ignored. Never in the future.
create or replace function public.coin_book_time() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.synced_at := now();
  if new.updated_at is null or new.updated_at > now() + interval '1 minute' then new.updated_at := now(); end if;
  if tg_op = 'UPDATE' then
    new.user_id := old.user_id;   -- a book can't be moved to someone else
    if new.updated_at < old.updated_at then return old; end if;
  end if;
  return new;
end $$;
revoke all on function public.coin_book_time() from public, anon, authenticated;
drop trigger if exists coin_book_time on public.coin_books;
create trigger coin_book_time before insert or update on public.coin_books for each row execute function public.coin_book_time();

-- ---------- 2. a tavern payment made offline keeps the id the phone gave it ----------
-- Same as entries and comments in the 1.5 update: sending it twice on a bad connection saves it once.
grant insert (id) on public.tab_payments to authenticated;
