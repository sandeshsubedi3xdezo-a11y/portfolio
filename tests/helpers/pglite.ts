/**
 * PGlite test harness: runs the REAL migration files against in-memory Postgres
 * with small Supabase stand-ins (auth schema, storage schema, API roles).
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'

const here = dirname(fileURLToPath(import.meta.url))
const migrationsDir = join(here, '..', '..', 'supabase', 'migrations')

export type Role = 'anon' | 'authenticated' | 'service_role' | 'postgres'

export const BOOTSTRAP_SQL = /* sql */ `
  do $$
  begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
  end $$;

  create schema if not exists auth;
  create schema if not exists storage;

  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    created_at timestamptz not null default now()
  );

  create or replace function auth.uid() returns uuid
  language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
  $$;

  create table storage.buckets (
    id text primary key,
    name text not null,
    public boolean default false,
    file_size_limit bigint,
    allowed_mime_types text[]
  );

  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets (id),
    name text,
    owner uuid,
    created_at timestamptz default now()
  );
  alter table storage.objects enable row level security;

  grant usage on schema auth, storage to anon, authenticated, service_role;
  grant select on auth.users to authenticated, service_role;
  grant all on storage.objects to anon, authenticated, service_role;
  grant select on storage.buckets to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to service_role;
`

export interface TestDb {
  db: PGlite
  close: () => Promise<void>
  as: (role: Role, userId?: string | null) => Promise<void>
  q: <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]>
  fails: (sql: string, params?: unknown[]) => Promise<string>
}

export async function createTestDb(): Promise<TestDb> {
  const db = new PGlite()
  await db.exec(BOOTSTRAP_SQL)

  const files = readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()
  for (const file of files) {
    const sql = readFileSync(join(migrationsDir, file), 'utf8')
    try {
      await db.exec(sql)
    } catch (error) {
      throw new Error(`Migration ${file} failed: ${(error as Error).message}`, { cause: error })
    }
  }

  const as = async (role: Role, userId?: string | null) => {
    await db.exec('reset role;')
    await db.query(`select set_config('request.jwt.claim.sub', $1, false);`, [userId ?? ''])
    if (role !== 'postgres') {
      await db.exec(`set role ${role};`)
    }
  }

  const q = async <T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]> => {
    const result = await db.query<T>(sql, params)
    return result.rows
  }

  const fails = async (sql: string, params?: unknown[]): Promise<string> => {
    try {
      await db.query(sql, params)
    } catch (error) {
      return (error as Error).message
    }
    throw new Error(`Expected query to fail but it succeeded: ${sql}`)
  }

  return { db, close: () => db.close(), as, q, fails }
}
