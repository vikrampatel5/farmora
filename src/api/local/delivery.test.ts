import { describe, expect, it } from 'vitest';
import { checkServiceability, listSlots } from './delivery';

describe('serviceability', () => {
  it('rejects malformed PIN codes', () => {
    expect(checkServiceability('12345').serviceable).toBe(false);
    expect(checkServiceability('012345').serviceable).toBe(false);
    expect(checkServiceability('abcdef').message).toMatch(/valid 6-digit/);
  });

  it('does not treat every valid PIN as serviceable', () => {
    const r = checkServiceability('560001');
    expect(r.serviceable).toBe(false);
    expect(r.message).toMatch(/don't deliver/);
  });

  it('knows same-day and scheduled-only zones', () => {
    expect(checkServiceability('482001')).toMatchObject({ serviceable: true, sameDayAvailable: true });
    expect(checkServiceability('483220')).toMatchObject({
      serviceable: true,
      sameDayAvailable: false,
      minimumOrder: 199,
    });
  });
});

describe('slots', () => {
  const nineAmIst = new Date('2026-12-18T03:30:00Z');

  it('returns nothing for unserviceable PINs', () => {
    expect(listSlots('560001', nineAmIst, {})).toEqual([]);
  });

  it('only opens same-day slots that start at least 3 hours from now', () => {
    const today = listSlots('482001', nineAmIst, {}).filter((s) => s.sameDay);
    expect(today.map((s) => [s.label, s.available])).toEqual([
      ['7 AM – 10 AM', false],
      ['10 AM – 1 PM', false],
      ['1 PM – 4 PM', true],
      ['4 PM – 7 PM', true],
    ]);
  });

  it('skips today entirely in scheduled-only zones', () => {
    const slots = listSlots('483220', nineAmIst, {});
    expect(slots.some((s) => s.date === '2026-12-18')).toBe(false);
    expect(slots[0]!.date).toBe('2026-12-19');
  });

  it('marks a slot unavailable once its capacity is booked', () => {
    const slots = listSlots('482001', nineAmIst, { '2026-12-19_07-10': 12, '2026-12-19_10-13': 11 });
    expect(slots.find((s) => s.id === '2026-12-19_07-10')).toMatchObject({ remaining: 0, available: false });
    expect(slots.find((s) => s.id === '2026-12-19_10-13')).toMatchObject({ remaining: 1, available: true });
  });
});
