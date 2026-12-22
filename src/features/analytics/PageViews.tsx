import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { useSession } from '@/features/auth/hooks';
import { endPage, pageView, setSignedIn } from '@/lib/analytics';

/** Counts each page of the shop. Lives in the shop layout, so the dashboard never counts itself. */
export function PageViews() {
  const { pathname } = useLocation();
  const { data: session } = useSession();

  useEffect(() => setSignedIn(Boolean(session)), [session]);

  useEffect(() => {
    // A short wait skips addresses that only redirect, such as /checkout to /login.
    const t = setTimeout(() => pageView(pathname), 100);
    return () => clearTimeout(t);
  }, [pathname]);

  useEffect(() => endPage, []);
  return null;
}
