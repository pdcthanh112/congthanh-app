'use client';

import { getRecommendedForYou, getTrendingProducts } from '@/api/productApi';
import ShowListProduct from '@/features/product/components/ShowListProduct';
import { toProduct } from '@/graphql/legacy';
import { HOME_RECOMMENDATION_LIMIT } from '@/utils/constants/limits';
import { PRODUCT_KEY } from '@/utils/constants/queryKey';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

const FETCHERS = {
  trending: () => getTrendingProducts(HOME_RECOMMENDATION_LIMIT),
  for_you: () => getRecommendedForYou(HOME_RECOMMENDATION_LIMIT),
} as const;

interface RecommendationSectionProps {
  kind: keyof typeof FETCHERS;
}

export default function RecommendationSection({ kind }: RecommendationSectionProps) {
  const t = useTranslations('home');
  const { data, isPending, isError } = useQuery({
    queryKey: [PRODUCT_KEY, 'home', kind],
    queryFn: FETCHERS[kind],
    staleTime: 5 * 60_000,
  });

  if (isError || (!isPending && !data?.length)) return null;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6" aria-labelledby={`home-${kind}`}>
      <h2 id={`home-${kind}`} className="mb-4 text-xl font-semibold">
        {t(kind)}
      </h2>
      <ShowListProduct loading={isPending} skeletonCount={5} listProduct={data?.map((r) => toProduct(r.product))} />
    </section>
  );
}
