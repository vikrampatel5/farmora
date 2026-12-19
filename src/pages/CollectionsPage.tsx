import { Link } from 'react-router';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/EmptyState';
import { Img } from '@/components/ui/Img';
import { Notice } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';
import { Seo } from '@/components/ui/Seo';
import { Skeleton } from '@/components/ui/Skeleton';
import { useCartActions } from '@/features/cart/hooks';
import { useBundles, useProducts } from '@/features/catalog/hooks';
import { money } from '@/lib/format';

export default function CollectionsPage() {
  const bundles = useBundles();
  const { data: products } = useProducts({ size: 100 });
  const { addMany } = useCartActions();
  const byId = new Map(products?.items.map((p) => [p.id, p]));

  return (
    <div className="container-page py-8 md:py-12">
      <Seo
        title="Curated collections"
        description="Curated FARMORA produce baskets for everyday cooking, salads and fruit bowls."
      />
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Collections' }]} />
      <PageHeader
        eyebrow="Shop by moment"
        title="The FARMORA edit."
        intro="Curated produce groups for everyday cooking, seasonal meals and family tables. Add a whole basket in one tap, then adjust quantities in your basket."
      />
      {bundles.isLoading ? (
        <div className="grid gap-6 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[440px] rounded-3xl" />
          ))}
        </div>
      ) : bundles.isError ? (
        <ErrorState onRetry={() => bundles.refetch()} />
      ) : (
        <ul className="grid gap-6 md:grid-cols-3">
          {bundles.data!.map((b) => {
            const items = b.items.map((i) => ({ ...i, product: byId.get(i.productId) }));
            const value = items.reduce(
              (s, i) => s + (i.product?.variants.find((v) => v.id === i.variantId)?.price ?? 0) * i.quantity,
              0,
            );
            return (
              <li
                key={b.slug}
                className="flex flex-col overflow-hidden rounded-3xl border border-line bg-white"
              >
                <Img
                  src={b.image}
                  alt=""
                  sizes="(min-width: 768px) 33vw, 100vw"
                  maxWidth={960}
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="flex flex-1 flex-col p-6">
                  <span className="text-xs font-bold tracking-[0.14em] text-leaf-700 uppercase">
                    Curated basket
                  </span>
                  <h2 className="display mt-2 text-3xl">{b.name}</h2>
                  <p className="mt-2 text-muted">{b.description}</p>
                  <ul className="mt-4 space-y-1.5 text-sm">
                    {items.map((i) => (
                      <li key={i.productId} className="flex justify-between gap-3">
                        <Link
                          to={`/product/${i.product?.slug ?? ''}`}
                          className="text-forest hover:underline"
                        >
                          {i.product?.name ?? '…'}
                        </Link>
                        <span
                          className={i.product?.stockStatus === 'OUT_OF_STOCK' ? 'text-danger' : 'text-muted'}
                        >
                          {i.product?.stockStatus === 'OUT_OF_STOCK'
                            ? 'Sold out'
                            : i.product?.variants.find((v) => v.id === i.variantId)?.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto flex items-end justify-between gap-3 pt-6">
                    <div>
                      <p className="text-2xl font-bold text-forest">{money(value)}</p>
                      <p className="text-xs text-muted">at today's prices</p>
                    </div>
                    <Button
                      loading={addMany.isPending && addMany.variables?.label === b.name}
                      onClick={() => addMany.mutate({ items: b.items, label: b.name })}
                    >
                      Add basket
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Notice tone="warn" className="mt-8">
        Collections are sample groupings. Each item is charged at its current price, and sold-out items are
        left out when you add a basket.
      </Notice>
    </div>
  );
}
