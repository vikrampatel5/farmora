import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './errors';
import { createHttpTransport } from './http';
import { tokenStore } from './tokenStore';

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

afterEach(() => tokenStore.set(null));

describe('HTTP transport', () => {
  it('builds the URL, sends auth, correlation and idempotency headers', async () => {
    tokenStore.set('access-1');
    const fetchMock = vi.fn().mockResolvedValue(json(200, { ok: true }));
    const t = createHttpTransport('https://api.farmora.test/api/v1/', fetchMock);
    await t.request({
      method: 'POST',
      path: '/orders',
      query: { a: 1, empty: '' },
      body: { x: 1 },
      idempotencyKey: 'idem-9',
    });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://api.farmora.test/api/v1/orders?a=1');
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer access-1',
      'Idempotency-Key': 'idem-9',
      'Content-Type': 'application/json',
    });
    expect(init.headers['X-Request-Id']).toBeTruthy();
    expect(init.credentials).toBe('include');
  });

  it('maps error bodies (including RFC 7807 problem details) to ApiError', async () => {
    const t = createHttpTransport(
      'https://x/api/v1',
      vi
        .fn()
        .mockResolvedValue(
          json(422, { code: 'VALIDATION_FAILED', message: 'Bad', fieldErrors: { pin: 'Invalid' } }),
        ),
    );
    const err = await t.request({ method: 'GET', path: '/x' }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 422, code: 'VALIDATION_FAILED', fieldErrors: { pin: 'Invalid' } });

    const t2 = createHttpTransport(
      'https://x/api/v1',
      vi.fn().mockResolvedValue(json(409, { title: 'Conflict', detail: 'Slot full' })),
    );
    expect(await t2.request({ method: 'GET', path: '/x' }).catch((e) => e.message)).toBe('Slot full');
  });

  it('turns network failures into a friendly NETWORK_ERROR', async () => {
    const t = createHttpTransport(
      'https://x/api/v1',
      vi.fn().mockRejectedValue(new TypeError('Failed to fetch')),
    );
    expect(await t.request({ method: 'GET', path: '/x' }).catch((e) => e.code)).toBe('NETWORK_ERROR');
  });

  it('refreshes the access token once on 401 and retries', async () => {
    tokenStore.set('expired');
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(401, { code: 'TOKEN_EXPIRED', message: 'Expired' }))
      .mockResolvedValueOnce(json(200, { accessToken: 'fresh' }))
      .mockResolvedValueOnce(json(200, { id: 'me' }));
    const t = createHttpTransport('https://x/api/v1', fetchMock);
    expect(await t.request({ method: 'GET', path: '/me' })).toEqual({ id: 'me' });
    expect(fetchMock.mock.calls[1]![0]).toBe('https://x/api/v1/auth/refresh');
    expect(fetchMock.mock.calls[2]![1].headers.Authorization).toBe('Bearer fresh');
  });

  it('clears the session when refresh fails', async () => {
    tokenStore.set('expired');
    const fetchMock = vi.fn().mockResolvedValueOnce(json(401, {})).mockResolvedValueOnce(json(401, {}));
    const t = createHttpTransport('https://x/api/v1', fetchMock);
    expect(await t.request({ method: 'GET', path: '/me' }).catch((e) => e.status)).toBe(401);
    expect(tokenStore.get()).toBeNull();
  });
});
