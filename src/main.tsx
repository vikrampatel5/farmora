import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { legacyHashToPath } from '@/app/legacyRedirect';
import { Providers } from '@/app/Providers';
import { routes } from '@/app/routes';
import { startAnalytics } from '@/lib/analytics';
import '@/styles/index.css';

const legacy = legacyHashToPath(window.location.hash);
if (legacy) window.history.replaceState(null, '', legacy);

startAnalytics();

const router = createBrowserRouter(routes);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  </StrictMode>,
);

// Offline support and "add to home screen". Production builds only, so local
// development never serves stale files.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}
