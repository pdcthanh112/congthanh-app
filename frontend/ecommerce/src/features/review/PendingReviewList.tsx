'use client';

import EmptyState from '@/components/common/EmptyState';
import QueryError from '@/components/common/QueryError';
import { ImageCustom } from '@/components/custom';
import { Skeleton } from '@/components/ui';
import { Link } from '@/i18n/routing';
import { IMAGE } from '@/utils/constants/path';
import { formatDate } from '@/utils/date';
import { PackageCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { usePendingReviews } from './hooks';
import ReviewDialog from './ReviewDialog';

export default function PendingReviewList() {
  const t = useTranslations('review');
  const locale = useLocale();
  const { data, isPending, isError, refetch } = usePendingReviews();

  if (isPending)
    return (
      <div className="space-y-3" aria-busy>
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  if (isError) return <QueryError onRetry={() => refetch()} />;
  if (data.length === 0) return <EmptyState icon={PackageCheck} title={t('pending_empty')} />;

  return (
    <ul className="divide-y">
      {data.map(({ orderId, purchasedAt, product }) => (
        <li key={`${orderId}-${product.id}`} className="flex items-center gap-3 py-3">
          <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded">
            <ImageCustom
              src={product.thumbnail || IMAGE.defaultImage}
              alt={product.name}
              fill
              sizes="56px"
              className="object-cover"
            />
          </span>
          <div className="min-w-0 flex-1">
            {product.slug ? (
              <Link href={`/product/${product.slug}`} className="line-clamp-2 hover:underline">
                {product.name}
              </Link>
            ) : (
              <span className="line-clamp-2">{product.name}</span>
            )}
            {purchasedAt && (
              <span className="text-sm text-muted-foreground">
                {t('purchased_at', { date: formatDate(purchasedAt, locale) })}
              </span>
            )}
          </div>
          <ReviewDialog mode="create" product={product} orderId={orderId} />
        </li>
      ))}
    </ul>
  );
}
