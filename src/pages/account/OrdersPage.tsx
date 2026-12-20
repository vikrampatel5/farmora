import { Link } from 'react-router';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Skeleton } from '@/components/ui/Skeleton';
import { useOrders } from '@/features/account/hooks';
import { formatDateTime, formatDay } from '@/lib/dates';
import { money } from '@/lib/format';
import { Panel, StatusPill } from './shared';

export default function OrdersPage() {
  const { data, isLoading, isError, refetch } = useOrders();
  return (
    <Panel title="Order history">
      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !data?.items.length ? (
        <EmptyState
          icon="package"
          title="No orders yet."
          action={<ButtonLink to="/shop">Shop fresh produce</ButtonLink>}
        >
          When you place an order it will appear here with live tracking.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {data.items.map((o) => (
            <li key={o.id}>
              <Link
                to={`/account/orders/${o.id}`}
                className="flex flex-col gap-3 rounded-2xl border border-line p-4 transition hover:border-leaf sm:flex-row sm:items-center"
              >
                <div className="flex -space-x-3">
                  {o.items.slice(0, 3).map((i) => (
                    <Img
                      key={i.variantId}
                      src={i.image}
                      alt=""
                      maxWidth={320}
                      sizes="48px"
                      className="size-12 rounded-full border-2 border-white object-cover"
                    />
                  ))}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-forest">
                    {o.orderNumber} <span className="font-normal text-muted">· {money(o.pricing.total)}</span>
                  </p>
                  <p className="text-sm text-muted">
                    Placed {formatDateTime(o.createdAt)} · Slot {formatDay(o.slot.date)}, {o.slot.label}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusPill status={o.status} />
                  <Icon name="chevron" size={18} className="text-muted" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
