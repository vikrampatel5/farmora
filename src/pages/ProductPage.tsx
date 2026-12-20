import { clsx } from 'clsx';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { engagementApi } from '@/api/endpoints';
import { ApiError, errorMessage } from '@/api/errors';
import { qk } from '@/api/queryKeys';
import type { Product } from '@/api/types';
import { useUi } from '@/app/UiContext';
import { ProductGrid } from '@/components/product/ProductGrid';
import { WishlistButton } from '@/components/product/WishlistButton';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/EmptyState';
import { SelectField, TextAreaField, TextField } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Notice } from '@/components/ui/Notice';
import { Price } from '@/components/ui/Price';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { Seo } from '@/components/ui/Seo';
import { LoadingRegion, Skeleton } from '@/components/ui/Skeleton';
import { useCartActions } from '@/features/cart/hooks';
import { flyToBasket } from '@/lib/flyToBasket';
import { useProduct, useRecommendations } from '@/features/catalog/hooks';
import { useRecentlyViewed } from '@/features/catalog/useRecentlyViewed';
import { usePin, useServiceability } from '@/features/delivery/hooks';
import { formatDateTime } from '@/lib/dates';
import { money } from '@/lib/format';
import NotFoundPage from './NotFoundPage';

function DeliveryAvailability() {
  const [pin] = usePin();
  const { openPin } = useUi();
  const { data } = useServiceability(pin);
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line px-4 py-3">
      <Icon name="truck" size={22} className="shrink-0 text-leaf-700" />
      <p className="flex-1 text-sm">
        {!pin ? (
          'Check if we deliver to your area.'
        ) : !data ? (
          `Checking ${pin}…`
        ) : data.serviceable ? (
          <>
            <strong className="text-forest">Delivers to {pin}.</strong>{' '}
            {data.sameDayAvailable
              ? 'Same-day slots may be available.'
              : 'Choose a scheduled slot at checkout.'}
          </>
        ) : (
          <span className="text-danger">{data.message}</span>
        )}
      </p>
      <button
        type="button"
        onClick={openPin}
        className="text-sm font-bold text-forest underline-offset-4 hover:underline"
      >
        {pin ? 'Change' : 'Check PIN'}
      </button>
    </div>
  );
}

