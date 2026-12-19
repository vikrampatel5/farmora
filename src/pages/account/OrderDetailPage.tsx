import { clsx } from 'clsx';
import { Link, useParams, useSearchParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '@/api/endpoints';
import { isDemo } from '@/api/client';
import { ApiError, errorMessage } from '@/api/errors';
import { qk } from '@/api/queryKeys';
import type { Order, OrderStatus } from '@/api/types';
import { PriceBreakdown } from '@/components/cart/CartSummary';
import { Button, ButtonLink } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { ErrorState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Notice } from '@/components/ui/Notice';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useOrder } from '@/features/account/hooks';
import { useCartActions } from '@/features/cart/hooks';
import { formatDateTime, formatDay } from '@/lib/dates';
import { money } from '@/lib/format';
import NotFoundPage from '../NotFoundPage';
import { Panel, STATUS_LABEL, StatusPill } from './shared';

const FLOW: OrderStatus[] = ['CONFIRMED', 'PROCESSING', 'PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED'];

function Timeline({ order }: { order: Order }) {
  if (order.status === 'CANCELLED') {
    return (
      <Notice tone="danger">
        This order was cancelled
        {order.statusHistory.at(-1) ? ` on ${formatDateTime(order.statusHistory.at(-1)!.at)}` : ''}.
      </Notice>
    );
  }
  const current = FLOW.indexOf(order.status);
  return (
    <ol className="grid gap-0 sm:grid-cols-5" aria-label="Order progress">
      {FLOW.map((s, i) => {
        const done = i <= current;
        const at = order.statusHistory.find((h) => h.status === s)?.at;
        return (
          <li
            key={s}
            aria-current={i === current ? 'step' : undefined}
            className="relative flex gap-3 pb-6 sm:flex-col sm:items-center sm:pb-0 sm:text-center"
          >
            {i < FLOW.length - 1 && (
              <span
                aria-hidden="true"
                className={clsx(
                  'absolute top-8 left-[15px] h-[calc(100%-2rem)] w-0.5 sm:top-[15px] sm:left-[calc(50%+18px)] sm:h-0.5 sm:w-[calc(100%-36px)]',
                  i < current ? 'bg-leaf' : 'bg-line',
                )}
              />
            )}
            <span
              className={clsx(
                'relative z-10 grid size-8 shrink-0 place-items-center rounded-full border-2',
                done ? 'border-leaf bg-leaf text-white' : 'border-line bg-white text-muted',
              )}
            >
              {done ? <Icon name="check" size={16} /> : <span className="text-xs font-bold">{i + 1}</span>}
            </span>
            <span className="sm:mt-2">
              <span className={clsx('block text-sm font-semibold', done ? 'text-forest' : 'text-muted')}>
                {STATUS_LABEL[s]}
              </span>
              {at && <span className="text-xs text-muted">{formatDateTime(at)}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default function OrderDetailPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const { data: order, isLoading, error, refetch } = useOrder(id);
  const qc = useQueryClient();
  const confirm = useConfirm();
  const toast = useToast();
  const { addMany } = useCartActions();

  const onOrder = (o: Order) => {
    qc.setQueryData(qk.order(o.id), o);
    qc.invalidateQueries({ queryKey: qk.orders });
  };
  const cancel = useMutation({
    mutationFn: () => ordersApi.cancel(id),
    onSuccess: (o) => {
      onOrder(o);
      qc.invalidateQueries({ queryKey: qk.productsAll });
      toast('Order cancelled');
    },
    onError: (e) => toast(errorMessage(e), { tone: 'error' }),
  });
  const advance = useMutation({ mutationFn: () => ordersApi.demoAdvance(id), onSuccess: onOrder });

  if (isLoading) return <Skeleton className="h-[480px] rounded-3xl" />;
  if (ApiError.is(error) && error.status === 404) return <NotFoundPage />;
  if (error || !order) return <ErrorState onRetry={() => refetch()} />;

  const cancellable = ['CREATED', 'PAYMENT_PENDING', 'CONFIRMED', 'PROCESSING'].includes(order.status);

  return (
    <div className="space-y-6">
      {params.get('placed') && (
        <div className="animate-fade-up rounded-3xl bg-forest p-6 text-white sm:p-8">
          <span className="grid size-12 place-items-center rounded-full bg-gold text-forest-900">
            <Icon name="check" size={24} />
          </span>
          <h2 className="mt-4 font-display text-3xl">Thank you! Your order is confirmed.</h2>
          <p className="mt-2 text-[#d7e1d5]">
            Order {order.orderNumber} is booked for{' '}
            {formatDay(order.slot.date, { weekday: 'long', day: 'numeric', month: 'long' })},{' '}
            {order.slot.label}.
          </p>
        </div>
      )}
      <Panel title={`Order ${order.orderNumber}`} action={<StatusPill status={order.status} />}>
        <p className="-mt-3 mb-6 text-sm text-muted">Placed {formatDateTime(order.createdAt)}</p>
        <Timeline order={order} />
        {order.demo && (
          <Notice tone="warn" className="mt-6">
            Preview order: saved only in this browser. Nothing will be packed or delivered.
            {isDemo() && order.status !== 'DELIVERED' && order.status !== 'CANCELLED' && (
              <>
                {' '}
                <button
                  type="button"
                  className="font-semibold underline underline-offset-4"
                  onClick={() => advance.mutate()}
                >
                  Simulate next step
                </button>
              </>
            )}
          </Notice>
        )}
      </Panel>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Panel title="Items">
          <ul className="divide-y divide-line">
            {order.items.map((i) => (
              <li key={i.variantId} className="flex items-center gap-3 py-3">
                <Img
                  src={i.image}
                  alt=""
                  maxWidth={320}
                  sizes="52px"
                  className="size-13 rounded-xl object-cover"
                />
                <div className="flex-1">
                  <Link
                    to={`/product/${i.productSlug}`}
                    className="font-semibold text-forest hover:underline"
                  >
                    {i.name}
                  </Link>
                  <p className="text-sm text-muted">
                    {i.variantLabel} · {i.quantity} × {money(i.unitPrice)} ·{' '}
                    <span className="font-mono text-xs">{i.sku}</span>
                  </p>
                </div>
                <span className="font-semibold tabular-nums">{money(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              variant="secondary"
              loading={addMany.isPending}
              onClick={() =>
                addMany.mutate({
                  items: order.items.map((i) => ({
                    productId: i.productId,
                    variantId: i.variantId,
                    quantity: i.quantity,
                  })),
                  label: 'Your previous order',
                })
              }
            >
              <Icon name="repeat" size={18} /> Buy again
            </Button>
            {cancellable && (
              <Button
                variant="danger"
                loading={cancel.isPending}
                onClick={async () => {
                  const ok = await confirm({
                    title: 'Cancel this order?',
                    message: `Order ${order.orderNumber} will be cancelled and its delivery slot released. This can't be undone.`,
                    confirmLabel: 'Cancel order',
                    cancelLabel: 'Keep order',
                    destructive: true,
                  });
                  if (ok) cancel.mutate();
                }}
              >
                Cancel order
              </Button>
            )}
            <ButtonLink to={`/account/support?order=${order.orderNumber}`} variant="ghost">
              Get help with this order
            </ButtonLink>
          </div>
        </Panel>
        <div className="space-y-6">
          <Panel title="Delivery">
            <p className="font-semibold text-forest">
              {formatDay(order.slot.date, { weekday: 'long', day: 'numeric', month: 'long' })} ·{' '}
              {order.slot.label}
            </p>
            <p className="mt-2 text-[0.95rem] text-muted">
              {order.address.name}, {order.address.line1}
              {order.address.landmark && `, ${order.address.landmark}`}, {order.address.city}{' '}
              {order.address.pin} · {order.address.phone}
            </p>
            {order.note && <p className="mt-2 text-sm text-muted">Note: {order.note}</p>}
          </Panel>
          <Panel title="Payment">
            <p className="mb-3 text-sm text-muted">
              {order.paymentMethod === 'COD' ? 'Cash on delivery' : 'Online'} ·{' '}
              {order.paymentStatus === 'PAID'
                ? 'Paid'
                : order.paymentStatus === 'PENDING'
                  ? 'Due on delivery'
                  : 'No payment due'}
            </p>
            <PriceBreakdown pricing={order.pricing} />
          </Panel>
        </div>
      </div>
    </div>
  );
}
