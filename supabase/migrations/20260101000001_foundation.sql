-- =============================================================================
-- 01 · Foundation
-- Extensions, administrator role table, authorization helper and shared helpers.
-- =============================================================================

-- gen_random_uuid() is built into PostgreSQL 13+ (no extension required).

-- -----------------------------------------------------------------------------
-- Administrator allow-list
-- -----------------------------------------------------------------------------
-- An authenticated user is an administrator ONLY if their auth.users id is
-- present in this table. It is intentionally not writable through the API:
-- rows are added by a project owner from the Supabase SQL editor or with the
-- service-role key. Public sign-ups can never grant themselves access.
-- -----------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  created_at timestamptz not null default now()
);

comment on table public.admin_users is 'Allow-list of Supabase Auth users who may manage the portfolio. Managed from the SQL editor only.';

alter table public.admin_users enable row level security;

-- -----------------------------------------------------------------------------
-- Authorization helper used by RLS policies, Storage policies and RPCs
-- -----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users a
    where a.user_id = auth.uid()
  );
$$;

comment on function public.is_admin() is 'Returns true when the current authenticated user is in public.admin_users.';

-- -----------------------------------------------------------------------------
-- Shared updated_at trigger
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public;
