import { clsx } from 'clsx';
import { useMemo, useState } from 'react';
import type { DeliverySlot } from '@/api/types';
import { istDate, relativeDayLabel } from '@/lib/dates';

export function SlotPicker({
  slots,
  value,
  onChange,
}: {
  slots: DeliverySlot[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  const days = useMemo(() => [...new Set(slots.map((s) => s.date))], [slots]);
  const today = istDate(new Date());
  const firstAvailableDay = days.find((d) => slots.some((s) => s.date === d && s.available)) ?? days[0];
  const [day, setDay] = useState<string | undefined>(
    () => slots.find((s) => s.id === value)?.date ?? firstAvailableDay,
  );
  const activeDay = day ?? firstAvailableDay;
  const daySlots = slots.filter((s) => s.date === activeDay);

  return (
    <div>
      <div role="tablist" aria-label="Delivery day" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {days.map((d) => {
          const any = slots.some((s) => s.date === d && s.available);
          return (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={d === activeDay}
              onClick={() => setDay(d)}
              className={clsx(
                'min-w-24 shrink-0 rounded-2xl border px-3 py-2.5 text-center transition',
                d === activeDay
                  ? 'border-forest bg-forest text-white'
                  : 'border-line bg-white text-forest hover:border-leaf',
                !any && d !== activeDay && 'opacity-55',
              )}
            >
              <span className="block text-sm font-bold">{relativeDayLabel(d, today)}</span>
              <span className={clsx('text-xs', d === activeDay ? 'text-white/80' : 'text-muted')}>
                {any ? 'Slots open' : 'Full'}
              </span>
            </button>
          );
        })}
      </div>
      <fieldset className="mt-3">
        <legend className="sr-only">Time window</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {daySlots.map((s) => (
            <label
              key={s.id}
              className={clsx(
                'flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 transition has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold-700',
                !s.available && 'cursor-not-allowed bg-cream/60 opacity-60',
                value === s.id ? 'border-forest bg-sage' : 'border-line bg-white hover:border-leaf',
              )}
            >
              <span className="flex items-center gap-3">
                <input
                  type="radio"
                  name="slot"
                  value={s.id}
                  checked={value === s.id}
                  disabled={!s.available}
                  onChange={() => onChange(s.id)}
                  className="size-4 accent-forest"
                />
                <span>
                  <span className="block font-semibold text-forest">{s.label}</span>
                  {s.sameDay && <span className="text-xs font-bold text-leaf-700">Same-day</span>}
                </span>
              </span>
              <span
                className={clsx(
                  'text-xs font-semibold',
                  !s.available ? 'text-danger' : s.remaining <= 3 ? 'text-warn-ink' : 'text-muted',
                )}
              >
                {s.remaining === 0
                  ? 'Full'
                  : !s.available
                    ? 'Too soon'
                    : s.remaining <= 3
                      ? `${s.remaining} left`
                      : 'Available'}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
