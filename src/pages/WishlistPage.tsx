import { ProductGrid, ProductGridSkeleton } from '@/components/product/ProductGrid';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Seo } from '@/components/ui/Seo';
import { useProducts } from '@/features/catalog/hooks';
import { useWishlist } from '@/features/wishlist/hooks';

export default function WishlistPage() {
  const { data: ids = [], isLoading } = useWishlist();
  const { data, isLoading: loadingProducts } = useProducts({ size: 100 });
  const items = (data?.items ?? []).filter((p) => ids.includes(p.id));
  return (
    <div className="container-page py-8 md:py-12">
      <Seo title="Saved picks" noindex />
      <PageHeader eyebrow="Your favourites" title="Saved picks." intro="Products you've saved for later." />
      {isLoading || loadingProducts ? (
        <ProductGridSkeleton count={4} />
      ) : items.length ? (
        <ProductGrid products={items} />
      ) : (
        <EmptyState
          icon="heart"
          title="Nothing saved yet."
          action={<ButtonLink to="/shop">Browse produce</ButtonLink>}
        >
          Tap the heart on any product to keep it here.
        </EmptyState>
      )}
    </div>
  );
}
