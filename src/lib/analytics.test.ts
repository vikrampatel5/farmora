import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let sent: Record<string, unknown>[] = [];
type Mod = typeof import('./analytics');
let a: Mod;

beforeEach(async () => {
  vi.useFakeTimers({ now: new Date('2026-12-22T06:00:00Z') });
  sent = [];
  Object.defineProperty(navigator, 'sendBeacon', {
    configurable: true,
    value: (_url: string, body: string) => {
      sent.push(JSON.parse(body) as Record<string, unknown>);
      return true;
    },
  });
  vi.resetModules();
  a = await import('./analytics');
});
afterEach(() => {
  vi.useRealTimers();
  Object.defineProperty(navigator, 'doNotTrack', { configurable: true, value: null });
});

describe('visitor counting', () => {
  it('keeps one visitor code and starts a new visit after half an hour away', () => {
    a.track('page');
    vi.advanceTimersByTime(2_000);
    a.track('page');
    vi.advanceTimersByTime(2_000);
    vi.advanceTimersByTime(31 * 60_000);
    a.track('page');
    vi.advanceTimersByTime(2_000);
    expect(sent).toHaveLength(3);
    expect(new Set(sent.map((s) => s.visitor)).size).toBe(1);
    expect(sent[0]!.session).toBe(sent[1]!.session);
    expect(sent[2]!.session).not.toBe(sent[0]!.session);
    expect(sent.map((s) => s.isNew)).toEqual([true, true, false]);
  });

  it('sends nothing and forgets the code after opting out', () => {
    a.track('page');
    a.flush();
    a.setOptedOut(true);
    a.track('page');
    vi.advanceTimersByTime(5_000);
    expect(sent).toHaveLength(1);
    expect(localStorage.getItem('farmora:visitor')).toBeNull();
  });

  it('keeps no code for browsers that send Do Not Track', () => {
    Object.defineProperty(navigator, 'doNotTrack', { configurable: true, value: '1' });
    a.track('page');
    a.flush();
    expect(sent[0]!.visitor).toBeNull();
    expect(localStorage.getItem('farmora:visitor')).toBeNull();
  });

  it('counts a repeated search once', () => {
    a.trackSearch('Tomato', 1);
    a.trackSearch('tomato ', 1);
    a.flush();
    expect(sent[0]!.events).toHaveLength(1);
  });

  it('leaves the owner out by default but respects their own choice', () => {
    a.excludeByDefault();
    expect(a.isOptedOut()).toBe(true);
    a.setOptedOut(false);
    a.excludeByDefault();
    expect(a.isOptedOut()).toBe(false);
  });
});

describe('arrival', () => {
  it('reads tags, outside sites, app links and ad clicks', () => {
    expect(a.arrival('?utm_source=whatsapp&utm_campaign=diwali', '', 'shop.in')).toEqual({
      source: 'whatsapp',
      campaign: 'diwali',
    });
    expect(a.arrival('', 'https://www.google.com/', 'shop.in')).toEqual({ referrer: 'www.google.com' });
    expect(a.arrival('', 'https://shop.in/cart', 'shop.in')).toEqual({});
    expect(a.arrival('', 'android-app://com.whatsapp/', 'shop.in')).toEqual({ referrer: 'whatsapp.com' });
    expect(a.arrival('?gclid=x', 'https://www.google.com/', 'shop.in')).toMatchObject({
      source: 'google',
      medium: 'cpc',
    });
  });
});
