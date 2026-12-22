import { clsx } from 'clsx';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { Product } from '@/api/types';
import { useUi } from '@/app/UiContext';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Price } from '@/components/ui/Price';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { useCartActions } from '@/features/cart/hooks';
import { productName, useT } from '@/i18n';
import { track } from '@/lib/analytics';
import { flyToBasket } from '@/lib/flyToBasket';
import { money } from '@/lib/format';

/** Pick a pack size and add to the basket without leaving the page. */
export function QuickView() {
  const { quickView, closeQuickView } = useUi();
  const { t, lang } = useT();
  return (
    <Dialog
      open={Boolean(quickView)}
      onClose={closeQuickView}
      variant="sheet"
      title={quickView ? productName(quickView, lang) : t('card.quickView')}
      description={quickView?.localName ? (lang === 'hi' ? quickView.name : quickView.localName) : undefined}
    >
      {quickView && <QuickViewBody key={quickView.id} product={quickView} onDone={closeQuickView} />}
    </Dialog>
  );
}

function QuickViewBody({ product, onDone }: { product: Product; onDone: () => void }) {
  const { t, lang } = useT();
  const { add } = useCartActions();
  const firstInStock = product.variants.find((v) => v.stock > 0);
  const [variantId, setVariantId] = useState(
    product.variants.find((v) => v.id === product.defaultVariantId && v.stock > 0)?.id ??
      firstInStock?.id ??
      product.defaultVariantId,
  );
  const [qty, setQty] = useState(1);
  const image = useRef<HTMLDivElement>(null);
  useEffect(() => track('quick_view', { label: product.slug }), [product.slug]);
  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0]!;
  const out = variant.stock <= 0;

  return (
    <div className="grid gap-5 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div ref={image}>
        <Img
          src={product.image}
          alt={product.imageAlt}
          maxWidth={640}
          sizes="(min-width: 640px) 300px, 100vw"
          className="aspect-[4/3] w-full rounded-2xl object-cover sm:aspect-square"
        />
      </div>
      <div className="min-w-0">
        <Price price={variant.price} mrp={variant.mrp} size="lg" />
        <p className="mt-2 text-sm leading-relaxed text-muted">{product.description}</p>
        <fieldset className="mt-4">
          <legend className="text-xs font-bold tracking-[0.14em] text-leaf-700 uppercase">
            {t('quick.size')}
          </legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {product.variants.map((v) => {
              const selected = v.id === variant.id;
              return (
                <label
                  key={v.id}
                  className={clsx(
                    'relative cursor-pointer rounded-xl border px-3 py-2.5 transition has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold-700',
                    selected ? 'border-forest bg-sage' : 'border-line bg-white hover:border-leaf',
                    v.stock <= 0 && 'opacity-60',
                  )}
                >
                  <input
                    type="radio"
                    name={`quick-${product.id}`}
                    value={v.id}
                    checked={selected}
                    onChange={() => {
                      setVariantId(v.id);
                      setQty(1);
                    }}
                    className="sr-only"
                  />
                  <span className="block text-sm font-semibold text-forest">{v.label}</span>
                  <span className="text-xs text-muted">
                    {v.stock <= 0 ? t('card.soldOut') : money(v.price)}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <QuantityStepper
            label={`${product.name} ${variant.label}`}
            value={qty}
            min={1}
            max={Math.max(1, Math.min(variant.stock, 20))}
            onChange={setQty}
            disabled={out}
          />
          <Button
            className="flex-1"
            disabled={out}
            loading={add.isPending}
            onClick={() => {
              flyToBasket(image.current?.querySelector('img'));
              add.mutate(
                {
                  productId: product.id,
                  variantId: variant.id,
                  quantity: qty,
                  name: productName(product, lang),
                  label: variant.label,
                },
                { onSuccess: onDone },
              );
            }}
          >
            {out ? t('card.unavailable') : t('quick.add', { amount: money(variant.price * qty) })}
          </Button>
        </div>
        <Link
          to={`/product/${product.slug}`}
          onClick={onDone}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-forest underline-offset-4 hover:underline"
        >
          {t('quick.details')} <Icon name="arrow" size={16} />
        </Link>
      </div>
    </div>
  );
}
