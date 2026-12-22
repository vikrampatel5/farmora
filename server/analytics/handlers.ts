import {
  clearedCookie,
  configuredPassword,
  isSignedIn,
  MIN_PASSWORD,
  passwordMatches,
  sessionCookie,
} from './auth.js';
import { collect, purge, sameSite } from './collect.js';
import type { Db } from './db.js';
import { clear, live, readFilters, report } from './report.js';

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'private, no-store', ...headers },
  });

const guard = async (work: () => Promise<Response>) => {
  try {
    return await work();
  } catch (err) {
    console.error('[analytics]', err instanceof Error ? err.message : err);
    return json({ error: 'server' }, 500);
  }
};

export const handleCollect = (request: Request, db: Db | null) =>
  guard(() =>
    collect(request, db, process.env.ANALYTICS_PASSWORD || process.env.DATABASE_URL || 'farmora-local'),
  );

/** Sign in to (POST) and out of (DELETE) the dashboard. */
export const handleSession = (request: Request) =>
  guard(async () => {
    if (!sameSite(request)) return json({ error: 'origin' }, 403);
    if (request.method === 'DELETE') return json({ ok: true }, 200, { 'set-cookie': clearedCookie() });
    const password = configuredPassword();
    if (!password) return json({ error: 'setup' }, 503);
    const body = (await request.json().catch(() => null)) as { password?: unknown } | null;
    if (!passwordMatches(password, body?.password)) {
      await new Promise((r) => setTimeout(r, 600));
      return json({ error: 'password' }, 401);
    }
    return json({ ok: true }, 200, { 'set-cookie': sessionCookie(password) });
  });

/** The report (GET), the live view (GET ?live=1) and starting again from zero (DELETE). */
export const handleReport = (request: Request, db: Db | null) =>
  guard(async () => {
    const password = configuredPassword();
    if (!db || !password) {
      return json({ error: 'setup', database: Boolean(db), password: Boolean(password), MIN_PASSWORD }, 503);
    }
    if (!isSignedIn(request, password)) return json({ error: 'signin' }, 401);
    if (request.method === 'DELETE') {
      return sameSite(request) ? json({ deleted: await clear(db) }) : json({ error: 'origin' }, 403);
    }
    const params = new URL(request.url, 'http://localhost').searchParams;
    if (params.get('live')) return json(await live(db));
    const result = await report(db, Number(params.get('days') ?? 30), readFilters(params));
    await purge(db);
    return json(result);
  });
