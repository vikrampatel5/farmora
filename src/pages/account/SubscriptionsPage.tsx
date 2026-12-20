import { Link } from 'react-router';
import { errorMessage } from '@/api/errors';
import type { Subscription } from '@/api/types';
import { Button, ButtonLink } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Notice } from '@/components/ui/Notice';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useSubscriptionAction, useSubscriptions } from '@/features/account/hooks';
import { useProducts } from '@/features/catalog/hooks';
import { formatDateTime, formatDay, WEEKDAYS } from '@/lib/dates';
import { money } from '@/lib/format';
import { Panel } from './shared';

const FREQ = { DAILY: 'Every day', ALTERNATE_DAYS: 'Every other day', WEEKLY: 'Weekly' } as const;

function SubscriptionCard({ sub }: { sub: Subscription }) {
  const action = useSubscriptionAction();
  const confirm = useConfirm();
  const toast = useToast();
  const { data: products } = useProducts({ size: 100 });
  const run = (a: 'pause' | 'resume' | 'skipNext' | 'cancel', msg: string) =>
    action.mutate(
      { id: sub.id, action: a },
      { onSuccess: () => toast(msg), onError: (e) => toast(errorMessage(e), { tone: 'error' }) },
    );
  const statusTone =
    sub.status === 'ACTIVE'
      ? 'bg-sage text-forest'
      : sub.status === 'PAUSED'
        ? 'bg-warn-bg text-warn-ink'
        : 'bg-[#f3e6e4] text-danger';

  return (
    <li className="rounded-3xl border border-line p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="display text-2xl">{sub.name}</h3>
          <p className="text-sm text-muted">
            {FREQ[sub.frequency]}
            {sub.frequency === 'WEEKLY' && ` on ${WEEKDAYS[sub.weekday]}s`} · {sub.slotLabel} · about{' '}
            {money(sub.estimatedTotal)} each time
          </p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusTone}`}>
          {sub.status === 'ACTIVE' ? 'Active' : sub.status === 'PAUSED' ? 'Paused' : 'Cancelled'}
        </span>
      </div>
      {sub.status === 'ACTIVE' && sub.nextDelivery && (
        <p className="mt-4 rounded-2xl bg-cream px-4 py-3 text-[0.95rem]">
          Next basket:{' '}
          <strong className="text-forest">
            {formatDay(sub.nextDelivery, { weekday: 'long', day: 'numeric', month: 'long' })}
          </strong>
        </p>
      )}
      <p className="mt-4 text-sm text-[#4e5f52]">
        {sub.items
          .map((i) => {
            const p = products?.items.find((x) => x.id === i.productId);
            const v = p?.variants.find((x) => x.id === i.variantId);
            return p ? `${p.name} ${v?.label ?? ''} × ${i.quantity}` : null;
          })
          .filter(Boolean)
          .join(' · ')}
      </p>
      {sub.status !== 'CANCELLED' && (
        <div className="mt-5 flex flex-wrap gap-2">
          {sub.status === 'ACTIVE' ? (
            <>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => run('skipNext', 'Next delivery skipped')}
                disabled={action.isPending}
              >
                Skip next delivery
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => run('pause', 'Basket paused')}
                disabled={action.isPending}
              >
                Pause
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => run('resume', 'Basket resumed')} disabled={action.isPending}>
              Resume
            </Button>
          )}
          <ButtonLink size="sm" variant="outline" to={`/daily-basket?edit=${sub.id}`}>
            Edit basket
          </ButtonLink>
          <Button
            size="sm"
            variant="ghost"
            className="text-danger"
            onClick={async () => {
              if (
                await confirm({
                  title: 'Cancel this basket?',
                  message: `“${sub.name}” will stop and no further deliveries will be planned.`,
                  confirmLabel: 'Cancel basket',
                  cancelLabel: 'Keep it',
                  destructive: true,
                })
              )
                run('cancel', 'Basket cancelled');
            }}
          >
            Cancel
          </Button>
        </div>
      )}
      {sub.history.length > 0 && (
        <details className="mt-4 text-sm">
          <summary className="font-semibold text-forest">History</summary>
          <ul className="mt-2 space-y-1 text-muted">
            {sub.history.map((h, i) => (
              <li key={i}>
                {formatDateTime(h.at)} · {h.event}
              </li>
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

export default function SubscriptionsPage() {
  const { data, isLoading, isError, refetch } = useSubscriptions();
  return (
    <Panel
      title="Repeat baskets"
      action={
        <ButtonLink to="/daily-basket" size="sm">
          New basket
        </ButtonLink>
      }
    >
      {isLoading ? (
        <Skeleton className="h-48 rounded-3xl" />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : !data?.length ? (
        <EmptyState
          icon="repeat"
          title="No repeat baskets yet."
          action={<ButtonLink to="/daily-basket">Build your Daily Basket</ButtonLink>}
        >
          Choose your essentials once and get them delivered on your schedule.
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {data.map((s) => (
            <SubscriptionCard key={s.id} sub={s} />
          ))}
        </ul>
      )}
      <Notice className="mt-6">
        Repeat baskets plan your deliveries. Orders are not yet generated or charged automatically; that
        switches on once online payments and mandates are set up.{' '}
        <Link to="/support" className="underline">
          Learn more
        </Link>
      </Notice>
    </Panel>
  );
}
