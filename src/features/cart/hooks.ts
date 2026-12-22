import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cartApi } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { qk } from '@/api/queryKeys';
import type { Cart } from '@/api/types';
import { useToast } from '@/components/ui/Toast';
import { useUi } from '@/app/UiContext';
import { track } from '@/lib/analytics';

export const useCart = () => useQuery({ queryKey: qk.cart, queryFn: cartApi.get, staleTime: 30_000 });

export function useCartActions() {
  const qc = useQueryClient();
  const toast = useToast();
  const { openCart } = useUi();
  const setCart = (cart: Cart) => qc.setQueryData(qk.cart, cart);
  const slugOf = (cart: Cart | undefined, productId: number) =>
    cart?.lines.find((l) => l.productId === productId)?.productSlug;
  const onError = (err: unknown) => toast(errorMessage(err), { tone: 'error' });

  const add = useMutation({
    mutationFn: (v: {
      productId: number;
      variantId?: string;
      quantity?: number;
      name?: string;
      label?: string;
    }) => cartApi.add(v.productId, v.variantId, v.quantity ?? 1),
    onSuccess: (cart, v) => {
      setCart(cart);
      track('add_to_cart', { label: slugOf(cart, v.productId), value: v.quantity ?? 1 });
      toast(`${v.name ?? 'Item'}${v.label ? ` · ${v.label}` : ''} added to your basket`, {
        action: { label: 'View basket', onClick: openCart },
      });
    },
    onError,
  });

  const addMany = useMutation({
    mutationFn: (v: {
      items: { productId: number; variantId?: string; quantity: number }[];
      label: string;
    }) => cartApi.addMany(v.items),
    onSuccess: ({ cart, skipped }, v) => {
      setCart(cart);
      for (const i of v.items) {
        const slug = slugOf(cart, i.productId);
        if (slug) track('add_to_cart', { label: slug, value: i.quantity });
      }
      toast(
        skipped.length
          ? `${v.label} added. Unavailable: ${skipped.join(', ')}.`
          : `${v.label} added to your basket`,
        {
          tone: skipped.length ? 'info' : 'success',
          action: { label: 'View basket', onClick: openCart },
        },
      );
    },
    onError,
  });

  const update = useMutation({
    mutationFn: (v: { lineId: string; quantity?: number; variantId?: string }) =>
      cartApi.update(v.lineId, { quantity: v.quantity, variantId: v.variantId }),
    onSuccess: setCart,
    onError,
  });

  const remove = useMutation({
    mutationFn: (lineId: string) => cartApi.remove(lineId),
    onSuccess: (cart, lineId) => {
      const line = qc.getQueryData<Cart>(qk.cart)?.lines.find((l) => l.id === lineId);
      if (line) track('remove_from_cart', { label: line.productSlug, value: line.quantity });
      setCart(cart);
    },
    onError,
  });

  const applyCoupon = useMutation({
    mutationFn: (code: string) => cartApi.applyCoupon(code),
    onSuccess: setCart,
  });
  const removeCoupon = useMutation({ mutationFn: cartApi.removeCoupon, onSuccess: setCart, onError });

  return { add, addMany, update, remove, applyCoupon, removeCoupon };
}

/** Quantity of a product (across pack sizes) currently in the basket. */
export function useQuantityInCart(productId: number) {
  const { data } = useCart();
  return data?.lines.filter((l) => l.productId === productId).reduce((s, l) => s + l.quantity, 0) ?? 0;
}
