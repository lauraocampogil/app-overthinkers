-- ArcMode v1 schema: people, squads, arc runs, daily logs and proof photos.
-- Everything is private to the person and their squad (row level security on every table).

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '' check (char_length(name) <= 40),
  plan text not null default 'free' check (plan in ('free', 'monthly', 'yearly', 'founder')),
  created_at timestamptz not null default now()
);

create table if not exists public.squads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  code text not null unique check (code ~ '^[A-Z0-9-]{4,16}$'),
  arc_id text not null,
  start_date date not null,
  owner uuid not null references public.profiles on delete cascade,
  streak int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.squad_members (
  squad_id uuid references public.squads on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (squad_id, user_id)
);
-- Max 6 people per squad.
create or replace function public.squad_size_guard() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.squad_members where squad_id = new.squad_id) >= 6 then
    raise exception 'squad is full';
  end if;
  return new;
end $$;
drop trigger if exists squad_size on public.squad_members;
create trigger squad_size before insert on public.squad_members for each row execute function public.squad_size_guard();

create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  arc_id text not null,
  mode text not null check (mode in ('solo', 'duo', 'squad')),
  squad_id uuid references public.squads on delete set null,
  start_date date not null,
  ended_at date,
  created_at timestamptz not null default now()
);

create table if not exists public.day_logs (
  run_id uuid references public.runs on delete cascade,
  day date not null,
  rules boolean[] not null,
  mission boolean not null default false,
  proof_path text,
  proof_at timestamptz,
  done boolean not null default false,
  frozen boolean not null default false,
  primary key (run_id, day)
);

-- Helper: is the caller in this squad?
create or replace function public.in_squad(s uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.squad_members where squad_id = s and user_id = auth.uid())
$$;

alter table public.profiles enable row level security;
alter table public.squads enable row level security;
alter table public.squad_members enable row level security;
alter table public.runs enable row level security;
alter table public.day_logs enable row level security;

create policy "profiles: own row" on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles: squadmates can read names" on public.profiles for select using (
  exists (select 1 from public.squad_members a join public.squad_members b on a.squad_id = b.squad_id where a.user_id = auth.uid() and b.user_id = profiles.id)
);

create policy "squads: members read" on public.squads for select using (public.in_squad(id) or owner = auth.uid());
create policy "squads: owner writes" on public.squads for all using (owner = auth.uid()) with check (owner = auth.uid());

create policy "members: squad reads" on public.squad_members for select using (public.in_squad(squad_id));
create policy "members: join yourself" on public.squad_members for insert with check (user_id = auth.uid());
create policy "members: leave yourself" on public.squad_members for delete using (user_id = auth.uid());

create policy "runs: own" on public.runs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "runs: squad reads" on public.runs for select using (squad_id is not null and public.in_squad(squad_id));

create policy "logs: own" on public.day_logs for all
  using (exists (select 1 from public.runs r where r.id = run_id and r.user_id = auth.uid()))
  with check (exists (select 1 from public.runs r where r.id = run_id and r.user_id = auth.uid()));
create policy "logs: squad reads" on public.day_logs for select
  using (exists (select 1 from public.runs r where r.id = run_id and r.squad_id is not null and public.in_squad(r.squad_id)));

-- Proof photos: bucket "proofs", path <user_id>/<run_id>/<day>.jpg. Owner writes; squadmates read through signed URLs from the app.
insert into storage.buckets (id, name, public) values ('proofs', 'proofs', false) on conflict (id) do nothing;
create policy "proofs: owner writes" on storage.objects for insert to authenticated with check (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "proofs: owner reads" on storage.objects for select to authenticated using (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text);
