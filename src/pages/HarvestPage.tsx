import { Link } from 'react-router';
import type { Batch } from '@/api/types';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { ErrorState } from '@/components/ui/EmptyState';
import { Img } from '@/components/ui/Img';
import { Notice } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';
import { Seo } from '@/components/ui/Seo';
import { Skeleton } from '@/components/ui/Skeleton';
import { useBatches } from '@/features/catalog/hooks';

export function BatchStatus({ batch }: { batch: Batch }) {
  if (batch.verified)
    return (
      <span className="rounded-full bg-sage px-2.5 py-1 text-xs font-bold text-forest">Verified batch</span>
    );
  return (
    <span className="rounded-full bg-warn-bg px-2.5 py-1 text-xs font-bold text-warn-ink">
      Sample record · not verified
    </span>
  );
}

export default function HarvestPage() {
  const { data, isLoading, isError, refetch } = useBatches();
  return (
    <div className="container-page py-8 md:py-12">
      <Seo
        title="Harvest & batch records"
        description="Trace FARMORA produce from harvest batch to your basket."
      />
      <Breadcrumbs items={[{ label: 'Our farms', to: '/farms' }, { label: 'Harvest records' }]} />
      <PageHeader
        eyebrow="Seasonal by nature"
        title="Harvest & batch records."
        intro="Every FARMORA batch will carry a number that links your order to the farm, harvest date and quality check behind it."
      />
      <Notice tone="warn" className="mb-8">
        The records below are illustrative placeholders. Batch numbers, harvest dates and farm assignments are
        not verified traceability data.
      </Notice>
      {isLoading ? (
        <div className="grid gap-5 md:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-40 rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data!.map((b) => (
            <li key={b.batchNumber}>
              <Link
                to={`/harvest/${b.batchNumber}`}
                className="flex gap-4 rounded-2xl border border-line bg-white p-4 transition hover:border-leaf hover:shadow-card"
              >
                <Img
                  src={b.image}
                  alt=""
                  maxWidth={320}
                  sizes="80px"
                  className="size-20 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0">
                  <p className="font-mono text-xs text-muted">{b.batchNumber}</p>
                  <p className="mt-0.5 font-semibold text-forest">{b.productName}</p>
                  <p className="text-sm text-muted">Origin: {b.originLabel}</p>
                  <div className="mt-2">
                    <BatchStatus batch={b} />
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
