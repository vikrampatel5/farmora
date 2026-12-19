import { Link } from 'react-router';
import type { Recipe } from '@/api/types';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  return (
    <article className="group relative flex flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-white transition hover:shadow-card">
      <div className="aspect-[16/10] overflow-hidden">
        <Img
          src={recipe.image}
          alt=""
          sizes="(min-width: 768px) 33vw, 100vw"
          maxWidth={960}
          className="size-full object-cover transition duration-700 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <span className="flex items-center gap-1.5 text-xs font-bold tracking-[0.12em] text-leaf-700 uppercase">
          <Icon name="clock" size={14} /> {recipe.minutes} min · {recipe.difficulty}
        </span>
        <h3 className="display mt-2 text-2xl">
          <Link to={`/recipes/${recipe.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {recipe.name}
          </Link>
        </h3>
        <p className="mt-2 text-muted">{recipe.description}</p>
        <span className="mt-auto pt-4 text-sm font-bold text-forest">View recipe →</span>
      </div>
    </article>
  );
}
