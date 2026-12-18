import type { Pricing } from '@/api/types';
import { money } from '@/lib/format';

export function FreeDeliveryProgress({ pricing }: { pricing: Pricing }) {
  const pct = Math.min(100, (pricing.subtotal / pricing.freeDeliveryThreshold) * 100);
  const unlocked = pricing.subtotal > 0 && pricing.amountToFreeDelivery === 0;
  return (
    <div className="rounded-2xl bg-sage px-4 py-3">
      <p className="text-sm font-medium text-forest">
        {pricing.subtotal === 0
          ? `Free delivery on baskets above ${money(pricing.freeDeliveryThreshold)}.`
          : unlocked
            ? 'Your basket has unlocked free delivery.'
            : `Add ${money(pricing.amountToFreeDelivery)} more for free delivery.`}
      </p>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#d4dfcb]"
        role="progressbar"
        aria-label="Progress to free delivery"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
      >
        <div
          className="h-full rounded-full bg-leaf transition-[width] duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function PriceBreakdown({ pricing, compact }: { pricing: Pricing; compact?: boolean }) {
  const row = 'flex justify-between gap-3 py-1.5 text-[0.95rem]';
  const savings = Math.max(0, pricing.mrpTotal - pricing.subtotal) + pricing.discount;
  return (
    <dl className={compact ? 'text-sm' : ''}>
      <div className={row}>
        <dt className="text-muted">Items ({pricing.itemCount})</dt>
        <dd className="font-semibold tabular-nums">{money(pricing.subtotal)}</dd>
      </div>
      {pricing.discount > 0 && (
        <div className={row}>
          <dt className="text-muted">Promo {pricing.couponCode}</dt>
          <dd className="font-semibold text-leaf-700 tabular-nums">−{money(pricing.discount)}</dd>
        </div>
      )}
      <div className={row}>
        <dt className="text-muted">Delivery</dt>
        <dd className="font-semibold tabular-nums">
          {pricing.deliveryFee ? money(pricing.deliveryFee) : <span className="text-leaf-700">Free</span>}
        </dd>
      </div>
      <div className={row}>
        <dt className="text-muted">Handling & packaging</dt>
        <dd className="font-semibold tabular-nums">{money(pricing.handlingFee)}</dd>
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-dashed border-line pt-3">
        <dt className="font-semibold text-forest">Total to pay</dt>
        <dd className="text-xl font-bold text-forest tabular-nums">{money(pricing.total)}</dd>
      </div>
      {savings > 0 && (
        <p className="mt-1 text-right text-sm font-semibold text-leaf-700">
          You save {money(savings)} on this basket
        </p>
      )}
    </dl>
  );
}
