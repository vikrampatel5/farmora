import { attachDatabasePool } from '@vercel/functions';
import pg from 'pg';

/** The little of a Postgres client the analytics code needs, so tests can pass an in-memory one. */
export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
}

/** Vercel previews count into their own table so test visits never reach the real numbers. */
export const TABLE =
  process.env.VERCEL_ENV === 'preview' ? 'farmora_analytics_event_preview' : 'farmora_analytics_event';

const SCHEMA = [
  `create table if not exists ${TABLE} (
    id bigint generated always as identity primary key,
    at timestamptz not null default now(),
    kind text not null,
    visitor text not null,
    session text not null,
    is_new boolean not null default false,
    signed_in boolean not null default false,
    path text not null,
    channel text not null,
    source text not null,
    medium text,
    campaign text,
    country text,
    region text,
    city text,
    time_zone text,
    language text,
    site_language text,
    device text not null,
    browser text not null,
    os text not null,
    screen text,
    label text,
    value double precision,
    props jsonb
  )`,
  `create index if not exists ${TABLE}_at on ${TABLE} (at)`,
  `create index if not exists ${TABLE}_visitor_at on ${TABLE} (visitor, at)`,
];

const ready = new WeakMap<Db, Promise<void>>();

/** Creates the table on first use. Safe when several server instances start at once. */
export function ensureSchema(db: Db): Promise<void> {
  let p = ready.get(db);
  if (!p) {
    p = (async () => {
      for (const sql of SCHEMA) {
        try {
          await db.query(sql);
        } catch (err) {
          // Two instances creating the same table collide on these codes; the table then exists.
          const code = (err as { code?: string }).code;
          if (code !== '23505' && code !== '42P07') throw err;
        }
      }
    })();
    ready.set(db, p);
    p.catch(() => ready.delete(db));
  }
  return p;
}

let shared: Db | null = null;

/** The database from Vercel's storage integration, or null while none is connected. */
export function getDb(): Db | null {
  if (shared) return shared;
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) return null;
  const pool = new pg.Pool({
    connectionString: url,
    max: 3,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 8_000,
  });
  // Without a listener, a connection the database drops while idle would crash the function.
  pool.on('error', () => undefined);
  attachDatabasePool(pool);
  shared = pool as unknown as Db;
  return shared;
}
