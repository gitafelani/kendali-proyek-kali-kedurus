-- Skema Database PostgreSQL untuk Supabase (Sistem Monitoring NUFReP)
-- Jalankan SQL ini di SQL Editor pada Dashboard Supabase Anda

create table if not exists public.nufrep_state (
  id text primary key default 'default_project',
  project_info jsonb not null default '{}'::jsonb,
  plan_curve jsonb not null default '[]'::jsonb,
  hps_locked boolean not null default false,
  hps_items jsonb not null default '[]'::jsonb,
  weekly_reports jsonb not null default '[]'::jsonb,
  issues jsonb not null default '[]'::jsonb,
  photos jsonb not null default '[]'::jsonb,
  termins jsonb not null default '[]'::jsonb,
  users jsonb not null default '[]'::jsonb,
  logs jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- Aktifkan RLS dan izinkan akses read/write untuk prototipe & autentikasi Supabase
alter table public.nufrep_state enable row level security;

create policy "Allow public read write nufrep_state"
on public.nufrep_state
for all
using (true)
with check (true);
