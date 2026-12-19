import { ApiError } from '../errors';
import type { ApiRequest, Transport } from '../transport';
import { browserStore, LocalDb, type KeyValueStore } from './db';
import { routes } from './handlers';

export interface LocalTransportOptions {
  store?: KeyValueStore;
  /** Simulated network latency so loading states are exercised in demo mode. */
  latencyMs?: number;
  now?: () => Date;
}

function match(pattern: string, path: string): Record<string, string> | null {
  const p = pattern.split('/').filter(Boolean);
  const a = path.split('/').filter(Boolean);
  if (p.length !== a.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < p.length; i++) {
    const seg = p[i]!;
    if (seg.startsWith(':')) params[seg.slice(1)] = decodeURIComponent(a[i]!);
    else if (seg !== a[i]) return null;
  }
  return params;
}

/**
 * An in-browser stand-in for the FARMORA API. It follows the same routes,
 * validation and pricing rules the backend will, but stores everything in
 * this browser's localStorage. It is clearly labelled as demo mode in the UI.
 */
export function createLocalTransport(opts: LocalTransportOptions = {}): Transport & { db: LocalDb } {
  const db = new LocalDb(opts.store ?? browserStore());
  const latency = opts.latencyMs ?? 0;
  const now = opts.now ?? (() => new Date());

  // Static routes win over parameterised ones (e.g. /products/featured vs /products/:id).
  const ordered = [...routes].sort(
    (x, y) => Number(x.pattern.includes(':')) - Number(y.pattern.includes(':')),
  );

  return {
    mode: 'local',
    db,
    async request<T>(req: ApiRequest): Promise<T> {
      if (latency) await new Promise((r) => setTimeout(r, latency));
      if (req.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const path = req.path.split('?')[0]!;
      for (const r of ordered) {
        if (r.method !== req.method) continue;
        const params = match(r.pattern, path);
        if (!params) continue;
        const query = Object.fromEntries(
          Object.entries(req.query ?? {})
            .filter(([, v]) => v !== undefined && v !== null && v !== '')
            .map(([k, v]) => [k, String(v)]),
        );
        // Deep-copy the body and the result so callers can never mutate stored state by reference.
        const body = req.body === undefined ? undefined : structuredClone(req.body);
        const result = r.handler({ params, query, body, idempotencyKey: req.idempotencyKey, db, now: now() });
        return (result === undefined ? undefined : structuredClone(result)) as T;
      }
      throw new ApiError({
        status: 404,
        code: 'ROUTE_NOT_FOUND',
        message: `No demo handler for ${req.method} ${path}`,
      });
    },
  };
}
