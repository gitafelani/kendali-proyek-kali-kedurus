-- Jalankan di Supabase SQL Editor setelah membuat project Supabase.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'pengawas' check (role in ('admin','project_manager','pengawas','owner')),
  created_at timestamptz not null default now()
);

create table if not exists public.project_settings (
  id uuid primary key default gen_random_uuid(),
  project_name text not null default 'Kendali Proyek Kali Kedurus',
  contract_value numeric(18,2),
  start_date date,
  end_date date,
  location text,
  created_at timestamptz not null default now()
);

create table if not exists public.segments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  weight numeric(8,4) default 0,
  contract_volume numeric(18,3),
  unit text,
  created_at timestamptz not null default now()
);

create table if not exists public.issues (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  segment_id uuid references public.segments(id) on delete set null,
  priority text not null default 'sedang',
  status text not null default 'belum_ditindaklanjuti',
  reported_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  week_number integer not null,
  period_start date,
  period_end date,
  planned_progress numeric(7,3) default 0,
  actual_progress numeric(7,3) default 0,
  status text not null default 'draft',
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.progress_entries (
  id uuid primary key default gen_random_uuid(),
  segment_id uuid references public.segments(id) on delete cascade,
  report_id uuid references public.weekly_reports(id) on delete set null,
  date date not null default current_date,
  planned_volume numeric(18,3) default 0,
  actual_volume numeric(18,3) default 0,
  actual_weighted_progress numeric(8,4) default 0,
  notes text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.financial_entries (
  id uuid primary key default gen_random_uuid(),
  entry_date date not null default current_date,
  description text not null,
  planned_amount numeric(18,2) default 0,
  actual_amount numeric(18,2) default 0,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.field_photos (
  id uuid primary key default gen_random_uuid(),
  file_path text not null,
  caption text,
  latitude double precision,
  longitude double precision,
  captured_at timestamptz,
  segment_id uuid references public.segments(id) on delete set null,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.project_settings enable row level security;
alter table public.segments enable row level security;
alter table public.issues enable row level security;
alter table public.weekly_reports enable row level security;
alter table public.progress_entries enable row level security;
alter table public.financial_entries enable row level security;
alter table public.field_photos enable row level security;

-- Kebijakan awal: pengguna yang sudah login dapat membaca data proyek.
create policy "authenticated read profiles" on public.profiles for select to authenticated using (true);
create policy "authenticated read project_settings" on public.project_settings for select to authenticated using (true);
create policy "authenticated read segments" on public.segments for select to authenticated using (true);
create policy "authenticated read issues" on public.issues for select to authenticated using (true);
create policy "authenticated read weekly_reports" on public.weekly_reports for select to authenticated using (true);
create policy "authenticated read progress_entries" on public.progress_entries for select to authenticated using (true);
create policy "authenticated read financial_entries" on public.financial_entries for select to authenticated using (true);
create policy "authenticated read field_photos" on public.field_photos for select to authenticated using (true);

-- Kebijakan awal untuk input: setiap pengguna login dapat membuat/memperbarui data operasional.
create policy "authenticated insert issues" on public.issues for insert to authenticated with check (true);
create policy "authenticated update issues" on public.issues for update to authenticated using (true) with check (true);
create policy "authenticated insert weekly_reports" on public.weekly_reports for insert to authenticated with check (true);
create policy "authenticated update weekly_reports" on public.weekly_reports for update to authenticated using (true) with check (true);
create policy "authenticated insert progress_entries" on public.progress_entries for insert to authenticated with check (true);
create policy "authenticated insert financial_entries" on public.financial_entries for insert to authenticated with check (true);
create policy "authenticated insert field_photos" on public.field_photos for insert to authenticated with check (true);

-- Catatan: sebelum produksi, batasi kebijakan INSERT/UPDATE/DELETE berdasarkan role
-- dan buat bucket Storage privat bernama 'dokumentasi-lapangan'.
