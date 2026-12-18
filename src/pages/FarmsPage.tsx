import { Link } from 'react-router';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { ErrorState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Notice } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';
import { Seo } from '@/components/ui/Seo';
import { Skeleton } from '@/components/ui/Skeleton';
import { useFarms, useHarvestCalendar } from '@/features/catalog/hooks';

export function VerificationBadge({ verified }: { verified: boolean }) {
  return verified ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-sage px-2.5 py-1 text-xs font-bold text-forest">
      <Icon name="check" size={14} /> Verified by FARMORA
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-warn-bg px-2.5 py-1 text-xs font-bold text-warn-ink">
      Sample profile · not yet verified
    </span>
  );
}

export default function FarmsPage() {
  const farms = useFarms();
  const calendar = useHarvestCalendar();
  return (
    <div className="container-page py-8 md:py-12">
      <Seo
        title="Our farms"
        description="Meet the FARMORA growing places, the crops we grow and our seasonal harvest calendar."
      />
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Our farms' }]} />
      <PageHeader
        eyebrow="A little closer to the source"
        title="Meet the growing places."
        intro="FARMORA grows its own produce rather than reselling from other sellers. Explore our farm profiles, crops and seasonal calendar."
      />
      <Notice tone="warn" className="mb-8">
        These farm profiles are illustrative placeholders. Locations, crops and photos will be replaced with
        verified FARMORA records.
      </Notice>
      {farms.isLoading ? (
        <div className="grid gap-6 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-96 rounded-3xl" />
          ))}
        </div>
      ) : farms.isError ? (
        <ErrorState onRetry={() => farms.refetch()} />
      ) : (
        <ul className="grid gap-6 md:grid-cols-3">
          {farms.data!.map((f) => (
            <li key={f.slug}>
              <article className="group relative overflow-hidden rounded-3xl border border-line bg-white">
                <Img
                  src={f.image}
                  alt=""
                  sizes="(min-width: 768px) 33vw, 100vw"
                  maxWidth={960}
                  className="aspect-[4/3] w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="p-6">
                  <VerificationBadge verified={f.verified} />
                  <h2 className="display mt-3 text-3xl">
                    <Link to={`/farms/${f.slug}`} className="after:absolute after:inset-0 after:content-['']">
                      {f.name}
                    </Link>
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 text-muted">
                    <Icon name="pin" size={16} /> {f.area}
                  </p>
                  <p className="mt-3 text-sm text-[#4e5f52]">{f.crops.join(' · ')}</p>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
      <section aria-labelledby="calendar" className="mt-14 rounded-3xl bg-cream p-6 sm:p-10">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="eyebrow">Seasonal by nature</span>
            <h2 id="calendar" className="display mt-3 text-4xl">
              Harvest calendar
            </h2>
          </div>
          <Link to="/harvest" className="link-underline self-start">
            View batch records
          </Link>
        </div>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {(calendar.data ?? []).map((m) => (
            <li key={m.month} className="rounded-2xl bg-paper p-5">
              <p className="font-display text-2xl text-forest">{m.month}</p>
              <p className="mt-1 text-muted">{m.crops}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
