/**
 * First-party visitor counting for the private traffic dashboard (/admin/traffic).
 *
 * The browser keeps a random visitor code (so one person is counted once, not once per visit) and
 * the current visit: its code, start and the link that led here. No cookies, names, emails,
 * addresses or IP addresses. Location, device and browser are worked out on the server.
 *
 * Browsers that send Do Not Track or Global Privacy Control get no code; the server counts them once
 * a day instead. Turning counting off (privacy page, or ?notrack=1 on any link) sends nothing at all.
 */
const ENDPOINT = '/api/visits';
const VISITOR_KEY = 'farmora:visitor';
const VISIT_KEY = 'farmora:visit';
export const OPT_OUT_KEY = 'farmora:no-analytics';
/** A visit ends after half an hour without activity, the usual definition. */
const VISIT_GAP = 30 * 60_000;
/** Time counts as active only within a minute of a touch, scroll or key press. */
const IDLE_AFTER = 60_000;

export type EventKind =
  | 'page'
  | 'engage'
  | 'quick_view'
  | 'search'
  | 'add_to_cart'
  | 'remove_from_cart'
  | 'begin_checkout'
  | 'order'
  | 'order_item'
  | 'pin_check'
  | 'sign_up'
  | 'login'
  | 'whatsapp'
  | 'newsletter'
  | 'install'
  | 'not_found'
  | 'vital'
  | 'error';

interface Detail {
  label?: string;
  value?: number;
  scroll?: number;
}
interface Visit {
  id: string;
  last: number;
  isNew: boolean;
  from: { referrer?: string; source?: string; medium?: string; campaign?: string };
}

const hex = (bytes: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, '0')).join('');

const read = <T>(key: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked: the visit still counts, it just isn't remembered */
  }
};

export const isOptedOut = () => read<boolean>(OPT_OUT_KEY) === true;

export function setOptedOut(out: boolean) {
  write(OPT_OUT_KEY, out);
  if (!out) return;
  queue = [];
  try {
    localStorage.removeItem(VISITOR_KEY);
    localStorage.removeItem(VISIT_KEY);
  } catch {
    /* nothing stored */
  }
}

/** Leaves this browser out of the numbers unless its owner already chose either way. */
export function excludeByDefault() {
  if (read<boolean>(OPT_OUT_KEY) === null) setOptedOut(true);
}

const prefersNoRecognition = () => {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  return n.globalPrivacyControl === true || n.doNotTrack === '1';
};

const enabled = () => typeof window !== 'undefined' && !navigator.webdriver && !isOptedOut();

/** The outside site and link tags that brought this visit. Ad click ids count as paid ads. */
export function arrival(search: string, referrer: string, host: string): Visit['from'] {
  const p = new URLSearchParams(search);
  const from: Visit['from'] = {};
  try {
    const r = new URL(referrer);
    // Links opened from inside an Android app arrive as android-app://com.whatsapp/
    if (r.protocol === 'android-app:') from.referrer = r.host.split('.').reverse().join('.');
    else if (r.host !== host) from.referrer = r.hostname;
  } catch {
    /* no referrer */
  }
  const source = p.get('utm_source') ?? p.get('ref');
  if (source) from.source = source;
  const medium = p.get('utm_medium');
  if (medium) from.medium = medium;
  const campaign = p.get('utm_campaign');
  if (campaign) from.campaign = campaign;
  if (!from.medium && (p.has('gclid') || p.has('gbraid') || p.has('wbraid'))) {
    from.source ??= 'google';
    from.medium = 'cpc';
  }
  return from;
}

let memoryVisit: Visit | null = null;
let signedIn = false;
let queue: { kind: EventKind; path: string; at: number; detail: Detail }[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;

/** This visit and visitor, starting new ones when needed. */
function identify(now: number): { visitor: string | null; visit: Visit } {
  const anonymous = prefersNoRecognition();
  let visitor = anonymous ? null : read<string>(VISITOR_KEY);
  let visit = anonymous ? memoryVisit : (read<Visit>(VISIT_KEY) ?? memoryVisit);
  if (!visit || typeof visit.last !== 'number' || now - visit.last > VISIT_GAP) {
    visit = {
      id: hex(8),
      last: now,
      isNew: !visitor,
      from: arrival(location.search, document.referrer, location.host),
    };
  }
  visit = { ...visit, last: now };
  memoryVisit = visit;
  if (!anonymous) {
    if (!visitor) write(VISITOR_KEY, (visitor = hex(12)));
    write(VISIT_KEY, visit);
    // Storage blocked: a code that changes every page load would inflate the count, so send none.
    if (read<string>(VISITOR_KEY) !== visitor) visitor = null;
  }
  return { visitor, visit };
}

export function flush() {
  clearTimeout(timer);
  timer = undefined;
  if (!queue.length || !enabled()) return;
  const now = Date.now();
  const { visitor, visit } = identify(now);
  const events = queue
    .splice(0, 30)
    .map((e) => ({ kind: e.kind, path: e.path, age: now - e.at, ...e.detail }));
  let timeZone: string | undefined;
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    /* optional */
  }
  const body = JSON.stringify({
    visitor,
    session: visit.id,
    isNew: visit.isNew,
    signedIn,
    from: visit.from,
    timeZone,
    language: navigator.language,
    siteLanguage: document.documentElement.lang === 'hi' ? 'hi' : 'en',
    screen: `${window.screen.width}x${window.screen.height}`,
    events,
  });
  // Survives the page closing, never delays it, and failures are nobody's problem.
  if (!navigator.sendBeacon?.(ENDPOINT, body)) {
    fetch(ENDPOINT, { method: 'POST', body, keepalive: true }).catch(() => undefined);
  }
  if (queue.length) flush();
}

