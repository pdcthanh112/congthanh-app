'use client';

import ConfirmDialog from '@/components/common/ConfirmDialog';
import EmptyState from '@/components/common/EmptyState';
import QueryError from '@/components/common/QueryError';
import StarRating from '@/components/common/StarRating';
import { ButtonCustom, PaginationCustom } from '@/components/custom';
import { Skeleton } from '@/components/ui';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { Link } from '@/i18n/routing';
import { MY_REVIEW_PAGE_SIZE } from '@/utils/constants/limits';
import { formatDate } from '@/utils/date';
import { MessageSquareText } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'react-toastify';
import { useDeleteMyReview, useMyReviews } from './hooks';
import ReviewDialog from './ReviewDialog';

export default function MyReviewList() {
  const t = useTranslations('review');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const [page, setPage] = useState(1);
  const { data, isPending, isError, refetch } = useMyReviews(page);
  const remove = useDeleteMyReview();

  const handleDelete = (id: string) =>
    remove.mutate(id, {
      onSuccess: () => toast.success(t('deleted')),
      onError: (e) => toast.error(errorMessage(e)),
    });

  if (isPending)
    return (
      <div className="space-y-3" aria-busy>
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    );
  if (isError) return <QueryError onRetry={() => refetch()} />;
  if (data.items.length === 0) return <EmptyState icon={MessageSquareText} title={t('mine_empty')} />;

  const totalPage = Math.ceil(data.total / MY_REVIEW_PAGE_SIZE);

  return (
    <>
      <ul className="divide-y">
        {data.items.map((review) => (
          <li key={review.id} className="space-y-1 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {review.product.slug ? (
                <Link href={`/product/${review.product.slug}`} className="font-medium hover:underline">
                  {review.product.name}
                </Link>
              ) : (
                <span className="font-medium">{review.product.name}</span>
              )}
              <div className="flex gap-2">
                <ReviewDialog mode="edit" product={review.product} review={review} />
                <ConfirmDialog title={t('delete_confirm')} onConfirm={() => handleDelete(review.id)}>
                  <ButtonCustom type="button" size="sm" variant="ghost" loading={remove.isPending}>
                    {t('delete')}
                  </ButtonCustom>
                </ConfirmDialog>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <StarRating value={review.rating} size={14} />
              <time dateTime={review.createdAt}>{formatDate(review.createdAt, locale)}</time>
            </div>
            {review.status === 'HIDDEN' && (
              <p className="rounded bg-amber-50 p-2 text-sm text-amber-800">
                {t('hidden', { reason: review.moderationReason ?? '' })}
              </p>
            )}
            {review.title && <p className="font-medium">{review.title}</p>}
            {review.content && <p className="whitespace-pre-line">{review.content}</p>}
            {review.sellerReply && (
              <p className="rounded bg-muted p-2 text-sm">
                <span className="font-medium">{t('seller_reply')}: </span>
                {review.sellerReply}
              </p>
            )}
          </li>
        ))}
      </ul>
      {totalPage > 1 && <PaginationCustom page={page} totalPage={totalPage} onChange={setPage} />}
    </>
  );
}
