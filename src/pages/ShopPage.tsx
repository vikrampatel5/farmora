import { clsx } from 'clsx';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import type { ProductSort } from '@/api/types';
import { ProductGrid, ProductGridSkeleton } from '@/components/product/ProductGrid';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/ui/PageHeader';
import { Seo } from '@/components/ui/Seo';
import { useCategories, useProducts } from '@/features/catalog/hooks';
import { useCategoryLabel, useT } from '@/i18n';
import { trackSearch } from '@/lib/analytics';

const SORTS: ProductSort[] = ['featured', 'price_asc', 'price_desc', 'name'];

export default function ShopPage() {
  const { category = 'all' } = useParams();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const sort = (params.get('sort') as ProductSort) || 'featured';
  const inStock = params.get('inStock') === '1';
  const page = Number(params.get('page') ?? 0);
  const [text, setText] = useState(q);
  const { data: categories = [] } = useCategories();
  const { t } = useT();
  const catLabel = useCategoryLabel();
  const current = categories.find((c) => c.slug === category);
  const products = useProducts({ q, category, sort, inStock, page, size: 24 });

  const [lastQ, setLastQ] = useState(q);
  if (lastQ !== q) {
    setLastQ(q);
    setText(q);
  }
  useEffect(() => {
    const t = setTimeout(() => {
      if (text.trim() === q) return;
      const next = new URLSearchParams(params);
      if (text.trim()) next.set('q', text.trim());
      else next.delete('q');
      next.delete('page');
      setParams(next, { replace: true });
    }, 250);
    return () => clearTimeout(t);
  }, [text, q, params, setParams]);

  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };
  // Keep the selected category chip in view on phones, where the row scrolls sideways.
  const chipsRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = chipsRef.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollLeft = Math.max(0, active.offsetLeft - nav.offsetLeft - 16);
  }, [category, categories.length]);

  const filtersActive = Boolean(q || inStock || category !== 'all');
  const total = products.data?.totalItems ?? 0;
  const settled = products.isSuccess && !products.isPlaceholderData;
  useEffect(() => {
    if (!q || !settled) return;
    const id = setTimeout(() => trackSearch(q, total), 1_200);
    return () => clearTimeout(id);
  }, [q, settled, total]);
  const chip = (active: boolean) =>
    clsx(
      'block snap-start rounded-full border px-4 py-2 text-sm font-semibold whitespace-nowrap transition',
      active
        ? 'border-forest bg-forest text-white'
        : 'border-line bg-white text-[#4e5f52] hover:border-leaf hover:text-forest',
    );

  return (
    <div className="container-page py-8 md:py-12">
      <Seo
        title={current ? `${current.name} — fresh from our farms` : 'Shop fresh produce'}
        description={current?.description}
      />
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Shop', to: current ? '/shop' : undefined },
          ...(current ? [{ label: current.name }] : []),
        ]}
      />
      <PageHeader
        eyebrow={t('shop.eyebrow')}
        title={current ? catLabel(current.slug, current.name) : t('shop.title')}
        intro={current?.description ?? t('shop.intro')}
      />

      <div className="-mx-4 mb-6 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 md:sticky md:top-[72px] md:z-20 lg:mx-0 lg:rounded-2xl lg:border lg:px-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <nav
            ref={chipsRef}
            aria-label="Categories"
            className="scrollbar-none -mx-4 snap-x scroll-px-4 overflow-x-auto px-4 py-1 [mask-image:linear-gradient(to_right,#000_calc(100%-2.5rem),transparent)] sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:px-0 lg:[mask-image:none]"
          >
            <ul className="flex w-max gap-2 pr-8 lg:pr-0">
              <li>
                <Link
                  to={{ pathname: '/shop', search: params.toString() }}
                  className={chip(category === 'all')}
                  aria-current={category === 'all' ? 'page' : undefined}
                >
                  {t('cat.all')}
                </Link>
              </li>
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link
                    to={{ pathname: `/shop/${c.slug}`, search: params.toString() }}
                    className={chip(category === c.slug)}
                    aria-current={category === c.slug ? 'page' : undefined}
                  >
                    {catLabel(c.slug, c.name)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
            <div className="relative col-span-2 sm:w-60">
              <label htmlFor="shop-search" className="sr-only">
                {t('shop.searchLabel')}
              </label>
              <Icon
                name="search"
                size={18}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-leaf-700"
              />
              <input
                id="shop-search"
                type="search"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={t('shop.search')}
                className="h-11 w-full rounded-full border border-line bg-white pr-3 pl-10 text-[0.95rem] focus:border-leaf focus:ring-3 focus:ring-leaf/25 focus:outline-none"
              />
            </div>
            <label htmlFor="shop-sort" className="sr-only">
              {t('shop.sortLabel')}
            </label>
            <select
              id="shop-sort"
              value={sort}
              onChange={(e) => update('sort', e.target.value === 'featured' ? null : e.target.value)}
              className="h-11 min-w-0 rounded-full border border-line bg-white px-4 text-[0.95rem] text-forest focus:border-leaf focus:ring-3 focus:ring-leaf/25 focus:outline-none"
            >
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {t(`shop.sort.${s}`)}
                </option>
              ))}
            </select>
            <label className="flex h-11 min-w-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-line bg-white px-4 text-[0.95rem] whitespace-nowrap text-forest sm:justify-start">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => update('inStock', e.target.checked ? '1' : null)}
                className="size-4 accent-forest"
              />
              {t('shop.inStock')}
            </label>
          </div>
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between text-sm text-muted">
        <p aria-live="polite">
          {products.isLoading
            ? t('shop.loading')
            : `${t(total === 1 ? 'shop.count.one' : 'shop.count.other', { n: total })}${q ? ` · “${q}”` : ''}`}
        </p>
        {filtersActive && (
          <Link to="/shop" className="font-semibold text-forest underline-offset-4 hover:underline">
            {t('shop.clear')}
          </Link>
        )}
      </div>

      {products.isLoading ? (
        <ProductGridSkeleton />
      ) : products.isError ? (
        <ErrorState onRetry={() => products.refetch()} />
      ) : total === 0 ? (
        <EmptyState
          icon="search"
          title="Nothing matches just yet."
          action={
            <Link to="/shop" className="link-underline">
              See all produce
            </Link>
          }
        >
          Try a different word or category. Our harvest changes with the seasons.
        </EmptyState>
      ) : (
        <div className={clsx(products.isPlaceholderData && 'opacity-60 transition-opacity')}>
          <ProductGrid products={products.data!.items} priorityCount={4} />
          {products.data!.totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-3">
              <Button
                variant="outline"
                disabled={page === 0}
                onClick={() => update('page', String(page - 1))}
              >
                Previous
              </Button>
              <span className="text-sm text-muted">
                Page {page + 1} of {products.data!.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={page + 1 >= products.data!.totalPages}
                onClick={() => update('page', String(page + 1))}
              >
                Next
              </Button>
            </nav>
          )}
        </div>
      )}
      <p className="mt-10 text-center text-sm text-muted">
        Sample prices in INR. Final weights and availability are confirmed when your order is packed.
      </p>
    </div>
  );
}
