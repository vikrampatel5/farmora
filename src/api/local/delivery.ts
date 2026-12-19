import { deliveryRules, deliveryZones, slotWindows } from '@/data/seed';
import { addDays, istDate, istHour } from '@/lib/dates';
import type { DeliverySlot, Serviceability } from '../types';

export function checkServiceability(pin: string): Serviceability {
  if (!/^[1-9][0-9]{5}$/.test(pin)) {
    return {
      pin,
      serviceable: false,
      zoneName: null,
      sameDayAvailable: false,
      minimumOrder: 0,
      message: 'Enter a valid 6-digit PIN code.',
    };
  }
  const zone = deliveryZones.find((z) => z.pinPrefixes.some((p) => pin.startsWith(p)));
  if (!zone) {
    return {
      pin,
      serviceable: false,
      zoneName: null,
      sameDayAvailable: false,
      minimumOrder: 0,
      message: `We don't deliver to ${pin} yet. We're starting with selected areas of Jabalpur, Madhya Pradesh.`,
    };
  }
  return {
    pin,
    serviceable: true,
    zoneName: zone.name,
    sameDayAvailable: zone.sameDay,
    minimumOrder: zone.minimumOrder,
    message: zone.sameDay
      ? `Great news — we deliver to ${pin}, including same-day slots.`
      : `We deliver to ${pin} on scheduled days.`,
  };
}

export function listSlots(pin: string, now: Date, bookings: Record<string, number>): DeliverySlot[] {
  const area = checkServiceability(pin);
  if (!area.serviceable) return [];
  const today = istDate(now);
  const hour = istHour(now);
  const slots: DeliverySlot[] = [];
  for (let d = 0; d <= deliveryRules.daysAhead; d++) {
    const date = addDays(today, d);
    const sameDay = d === 0;
    if (sameDay && !area.sameDayAvailable) continue;
    for (const w of slotWindows) {
      const id = `${date}_${w.key}`;
      const remaining = Math.max(0, deliveryRules.slotCapacity - (bookings[id] ?? 0));
      const tooSoon = sameDay && hour + deliveryRules.sameDayLeadHours > w.startHour;
      slots.push({
        id,
        date,
        label: w.label,
        startHour: w.startHour,
        endHour: w.endHour,
        capacity: deliveryRules.slotCapacity,
        remaining,
        available: remaining > 0 && !tooSoon,
        sameDay,
      });
    }
  }
  return slots;
}
