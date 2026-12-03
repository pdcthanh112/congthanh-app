'use client';

import StarRating from '@/components/common/StarRating';
import { ImageCustom } from '@/components/custom';
import { Avatar, AvatarFallback, Separator } from '@/components/ui';
import { useMarkReviewHelpful } from '@/features/review/hooks';
import type { Review } from '@/graphql/types';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import useAppModalStore from '@/store/useAppModal';
import { formatDateTime } from '@/utils/date';
import { BadgeCheck, ThumbsUp } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'react-toastify';

export default function ReviewComponent({ review }: { review: Review }) {
  const t = useTranslations('review');
  const locale = useLocale();
  const { status } = useSession();
  const openModalAuth = useAppModalStore((state) => state.openModalAuth);
  const errorMessage = useErrorMessage();
  const helpful = useMarkReviewHelpful();

  const [marked, setMarked] = useState(false);

  const handleHelpful = () => {
    if (status !== 'authenticated') {
      openModalAuth();
      return;
    }
    helpful.mutate(review.id, {
      onSuccess: () => setMarked(true),
      onError: (e) => toast.error(errorMessage(e)),
    });
  };

  return (
    <article className="mb-5 border-b pb-4">
      <div className="flex items-center gap-2">
        <Avatar>
          <AvatarFallback>{review.authorName.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        <span>{review.authorName}</span>
        {review.verifiedPurchase && (
          <span className="inline-flex items-center gap-1 text-xs text-green-600">
            <BadgeCheck size={14} aria-hidden />
            {t('verified_purchase')}
          </span>
        )}
      </div>
      <div className="my-1 flex flex-wrap items-center text-sm text-muted-foreground">
        <StarRating value={review.rating} size={14} />
        <Separator orientation="vertical" className="mx-2 h-4" />
        <time dateTime={review.createdAt}>{formatDateTime(review.createdAt, locale)}</time>
      </div>
      {review.title && <h3 className="font-medium">{review.title}</h3>}
      {review.content && <p className="whitespace-pre-line">{review.content}</p>}
      {review.mediaUrls.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-3">
          {review.mediaUrls.map((url, i) => (
            <span key={url} className="relative h-20 w-20 overflow-hidden rounded">
              <ImageCustom
                src={url}
                alt={t('media_alt', { index: i + 1 })}
                fill
                sizes="80px"
                className="object-cover"
              />
            </span>
          ))}
        </div>
      )}
      {review.sellerReply && (
        <div className="mt-3 rounded bg-muted p-3 text-sm">
          <span className="font-medium">{t('seller_reply')}: </span>
          <span className="whitespace-pre-line">{review.sellerReply}</span>
        </div>
      )}
      <button
        type="button"
        onClick={handleHelpful}
        disabled={marked || helpful.isPending}
        aria-pressed={marked}
        className="mt-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground disabled:opacity-60"
      >
        <ThumbsUp size={14} aria-hidden className={marked ? 'fill-current' : undefined} />
        {t('helpful', { count: review.helpfulCount + (marked ? 1 : 0) })}
      </button>
    </article>
  );
}
