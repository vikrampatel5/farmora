/** Turning what a browser sends into clean, bounded, anonymous values. */
import { createHmac } from 'node:crypto';

const BOT =
  /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|^whatsapp|python|curl|wget|java\/|go-http|okhttp|axios|node-fetch|monitor|uptime|vercel-|gptbot|perplexity-user|chatgpt-user/i;

export const isBot = (ua: string) => !ua.trim() || BOT.test(ua);

export function device(ua: string): string {
  if (/iPad|Tablet/.test(ua) || (ua.includes('Android') && !ua.includes('Mobile'))) return 'Tablet';
  return /Mobi|iPhone|Android/.test(ua) ? 'Phone' : 'Computer';
}

export function browser(ua: string): string {
  // In-app browsers first: they also carry Chrome or Safari in their name.
  if (/Instagram/.test(ua)) return 'Instagram app';
  if (/FBAN|FBAV/.test(ua)) return 'Facebook app';
  if (/Edg(A|iOS)?\//.test(ua)) return 'Edge';
  if (/OPR\/|Opera/.test(ua)) return 'Opera';
  if (/SamsungBrowser/.test(ua)) return 'Samsung Internet';
  if (/UCBrowser/.test(ua)) return 'UC Browser';
  if (/MiuiBrowser/.test(ua)) return 'Mi Browser';
  if (/Firefox\/|FxiOS\//.test(ua)) return 'Firefox';
  if (/CriOS\/|Chrome\//.test(ua)) return 'Chrome';
  if (/Safari\//.test(ua)) return 'Safari';
  return 'Other';
}

export function os(ua: string): string {
  if (/Windows/.test(ua)) return 'Windows';
  if (/iPhone|iPad|iPod/.test(ua)) return 'iOS';
  if (/Android/.test(ua)) return 'Android';
  if (/CrOS/.test(ua)) return 'ChromeOS';
  if (/Mac OS X|Macintosh/.test(ua)) return 'macOS';
  if (/Linux/.test(ua)) return 'Linux';
  return 'Other';
}

/** Trimmed printable text within a length, or null. */
export function text(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const s = v.replace(/\p{C}/gu, '').trim().slice(0, max);
  return s || null;
}

export function match(v: unknown, re: RegExp, max: number): string | null {
  const s = text(v, max + 1);
  return s && s.length <= max && re.test(s) ? s : null;
}

/** Drops the query string and hides ids, so an order page never names an order. */
export function cleanPath(v: unknown): string | null {
  const p = text(v, 300)?.split(/[?#]/)[0];
  if (!p || !p.startsWith('/') || p.startsWith('//')) return null;
  const s = p
    .replace(/^\/account\/orders\/[^/]+/, '/account/orders/:id')
    .replace(/\/{2,}/g, '/')
    .replace(/(.)\/$/, '$1');
  return s.slice(0, 120);
}

/** What someone typed in search, unless it looks like an email, phone number or other long number. */
export function cleanSearch(v: unknown): string | null {
  const s = text(v, 60)?.toLowerCase().replace(/\s+/g, ' ');
  return !s || s.includes('@') || (s.match(/\d/g)?.length ?? 0) >= 6 ? null : s;
}

const HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const TAG = /^[\p{L}\p{N}][\p{L}\p{N} ._+-]*$/u;

const SEARCH = /(^|\.)(google|bing|duckduckgo|yahoo|ecosia|brave|yandex|baidu)\./;
const AI =
  /(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/;
const SOCIAL =
  /(^|\.)(facebook\.com|instagram\.com|t\.co|x\.com|twitter\.com|youtube\.com|youtu\.be|linkedin\.com|lnkd\.in|pinterest\.[a-z.]+|reddit\.com|threads\.(net|com)|quora\.com|sharechat\.com)$/;
const CHAT = /(^|\.)(whatsapp\.com|wa\.me|t\.me|telegram\.org)$/;
const MAIL =
  /(^|\.)(mail\.google\.com|gm\.android\.google\.com|outlook\.(live|office)\.com|mail\.yahoo\.com)$/;

export interface Attribution {
  channel: string;
  source: string;
  medium: string | null;
  campaign: string | null;
}

/** Sorts a visit into a channel from its link tags first, then the site that linked here. */
export function attribute(raw: {
  referrer?: unknown;
  source?: unknown;
  medium?: unknown;
  campaign?: unknown;
}): Attribution {
  const host = match(typeof raw.referrer === 'string' ? raw.referrer.toLowerCase() : null, HOST, 100);
  const tag = match(raw.source, TAG, 60)?.toLowerCase() ?? null;
  const medium = match(raw.medium, TAG, 40)?.toLowerCase() ?? null;
  const campaign = match(raw.campaign, TAG, 80);
  const source = tag ?? host?.replace(/^(www|m|l|lm|out)\./, '') ?? 'Direct';
  const hint = tag ?? '';

  let channel: string;
  if (medium && /^(cpc|ppc|paid|paidsocial|paid_social|paid-social|display|ads?)$/.test(medium))
    channel = 'Paid ads';
  else if (/whatsapp|telegram/.test(hint) || (!tag && host && CHAT.test(host))) channel = 'WhatsApp & chat';
  else if (medium === 'email' || /newsletter/.test(hint) || (!tag && host && MAIL.test(host)))
    channel = 'Email';
  else if (medium && /^(qr|print|offline|packaging)$/.test(medium)) channel = 'QR & print';
  else if (/chatgpt|perplexity|claude|gemini|copilot/.test(hint) || (!tag && host && AI.test(host)))
    channel = 'AI assistants';
  else if (
    medium === 'social' ||
    /^(facebook|fb|instagram|ig|x|twitter|youtube|linkedin|pinterest|reddit|threads|quora)$/.test(hint) ||
    (!tag && host && SOCIAL.test(host))
  )
    channel = 'Social media';
  else if (medium === 'organic' || (!tag && host && SEARCH.test(host))) channel = 'Search engines';
  else if (tag) channel = 'Campaign links';
  else channel = host ? 'Other websites' : 'Direct';
  return { channel, source, medium, campaign };
}

/**
 * For browsers that ask not to be recognised: a code from the connection and browser that changes
 * at midnight, so the person counts once a day. The IP address itself is never stored.
 */
export function dailyVisitor(secret: string, day: string, ip: string, ua: string): string {
  return 'd' + createHmac('sha256', `${secret}:${day}`).update(`${ip}\0${ua}`).digest('hex').slice(0, 20);
}

export const istDay = (d = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d);
