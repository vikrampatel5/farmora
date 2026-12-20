import { clsx } from 'clsx';
import type { Product } from '@/api/types';
import { LoadingRegion, Skeleton } from '@/components/ui/Skeleton';
import { ProductCard } from './ProductCard';

const grid = 'grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4';

export function ProductGrid({
  products,
  className,
  priorityCount = 0,
}: {
  products: Product[];
  className?: string;
  priorityCount?: number;
}) {
  return (
    <ul className={clsx(grid, className)} role="list">
      {products.map((p, i) => (
        <li
          key={p.id}
          className="flex animate-fade-up [&>article]:flex-1"
          style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}
        >
          <ProductCard product={p} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  );
}

export function ProductGridSkeleton({ count = 8, className }: { count?: number; className?: string }) {
  return (
    <LoadingRegion label="Loading produce">
      <div className={clsx(grid, className)}>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border border-line bg-white">
            <Skeleton className="aspect-[4/3.4] rounded-none" />
            <div className="space-y-2.5 p-4">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <div className="flex justify-between pt-2">
                <Skeleton className="h-6 w-16" />
                <Skeleton className="h-9 w-20 rounded-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}
