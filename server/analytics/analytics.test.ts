// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TrafficReport } from '../../src/features/analytics/types.js';
import { ensureSchema, TABLE, type Db } from './db.js';
import { handleCollect, handleReport, handleSession } from './handlers.js';
import { attribute, browser, cleanPath, cleanSearch, dailyVisitor, device, isBot, os } from './visit.js';

const PHONE =
  'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const PASSWORD = 'a-long-test-password';
const ASHA = 'a'.repeat(24);
const RAVI = 'b'.repeat(24);

// One in-memory Postgres for the file, emptied between tests: starting one takes most of a second.
const db = new PGlite() as unknown as Db;
let ip = 0;
beforeEach(async () => {
  vi.stubEnv('ANALYTICS_PASSWORD', PASSWORD);
  await ensureSchema(db);
  await db.query(`truncate ${TABLE}`);
});
afterEach(() => vi.unstubAllEnvs());

const send = (body: unknown, headers: Record<string, string> = {}) =>
  handleCollect(
    new Request('https://shop.test/api/visits', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
      headers: {
        origin: 'https://shop.test',
        host: 'shop.test',
        'user-agent': PHONE,
        'x-real-ip': `10.0.0.${++ip}`,
        'x-vercel-ip-country': 'IN',
        'x-vercel-ip-country-region': 'MP',
        'x-vercel-ip-city': 'Jabalpur',
        ...headers,
      },
    }),
    db,
  );

async function cookie() {
  const res = await handleSession(
    new Request('https://shop.test/api/analytics/session', {
      method: 'POST',
      headers: { origin: 'https://shop.test', host: 'shop.test' },
      body: JSON.stringify({ password: PASSWORD }),
    }),
  );
  return res.headers.get('set-cookie')!.split(';')[0]!;
}
const get = async (query = 'days=7') =>
  handleReport(
    new Request(`https://shop.test/api/analytics/report?${query}`, { headers: { cookie: await cookie() } }),
    db,
  );
const report = async (query?: string) => (await (await get(query)).json()) as TrafficReport;
const rows = async () => (await db.query<Record<string, unknown>>(`select * from ${TABLE} order by id`)).rows;

const visit = (visitor: string | null, session: string, events: unknown[], more = {}) => ({
  visitor,
  session: session.repeat(16),
  isNew: true,
  events,
  ...more,
});

describe('collecting visits', () => {
  it('stores location, device and source without the IP address', async () => {
    const res = await send(
      visit(ASHA, '1', [{ kind: 'page', path: '/product/desi-tomatoes?x=1' }], {
        from: { referrer: 'www.google.com' },
      }),
      { 'x-real-ip': '203.0.113.9', 'x-vercel-ip-city': 'New%20Delhi' },
    );
    expect(res.status).toBe(204);
    const [row] = await rows();
    expect(row).toMatchObject({
      visitor: `b${ASHA}`,
      path: '/product/desi-tomatoes',
      channel: 'Search engines',
      source: 'google.com',
      country: 'IN',
      region: 'MP',
      city: 'New Delhi',
      device: 'Phone',
      browser: 'Chrome',
      os: 'Android',
    });
    expect(JSON.stringify(row)).not.toContain('203.0.113.9');
  });

  it('ignores bots, other sites, unknown events and malformed bodies', async () => {
    const page = visit(ASHA, '1', [{ kind: 'page', path: '/' }]);
    await send(page, { 'user-agent': 'Googlebot/2.1' });
    expect((await send(page, { origin: 'https://evil.test' })).status).toBe(403);
    expect((await send('not json')).status).toBe(400);
    expect((await send('null')).status).toBe(400);
    await send(visit(ASHA, '1', [null, { kind: 'toString', path: '/' }, { kind: 'page', path: '//x' }]));
    await send(page);
    expect(await rows()).toHaveLength(1);
  });

  it('keeps personal details out of paths, searches and errors', async () => {
    await send(
      visit(ASHA, '1', [
        { kind: 'page', path: '/account/orders/ord_123' },
        { kind: 'search', path: '/shop', label: 'asha@example.com' },
        { kind: 'search', path: '/shop', label: '98765 43210' },
        { kind: 'search', path: '/shop', label: ' Tamatar ' },
        { kind: 'error', path: '/', label: 'Failed for asha@example.com 9876543210' },
      ]),
    );
    expect((await rows()).map((r) => [r.kind, r.path, r.label])).toEqual([
      ['page', '/account/orders/:id', null],
      ['search', '/shop', 'tamatar'],
      ['error', '/', 'Failed for [email] [number]'],
    ]);
  });

  it('counts a browser that asks not to be recognised once a day', async () => {
    const from = { 'x-real-ip': '198.51.100.7' };
    await send(visit(null, '1', [{ kind: 'page', path: '/' }]), from);
    await send(visit(null, '2', [{ kind: 'page', path: '/shop' }]), from);
    const [a, b] = await rows();
    expect(a!.visitor).toBe(b!.visitor);
    expect(dailyVisitor('s', '2026-12-21', 'ip', 'ua')).not.toBe(dailyVisitor('s', '2026-12-22', 'ip', 'ua'));
  });

  it('limits how fast one address can send', async () => {
    const from = { 'x-real-ip': '198.51.100.99' };
    const page = visit(ASHA, '1', [{ kind: 'page', path: '/' }]);
    let last = 0;
    for (let i = 0; i < 122; i++) last = (await send(page, from)).status;
    expect(last).toBe(429);
  });

  it('stays quiet when no database is connected', async () => {
    const res = await handleCollect(
      new Request('https://shop.test/api/visits', {
        method: 'POST',
        headers: { origin: 'https://shop.test', host: 'shop.test', 'user-agent': PHONE },
        body: '{}',
      }),
      null,
    );
    expect(res.status).toBe(204);
  });
});

