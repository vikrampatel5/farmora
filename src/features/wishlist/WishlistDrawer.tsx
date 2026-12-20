import { Link } from 'react-router';
import { useUi } from '@/app/UiContext';
import { ButtonLink } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Img } from '@/components/ui/Img';
import { useCartActions } from '@/features/cart/hooks';
import { useProducts } from '@/features/catalog/hooks';
import { money } from '@/lib/format';
import { useToggleWishlist, useWishlist } from './hooks';

export function WishlistDrawer() {
  const { panel, close } = useUi();
  const { data: ids = [] } = useWishlist();
  const { data: page } = useProducts({ size: 100 });
  const toggle = useToggleWishlist();
  const { add } = useCartActions();
  const items = (page?.items ?? []).filter((p) => ids.includes(p.id));

  return (
    <Dialog
      open={panel === 'wishlist'}
      onClose={close}
      variant="drawer"
      title="Saved picks"
      description="Products you've saved for later."
    >
      {items.length === 0 ? (
        <EmptyState
          icon="heart"
          title="No saved picks yet."
          action={
            <ButtonLink to="/shop" onClick={close}>
              Browse produce
            </ButtonLink>
          }
        >
          Tap the heart on any product to keep it here.
        </EmptyState>
      ) : (
        <ul>
          {items.map((p) => {
            const v = p.variants.find((x) => x.id === p.defaultVariantId)!;
            return (
              <li key={p.id} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
                <Img
                  src={p.image}
                  alt=""
                  maxWidth={320}
                  sizes="56px"
                  className="size-14 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/product/${p.slug}`}
                    onClick={close}
                    className="font-semibold text-forest hover:underline"
                  >
                    {p.name}
                  </Link>
                  <p className="text-sm text-muted">
                    {v.label} · {money(v.price)}
                  </p>
                </div>
                <div className="flex flex-col gap-1 sm:flex-row">
                  <button
                    type="button"
                    disabled={p.stockStatus === 'OUT_OF_STOCK'}
                    onClick={() =>
                      add.mutate({ productId: p.id, variantId: v.id, name: p.name, label: v.label })
                    }
                    className="rounded-full bg-forest px-3 py-1.5 text-sm font-semibold text-white disabled:bg-line disabled:text-muted"
                  >
                    {p.stockStatus === 'OUT_OF_STOCK' ? 'Sold out' : 'Add'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggle.mutate({ productId: p.id, saved: true, name: p.name })}
                    className="rounded-full px-3 py-1.5 text-sm text-muted hover:text-danger"
                  >
                    Remove<span className="sr-only"> {p.name}</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}