function BoughtTogether({ product, items }: { product: Product; items: Product[] }) {
  const { addMany } = useCartActions();
  if (!items.length) return null;
  const all = [product, ...items];
  const total = all.reduce(
    (s, p) => s + (p.variants.find((v) => v.id === p.defaultVariantId)?.price ?? 0),
    0,
  );
  return (
    <section aria-labelledby="fbt" className="mt-16 rounded-3xl bg-cream p-6 sm:p-8">
      <h2 id="fbt" className="display text-3xl">
        Often cooked together
      </h2>
      <p className="mt-1 text-muted">Based on our recipes and curated baskets.</p>
      <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <ul className="flex flex-wrap items-center gap-3">
          {all.map((p, i) => (
            <li key={p.id} className="flex items-center gap-3">
              {i > 0 && <Icon name="plus" size={16} className="text-muted" />}
              <Link
                to={`/product/${p.slug}`}
                className="flex items-center gap-2 rounded-2xl bg-white py-2 pr-4 pl-2 shadow-sm hover:shadow-card"
              >
                <Img
                  src={p.image}
                  alt=""
                  maxWidth={320}
                  sizes="48px"
                  className="size-12 rounded-xl object-cover"
                />
                <span className="text-sm">
                  <span className="block font-semibold text-forest">{p.name}</span>
                  <span className="text-muted">
                    {p.variants.find((v) => v.id === p.defaultVariantId)?.label}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="shrink-0 text-right">
          <p className="text-sm text-muted">Together</p>
          <p className="text-2xl font-bold text-forest">{money(total)}</p>
          <Button
            className="mt-2"
            loading={addMany.isPending}
            onClick={() =>
              addMany.mutate({
                items: all.map((p) => ({ productId: p.id, variantId: p.defaultVariantId, quantity: 1 })),
                label: `${all.length} items`,
              })
            }
          >
            Add all {all.length}
          </Button>
        </div>
      </div>
    </section>
  );
}

function Reviews({ productId }: { productId: number }) {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: qk.reviews(productId),
    queryFn: () => engagementApi.reviews(productId),
  });
  const [form, setForm] = useState({ authorName: '', rating: '5', text: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const submit = useMutation({
    mutationFn: () =>
      engagementApi.submitReview(productId, {
        authorName: form.authorName,
        rating: Number(form.rating),
        text: form.text,
      }),
    onSuccess: () => {
      setForm({ authorName: '', rating: '5', text: '' });
      setErrors({});
      qc.invalidateQueries({ queryKey: qk.reviews(productId) });
    },
    onError: (err) => setErrors(ApiError.is(err) ? err.fieldErrors : { text: errorMessage(err) }),
  });
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit.mutate();
  };
  const published = data?.published ?? [];
  const mine = data?.mine ?? [];
  const avg = published.length ? published.reduce((s, r) => s + r.rating, 0) / published.length : 0;

  return (
    <section aria-labelledby="reviews" className="mt-16 grid gap-10 lg:grid-cols-[1fr_1fr]">
      <div>
        <h2 id="reviews" className="display text-3xl">
          Customer reviews
        </h2>
        {published.length ? (
          <p className="mt-1 text-muted">
            {avg.toFixed(1)} out of 5 from {published.length} verified{' '}
            {published.length === 1 ? 'review' : 'reviews'}
          </p>
        ) : (
          <p className="mt-2 text-muted">
            No published reviews yet. Reviews appear here after our team checks them.
          </p>
        )}
        <ul className="mt-6 space-y-4">
          {[...mine, ...published].map((r) => (
            <li key={r.id} className="rounded-2xl border border-line p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-forest">{r.authorName}</p>
                <span className="text-gold-700" aria-label={`${r.rating} out of 5 stars`}>
                  {'★'.repeat(r.rating)}
                  <span className="text-line">{'★'.repeat(5 - r.rating)}</span>
                </span>
              </div>
              <p className="mt-2 text-[0.95rem] leading-relaxed">{r.text}</p>
              <p className="mt-2 text-xs text-muted">
                {formatDateTime(r.createdAt)}
                {r.status === 'PENDING' && ' · Awaiting moderation (only you can see this)'}
              </p>
            </li>
          ))}
        </ul>
      </div>
      <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-3xl border border-line bg-white p-6">
        <h3 className="display text-2xl">Share your experience</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Your name"
            required
            value={form.authorName}
            onChange={(e) => setForm({ ...form, authorName: e.target.value })}
            error={errors.authorName}
            autoComplete="name"
          />
          <SelectField
            label="Rating"
            value={form.rating}
            onChange={(e) => setForm({ ...form, rating: e.target.value })}
            error={errors.rating}
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} — {['', 'Very poor', 'Poor', 'Average', 'Good', 'Excellent'][n]}
              </option>
            ))}
          </SelectField>
        </div>
        <TextAreaField
          label="Your review"
          required
          value={form.text}
          onChange={(e) => setForm({ ...form, text: e.target.value })}
          error={errors.text}
          maxLength={1000}
          hint="Tell others about freshness, taste and packing."
        />
        <Button type="submit" variant="outline" loading={submit.isPending}>
          Submit review
        </Button>
        {submit.isSuccess && (
          <Notice tone="success">Thanks! Your review will appear once our team has checked it.</Notice>
        )}
      </form>
    </section>
  );
}

function ProductSkeleton() {
  return (
    <LoadingRegion label="Loading product">
      <div className="grid gap-10 lg:grid-cols-2">
        <Skeleton className="aspect-square rounded-3xl" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-12 w-full rounded-full" />
        </div>
      </div>
    </LoadingRegion>
  );
}

export default function ProductPage() {
  const { slug = '' } = useParams();
  // Keyed by slug so pack size and quantity reset when moving between products.
  return <ProductView key={slug} slug={slug} />;
}

