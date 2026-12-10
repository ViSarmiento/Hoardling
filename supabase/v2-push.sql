-- ======================================================================
-- Version 2, part 2: lets the "notify" edge function read its keys, and
-- runs reminders every hour. Needs the pg_cron and pg_net extensions.
-- The keys themselves live in Supabase Vault (never in this repo):
--   select vault.create_secret('<public key>',  'hoardling_vapid_public');
--   select vault.create_secret('<private key>', 'hoardling_vapid_private');
--   select vault.create_secret('<random text>', 'hoardling_cron');
-- ======================================================================
create or replace function public.push_keys() returns jsonb
language sql security definer set search_path = public, vault as $$
  select coalesce(jsonb_object_agg(name, decrypted_secret), '{}'::jsonb) from vault.decrypted_secrets
  where name in ('hoardling_vapid_public', 'hoardling_vapid_private', 'hoardling_cron');
$$;
revoke execute on function public.push_keys() from public, anon, authenticated;
grant execute on function public.push_keys() to service_role;

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- every hour, on the hour: the function sends whatever reminders are due (7 pm in each person's time zone)
select cron.unschedule('hoardling-reminders') where exists (select 1 from cron.job where jobname = 'hoardling-reminders');
select cron.schedule('hoardling-reminders', '0 * * * *', $job$
  select net.http_post(
    url := 'https://pleegtsbqsqaqxrlvwoa.supabase.co/functions/v1/notify',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'hoardling_cron')),
    body := '{"cron": true}'::jsonb)
$job$);
