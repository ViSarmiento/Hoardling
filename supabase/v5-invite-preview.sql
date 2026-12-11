-- Hoardling 1.3.2: invite previews for the title screen.
-- Run this once in the Supabase SQL editor after v4-security.sql. Safe to run again.
--
-- When someone opens an invite link, the title screen shows who invited them, the jar's name and its pet
-- (or the tab's name) before they join. A preview needs a real code, shows nothing private, and counts
-- towards the same "10 wrong codes in 15 minutes" lock as joining, so it can't be used to guess codes.

create or replace function public.hoard_preview(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare h hoards; xp numeric;
begin
  perform code_gate();
  select * into h from hoards where invite_code = upper(trim(p_code));
  if h.id is null then perform code_miss(); return null; end if;
  select coalesce(sum(amount), 0) into xp from entries where hoard_id = h.id and amount > 0;
  return jsonb_build_object(
    'name', h.name, 'pet_name', h.pet_name, 'species', h.species, 'stage', stage_of(xp, h.goal),
    'owner', (select display_name from members where hoard_id = h.id and user_id = h.created_by),
    'member', is_member(h.id));
end $$;

-- same as in v4, plus the name of whoever opened the tab
create or replace function public.tab_preview(p_code text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare r tabs;
begin
  perform code_gate();
  select * into r from tabs where invite_code = upper(trim(p_code));
  if r.id is null then perform code_miss(); return null; end if;
  return jsonb_build_object('id', r.id, 'name', r.name, 'member', is_tab_member(r.id),
    'owner', (select name from tab_people where tab_id = r.id and user_id = r.created_by limit 1),
    'open_names', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name) order by created_at)
                            from tab_people where tab_id = r.id and user_id is null), '[]'::jsonb));
end $$;

revoke all on function public.hoard_preview(text), public.tab_preview(text) from public, anon;
grant execute on function public.hoard_preview(text), public.tab_preview(text) to authenticated;