function ProductView({ slug }: { slug: string }) {
  const { data: product, isLoading, error, refetch } = useProduct(slug);
  const recs = useRecommendations(product?.id);
  const { add } = useCartActions();
  const { track } = useRecentlyViewed();
  const [variantId, setVariantId] = useState<string | null>(null);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (product) track(product.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id]);

  if (isLoading)
    return (
      <div className="container-page py-12">
        <ProductSkeleton />
      </div>
    );
  if (ApiError.is(error) && error.status === 404) return <NotFoundPage />;
  if (error || !product)
    return (
      <div className="container-page py-12">
        <ErrorState onRetry={() => refetch()} />
      </div>
    );

  const variant =
    product.variants.find((v) => v.id === (variantId ?? product.defaultVariantId)) ?? product.variants[0]!;
  const out = variant.stock <= 0;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.image,
    sku: variant.sku,
    brand: { '@type': 'Brand', name: 'FARMORA' },
    offers: product.variants.map((v) => ({
      '@type': 'Offer',
      sku: v.sku,
      name: `${product.name} ${v.label}`,
      price: v.price,
      priceCurrency: 'INR',
      availability: v.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    })),
  };

  return (
    <div className="container-page py-8 md:py-12">
      <Seo
        title={product.name}
        description={`${product.description} Buy fresh ${product.name.toLowerCase()} from FARMORA, from ${money(product.fromPrice)}.`}
        image={product.image}
      />
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      <Breadcrumbs
        items={[
          { label: 'Shop', to: '/shop' },
          { label: product.categoryName, to: `/shop/${product.categorySlug}` },
          { label: product.name },
        ]}
      />

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div data-product-image className="relative overflow-hidden rounded-3xl bg-cream">
            <Img
              src={product.image}
              alt={product.imageAlt}
              priority
              sizes="(min-width: 1024px) 50vw, 100vw"
              maxWidth={1280}
              className="aspect-square w-full object-cover"
            />
            <WishlistButton productId={product.id} name={product.name} className="absolute top-4 right-4" />
          </div>
          <p className="mt-2 text-xs text-muted">
            Photography is illustrative. Produce varies naturally in size, shape and colour.
          </p>
        </div>

        <div>
          <span className="eyebrow">
            {product.categoryName} · {product.badge}
          </span>
          <h1 className="display mt-3 text-4xl leading-[1.05] md:text-5xl">{product.name}</h1>
          {product.localName && (
            <p lang="hi" className="mt-1.5 text-xl font-semibold text-leaf-700">
              {product.localName}
            </p>
          )}
          <div className="mt-4">
            <Price price={variant.price} mrp={variant.mrp} size="lg" />
            <p className="mt-1 text-sm text-muted">for {variant.label}</p>
          </div>
          <p className="mt-5 text-lg leading-relaxed text-[#4e5f52]">{product.description}</p>

          <fieldset className="mt-7">
            <legend className="text-xs font-bold tracking-[0.14em] text-leaf-700 uppercase">
              Choose your pack
            </legend>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {product.variants.map((v) => {
                const selected = v.id === variant.id;
                return (
                  <label
                    key={v.id}
                    className={clsx(
                      'relative cursor-pointer rounded-2xl border px-4 py-3 transition has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold-700',
                      selected ? 'border-forest bg-sage' : 'border-line bg-white hover:border-leaf',
                      v.stock <= 0 && 'opacity-60',
                    )}
                  >
                    <input
                      type="radio"
                      name="variant"
                      value={v.id}
                      checked={selected}
                      onChange={() => {
                        setVariantId(v.id);
                        setQty(1);
                      }}
                      className="sr-only"
                    />
                    <span className="block font-semibold text-forest">{v.label}</span>
                    <span className="text-sm text-muted">{v.stock <= 0 ? 'Sold out' : money(v.price)}</span>
                    {selected && (
                      <Icon name="check" size={16} className="absolute top-3 right-3 text-forest" />
                    )}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <QuantityStepper
              label="Quantity"
              value={qty}
              min={1}
              max={Math.max(1, Math.min(variant.stock, 20))}
              onChange={setQty}
              disabled={out}
            />
            <Button
              size="lg"
              className="flex-1"
              disabled={out}
              loading={add.isPending}
              onClick={() => {
                flyToBasket(document.querySelector('[data-product-image] img'));
                add.mutate({
                  productId: product.id,
                  variantId: variant.id,
                  quantity: qty,
                  name: product.name,
                  label: variant.label,
                });
              }}
            >
              {out ? 'Currently unavailable' : `Add to basket · ${money(variant.price * qty)}`}
            </Button>
          </div>
          {!out && variant.stock <= 5 && (
            <p className="mt-2 text-sm font-semibold text-warn-ink">
              Only {variant.stock} left in this pack size.
            </p>
          )}

          <div className="mt-6">
            <DeliveryAvailability />
          </div>

          <dl className="mt-8 divide-y divide-line border-y border-line text-[0.95rem]">
            {[
              ['Origin', product.origin],
              ['SKU', variant.sku],
              ['Pack size', variant.label],
              ['Storage', product.storage],
              ['Availability', out ? 'Currently unavailable' : 'In stock'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 py-3">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right font-semibold text-forest">{v}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-6 py-3">
              <dt className="text-muted">Harvest batch</dt>
              <dd className="text-right">
                <Link
                  to={`/harvest/FM-DEMO-${String(product.id).padStart(4, '0')}`}
                  className="font-semibold text-forest underline underline-offset-4"
                >
                  View sample record
                </Link>
              </dd>
            </div>
          </dl>
          <Notice tone="warn" className="mt-6">
            Origin and batch details shown here are illustrative. Verified harvest records will appear once
            farm operations publish them.
          </Notice>
        </div>
      </div>

      {recs.data && <BoughtTogether product={product} items={recs.data.boughtTogether} />}
      <Reviews productId={product.id} />
      {recs.data && recs.data.similar.length > 0 && (
        <section aria-labelledby="similar" className="mt-16">
          <h2 id="similar" className="display mb-6 text-3xl">
            More {product.categoryName.toLowerCase()}
          </h2>
          <ProductGrid products={recs.data.similar} />
        </section>
      )}
    </div>
  );
}
