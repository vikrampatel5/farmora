import { ensureSchema, TABLE, type Db } from './db.js';
import {
  attribute,
  browser,
  cleanPath,
  cleanSearch,
  dailyVisitor,
  device,
  isBot,
  istDay,
  match,
  os,
  text,
} from './visit.js';

export const KEEP_DAYS = 400;
const MAX_BODY = 32_000;
const MAX_EVENTS = 30;
const PER_MINUTE = 120;

const SLUG = /^[a-z0-9-]+$/;
/** Every event the site may send, and how its label is checked. Anything else is dropped. */
const LABELS: Record<string, (v: unknown) => string | null> = {
  page: () => null,
  engage: () => null,
  quick_view: (v) => match(v, SLUG, 80),
  search: cleanSearch,
  add_to_cart: (v) => match(v, SLUG, 80),
  remove_from_cart: (v) => match(v, SLUG, 80),
  begin_checkout: () => null,
  order: () => null,
  order_item: (v) => match(v, SLUG, 80),
  pin_check: (v) => match(v, /^[1-9]\d{5}$/, 6),
  sign_up: () => null,
  login: () => null,
  whatsapp: () => null,
  newsletter: () => null,
  install: () => null,
  not_found: () => null,
  vital: (v) => match(v, /^(LCP|INP|CLS)$/, 3),
  error: (v) =>
    text(v, 160)
      ?.replace(/\S+@\S+/g, '[email]')
      .replace(/\d{6,}/g, '[number]') ?? null,
};
/** Events that mean nothing without their label. */
const NEEDS_LABEL = new Set([
  'quick_view',
  'search',
  'add_to_cart',
  'remove_from_cart',
  'order_item',
  'pin_check',
  'vital',
  'error',
]);

const hits = new Map<string, { minute: number; n: number }>();
function tooMany(ip: string): boolean {
  const minute = Math.floor(Date.now() / 60_000);
  const h = hits.get(ip);
  if (!h || h.minute !== minute) {
    if (hits.size > 5_000) hits.clear();
    hits.set(ip, { minute, n: 1 });
    return false;
  }
  return ++h.n > PER_MINUTE;
}

/** True when the request comes from a page on this same site. */
export function sameSite(request: Request): boolean {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

const decode = (v: string | null) => {
  if (!v) return null;
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
};

const COLUMNS =
  'at, kind, visitor, session, is_new, signed_in, path, channel, source, medium, campaign, country, region, city, time_zone, language, site_language, device, browser, os, screen, label, value, props';
const COLUMN_COUNT = COLUMNS.split(',').length;

const empty = (status = 204) => new Response(null, { status, headers: { 'cache-control': 'no-store' } });

/** Stores a batch of events from one browser. Always quiet: counting must never disturb a shopper. */
export async function collect(request: Request, db: Db | null, secret: string): Promise<Response> {
  if (!sameSite(request)) return empty(403);
  const h = request.headers;
  const ua = h.get('user-agent') ?? '';
  if (!db || isBot(ua)) return empty();
  const ip = h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '';
  if (tooMany(ip)) return empty(429);

  const raw = await request.text();
  if (raw.length > MAX_BODY) return empty(413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return empty(400);
  }
  if (!body || typeof body !== 'object' || !Array.isArray(body.events)) return empty(400);

  const now = Date.now();
  const id = match(body.visitor, /^[a-f0-9]{24}$/, 24);
  const visitor = id ? `b${id}` : dailyVisitor(secret, istDay(new Date(now)), ip, ua);
  const session = match(body.session, /^[a-f0-9]{16}$/, 16) ?? visitor;
  const src = attribute((body.from ?? {}) as Record<string, unknown>);
  const shared = [
    src.channel,
    src.source,
    src.medium,
    src.campaign,
    match(h.get('x-vercel-ip-country'), /^[A-Z]{2}$/, 2),
    match(h.get('x-vercel-ip-country-region'), /^[A-Z0-9]{1,3}$/, 3),
    text(decode(h.get('x-vercel-ip-city')), 80),
    match(body.timeZone, /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/, 40),
    match(body.language, /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/, 16),
    match(body.siteLanguage, /^(en|hi)$/, 2),
    device(ua),
    browser(ua),
    os(ua),
    match(body.screen, /^\d{2,5}x\d{2,5}$/, 11),
  ];

  const values: unknown[] = [];
  let rows = 0;
  for (const e of (body.events as Record<string, unknown>[]).slice(0, MAX_EVENTS)) {
    if (!e || typeof e !== 'object') continue;
    const kind = typeof e.kind === 'string' && Object.hasOwn(LABELS, e.kind) ? e.kind : null;
    const path = cleanPath(e.path);
    if (!kind || !path) continue;
    const label = LABELS[kind]!(e.label);
    if (NEEDS_LABEL.has(kind) && !label) continue;
    const age = typeof e.age === 'number' && e.age > 0 ? Math.min(e.age, 3_600_000) : 0;
    const value =
      typeof e.value === 'number' && Number.isFinite(e.value)
        ? Math.max(0, Math.min(e.value, 10_000_000))
        : null;
    const scroll =
      typeof e.scroll === 'number' && Number.isFinite(e.scroll)
        ? Math.round(Math.max(0, Math.min(e.scroll, 100)))
        : null;
    values.push(
      new Date(now - age).toISOString(),
      kind,
      visitor,
      session,
      id !== null && body.isNew === true,
      body.signedIn === true,
      path,
      ...shared,
      label,
      value,
      scroll === null ? null : JSON.stringify({ scroll }),
    );
    rows++;
  }
  if (!rows) return empty();

  const tuples = Array.from(
    { length: rows },
    (_, r) => `(${Array.from({ length: COLUMN_COUNT }, (_, c) => `$${r * COLUMN_COUNT + c + 1}`).join(',')})`,
  );
  await ensureSchema(db);
  await db.query(`insert into ${TABLE} (${COLUMNS}) values ${tuples.join(',')}`, values);
  if (Math.random() < 0.005) await purge(db);
  return empty();
}

export async function purge(db: Db) {
  await db.query(`delete from ${TABLE} where at < now() - make_interval(days => $1)`, [KEEP_DAYS]);
}
