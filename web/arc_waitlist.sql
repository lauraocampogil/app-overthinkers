-- ArcMode landing: waitlist. Run once in the Supabase SQL editor.
-- The landing page can only add rows (anon insert); nobody can read the list from the web.
create table if not exists public.arc_waitlist (
  id bigint generated always as identity primary key,
  email text not null unique check (char_length(email) between 5 and 200 and email like '%@%'),
  lang text check (char_length(lang) <= 8),
  source text check (char_length(source) <= 60),
  created_at timestamptz not null default now()
);

alter table public.arc_waitlist enable row level security;
create policy "arc_waitlist: anyone can join" on public.arc_waitlist
  for insert to anon, authenticated with check (true);

-- Read in the dashboard: how many people joined, and from which creator link (?ref=name).
create or replace view public.arc_waitlist_summary as
-- The row with source = null and is_total = true is the total.
select source,
  grouping(source) = 1 as is_total,
  count(*) as people,
  count(*) filter (where created_at > now() - interval '7 days') as last_7_days
from public.arc_waitlist
group by rollup (source);
revoke all on public.arc_waitlist_summary from anon, authenticated;
