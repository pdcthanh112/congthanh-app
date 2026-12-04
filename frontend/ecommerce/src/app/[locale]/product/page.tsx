import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import React from 'react';
import BreadcrumbComponent from '@/components/Breadcrumb';
import { categoryTreeQuery } from '@/features/category/queries';
import ProductListing from '@/features/product/components/listing/ProductListing';
import { parseProductFilter } from '@/features/product/filters';
import { productListQuery } from '@/features/product/queries';
import type { Locale } from '@/lib/locales';
import { makeServerQueryClient } from '@/lib/query-client';

type Props = {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ProductPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('common');
  const filter = parseProductFilter(await searchParams);

  const queryClient = makeServerQueryClient();
  await Promise.all([
    queryClient.prefetchQuery(categoryTreeQuery()),
    queryClient.prefetchInfiniteQuery(productListQuery(filter)),
  ]);

  return (
    <React.Fragment>
      <BreadcrumbComponent
        items={[
          { pageName: t('home'), url: '/home' },
          { pageName: t('product'), url: '' },
        ]}
      />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <ProductListing />
      </HydrationBoundary>
    </React.Fragment>
  );
}
