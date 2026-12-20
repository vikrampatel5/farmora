import { ApiError } from './errors';
import { tokenStore } from './tokenStore';
import { buildQuery, newRequestId, type ApiRequest, type Transport } from './transport';
import type { ApiErrorBody } from './types';

/**
 * Talks to the real FARMORA REST API. Responsibilities:
 * - prefix every path with the configured base URL (`.../api/v1`)
 * - attach the bearer access token and a correlation id
 * - send `Idempotency-Key` on critical writes
 * - refresh the access token once on 401 using the httpOnly refresh cookie
 * - normalise every failure into ApiError
 */
export function createHttpTransport(
  baseUrl: string,
  fetchImpl: typeof fetch = fetch.bind(globalThis),
): Transport {
  const root = baseUrl.replace(/\/$/, '');
  let refreshing: Promise<boolean> | null = null;

  async function refresh(): Promise<boolean> {
    refreshing ??= fetchImpl(`${root}/auth/refresh`, { method: 'POST', credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return false;
        const data = (await res.json()) as { accessToken?: string };
        tokenStore.set(data.accessToken ?? null);
        return Boolean(data.accessToken);
      })
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  }

  async function send<T>(req: ApiRequest, retried: boolean): Promise<T> {
    const requestId = newRequestId();
    const headers: Record<string, string> = { Accept: 'application/json', 'X-Request-Id': requestId };
    if (req.body !== undefined) headers['Content-Type'] = 'application/json';
    if (req.idempotencyKey) headers['Idempotency-Key'] = req.idempotencyKey;
    const token = tokenStore.get();
    if (token) headers.Authorization = `Bearer ${token}`;

    let res: Response;
    try {
      res = await fetchImpl(`${root}${req.path}${buildQuery(req.query)}`, {
        method: req.method,
        headers,
        body: req.body === undefined ? undefined : JSON.stringify(req.body),
        credentials: 'include',
        signal: req.signal,
      });
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') throw err;
      throw new ApiError({
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'We could not reach FARMORA. Check your connection and try again.',
        requestId,
      });
    }

    if (res.status === 401 && !retried && !req.path.startsWith('/auth/')) {
      if (await refresh()) return send<T>(req, true);
      tokenStore.set(null);
    }

    if (res.status === 204) return undefined as T;
    const text = await res.text();
    const data = text ? safeJson(text) : undefined;

    if (!res.ok) {
      const body = (data ?? {}) as Partial<ApiErrorBody> & { detail?: string; title?: string };
      throw new ApiError({
        status: res.status,
        code: body.code ?? `HTTP_${res.status}`,
        message: body.message ?? body.detail ?? body.title ?? 'Something went wrong. Please try again.',
        fieldErrors: body.fieldErrors,
        requestId: body.requestId ?? res.headers.get('X-Request-Id') ?? requestId,
      });
    }
    return data as T;
  }

  return { mode: 'http', request: <T>(req: ApiRequest) => send<T>(req, false) };
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
