import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/api/endpoints';
import { qk } from '@/api/queryKeys';
import { tokenStore } from '@/api/tokenStore';
import type { Session } from '@/api/types';
import { track } from '@/lib/analytics';

export const useSession = () =>
  useQuery({ queryKey: qk.session, queryFn: authApi.session, staleTime: 5 * 60_000 });

function useOnSession() {
  const qc = useQueryClient();
  return (session: Session) => {
    tokenStore.set(session.accessToken);
    qc.setQueryData(qk.session, session);
    // Per-user data must be refetched for the new identity.
    qc.removeQueries({
      predicate: (q) => ['me', 'orders', 'subscriptions', 'tickets'].includes(String(q.queryKey[0])),
    });
  };
}

export function useLogin() {
  const onSession = useOnSession();
  return useMutation({
    mutationFn: (v: { email: string; password: string }) => authApi.login(v.email, v.password),
    onSuccess: (s) => {
      track('login');
      onSession(s);
    },
  });
}

export function useRegister() {
  const onSession = useOnSession();
  return useMutation({
    mutationFn: (v: { name: string; email: string; password: string }) =>
      authApi.register(v.name, v.email, v.password),
    onSuccess: (s) => {
      track('sign_up');
      onSession(s);
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      tokenStore.set(null);
      qc.setQueryData(qk.session, null);
      qc.removeQueries({
        predicate: (q) => ['me', 'orders', 'subscriptions', 'tickets'].includes(String(q.queryKey[0])),
      });
    },
  });
}
