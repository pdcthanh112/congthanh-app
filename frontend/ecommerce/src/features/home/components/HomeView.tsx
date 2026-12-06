import Banner from '@/components/Banner';
import type { Banner as BannerItem, Category } from '@/graphql/types';
import { cn } from '@/lib/utils';
import { HERO_POPULAR_CATEGORIES, HOME_CATEGORY_SHORTCUTS } from '@/utils/constants/limits';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import CategoryShortcuts from './CategoryShortcuts';
import HeroSearch from './HeroSearch';
import PopularCategories from './PopularCategories';
import RecommendationSection from './RecommendationSection';

interface HomeViewProps {
  banners: BannerItem[];
  categories: Category[];
  recentProducts: ReactNode;
}

export default async function HomeView({ banners, categories, recentProducts }: HomeViewProps) {
  const t = await getTranslations('home');
  const hasBanner = banners.length > 0;

  return (
    <>
      <section className="mx-auto w-full max-w-7xl px-4 pt-4">
        <Banner banners={banners} />
        <HeroSearch className={cn('relative z-10 mx-auto max-w-5xl', hasBanner ? '-mt-10 sm:-mt-16 lg:-mt-20' : 'mt-2')}>
          <PopularCategories categories={categories.slice(0, HERO_POPULAR_CATEGORIES)} />
        </HeroSearch>
      </section>
      <CategoryShortcuts categories={categories.slice(0, HOME_CATEGORY_SHORTCUTS)} />
      <RecommendationSection kind="trending" />
      <RecommendationSection kind="for_you" />
      <section className="mx-auto w-full max-w-7xl px-4 py-6">
        <h2 className="mb-4 text-xl font-semibold">{t('recent_products')}</h2>
        {recentProducts}
      </section>
    </>
  );
}
