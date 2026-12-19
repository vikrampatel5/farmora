import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { legacyHashToPath } from '@/app/legacyRedirect';
import { Providers } from '@/app/Providers';
import { routes } from '@/app/routes';
import '@/styles/index.css';

const legacy = legacyHashToPath(window.location.hash);
if (legacy) window.history.replaceState(null, '', legacy);

const router = createBrowserRouter(routes);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  </StrictMode>,
);
