import { useState } from 'react';
import { isDemo } from '@/api/client';
import { Icon } from '@/components/ui/Icon';

/** Always tells shoppers when nothing they do here is a real order. */
export function DemoBanner() {
  const [hidden, setHidden] = useState(() => sessionStorage.getItem('farmora:demo-banner') === 'hidden');
  if (!isDemo() || hidden) return null;
  return (
    <div className="border-b border-[#f0dfb8] bg-warn-bg text-warn-ink">
      <div className="container-page flex items-center justify-between gap-3 py-2 text-[0.8rem] sm:text-sm">
        <p className="flex items-center gap-2">
          <Icon name="info" size={16} className="shrink-0" />
          <span>
            <strong>Preview store.</strong> Prices and stock are samples, and orders are saved only in this
            browser. No payment is taken and nothing is delivered.
          </span>
        </p>
        <button
          type="button"
          className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-white/60"
          aria-label="Hide preview notice"
          onClick={() => {
            sessionStorage.setItem('farmora:demo-banner', 'hidden');
            setHidden(true);
          }}
        >
          <Icon name="close" size={16} />
        </button>
      </div>
    </div>
  );
}
