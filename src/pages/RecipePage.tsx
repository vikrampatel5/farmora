import { Link, useParams } from 'react-router';
import { ApiError } from '@/api/errors';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Notice } from '@/components/ui/Notice';
import { Seo } from '@/components/ui/Seo';
import { Skeleton } from '@/components/ui/Skeleton';
import { useCartActions } from '@/features/cart/hooks';
import { CookMode } from '@/features/experience/CookMode';
import { useProducts, useRecipe } from '@/features/catalog/hooks';
import { money } from '@/lib/format';
import NotFoundPage from './NotFoundPage';

export default function RecipePage() {
  const { slug = '' } = useParams();
  const { data: recipe, isLoading, error, refetch } = useRecipe(slug);
  const { data: products } = useProducts({ size: 100 });
  const { addMany } = useCartActions();

  if (isLoading)
    return (
      <div className="container-page py-12">
        <Skeleton className="h-[480px] rounded-3xl" />
      </div>
    );
  if (ApiError.is(error) && error.status === 404) return <NotFoundPage />;
  if (error || !recipe) return <ErrorState onRetry={() => refetch()} />;

  const ingredients = recipe.ingredients.map((i) => ({
    ...i,
    product: products?.items.find((p) => p.id === i.productId),
  }));
  const total = ingredients.reduce(
    (s, i) => s + (i.product?.variants.find((v) => v.id === i.product?.defaultVariantId)?.price ?? 0),
    0,
  );

  return (
    <div className="container-page py-8 md:py-12">
      <Seo title={recipe.name} description={recipe.description} image={recipe.image} />
      <Breadcrumbs items={[{ label: 'Recipes', to: '/recipes' }, { label: recipe.name }]} />
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        <Img
          src={recipe.image}
          alt={recipe.name}
          priority
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="aspect-[4/3.4] w-full rounded-3xl object-cover lg:sticky lg:top-24"
        />
        <div>
          <span className="eyebrow">
            {recipe.minutes} min · {recipe.difficulty}
          </span>
          <h1 className="display mt-3 text-4xl md:text-5xl">{recipe.name}</h1>
          <p className="mt-4 text-lg text-[#4e5f52]">{recipe.description}</p>
          <h2 className="display mt-8 text-2xl">Ingredients from FARMORA</h2>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {ingredients.map((i) => {
              const v = i.product?.variants.find((x) => x.id === i.product?.defaultVariantId);
              return (
                <li key={i.productId} className="flex items-center justify-between gap-3 py-3">
                  <Link
                    to={`/product/${i.product?.slug ?? ''}`}
                    className="font-semibold text-forest hover:underline"
                  >
                    {i.product?.name} <span className="font-normal text-muted">· {v?.label}</span>
                  </Link>
                  <span
                    className={
                      i.product?.stockStatus === 'OUT_OF_STOCK' ? 'text-sm text-danger' : 'font-semibold'
                    }
                  >
                    {i.product?.stockStatus === 'OUT_OF_STOCK' ? 'Sold out' : v ? money(v.price) : ''}
                  </span>
                </li>
              );
            })}
          </ul>
          <Button
            size="lg"
            className="mt-5 w-full sm:w-auto"
            loading={addMany.isPending}
            onClick={() =>
              addMany.mutate({
                items: recipe.ingredients.map((i) => ({ productId: i.productId, quantity: 1 })),
                label: 'Recipe ingredients',
              })
            }
          >
            <Icon name="basket" size={18} /> Add all ingredients · {money(total)}
          </Button>
          <div className="mt-3">
            <CookMode title={recipe.name} steps={recipe.steps} />
          </div>
          <h2 className="display mt-10 text-2xl">Method</h2>
          <ol className="mt-4 space-y-4">
            {recipe.steps.map((s, i) => (
              <li key={i} className="flex gap-4">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sage font-bold text-forest">
                  {i + 1}
                </span>
                <p className="pt-1 leading-relaxed">{s}</p>
              </li>
            ))}
          </ol>
          <Notice className="mt-8">Quantities are a guide. Adjust to taste and to any dietary needs.</Notice>
        </div>
      </div>
    </div>
  );
}
