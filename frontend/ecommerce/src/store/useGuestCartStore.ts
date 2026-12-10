import type { Money } from '@/graphql/types';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface GuestCartItem {
  productId: string;
  quantity: number;
  name: string;
  slug: string | null;
  thumbnail: string | null;
  unitPrice: Money | null;
}

export type GuestCartSnapshot = Omit<GuestCartItem, 'productId' | 'quantity'>;

interface GuestCartState {
  items: GuestCartItem[];
  add: (productId: string, quantity: number, snapshot: GuestCartSnapshot, maxQuantity: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

export const GUEST_CART_STORAGE_KEY = 'guest-cart';

const useGuestCartStore = create<GuestCartState>()(
  persist(
    (set) => ({
      items: [],
      add: (productId, quantity, snapshot, maxQuantity) =>
        set(({ items }) => {
          const existing = items.find((i) => i.productId === productId);
          if (!existing) return { items: [...items, { productId, quantity: Math.min(quantity, maxQuantity), ...snapshot }] };
          return {
            items: items.map((i) => (i.productId === productId ? { ...i, ...snapshot, quantity: Math.min(i.quantity + quantity, maxQuantity) } : i)),
          };
        }),
      setQuantity: (productId, quantity) => set(({ items }) => ({ items: items.map((i) => (i.productId === productId ? { ...i, quantity } : i)) })),
      remove: (productId) => set(({ items }) => ({ items: items.filter((i) => i.productId !== productId) })),
      clear: () => set({ items: [] }),
    }),
    { name: GUEST_CART_STORAGE_KEY, storage: createJSONStorage(() => localStorage) }
  )
);

export default useGuestCartStore;
