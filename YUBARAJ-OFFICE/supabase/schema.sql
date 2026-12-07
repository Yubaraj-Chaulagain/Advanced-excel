-- Initial tenant-aware foundation. Run in a NEW Supabase project.
create extension if not exists pgcrypto;

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  photo_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.company_members (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','manager','field_staff','member')),
  approval_status text not null default 'pending' check (approval_status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  unique(company_id,user_id)
);

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  company_id uuid references public.companies(id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists company_members_user_idx on public.company_members(user_id);
create index if not exists company_members_company_idx on public.company_members(company_id);

alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.company_members enable row level security;
alter table public.audit_log enable row level security;

create or replace function public.is_company_member(target_company uuid)
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.company_members cm
    where cm.company_id = target_company
      and cm.user_id = auth.uid()
      and cm.approval_status = 'approved'
  );
$$;

create or replace function public.is_company_admin(target_company uuid)
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.company_members cm
    where cm.company_id = target_company
      and cm.user_id = auth.uid()
      and cm.role = 'admin'
      and cm.approval_status = 'approved'
  );
$$;

drop policy if exists "profiles self read" on public.profiles;
create policy "profiles self read" on public.profiles for select to authenticated using (id=auth.uid());
drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update" on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid());
drop policy if exists "companies members read" on public.companies;
create policy "companies members read" on public.companies for select to authenticated using (public.is_company_member(id));
drop policy if exists "company members read own company" on public.company_members;
create policy "company members read own company" on public.company_members for select to authenticated using (public.is_company_member(company_id) or user_id=auth.uid());
drop policy if exists "company members admin manage" on public.company_members;
create policy "company members admin manage" on public.company_members for all to authenticated using (public.is_company_admin(company_id)) with check (public.is_company_admin(company_id));
drop policy if exists "audit read admin" on public.audit_log;
create policy "audit read admin" on public.audit_log for select to authenticated using (company_id is not null and public.is_company_admin(company_id));

-- Do not expose a public policy for creating companies or approving memberships.
-- Create the first company/admin through a trusted server-side setup procedure.
