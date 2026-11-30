-- Jalankan di Supabase SQL Editor sebelum membuka aplikasi.
create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  name text not null, class_name text not null, activity text not null,
  datetime timestamptz not null, complaint text not null, treatment text not null,
  med_used text, officer text not null, status text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.medicines (
  id uuid primary key default gen_random_uuid(), name text not null,
  category text not null, stock integer not null default 0 check (stock >= 0),
  unit text not null, expiry date not null, created_at timestamptz not null default now()
);

alter table public.patients enable row level security;
alter table public.medicines enable row level security;
drop policy if exists "Internal users manage patients" on public.patients;
create policy "Internal users manage patients" on public.patients
  for all to anon, authenticated using (true) with check (true);
drop policy if exists "Internal users manage medicines" on public.medicines;
create policy "Internal users manage medicines" on public.medicines
  for all to anon, authenticated using (true) with check (true);

grant select, insert, update, delete on public.patients to anon, authenticated;
grant select, insert, update, delete on public.medicines to anon, authenticated;

-- Realtime: listen to patients and medicine tables.
do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    execute 'create publication supabase_realtime';
  end if;

  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'patients') then
    execute 'alter publication supabase_realtime add table public.patients';
  end if;

  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'medicines') then
    execute 'alter publication supabase_realtime add table public.medicines';
  end if;
end
$$;