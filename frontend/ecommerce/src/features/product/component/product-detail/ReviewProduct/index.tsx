'use client';

import React, { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { countReviewsWithMedia, getProductReviews } from '@/api/reviewApi';
import { PaginationCustom, SelectCustom } from '@/components/custom';
import QueryError from '@/components/common/QueryError';
import { Skeleton } from '@/components/ui';
import type { RatingSummary } from '@/graphql/types';
import type { ReviewFilter } from '@/models/types';
import { REVIEW_SORTS } from '@/utils/constants/enum';
import { REVIEW_PAGE_SIZE } from '@/utils/constants/limits';
import { REVIEW_KEY } from '@/utils/constants/queryKey';
import ReviewComponent from './ReviewComponent';

interface ReviewProductProps {
  productId: string;
  ratingSummary: RatingSummary;
}

const STARS = [5, 4, 3, 2, 1] as const;

const chip = (active: boolean) =>
  `rounded border-2 px-3 py-1.5 ${active ? 'border-green-500' : 'border-gray-300 hover:border-gray-400'}`;

export default function ReviewProduct({ productId, ratingSummary }: ReviewProductProps) {
  const t = useTranslations('review');
  const [filter, setFilter] = useState<Required<ReviewFilter>>({ rating: 0, withMedia: false, sort: 'HELPFUL' });
  const [page, setPage] = useState(1);

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [REVIEW_KEY, productId, filter, page],
    queryFn: () => getProductReviews(productId, filter, page, REVIEW_PAGE_SIZE),
    placeholderData: keepPreviousData,
  });
  const { data: withMediaCount } = useQuery({
    queryKey: [REVIEW_KEY, productId, 'with-media-count'],
    queryFn: () => countReviewsWithMedia(productId),
  });

  const totalPage = data ? Math.ceil(data.total / REVIEW_PAGE_SIZE) : 0;

  const changeFilter = (next: Partial<ReviewFilter>) => {
    setFilter((f) => ({ ...f, ...next }));
    setPage(1);
  };

  return (
    <React.Fragment>
      <div className="my-8 flex flex-col gap-4 md:flex-row">
        <div className="text-lg font-medium md:w-1/5">{t('out_of_5', { value: ratingSummary.average.toFixed(1) })}</div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip(filter.rating === 0)} onClick={() => changeFilter({ rating: 0 })}>
            {t('all')} ({ratingSummary.count})
          </button>
          {STARS.map((star) => (
            <button
              key={star}
              type="button"
              aria-pressed={filter.rating === star}
              className={chip(filter.rating === star)}
              onClick={() => changeFilter({ rating: filter.rating === star ? 0 : star })}
            >
              {t('star_label', { count: star })} ({ratingSummary.stars[star - 1] ?? 0})
            </button>
          ))}
          <button
            type="button"
            aria-pressed={filter.withMedia}
            className={chip(filter.withMedia)}
            onClick={() => changeFilter({ withMedia: !filter.withMedia })}
          >
            {t('with_media')} ({withMediaCount ?? 0})
          </button>
        </div>
      </div>

      <SelectCustom
        id="review-sort"
        label={t('sort_by')}
        wrapperClassName="mb-4 ms-auto w-56"
        value={filter.sort}
        onValueChange={(sort) => changeFilter({ sort })}
        options={REVIEW_SORTS.map((s) => ({ value: s, label: t(`sort.${s}`) }))}
      />

      {isPending && (
        <div className="space-y-4" aria-busy>
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      )}
      {isError && <QueryError onRetry={() => refetch()} />}
      {data && data.items.length === 0 && <p className="py-6 text-center text-muted-foreground">{t('empty')}</p>}
      {data?.items.map((review) => (
        <ReviewComponent key={review.id} review={review} />
      ))}

      {totalPage > 1 && <PaginationCustom page={page} totalPage={totalPage} onChange={setPage} />}
    </React.Fragment>
  );
}
