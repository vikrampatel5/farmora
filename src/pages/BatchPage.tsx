import { Link, useParams } from 'react-router';
import { ApiError } from '@/api/errors';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { ButtonLink } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/EmptyState';
import { Img } from '@/components/ui/Img';
import { Notice } from '@/components/ui/Notice';
import { Seo } from '@/components/ui/Seo';
import { Skeleton } from '@/components/ui/Skeleton';
import { useBatch } from '@/features/catalog/hooks';
import { formatDay } from '@/lib/dates';
import { BatchStatus } from './HarvestPage';
import NotFoundPage from './NotFoundPage';

const TRACE = ['Harvested', 'Quality checked', 'Packed', 'Delivered to you'];

export default function BatchPage() {
  const { batch: id = '' } = useParams();
  const { data: b, isLoading, error, refetch } = useBatch(id);
  if (isLoading)
    return (
      <div className="container-page py-12">
        <Skeleton className="h-[420px] rounded-3xl" />
      </div>
    );
  if (ApiError.is(error) && error.status === 404) return <NotFoundPage />;
  if (error || !b) return <ErrorState onRetry={() => refetch()} />;
  const rows: [string, React.ReactNode][] = [
    ['Batch number', <span className="font-mono">{b.batchNumber}</span>],
    [
      'Product',
      <Link to={`/product/${b.productSlug}`} className="underline underline-offset-4">
        {b.productName}
      </Link>,
    ],
    [
      'Farm / origin',
      b.farmSlug ? (
        <Link to={`/farms/${b.farmSlug}`} className="underline underline-offset-4">
          {b.originLabel}
        </Link>
      ) : (
        b.originLabel
      ),
    ],
    ['Harvest date', b.harvestDate ? formatDay(b.harvestDate, { dateStyle: 'medium' }) : 'Not recorded'],
    ['Packed on', b.packedDate ? formatDay(b.packedDate, { dateStyle: 'medium' }) : 'Not recorded'],
    ['Quality check', b.qualityCheck ?? 'Not recorded'],
    ['Best before', b.bestBefore ?? 'Not recorded'],
    ['Storage advice', b.storage],
  ];
  return (
    <div className="container-page py-8 md:py-12">
      <Seo title={`Batch ${b.batchNumber}`} noindex />
      <Breadcrumbs items={[{ label: 'Harvest records', to: '/harvest' }, { label: b.batchNumber }]} />
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        <Img
          src={b.image}
          alt={b.productName}
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="aspect-[4/3.2] w-full rounded-3xl object-cover"
        />
        <div>
          <BatchStatus batch={b} />
          <h1 className="display mt-4 text-4xl md:text-5xl">{b.productName}</h1>
          <dl className="mt-6 divide-y divide-line border-y border-line">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 py-3">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right font-semibold text-forest">{v}</dd>
              </div>
            ))}
          </dl>
          <ol aria-label="Traceability steps" className="mt-8 grid grid-cols-4 gap-2 text-center text-xs">
            {TRACE.map((t) => (
              <li key={t} className="rounded-xl border border-dashed border-line px-2 py-3 text-muted">
                {t}
              </li>
            ))}
          </ol>
          <Notice tone="warn" className="mt-6">
            Demo batch information only. Real harvest, quality-check and packing data will come from FARMORA
            farm operations, and a batch is marked verified only after it passes that check.
          </Notice>
          <ButtonLink to={`/product/${b.productSlug}`} className="mt-6">
            Shop {b.productName}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
