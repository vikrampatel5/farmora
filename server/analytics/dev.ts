import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import type { Db } from './db.js';
import { handleCollect, handleReport, handleSession } from './handlers.js';

/** Dashboard password on your own machine, unless ANALYTICS_PASSWORD is set. */
const LOCAL_PASSWORD = 'farmora-local-dev';

/**
 * Runs the /api functions inside `npm run dev` and `npm run preview` with a throwaway in-memory
 * database. It never reads DATABASE_URL, so local visits cannot reach the live numbers. To keep
 * local data between runs, point ANALYTICS_DEV_DATABASE_URL at a Postgres on your machine.
 */
export function localAnalytics(): Plugin {
  let db: Promise<Db> | undefined;
  const open = async (): Promise<Db> => {
    const url = process.env.ANALYTICS_DEV_DATABASE_URL;
    if (url) {
      const { default: pg } = await import('pg');
      return new pg.Pool({ connectionString: url }) as unknown as Db;
    }
    const { PGlite } = await import('@electric-sql/pglite');
    return new PGlite() as unknown as Db;
  };

  const middleware = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const path = req.url?.split('?')[0] ?? '';
    if (!['/api/visits', '/api/analytics/session', '/api/analytics/report'].includes(path)) return next();
    process.env.ANALYTICS_PASSWORD ||= LOCAL_PASSWORD;
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
    const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
    const request = new Request(`http://${req.headers.host}${req.url}`, {
      method: req.method,
      headers,
      body: hasBody ? Buffer.concat(chunks) : undefined,
    });
    let response = new Response(null, { status: 405 });
    if (path === '/api/analytics/session') response = await handleSession(request);
    else {
      db ??= open();
      if (path === '/api/analytics/report') response = await handleReport(request, await db);
      else if (req.method === 'POST') response = await handleCollect(request, await db);
    }
    res.statusCode = response.status;
    response.headers.forEach((v, k) => res.setHeader(k, v));
    res.end(await response.text());
  };

  return {
    name: 'farmora-local-analytics',
    configureServer: (server) => void server.middlewares.use(middleware),
    configurePreviewServer: (server) => void server.middlewares.use(middleware),
  };
}
