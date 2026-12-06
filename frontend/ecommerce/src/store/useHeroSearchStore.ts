import { create } from 'zustand';

interface HeroSearchState {
  heroSearchVisible: boolean;
  setHeroSearchVisible: (visible: boolean) => void;
}

const useHeroSearchStore = create<HeroSearchState>((set) => ({
  heroSearchVisible: false,
  setHeroSearchVisible: (visible) => set(() => ({ heroSearchVisible: visible })),
}));

export default useHeroSearchStore;
