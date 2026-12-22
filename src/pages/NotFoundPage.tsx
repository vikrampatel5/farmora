import { useEffect } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { Seo } from '@/components/ui/Seo';
import { track } from '@/lib/analytics';

export default function NotFoundPage() {
  useEffect(() => track('not_found'), []);
  return (
    <div className="container-page grid min-h-[55vh] place-items-center py-16 text-center">
      <Seo title="Page not found" noindex />
      <div>
        <span className="eyebrow">Oops</span>
        <h1 className="display mt-4 text-5xl">We couldn't find that page.</h1>
        <p className="mx-auto mt-3 max-w-md text-muted">
          It may have moved, or the harvest has changed. Let's get you back to fresh produce.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <ButtonLink to="/">Return home</ButtonLink>
          <ButtonLink to="/shop" variant="outline">
            Shop produce
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