describe('dashboard access', () => {
  const bare = (headers = {}) => new Request('https://shop.test/api/analytics/report', { headers });

  it('needs the right password and an untampered, unexpired session', async () => {
    expect((await handleReport(bare(), db)).status).toBe(401);
    const good = await cookie();
    expect((await handleReport(bare({ cookie: good }), db)).status).toBe(200);
    const later = good.replace(/=(\d+)\./, (_, n) => `=${Number(n) + 1}.`);
    expect((await handleReport(bare({ cookie: later }), db)).status).toBe(401);
    vi.stubEnv('ANALYTICS_PASSWORD', 'a-different-password');
    expect((await handleReport(bare({ cookie: good }), db)).status).toBe(401);
  });

  it('refuses a wrong password and one that is too short to be safe', async () => {
    const signIn = (password: string) =>
      handleSession(
        new Request('https://shop.test/api/analytics/session', {
          method: 'POST',
          headers: { origin: 'https://shop.test', host: 'shop.test' },
          body: JSON.stringify({ password }),
        }),
      );
    expect((await signIn('nope')).status).toBe(401);
    vi.stubEnv('ANALYTICS_PASSWORD', 'short');
    expect((await signIn('short')).status).toBe(503);
    expect((await handleReport(bare(), db)).status).toBe(503);
  });

  it('deletes everything only from the site itself', async () => {
    await send(visit(ASHA, '1', [{ kind: 'page', path: '/' }]));
    const del = async (headers: Record<string, string>) =>
      handleReport(
        new Request('https://shop.test/api/analytics/report', {
          method: 'DELETE',
          headers: { cookie: await cookie(), host: 'shop.test', ...headers },
        }),
        db,
      );
    expect((await del({ origin: 'https://evil.test' })).status).toBe(403);
    expect(await rows()).toHaveLength(1);
    expect(await (await del({ origin: 'https://shop.test' })).json()).toEqual({ deleted: 1 });
    expect(await rows()).toHaveLength(0);
  });
});

