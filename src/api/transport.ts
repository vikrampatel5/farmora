export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiRequest {
  method: HttpMethod;
  /** Path below the API base, e.g. `/products/12`. */
  path: string;
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  /** Sent as `Idempotency-Key` for critical writes such as checkout. */
  idempotencyKey?: string;
  signal?: AbortSignal;
}

/** A transport turns an ApiRequest into a typed response. */
export interface Transport {
  readonly mode: 'local' | 'http';
  request<T>(req: ApiRequest): Promise<T>;
}

export function buildQuery(query: ApiRequest['query']): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function newRequestId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  );
}
