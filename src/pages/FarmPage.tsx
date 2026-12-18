import { Link, useParams } from 'react-router';
import { ApiError } from '@/api/errors';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { ButtonLink } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/EmptyState';
import { Img } from '@/components/ui/Img';
import { Notice } from '@/components/ui/Notice';
import { Seo } from '@/components/ui/Seo';
import { Skeleton } from '@/components/ui/Skeleton';
import { useBatches, useFarm } from '@/features/catalog/hooks';
import { VerificationBadge } from './FarmsPage';
import NotFoundPage from './NotFoundPage';

export default function FarmPage() {
  const { slug = '' } = useParams();
  const { data: farm, isLoading, error, refetch } = useFarm(slug);
  const batches = useBatches(slug);
  if (isLoading)
    return (
      <div className="container-page py-12">
        <Skeleton className="h-[460px] rounded-3xl" />
      </div>
    );
  if (ApiError.is(error) && error.status === 404) return <NotFoundPage />;
  if (error || !farm) return <ErrorState onRetry={() => refetch()} />;
  return (
    <div className="container-page py-8 md:py-12">
      <Seo
        title={farm.name}
        description={`${farm.name}, ${farm.area}. ${farm.description}`}
        image={farm.image}
      />
      <Breadcrumbs items={[{ label: 'Our farms', to: '/farms' }, { label: farm.name }]} />
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        <Img
          src={farm.image}
          alt={`Fields at ${farm.name}`}
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="aspect-[4/3.2] w-full rounded-3xl object-cover"
        />
        <div>
          <VerificationBadge verified={farm.verified} />
          <h1 className="display mt-4 text-4xl md:text-5xl">{farm.name}</h1>
          <p className="mt-4 text-lg text-[#4e5f52]">{farm.description}</p>
          <dl className="mt-8 divide-y divide-line border-y border-line">
            <div className="flex justify-between gap-6 py-3">
              <dt className="text-muted">Location</dt>
              <dd className="text-right font-semibold text-forest">{farm.area}</dd>
            </div>
            <div className="flex justify-between gap-6 py-3">
              <dt className="text-muted">Crop focus</dt>
              <dd className="text-right font-semibold text-forest">{farm.crops.join(' · ')}</dd>
            </div>
          </dl>
          {!farm.verified && (
            <Notice tone="warn" className="mt-6">
              Confirm the real location and farm records before this profile is published as fact.
            </Notice>
          )}
          {(batches.data?.length ?? 0) > 0 && (
            <div className="mt-8">
              <h2 className="display text-2xl">Batches linked to this farm</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {batches.data!.map((b) => (
                  <li key={b.batchNumber}>
                    <Link
                      to={`/harvest/${b.batchNumber}`}
                      className="inline-block rounded-full border border-line px-3.5 py-2 text-sm font-semibold text-forest hover:border-leaf"
                    >
                      {b.productName} · {b.batchNumber}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <ButtonLink to="/harvest" className="mt-8">
            Explore harvest records
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