describe('the report', () => {
  it('is empty but complete before any visit', async () => {
    const r = await report();
    expect(r.totals.visitors).toBe(0);
    expect(r.series).toHaveLength(7);
    expect(r.active.since).toBeNull();
  });

  it('counts people, visits, steps and pages', async () => {
    await send(
      visit(ASHA, '1', [
        { kind: 'page', path: '/' },
        { kind: 'engage', path: '/', value: 12_000, scroll: 40 },
        { kind: 'engage', path: '/', value: 8_000, scroll: 80 },
        { kind: 'page', path: '/product/desi-tomatoes' },
        { kind: 'add_to_cart', path: '/product/desi-tomatoes', label: 'desi-tomatoes', value: 2 },
        { kind: 'begin_checkout', path: '/checkout', value: 240 },
        { kind: 'order', path: '/checkout', value: 240 },
        { kind: 'order_item', path: '/checkout', label: 'desi-tomatoes', value: 2 },
        { kind: 'pin_check', path: '/', label: '482002', value: 1 },
        { kind: 'search', path: '/shop', label: 'mango', value: 0 },
        { kind: 'vital', path: '/', label: 'LCP', value: 1800 },
      ]),
    );
    await send(visit(ASHA, '2', [{ kind: 'page', path: '/shop' }], { isNew: false }));
    await send(visit(RAVI, '3', [{ kind: 'page', path: '/' }], { isNew: false }), {
      'user-agent': MAC,
      'x-vercel-ip-city': 'Bhopal',
    });

    const r = await report();
    expect(r.totals).toEqual({
      visitors: 2,
      newVisitors: 1,
      returningVisitors: 1,
      sessions: 3,
      engagedSessions: 1,
      views: 4,
      secondsPerSession: 7,
      orders: 1,
      revenue: 240,
    });
    expect(r.active).toMatchObject({ day: 2, week: 2, month: 2, all: 2 });
    expect(r.series.at(-1)).toMatchObject({ visitors: 2, newVisitors: 1, sessions: 3, views: 4 });
    expect(r.funnel.map((f) => f.visitors)).toEqual([2, 1, 1, 1, 1]);
    expect(r.pages[0]).toEqual({ name: '/', visitors: 2, views: 2, seconds: 10, scroll: 80 });
    expect(r.landingPages.map((p) => [p.name, p.views])).toEqual([
      ['/', 2],
      ['/shop', 1],
    ]);
    expect(r.exitPages.map((p) => p.name).sort()).toEqual(['/', '/product/desi-tomatoes', '/shop']);
    expect(r.cities.map((c) => c.name)).toEqual(['IN|MP|Jabalpur', 'IN|MP|Bhopal']);
    expect(r.products).toEqual([{ slug: 'desi-tomatoes', viewers: 1, adders: 1, ordered: 2 }]);
    expect(r.searches).toEqual([{ term: 'mango', searches: 1, results: 0 }]);
    expect(r.pins).toEqual([{ pin: '482002', visitors: 1, served: true }]);
    expect(r.vitals).toEqual([{ name: 'LCP', p75: 1800, samples: 1 }]);
    expect(r.hours.reduce((a, h) => a + h.sessions, 0)).toBe(3);
  });

  it('compares with the period before and follows weekly return visits', async () => {
    await send(visit(ASHA, '1', [{ kind: 'page', path: '/' }]));
    await db.query(`update ${TABLE} set at = at - interval '8 days'`);
    await send(visit(ASHA, '2', [{ kind: 'page', path: '/' }], { isNew: false }));
    const r = await report('days=7');
    expect(r.totals.visitors).toBe(1);
    expect(r.previous.visitors).toBe(1);
    expect(r.previous.newVisitors).toBe(1);
    expect(r.active.all).toBe(1);
    const cohort = r.retention[0]!;
    expect(cohort.size).toBe(1);
    expect(cohort.kept.at(-1)).toBe(1);
  });

  it('filters by any column, treating values as data', async () => {
    await send(visit(ASHA, '1', [{ kind: 'page', path: '/' }]));
    await send(visit(RAVI, '2', [{ kind: 'page', path: '/' }]), {
      'user-agent': MAC,
      'x-vercel-ip-country': '',
    });
    expect((await report('days=7&device=Phone')).totals.visitors).toBe(1);
    expect((await report('days=7&country=Unknown')).totals.visitors).toBe(1);
    const nasty = encodeURIComponent(`x' or '1'='1`);
    expect((await report(`days=7&city=${nasty}`)).totals.visitors).toBe(0);
  });

  it('shows who is on the site now', async () => {
    await send(
      visit(ASHA, '1', [
        { kind: 'page', path: '/' },
        { kind: 'page', path: '/shop' },
      ]),
    );
    await send(visit(RAVI, '2', [{ kind: 'page', path: '/', age: 600_000 }]));
    expect(await (await get('live=1')).json()).toMatchObject({
      visitors: 1,
      pages: [{ name: '/shop', visitors: 1 }],
    });
  });

  it('forgets records after 400 days', async () => {
    await send(visit(ASHA, '1', [{ kind: 'page', path: '/' }]));
    await db.query(`update ${TABLE} set at = at - interval '401 days'`);
    await report();
    expect(await rows()).toHaveLength(0);
  });
});

describe('reading a visit', () => {
  it('sorts visits into channels', () => {
    const channel = (from: Parameters<typeof attribute>[0]) => attribute(from).channel;
    expect(channel({})).toBe('Direct');
    expect(channel({ referrer: 'www.google.co.in' })).toBe('Search engines');
    expect(channel({ referrer: 'l.instagram.com' })).toBe('Social media');
    expect(channel({ referrer: 'mail.google.com' })).toBe('Email');
    expect(channel({ referrer: 'chatgpt.com' })).toBe('AI assistants');
    expect(channel({ referrer: 'gemini.google.com' })).toBe('AI assistants');
    expect(channel({ referrer: 'whatsapp.com' })).toBe('WhatsApp & chat');
    expect(channel({ source: 'whatsapp', campaign: 'diwali' })).toBe('WhatsApp & chat');
    expect(channel({ source: 'google', medium: 'cpc' })).toBe('Paid ads');
    expect(channel({ source: 'leaflet', medium: 'qr' })).toBe('QR & print');
    expect(channel({ referrer: 'jabalpurnews.in' })).toBe('Other websites');
    expect(channel({ referrer: '<script>' })).toBe('Direct');
  });

  it('recognises devices, browsers and bots', () => {
    expect([device(PHONE), browser(PHONE), os(PHONE)]).toEqual(['Phone', 'Chrome', 'Android']);
    expect([device(MAC), browser(MAC), os(MAC)]).toEqual(['Computer', 'Safari', 'macOS']);
    expect(browser(`${PHONE} Instagram 300.0`)).toBe('Instagram app');
    expect(isBot('')).toBe(true);
    expect(isBot('WhatsApp/2.23 A')).toBe(true);
    expect(isBot(PHONE)).toBe(false);
  });

  it('cleans paths and searches', () => {
    expect(cleanPath('/shop/')).toBe('/shop');
    expect(cleanPath('https://x')).toBeNull();
    expect(cleanSearch('  Red   ONIONS ')).toBe('red onions');
  });
});
