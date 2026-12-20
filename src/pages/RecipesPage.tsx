import { RecipeCard } from '@/components/content/RecipeCard';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { ErrorState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Seo } from '@/components/ui/Seo';
import { Skeleton } from '@/components/ui/Skeleton';
import { useRecipes } from '@/features/catalog/hooks';

export default function RecipesPage() {
  const { data, isLoading, isError, refetch } = useRecipes();
  return (
    <div className="container-page py-8 md:py-12">
      <Seo title="Recipes" description="Simple seasonal recipes built around fresh FARMORA produce." />
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Recipes' }]} />
      <PageHeader
        eyebrow="Fresh ideas for your kitchen"
        title="Cook with the harvest."
        intro="Simple seasonal inspiration. Add every ingredient to your basket in one tap."
      />
      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-96 rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <ul className="grid gap-6 md:grid-cols-3">
          {data!.map((r) => (
            <li key={r.slug} className="flex">
              <RecipeCard recipe={r} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
