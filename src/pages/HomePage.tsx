import { Link } from 'react-router';
import { useUi } from '@/app/UiContext';
import { ProductGrid, ProductGridSkeleton } from '@/components/product/ProductGrid';
import { ButtonLink } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/EmptyState';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Seo } from '@/components/ui/Seo';
import { Skeleton } from '@/components/ui/Skeleton';
import { unsplash } from '@/data/seed';
import { useBundles, useCategories, useFeatured, useProducts, useRecipes } from '@/features/catalog/hooks';
import { useRecentlyViewed } from '@/features/catalog/useRecentlyViewed';
import { usePin, useServiceability } from '@/features/delivery/hooks';
import { RecipeCard } from '@/components/content/RecipeCard';
import { money } from '@/lib/format';

function SectionHead({
  eyebrow,
  title,
  intro,
  link,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  link?: { to: string; label: string };
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-xl">
        <span className="eyebrow">{eyebrow}</span>
        <h2 className="display mt-3 text-[2.2rem] leading-[1.05] md:text-5xl">{title}</h2>
        {intro && <p className="mt-3 text-muted">{intro}</p>}
      </div>
      {link && (
        <Link
          to={link.to}
          className="link-underline inline-flex items-center gap-1.5 self-start md:self-auto"
        >
          {link.label} <Icon name="arrow" size={16} />
        </Link>
      )}
    </div>
  );
}

function DeliveryCheck() {
  const [pin] = usePin();
  const { openPin } = useUi();
  const { data } = useServiceability(pin);
  return (
    <button
      type="button"
      onClick={openPin}
      className="mt-8 flex w-full max-w-md items-center gap-3 rounded-2xl border border-[#e2dccb] bg-paper/80 px-4 py-3 text-left shadow-sm backdrop-blur transition hover:border-leaf"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sage text-forest">
        <Icon name="truck" size={20} />
      </span>
      <span className="flex-1 text-sm">
        <span className="block font-semibold text-forest">
          {pin && data
            ? data.serviceable
              ? `We deliver to ${pin}`
              : `Not delivering to ${pin} yet`
            : 'Do we deliver to you?'}
        </span>
        <span className="text-muted">
          {pin && data?.serviceable
            ? data.sameDayAvailable
              ? 'Same-day and scheduled slots available'
              : 'Scheduled slots available'
            : 'Check your PIN code for slots and availability'}
        </span>
      </span>
      <span className="text-sm font-bold text-forest">{pin ? 'Change' : 'Check'}</span>
    </button>
  );
}

const trust: { icon: IconName; title: string; text: string }[] = [
  { icon: 'sprout', title: 'Our farms, our produce', text: 'Grown and sold by FARMORA, not a marketplace' },
  { icon: 'shield', title: 'Checked before packing', text: 'Sorted and quality-checked by our team' },
  {
    icon: 'clock',
    title: 'Delivery slots that suit you',
    text: 'Same-day in select areas, or schedule ahead',
  },
  { icon: 'sun', title: 'Seasonal by nature', text: 'We grow and pick with the seasons' },
];

