import Banner from '@/components/Banner';
import CategoryShortcuts from '@/features/home/CategoryShortcuts';
import RecommendationSection from '@/features/home/RecommendationSection';
import type { Locale } from '@/lib/locales';
import { makeServerQueryClient } from '@/lib/query-client';
import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import React from 'react';
import { homeProductsQuery } from './queries';
import ShowRecentSearchProduct from './ShowRecentSearchProduct';

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('home');

  const queryClient = makeServerQueryClient();
  await queryClient.prefetchQuery(homeProductsQuery(1));

  return (
    <React.Fragment>
      <Banner />
      <CategoryShortcuts />
      <RecommendationSection kind="trending" />
      <RecommendationSection kind="for_you" />
      <section className="mx-auto w-full max-w-7xl px-4 py-6">
        <h2 className="mb-4 text-xl font-semibold">{t('recent_products')}</h2>
        <HydrationBoundary state={dehydrate(queryClient)}>
          <ShowRecentSearchProduct />
        </HydrationBoundary>
      </section>
    </React.Fragment>
  );
}
