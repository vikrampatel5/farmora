import { clsx } from 'clsx';
import { money, percentOff } from '@/lib/format';

export function Price({
  price,
  mrp,
  size = 'md',
  className,
}: {
  price: number;
  mrp?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const off = mrp ? percentOff(price, mrp) : 0;
  return (
    <span className={clsx('inline-flex flex-wrap items-baseline gap-x-2', className)}>
      <span
        className={clsx(
          'font-bold text-forest tabular-nums',
          { sm: 'text-base', md: 'text-lg', lg: 'text-3xl' }[size],
        )}
      >
        {money(price)}
      </span>
      {off > 0 && (
        <>
          <s className="text-sm text-muted tabular-nums">
            <span className="sr-only">MRP </span>
            {money(mrp!)}
          </s>
          <span className="text-xs font-bold text-leaf-700">{off}% off</span>
        </>
      )}
    </span>
  );
}