export default function HomePage() {
  const featured = useFeatured();
  const categories = useCategories();
  const bundles = useBundles();
  const recipes = useRecipes();
  const { ids: recentIds } = useRecentlyViewed();
  const all = useProducts({ size: 100 });
  const recent = recentIds
    .map((id) => all.data?.items.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 4);

  return (
    <>
      <Seo />
      {/* Hero */}
      <section className="relative overflow-hidden bg-cream">
        <div
          aria-hidden="true"
          className="absolute -bottom-72 -left-44 size-[600px] rounded-full border border-leaf/20 shadow-[0_0_0_50px_#829b650a,0_0_0_100px_#829b6508]"
        />
        <div className="container-page relative grid items-center gap-10 py-12 md:py-16 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:py-20">
          <div className="animate-fade-up">
            <span className="eyebrow">Farm-grown. Home-bound.</span>
            <h1 className="display mt-5 text-[3.1rem] leading-[0.98] tracking-[-0.04em] sm:text-6xl lg:text-[4.6rem]">
              Good food begins with <em className="font-medium text-leaf-700">good roots.</em>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-[#56665a]">
              Seasonal vegetables, fruit and greens, grown on Ambika Farm's own fields and brought to kitchens
              across Jabalpur in a delivery slot that suits you.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <ButtonLink to="/shop" size="lg">
                Shop the harvest <Icon name="arrow" size={18} />
              </ButtonLink>
              <Link to="/farms" className="link-underline">
                Our farm story
              </Link>
            </div>
            <DeliveryCheck />
          </div>
          <div className="relative mx-2 h-[320px] sm:h-[440px] lg:h-[520px]">
            <Img
              src={unsplash('photo-1542838132-92c53300491e')}
              alt="A table spread with freshly harvested vegetables"
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              maxWidth={1600}
              className="size-full rounded-[44%_44%_14px_14px] object-cover shadow-soft"
            />
            <div className="absolute top-6 -right-2 grid size-24 rotate-[9deg] place-content-center rounded-full bg-gold text-center text-[0.62rem] leading-tight font-extrabold tracking-[0.12em] text-forest-900 shadow-soft sm:size-28 sm:text-[0.7rem]">
              FRESH
              <br />
              FROM OUR
              <br />
              FARMS
            </div>
            <div className="absolute bottom-6 -left-3 flex items-center gap-3 rounded-2xl bg-paper px-4 py-3 shadow-soft sm:-left-8">
              <span className="grid size-10 place-items-center rounded-full bg-sage text-forest">
                <Icon name="basket" size={20} />
              </span>
              <span>
                <span className="block text-sm font-bold text-forest">Goodness in every basket.</span>
                <span className="text-xs text-muted">From our fields to your family.</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section aria-label="Why FARMORA" className="border-b border-line">
        <ul className="container-page grid grid-cols-2 gap-x-4 gap-y-6 py-8 lg:grid-cols-4">
          {trust.map((t) => (
            <li key={t.title} className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sage text-forest">
                <Icon name={t.icon} size={20} />
              </span>
              <span>
                <span className="block text-[0.95rem] font-semibold text-forest">{t.title}</span>
                <span className="text-sm text-muted">{t.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Categories */}
      <section className="container-page py-16 md:py-20">
        <SectionHead
          eyebrow="A fresher everyday"
          title="Shop the harvest."
          intro="Thoughtful picks for everyday meals, little rituals and family tables."
          link={{ to: '/shop', label: 'Browse all produce' }}
        />
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {(categories.data ?? Array.from({ length: 4 }, () => null)).map((c, i) =>
            c ? (
              <li key={c.slug}>
                <Link
                  to={`/shop/${c.slug}`}
                  className="group relative block aspect-[4/5] overflow-hidden rounded-2xl sm:aspect-[4/4.4]"
                >
                  <Img
                    src={c.image}
                    alt=""
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    maxWidth={960}
                    className="size-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-[#102b1de0] via-[#102b1d40] to-transparent" />
                  <span className="absolute inset-x-4 bottom-4 text-white">
                    <span className="flex items-center justify-between font-display text-2xl">
                      {c.name}{' '}
                      <Icon name="arrow" size={20} className="transition group-hover:translate-x-1" />
                    </span>
                    <span className="mt-1 hidden text-sm text-white/80 sm:block">{c.description}</span>
                  </span>
                </Link>
              </li>
            ) : (
              <li key={i}>
                <Skeleton className="aspect-[4/5] rounded-2xl sm:aspect-[4/4.4]" />
              </li>
            ),
          )}
        </ul>
      </section>

      {/* Featured */}
      <section className="container-page pb-16 md:pb-20">
        <SectionHead
          eyebrow="The FARMORA edit"
          title="Picked for this week."
          link={{ to: '/shop', label: 'See everything' }}
        />
        {featured.isLoading ? (
          <ProductGridSkeleton count={4} />
        ) : featured.isError ? (
          <ErrorState onRetry={() => featured.refetch()} />
        ) : (
          <ProductGrid products={featured.data ?? []} />
        )}
      </section>

      {/* Farm story */}
      <section className="grid bg-forest lg:grid-cols-[1.05fr_0.95fr]">
        <div className="relative min-h-[260px] lg:min-h-[480px]">
          <Img
            src={unsplash('photo-1500382017468-9049fed747ef')}
            alt="Rows of green crops on a farm"
            sizes="(min-width: 1024px) 55vw, 100vw"
            maxWidth={1600}
            className="absolute inset-0 size-full object-cover"
          />
        </div>
        <div className="flex flex-col justify-center px-6 py-14 sm:px-12 lg:px-16">
          <span className="eyebrow text-[#cadbb1]">A little closer to the source</span>
          <h2 className="mt-4 font-display text-5xl leading-[1.02] font-semibold text-white md:text-6xl">
            We grow it.
            <br />
            <em className="font-medium text-[#c5d9a8]">We bring it.</em>
          </h2>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-[#d7e1d5]">
            FARMORA takes responsibility for the whole journey, from growing and harvesting to careful
            handling and delivery. No middlemen, no marketplace sellers.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to="/farms" variant="light">
              Discover our farms <Icon name="arrow" size={18} />
            </ButtonLink>
            <ButtonLink to="/harvest" variant="ghost" className="text-cream hover:bg-white/10">
              Harvest records
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-[#fafbf6] py-16 md:py-20">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <span className="eyebrow">From soil to supper</span>
            <h2 className="display mt-3 text-[2.2rem] leading-tight md:text-5xl">
              Freshness, thoughtfully delivered.
            </h2>
          </div>
          <ol className="mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-3">
            {[
              {
                n: '01',
                tag: 'Grow',
                icon: 'sprout' as const,
                t: 'Grown with care',
                d: 'Seasonal produce nurtured on Ambika Farm fields.',
              },
              {
                n: '02',
                tag: 'Pick',
                icon: 'basket' as const,
                t: 'Picked and packed',
                d: 'Selected, sorted and prepared for the journey.',
              },
              {
                n: '03',
                tag: 'Deliver',
                icon: 'truck' as const,
                t: 'At your doorstep',
                d: 'Choose a delivery slot when you check out.',
              },
            ].map((s) => (
              <li
                key={s.n}
                className="relative rounded-2xl border border-line bg-white px-6 pt-10 pb-8 text-center"
              >
                <span className="absolute top-4 left-5 text-xs font-bold tracking-[0.14em] text-leaf-700">
                  {s.n} / {s.tag.toUpperCase()}
                </span>
                <span className="mx-auto grid size-16 place-items-center rounded-full bg-sage text-forest">
                  <Icon name={s.icon} size={28} />
                </span>
                <h3 className="display mt-5 text-2xl">{s.t}</h3>
                <p className="mt-2 text-muted">{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Daily basket band */}
      <section className="container-page py-16 md:py-20">
        <div className="relative overflow-hidden rounded-3xl bg-cream px-6 py-10 sm:px-12 md:flex md:items-center md:justify-between md:gap-10">
          <div aria-hidden="true" className="absolute -top-24 -right-24 size-72 rounded-full bg-gold/15" />
          <div className="relative max-w-xl">
            <span className="eyebrow">Your kitchen, your schedule</span>
            <h2 className="display mt-3 text-4xl leading-tight">A basket that fits your rhythm.</h2>
            <p className="mt-3 text-muted">
              Build a regular basket of essentials, choose daily, alternate-day or weekly delivery, and pause
              or skip whenever plans change.
            </p>
          </div>
          <ButtonLink to="/daily-basket" size="lg" className="relative mt-6 md:mt-0">
            Build your Daily Basket <Icon name="arrow" size={18} />
          </ButtonLink>
        </div>
      </section>

      {/* Collections */}
      <section className="container-page pb-16 md:pb-20">
        <SectionHead
          eyebrow="Shop by moment"
          title="Seasonal collections."
          link={{ to: '/collections', label: 'All collections' }}
        />
        <ul className="grid gap-5 md:grid-cols-3">
          {(bundles.data ?? []).map((b) => (
            <li key={b.slug}>
              <Link
                to="/collections"
                className="group block overflow-hidden rounded-2xl border border-line bg-white"
              >
                <div className="aspect-[16/10] overflow-hidden">
                  <Img
                    src={b.image}
                    alt=""
                    sizes="(min-width: 768px) 33vw, 100vw"
                    maxWidth={960}
                    className="size-full object-cover transition duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="flex items-end justify-between gap-3 p-5">
                  <div>
                    <h3 className="display text-2xl">{b.name}</h3>
                    <p className="mt-1 text-sm text-muted">{b.description}</p>
                  </div>
                  <span className="text-lg font-bold whitespace-nowrap text-forest">{money(b.price)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Recipes */}
      <section className="bg-[#fafbf6] py-16 md:py-20">
        <div className="container-page">
          <SectionHead
            eyebrow="From our kitchen"
            title="What shall we cook?"
            link={{ to: '/recipes', label: 'All recipes' }}
          />
          <ul className="grid gap-5 md:grid-cols-3">
            {(recipes.data ?? []).map((r) => (
              <li key={r.slug} className="flex">
                <RecipeCard recipe={r} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {recent.length > 0 && (
        <section className="container-page py-16">
          <SectionHead eyebrow="Pick up where you left off" title="Recently viewed." />
          <ProductGrid products={recent} />
        </section>
      )}
    </>
  );
}
