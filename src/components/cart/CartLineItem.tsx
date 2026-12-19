import { Link } from 'react-router';
import type { CartLine } from '@/api/types';
import { Img } from '@/components/ui/Img';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { useCartActions } from '@/features/cart/hooks';
import { money } from '@/lib/format';

export function CartLineItem({ line, onNavigate }: { line: CartLine; onNavigate?: () => void }) {
  const { update, remove } = useCartActions();
  return (
    <li className="flex gap-3 border-b border-line py-4 last:border-0">
      <Img
        src={line.image}
        alt=""
        maxWidth={320}
        sizes="72px"
        className="size-18 shrink-0 rounded-xl object-cover"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              to={`/product/${line.productSlug}`}
              onClick={onNavigate}
              className="font-semibold text-forest hover:underline"
            >
              {line.name}
            </Link>
            <p className="text-sm text-muted">
              {line.variantLabel} · {money(line.unitPrice)} each
            </p>
          </div>
          <p className="font-bold text-forest tabular-nums">{money(line.lineTotal)}</p>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <QuantityStepper
            size="sm"
            label={`${line.name} ${line.variantLabel}`}
            value={line.quantity}
            max={line.maxQuantity}
            onChange={(q) => update.mutate({ lineId: line.id, quantity: q })}
          />
          <button
            type="button"
            className="text-sm text-muted underline-offset-4 hover:text-danger hover:underline"
            onClick={() => remove.mutate(line.id)}
          >
            Remove<span className="sr-only"> {line.name}</span>
          </button>
        </div>
        {line.quantity >= line.maxQuantity && (
          <p className="mt-1 text-xs text-warn-ink">That's all we have for now.</p>
        )}
      </div>
    </li>
  );
}
