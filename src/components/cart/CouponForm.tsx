import { useState, type FormEvent } from 'react';
import { errorMessage } from '@/api/errors';
import type { Cart } from '@/api/types';
import { Icon } from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { useCartActions } from '@/features/cart/hooks';

export function CouponForm({ cart }: { cart: Cart }) {
  const { applyCoupon, removeCoupon } = useCartActions();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (cart.couponCode) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-leaf bg-[#f4f8f0] px-3.5 py-2.5 text-sm">
        <span className="flex items-center gap-2 text-forest">
          <Icon name="tag" size={16} />
          <span>
            <strong>{cart.couponCode}</strong> applied
          </span>
        </span>
        <button
          type="button"
          className="font-semibold text-danger underline-offset-4 hover:underline"
          onClick={() => removeCoupon.mutate()}
        >
          Remove
        </button>
      </div>
    );
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return setError('Enter a promo code.');
    setError(null);
    applyCoupon.mutate(code, {
      onSuccess: (c) => {
        setCode('');
        toast(c.couponMessage ?? 'Promo code applied');
      },
      onError: (err) => setError(errorMessage(err)),
    });
  };

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="promo" className="sr-only">
        Promo code
      </label>
      <div className="flex gap-2">
        <input
          id="promo"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Promo code"
          autoComplete="off"
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? 'promo-err' : 'promo-hint'}
          className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3.5 text-sm tracking-wider uppercase focus:border-leaf focus:ring-3 focus:ring-leaf/25 focus:outline-none"
        />
        <button
          type="submit"
          disabled={applyCoupon.isPending}
          className="h-11 rounded-xl border border-forest px-4 text-sm font-bold text-forest transition hover:bg-forest hover:text-white disabled:opacity-60"
        >
          Apply
        </button>
      </div>
      {error ? (
        <p id="promo-err" role="alert" className="mt-1.5 text-xs font-semibold text-danger">
          {error}
        </p>
      ) : (
        <p id="promo-hint" className="mt-1.5 text-xs text-muted">
          Try FARM10 (min ₹299) or FRESH50 (min ₹399).
        </p>
      )}
    </form>
  );
}
