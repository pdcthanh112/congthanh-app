import { COMPARE_MAX_PRODUCTS } from '@/utils/constants/limits';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface CompareState {
  slugs: string[];
  toggle: (slug: string) => boolean;
  remove: (slug: string) => void;
  clear: () => void;
}

const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      slugs: [],
      toggle: (slug) => {
        const { slugs } = get();
        if (slugs.includes(slug)) {
          set({ slugs: slugs.filter((s) => s !== slug) });
          return true;
        }
        if (slugs.length >= COMPARE_MAX_PRODUCTS) return false;
        set({ slugs: [...slugs, slug] });
        return true;
      },
      remove: (slug) => set(({ slugs }) => ({ slugs: slugs.filter((s) => s !== slug) })),
      clear: () => set({ slugs: [] }),
    }),
    { name: 'compare-products', storage: createJSONStorage(() => localStorage) }
  )
);

export default useCompareStore;
