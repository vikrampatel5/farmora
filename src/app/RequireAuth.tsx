import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useSession } from '@/features/auth/hooks';
import { PageFallback } from './Layout';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { data, isLoading } = useSession();
  const location = useLocation();
  if (isLoading) return <PageFallback />;
  if (!data?.user)
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return <>{children}</>;
}
