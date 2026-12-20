import { useRef } from 'react';
import { Link } from 'react-router';
import type { Product } from '@/api/types';
import { useUi } from '@/app/UiContext';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Price } from '@/components/ui/Price';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { useCart, useCartActions } from '@/features/cart/hooks';
import { useCategoryLabel, useT } from '@/i18n';
import { flyToBasket } from '@/lib/flyToBasket';
import { WishlistButton } from './WishlistButton';

export function ProductCard({ product, priority }: { product: Product; priority?: boolean }) {
  const { data: cart } = useCart();
  const { add, update } = useCartActions();
  const { openQuickView } = useUi();
  const { t, lang } = useT();
  const catLabel = useCategoryLabel();
  const media = useRef<HTMLDivElement>(null);
  const def = product.variants.find((v) => v.id === product.defaultVariantId) ?? product.variants[0]!;
  const line = cart?.lines.find((l) => l.productId === product.id && l.variantId === def.id);
  const out = product.stockStatus === 'OUT_OF_STOCK';
  const defOut = def.stock <= 0;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition duration-300 hover:-translate-y-1 hover:shadow-card">
      <div ref={media} className="relative aspect-[4/3.4] overflow-hidden bg-cream">
        <Img
          src={product.image}
          alt={product.imageAlt}
          priority={priority}
          sizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, 50vw"
          maxWidth={640}
          className="size-full object-cover transition duration-700 group-hover:scale-105"
        />
        <span className="absolute top-3 left-3 max-w-[calc(100%-4.25rem)] truncate rounded-full bg-paper/95 px-2.5 py-1 text-[0.7rem] font-bold text-forest sm:text-[0.68rem] sm:tracking-[0.08em] sm:uppercase">
          {out ? t('card.soldOut') : product.badge}
        </span>
        {product.stockStatus === 'LOW_STOCK' && (
          <span className="absolute bottom-3 left-3 rounded-full bg-gold px-2.5 py-1 text-[0.68rem] font-bold text-forest-900">
            {t('card.fewLeft')}
          </span>
        )}
        <WishlistButton
          productId={product.id}
          name={product.name}
          className="absolute top-2.5 right-2.5 z-10"
        />
        <button
          type="button"
          onClick={() => openQuickView(product)}
          aria-label={`${t('card.quickView')}: ${product.name}`}
          className="absolute right-2.5 bottom-2.5 z-10 inline-flex h-9 items-center gap-1.5 rounded-full bg-paper/95 px-3 text-xs font-bold text-forest shadow-[0_2px_10px_#1c412d1f] transition hover:bg-white sm:translate-y-2 sm:opacity-0 sm:group-focus-within:translate-y-0 sm:group-focus-within:opacity-100 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
        >
          <Icon name="eye" size={15} />
          <span className="hidden sm:inline">{t('card.quickView')}</span>
        </button>
      </div>
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <span className="text-[0.7rem] font-bold tracking-[0.14em] text-leaf-700 uppercase">
          {catLabel(product.categorySlug, product.categoryName)}
        </span>
        <h3 className="mt-1 text-[1.02rem] leading-snug font-semibold text-forest">
          <Link
            to={`/product/${product.slug}`}
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {lang === 'hi' && product.localName ? product.localName : product.name}
          </Link>
        </h3>
        {product.localName && (
          <p className="text-[0.8rem] text-leaf-700" lang={lang === 'hi' ? 'en' : 'hi'}>
            {lang === 'hi' ? product.name : product.localName}
          </p>
        )}
        <p className="mt-0.5 text-sm text-muted">
          {product.variants.length > 1
            ? t('card.sizes', { n: product.variants.length, label: def.label })
            : def.label}
        </p>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
          <Price price={def.price} mrp={def.mrp} size="sm" />
          <div className="relative z-10">
            {out || defOut ? (
              <Link
                to={`/product/${product.slug}`}
                className="inline-flex h-9 items-center rounded-full border border-line px-3 text-sm font-semibold text-muted hover:border-leaf"
              >
                {out ? t('card.unavailable') : t('card.otherSizes')}
              </Link>
            ) : line ? (
              <QuantityStepper
                size="sm"
                label={`${product.name} ${def.label}`}
                value={line.quantity}
                max={line.maxQuantity}
                disabled={update.isPending}
                onChange={(q) => update.mutate({ lineId: line.id, quantity: q })}
              />
            ) : (
              <button
                type="button"
                onClick={() => {
                  flyToBasket(media.current?.querySelector('img'));
                  add.mutate({
                    productId: product.id,
                    variantId: def.id,
                    name: product.name,
                    label: def.label,
                  });
                }}
                disabled={add.isPending}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#cfdcc4] bg-[#f2f6ee] px-3.5 text-sm font-bold text-forest transition hover:border-forest hover:bg-forest hover:text-white disabled:opacity-60"
                aria-label={`Add ${product.name}, ${def.label}, to basket`}
              >
                <Icon name="plus" size={16} /> {t('card.add')}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
