-- CDBPRO — Full Admin Dashboard Schema & Row Level Security (Supabase)
-- Run this script once in your Supabase Dashboard -> SQL Editor.
-- Super Admin email: tarekbahri706@gmail.com

-- Helper function checking the single Super Admin email from the verified JWT
create or replace function public.is_cdbpro_super_admin()
returns boolean
language sql
stable
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'tarekbahri706@gmail.com';
$$;

-- 1. Profiles table (tracks registered users and ban state)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  is_banned boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id or public.is_cdbpro_super_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (
    auth.uid() = id
    and lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    and is_banned = false
  );

drop policy if exists "profiles_update_admin_only" on public.profiles;
create policy "profiles_update_admin_only"
  on public.profiles
  for update
  to authenticated
  using (public.is_cdbpro_super_admin())
  with check (
    public.is_cdbpro_super_admin()
    and (lower(email) <> 'tarekbahri706@gmail.com' or is_banned = false)
  );

-- Auto-populate profiles whenever a new user registers via Supabase Auth
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, is_banned)
  values (new.id, lower(coalesce(new.email, '')), false)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Backfill any existing auth.users into profiles
insert into public.profiles (id, email, is_banned)
select id, lower(coalesce(email, '')), false
from auth.users
where email is not null
on conflict (id) do nothing;

-- 2. App Settings table (global announcement banner & maintenance mode)
create table if not exists public.app_settings (
  id integer primary key default 1 check (id = 1),
  announcement text not null default '',
  maintenance_mode boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id, announcement, maintenance_mode)
values (1, '', false)
on conflict (id) do nothing;

alter table public.app_settings enable row level security;

drop policy if exists "app_settings_public_read" on public.app_settings;
create policy "app_settings_public_read"
  on public.app_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "app_settings_admin_write" on public.app_settings;
create policy "app_settings_admin_write"
  on public.app_settings
  for all
  to authenticated
  using (public.is_cdbpro_super_admin())
  with check (public.is_cdbpro_super_admin());

-- 3. Complaints & Support table
create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  user_email text not null,
  subject text not null default '',
  message text not null check (char_length(trim(message)) between 5 and 2000),
  category text not null default 'other' check (category in ('suggestion', 'bug', 'account', 'other')),
  status text not null default 'pending' check (status in ('pending', 'resolved')),
  created_at timestamptz not null default now()
);

alter table public.complaints enable row level security;

drop policy if exists "complaints_insert_authenticated" on public.complaints;
create policy "complaints_insert_authenticated"
  on public.complaints
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and lower(user_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    and status = 'pending'
    and not exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.is_banned = true
    )
  );

drop policy if exists "complaints_select_admin_or_own" on public.complaints;
create policy "complaints_select_admin_or_own"
  on public.complaints
  for select
  to authenticated
  using (public.is_cdbpro_super_admin() or auth.uid() = user_id);

drop policy if exists "complaints_update_admin_only" on public.complaints;
create policy "complaints_update_admin_only"
  on public.complaints
  for update
  to authenticated
  using (public.is_cdbpro_super_admin())
  with check (public.is_cdbpro_super_admin());

drop policy if exists "complaints_delete_admin_only" on public.complaints;
create policy "complaints_delete_admin_only"
  on public.complaints
  for delete
  to authenticated
  using (public.is_cdbpro_super_admin());

-- 4. Super Admin Biometric Devices (WebAuthn public key metadata only — no biometric data stored)
create table if not exists public.admin_biometric_devices (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references auth.users (id) on delete cascade,
  admin_email text not null,
  credential_id text not null unique,
  device_label text not null check (char_length(trim(device_label)) between 1 and 60),
  biometric_hint text not null default 'biometric' check (biometric_hint in ('face', 'fingerprint', 'biometric')),
  algorithm integer not null default -7 check (algorithm in (-7, -257)),
  public_key_spki text not null default '',
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

alter table public.admin_biometric_devices enable row level security;

drop policy if exists "admin_biometric_devices_owner_only" on public.admin_biometric_devices;
create policy "admin_biometric_devices_owner_only"
  on public.admin_biometric_devices
  for all
  to authenticated
  using (public.is_cdbpro_super_admin() and auth.uid() = admin_id)
  with check (
    public.is_cdbpro_super_admin()
    and auth.uid() = admin_id
    and lower(admin_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
