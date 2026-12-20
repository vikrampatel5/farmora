import { useRef } from 'react';
import { Link } from 'react-router';
import type { Product } from '@/api/types';
import { SectionHead } from '@/components/content/SectionHead';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Price } from '@/components/ui/Price';
import { Skeleton } from '@/components/ui/Skeleton';
import { pickedToday } from '@/data/experience';
import { useCartActions } from '@/features/cart/hooks';
import { useProducts } from '@/features/catalog/hooks';
import { productName, useT } from '@/i18n';
import { flyToBasket } from '@/lib/flyToBasket';

function formatTime(hhmm: string, lang: 'en' | 'hi') {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(Date.UTC(2000, 0, 1, h, m));
  return d.toLocaleTimeString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  });
}

/** Today's harvest as a swipeable row, each with the time it was picked. */
export function PickedToday() {
  const { t, lang } = useT();
  const { data, isLoading } = useProducts({ size: 100 });
  const items = pickedToday
    .map((p) => ({ ...p, product: data?.items.find((x) => x.id === p.productId) }))
    .filter(
      (p): p is typeof p & { product: Product } =>
        Boolean(p.product) && p.product!.stockStatus !== 'OUT_OF_STOCK',
    );

  return (
    <section className="container-page py-14 md:py-16" aria-labelledby="picked-title">
      <SectionHead
        id="picked-title"
        eyebrow={t('picked.eyebrow')}
        title={t('picked.title')}
        intro={t('picked.intro')}
      />
      <ul className="scrollbar-none -mx-4 flex snap-x gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-6 lg:overflow-visible lg:px-0">
        {isLoading
          ? Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="w-40 shrink-0 lg:w-auto">
                <Skeleton className="aspect-[3/4] rounded-2xl" />
              </li>
            ))
          : items.map((i) => (
              <PickedCard key={i.productId} product={i.product} time={formatTime(i.time, lang)} />
            ))}
      </ul>
      <p className="mt-4 flex items-center gap-2 text-xs text-muted">
        <Icon name="info" size={14} /> {t('picked.sample')}
      </p>
    </section>
  );
}

function PickedCard({ product, time }: { product: Product; time: string }) {
  const { t, lang } = useT();
  const { add } = useCartActions();
  const media = useRef<HTMLDivElement>(null);
  const def = product.variants.find((v) => v.id === product.defaultVariantId) ?? product.variants[0]!;
  return (
    <li className="w-40 shrink-0 snap-start lg:w-auto">
      <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white">
        <div ref={media} className="relative aspect-square overflow-hidden bg-cream">
          <Img
            src={product.image}
            alt={product.imageAlt}
            maxWidth={480}
            sizes="(min-width: 1024px) 200px, 160px"
            className="size-full object-cover transition duration-700 group-hover:scale-105"
          />
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-forest/90 px-2 py-0.5 text-[0.7rem] font-bold text-white">
            <Icon name="sun" size={12} /> {t('picked.at', { time })}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-3">
          <h3 className="text-[0.95rem] leading-snug font-semibold text-forest">
            <Link
              to={`/product/${product.slug}`}
              className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
            >
              {productName(product, lang)}
            </Link>
          </h3>
          <p className="text-xs text-muted">{def.label}</p>
          <div className="mt-auto flex items-center justify-between gap-2 pt-2">
            <Price price={def.price} size="sm" />
            <button
              type="button"
              disabled={add.isPending || def.stock <= 0}
              onClick={() => {
                flyToBasket(media.current?.querySelector('img'));
                add.mutate({
                  productId: product.id,
                  variantId: def.id,
                  name: product.name,
                  label: def.label,
                });
              }}
              aria-label={`${t('card.add')} ${product.name}, ${def.label}`}
              className="relative z-10 grid size-9 place-items-center rounded-full bg-forest text-white transition hover:bg-forest-700 disabled:opacity-50"
            >
              <Icon name="plus" size={18} />
            </button>
          </div>
        </div>
      </article>
    </li>
  );
}
