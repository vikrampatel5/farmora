import { useEffect } from 'react';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { track } from '@/lib/analytics';

/** Last-resort error screen. Never shows stack traces to shoppers. */
export function RouteError() {
  const error = useRouteError();
  if (import.meta.env.DEV) console.error(error);
  const message = error instanceof Error ? error.message : null;
  useEffect(() => {
    if (message) track('error', { label: message });
  }, [message]);
  const chunkFailed =
    error instanceof Error && /dynamically imported module|Loading chunk/i.test(error.message);
  return (
    <div className="grid min-h-dvh place-items-center bg-paper px-6 text-center">
      <div>
        <p className="eyebrow">Something went wrong</p>
        <h1 className="display mt-4 text-4xl">
          {isRouteErrorResponse(error) && error.status === 404 ? 'Page not found.' : 'We hit a snag.'}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-muted">
          {chunkFailed
            ? 'A newer version of FARMORA is available.'
            : 'Please try again. If it keeps happening, contact hello@farmora.in.'}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-forest px-5 py-2.5 font-semibold text-white"
          >
            Reload
          </button>
          <Link to="/" className="rounded-full border border-line px-5 py-2.5 font-semibold text-forest">
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
