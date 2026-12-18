import { clsx } from 'clsx';
import { Icon } from '@/components/ui/Icon';
import { useToggleWishlist, useWishlist } from '@/features/wishlist/hooks';

export function WishlistButton({
  productId,
  name,
  className,
}: {
  productId: number;
  name: string;
  className?: string;
}) {
  const { data } = useWishlist();
  const toggle = useToggleWishlist();
  const saved = data?.includes(productId) ?? false;
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from saved picks` : `Save ${name} for later`}
      onClick={() => toggle.mutate({ productId, saved, name })}
      className={clsx(
        'grid size-10 place-items-center rounded-full bg-paper/95 shadow-sm backdrop-blur transition hover:scale-105',
        saved ? 'text-danger' : 'text-forest',
        className,
      )}
    >
      <Icon name="heart" size={18} fill={saved ? 'currentColor' : 'none'} />
    </button>
  );
}
