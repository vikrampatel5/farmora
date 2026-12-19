import { Link } from 'react-router';
import { ButtonLink } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAddresses, useOrders, useSubscriptions, useWallet } from '@/features/account/hooks';
import { formatDateTime } from '@/lib/dates';
import { money } from '@/lib/format';
import { Panel, StatusPill } from './shared';

export default function OverviewPage() {
  const orders = useOrders();
  const wallet = useWallet();
  const addresses = useAddresses();
  const subs = useSubscriptions();
  const latest = orders.data?.items[0];
  const stats = [
    { label: 'Orders', value: orders.data?.totalItems, to: '/account/orders' },
    { label: 'Reward points', value: wallet.data?.points, to: '/account/wallet' },
    {
      label: 'Active baskets',
      value: subs.data?.filter((s) => s.status === 'ACTIVE').length,
      to: '/account/subscriptions',
    },
    { label: 'Saved addresses', value: addresses.data?.length, to: '/account/addresses' },
  ];
  return (
    <div className="space-y-6">
      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label}>
            <Link
              to={s.to}
              className="block rounded-3xl border border-line bg-white p-5 transition hover:border-leaf"
            >
              <span className="text-xs font-bold tracking-[0.12em] text-leaf-700 uppercase">{s.label}</span>
              {s.value === undefined ? (
                <Skeleton className="mt-2 h-9 w-12" />
              ) : (
                <span className="mt-1 block font-display text-4xl text-forest">{s.value}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
      <Panel
        title="Latest order"
        action={
          <Link to="/account/orders" className="link-underline">
            All orders
          </Link>
        }
      >
        {orders.isLoading ? (
          <Skeleton className="h-20 rounded-2xl" />
        ) : latest ? (
          <Link
            to={`/account/orders/${latest.id}`}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line p-4 hover:border-leaf"
          >
            <span>
              <span className="block font-semibold text-forest">{latest.orderNumber}</span>
              <span className="text-sm text-muted">
                {formatDateTime(latest.createdAt)} · {latest.items.length} products ·{' '}
                {money(latest.pricing.total)}
              </span>
            </span>
            <span className="flex items-center gap-3">
              <StatusPill status={latest.status} />
              <Icon name="chevron" size={18} className="text-muted" />
            </span>
          </Link>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-muted">No orders yet. Your first fresh basket is a few taps away.</p>
            <ButtonLink to="/shop">Start shopping</ButtonLink>
          </div>
        )}
      </Panel>
      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="Daily Basket">
          <p className="text-muted">
            Set up a repeat basket and we'll plan your deliveries around your week.
          </p>
          <ButtonLink to="/daily-basket" variant="secondary" className="mt-4">
            {subs.data?.length ? 'Create another basket' : 'Build your basket'}
          </ButtonLink>
        </Panel>
        <Panel title="Need help?">
          <p className="text-muted">Questions about an order, quality or your basket? We're here.</p>
          <ButtonLink to="/account/support" variant="secondary" className="mt-4">
            Contact support
          </ButtonLink>
        </Panel>
      </div>
    </div>
  );
}
