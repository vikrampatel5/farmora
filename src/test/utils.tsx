import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { setTransport } from '@/api/client';
import { createLocalTransport } from '@/api/local';
import { memoryStore } from '@/api/local/db';
import { createQueryClient, Providers } from '@/app/Providers';
import { routes } from '@/app/routes';

export const FIXED_NOW = new Date('2026-12-18T03:30:00Z'); // 9:00 AM IST

export function freshTransport(now: () => Date = () => FIXED_NOW) {
  const t = createLocalTransport({ store: memoryStore(), latencyMs: 0, now });
  setTransport(t);
  return t;
}

export function renderApp(path = '/', opts: { now?: () => Date } = {}) {
  const transport = freshTransport(opts.now);
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { ...client.getDefaultOptions().queries, retry: false } });
  const user = userEvent.setup();
  const utils = render(
    <Providers client={client}>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { ...utils, user, router, transport, client };
}
