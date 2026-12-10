'use client';

import { addProductToCart } from '@/api/cartApi';
import useGuestCartStore from '@/store/useGuestCartStore';
import { CART_KEY } from '@/utils/constants/queryKey';
import { useQueryClient } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { useEffect, useRef } from 'react';

export default function GuestCartSync() {
  const { status } = useSession();
  const queryClient = useQueryClient();
  const running = useRef(false);

  useEffect(() => {
    if (status !== 'authenticated' || running.current) return;
    const { items, clear } = useGuestCartStore.getState();
    if (items.length === 0) return;
    running.current = true;
    (async () => {
      for (const item of items) {
        try {
          await addProductToCart({ productId: item.productId, quantity: item.quantity });
        } catch (e) {
          console.warn('guest cart line was not merged', item.productId, e);
        }
      }
      clear();
      await queryClient.invalidateQueries({ queryKey: [CART_KEY] });
      running.current = false;
    })();
  }, [status, queryClient]);

  return null;
}
