import HomeView from '@/features/home/components/HomeView';
import ShowRecentSearchProduct from '@/features/home/components/ShowRecentSearchProduct';
import { homeProductsQuery } from '@/features/home/queries';
import { getHomeBanners, getHomeCategories } from '@/features/home/server';
import type { Locale } from '@/lib/locales';
import { makeServerQueryClient } from '@/lib/query-client';
import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { setRequestLocale } from 'next-intl/server';

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const queryClient = makeServerQueryClient();
  const [banners, categories] = await Promise.all([getHomeBanners(), getHomeCategories(), queryClient.prefetchQuery(homeProductsQuery(1))]);

  return (
    <HomeView
      banners={banners}
      categories={categories}
      recentProducts={
        <HydrationBoundary state={dehydrate(queryClient)}>
          <ShowRecentSearchProduct />
        </HydrationBoundary>
      }
    />
  );
}
