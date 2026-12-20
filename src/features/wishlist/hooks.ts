import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { wishlistApi } from '@/api/endpoints';
import { qk } from '@/api/queryKeys';
import { useToast } from '@/components/ui/Toast';

export const useWishlist = () =>
  useQuery({ queryKey: qk.wishlist, queryFn: wishlistApi.list, staleTime: 60_000 });

export function useToggleWishlist() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ productId, saved }: { productId: number; saved: boolean; name: string }) =>
      saved ? wishlistApi.remove(productId) : wishlistApi.add(productId),
    onMutate: async ({ productId, saved }) => {
      await qc.cancelQueries({ queryKey: qk.wishlist });
      const prev = qc.getQueryData<number[]>(qk.wishlist);
      qc.setQueryData<number[]>(qk.wishlist, (ids = []) =>
        saved ? ids.filter((x) => x !== productId) : [...ids, productId],
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      qc.setQueryData(qk.wishlist, ctx?.prev);
      toast('Could not update your saved picks.', { tone: 'error' });
    },
    onSuccess: (ids, { saved, name }) => {
      qc.setQueryData(qk.wishlist, ids);
      toast(saved ? `${name} removed from saved picks` : `${name} saved for later`, { tone: 'info' });
    },
  });
}
