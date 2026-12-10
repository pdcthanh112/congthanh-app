'use client';

import { addProductToCart, clearCart, deleteCartItem, getMyCart, updateCartItem } from '@/api/cartApi';
import type { Cart, CartLine } from '@/graphql/types';
import useGuestCartStore, { type GuestCartItem, type GuestCartSnapshot } from '@/store/useGuestCartStore';
import { CART_MAX_QUANTITY } from '@/utils/constants/limits';
import { CART_KEY } from '@/utils/constants/queryKey';
import { formatMoney } from '@/utils/helper';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { useLocale } from 'next-intl';
import { useMemo } from 'react';

function guestCart(items: GuestCartItem[], locale: string): Cart {
  const currency = items.find((i) => i.unitPrice)?.unitPrice?.currency ?? null;
  const lines: CartLine[] = items.map((i) => {
    const lineTotal = i.unitPrice ? { ...i.unitPrice, amount: i.unitPrice.amount * i.quantity } : null;
    return {
      id: i.productId,
      quantity: i.quantity,
      purchasable: true,
      issue: null,
      unitPrice: i.unitPrice,
      lineTotal: lineTotal ? { ...lineTotal, formatted: formatMoney(lineTotal, locale) } : null,
      product: { id: i.productId, name: i.name, slug: i.slug ?? '', thumbnail: i.thumbnail },
    };
  });
  const amount = lines.filter((l) => l.lineTotal && l.lineTotal.currency === currency).reduce((sum, l) => sum + (l.lineTotal?.amount ?? 0), 0);
  const subtotal = currency ? { amount, currency, formatted: formatMoney({ amount, currency }, locale) } : { amount: 0, currency: '', formatted: '' };
  return {
    id: null,
    itemCount: items.reduce((n, i) => n + i.quantity, 0),
    checkoutReady: false,
    subtotal,
    lines,
  };
}

export const useMyCart = () => {
  const { status } = useSession();
  const locale = useLocale();
  const items = useGuestCartStore((s) => s.items);
  const query = useQuery({
    queryKey: [CART_KEY],
    queryFn: getMyCart,
    enabled: status === 'authenticated',
    staleTime: 30_000,
  });
  const guest = useMemo(() => guestCart(items, locale), [items, locale]);
  if (status !== 'unauthenticated') return { ...query, isGuest: false };
  return { ...query, data: guest, isLoading: false, isError: false, error: null, isGuest: true };
};

const useCartMutation = <TVars>(serverFn: (vars: TVars) => Promise<Cart>, guestFn: (vars: TVars) => void) => {
  const queryClient = useQueryClient();
  const { status } = useSession();
  return useMutation({
    mutationKey: [CART_KEY],
    mutationFn: async (vars: TVars) => {
      if (status === 'authenticated') return serverFn(vars);
      guestFn(vars);
      return null;
    },
    onSuccess: (cart) => {
      if (cart) queryClient.setQueryData([CART_KEY], cart);
    },
  });
};

export type AddToCartVars = { productId: string; quantity: number; snapshot?: GuestCartSnapshot };

export const useAddProductToCart = () => {
  const add = useGuestCartStore((s) => s.add);
  return useCartMutation(
    ({ productId, quantity }: AddToCartVars) => addProductToCart({ productId, quantity }),
    ({ productId, quantity, snapshot }: AddToCartVars) => add(productId, quantity, snapshot ?? { name: '', slug: null, thumbnail: null, unitPrice: null }, CART_MAX_QUANTITY)
  );
};

export const useUpdateCartItem = () => {
  const setQuantity = useGuestCartStore((s) => s.setQuantity);
  return useCartMutation(
    (data: { itemId: string; quantity: number }) => updateCartItem(data),
    ({ itemId, quantity }: { itemId: string; quantity: number }) => setQuantity(itemId, quantity)
  );
};

export const useDeleteCartItem = () => {
  const remove = useGuestCartStore((s) => s.remove);
  return useCartMutation((itemId: string) => deleteCartItem(itemId), remove);
};

export const useClearCart = () => {
  const clear = useGuestCartStore((s) => s.clear);
  return useCartMutation(
    (_: void) => clearCart(),
    (_: void) => clear()
  );
};
