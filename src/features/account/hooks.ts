import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { accountApi, engagementApi, ordersApi, subscriptionsApi } from '@/api/endpoints';
import { qk } from '@/api/queryKeys';
import type { Subscription } from '@/api/types';
import { useSession } from '@/features/auth/hooks';

function useAuthed() {
  const { data } = useSession();
  return Boolean(data?.user);
}

export const useAddresses = () => {
  const enabled = useAuthed();
  return useQuery({ queryKey: qk.addresses, queryFn: accountApi.addresses, enabled });
};
export const useNotificationPrefs = () =>
  useQuery({ queryKey: qk.notifications, queryFn: accountApi.notifications, enabled: useAuthed() });
export const useWallet = () =>
  useQuery({ queryKey: qk.wallet, queryFn: accountApi.wallet, enabled: useAuthed() });
export const useLists = () =>
  useQuery({ queryKey: qk.lists, queryFn: accountApi.lists, enabled: useAuthed() });
export const useOrders = () =>
  useQuery({ queryKey: qk.orders, queryFn: () => ordersApi.list(0), enabled: useAuthed() });
export const useOrder = (id: string) =>
  useQuery({ queryKey: qk.order(id), queryFn: () => ordersApi.get(id), enabled: useAuthed() });
export const useSubscriptions = () =>
  useQuery({ queryKey: qk.subscriptions, queryFn: subscriptionsApi.list, enabled: useAuthed() });
export const useTickets = () =>
  useQuery({ queryKey: qk.tickets, queryFn: engagementApi.tickets, enabled: useAuthed() });

export function useSubscriptionAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'pause' | 'resume' | 'skipNext' | 'cancel' }) =>
      subscriptionsApi[action](id),
    onSuccess: (sub) =>
      qc.setQueryData<Subscription[]>(
        qk.subscriptions,
        (all) => all?.map((s) => (s.id === sub.id ? sub : s)) ?? [sub],
      ),
  });
}