export function track(kind: EventKind, detail: Detail = {}, path = location.pathname) {
  if (!enabled()) return;
  queue.push({ kind, path, at: Date.now(), detail });
  if (document.visibilityState === 'hidden') flush();
  else timer ??= setTimeout(flush, 1_500);
}

let lastSearch = '';
/** Counts a search once, however many times the results redraw. */
export function trackSearch(term: string, results: number) {
  const t = term.trim().toLowerCase();
  if (t.length < 2 || t === lastSearch) return;
  lastSearch = t;
  track('search', { label: t, value: results });
}

export const setSignedIn = (v: boolean) => {
  signedIn = v;
};

/* ---------- Time on page and scroll depth ---------- */

let page: { path: string; active: number; deepest: number } | null = null;
let lastTick = 0;
let lastInput = 0;

function tick() {
  const now = Date.now();
  if (page && document.visibilityState === 'visible' && now - lastInput < IDLE_AFTER) {
    page.active += Math.min(now - lastTick, 10_000);
  }
  lastTick = now;
}

function measureScroll() {
  lastInput = Date.now();
  if (!page) return;
  const height = document.documentElement.scrollHeight;
  if (height > 0) page.deepest = Math.max(page.deepest, ((scrollY + innerHeight) / height) * 100);
}

function reportEngagement() {
  tick();
  if (!page || page.active < 1_000) return;
  track('engage', { value: page.active, scroll: Math.min(100, Math.round(page.deepest)) }, page.path);
  page.active = 0;
}

/** Counts a page view and starts timing the page. */
export function pageView(path: string) {
  reportEngagement();
  page = { path, active: 0, deepest: 0 };
  lastTick = lastInput = Date.now();
  track('page', {}, path);
  requestAnimationFrame(measureScroll);
}

/** Page left the site's public part (e.g. the dashboard): stop timing it. */
export function endPage() {
  reportEngagement();
  page = null;
}

let started = false;
/** Starts the listeners. Called once from main.tsx. */
export function startAnalytics() {
  if (started || typeof window === 'undefined') return;
  started = true;

  const choice = new URLSearchParams(location.search).get('notrack');
  if (choice === '1') setOptedOut(true);
  else if (choice === '0') setOptedOut(false);

  const input = () => {
    tick();
    lastInput = Date.now();
  };
  addEventListener('pointerdown', input, { passive: true });
  addEventListener('keydown', input, { passive: true });
  addEventListener('scroll', measureScroll, { passive: true });
  let beats = 0;
  setInterval(() => {
    tick();
    if (++beats % 12 === 0) reportEngagement();
  }, 5_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      reportEngagement();
      flush();
    } else {
      lastTick = lastInput = Date.now();
    }
  });
  addEventListener('pagehide', () => {
    reportEngagement();
    flush();
  });

  let errors = 0;
  addEventListener('error', (e) => reportError(e.message));
  addEventListener('unhandledrejection', (e) => {
    const reason: unknown = e.reason;
    reportError(reason instanceof Error ? reason.message : String(reason));
  });
  function reportError(message: string) {
    if (!message || /^Script error|ResizeObserver loop/.test(message) || ++errors > 5) return;
    track('error', { label: message });
  }

  if (enabled() && !location.pathname.startsWith('/admin')) {
    void import('web-vitals').then(
      ({ onCLS, onINP, onLCP }) => {
        const send = (m: { name: string; value: number }) =>
          track('vital', { label: m.name, value: Math.round(m.value * 1000) / 1000 });
        onLCP(send);
        onINP(send);
        onCLS(send);
      },
      () => undefined,
    );
  }
}
