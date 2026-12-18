import { useQuery } from '@tanstack/react-query';
import { deliveryApi } from '@/api/endpoints';
import { qk } from '@/api/queryKeys';
import { useLocalPreference } from '@/lib/useLocalPreference';

export const PIN_RE = /^[1-9][0-9]{5}$/;

export function usePin() {
  return useLocalPreference<string | null>('farmora:pin', null);
}

export const useServiceability = (pin: string | null | undefined) =>
  useQuery({
    queryKey: qk.serviceability(pin ?? ''),
    queryFn: () => deliveryApi.serviceability(pin!),
    enabled: Boolean(pin && PIN_RE.test(pin)),
    staleTime: 10 * 60_000,
  });

export const useSlots = (pin: string | null | undefined) =>
  useQuery({
    queryKey: qk.slots(pin ?? ''),
    queryFn: () => deliveryApi.slots(pin!),
    enabled: Boolean(pin && PIN_RE.test(pin)),
    refetchInterval: 60_000,
  });
