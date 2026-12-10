'use client';

import { getLoyaltyHistory } from '@/api/walletApi';
import QueryError from '@/components/common/QueryError';
import { ButtonCustom, CardCustom } from '@/components/custom';
import { Skeleton } from '@/components/ui';
import { LOYALTY_HISTORY_PAGE } from '@/utils/constants/limits';
import { WALLET_KEY } from '@/utils/constants/queryKey';
import { formatDateTime } from '@/utils/date';
import { useInfiniteQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

export default function LoyaltyHistory() {
  const t = useTranslations('wallet');
  const locale = useLocale();
  const { data, isPending, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: [WALLET_KEY, 'loyalty-history'],
    queryFn: ({ pageParam }) => getLoyaltyHistory(pageParam, LOYALTY_HISTORY_PAGE),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => (last.length < LOYALTY_HISTORY_PAGE ? undefined : (last.at(-1)?.at ?? undefined)),
  });

  const number = new Intl.NumberFormat(locale);
  const rows = data?.pages.flat() ?? [];

  return (
    <CardCustom className="p-4" contentClassName="space-y-3 p-0">
      <h2 className="flex items-center gap-2 font-semibold">
        <History size={18} aria-hidden />
        {t('points_history')}
      </h2>
      {isPending && <Skeleton className="h-24 w-full" />}
      {isError && <QueryError onRetry={() => refetch()} />}
      {!isPending && !isError && rows.length === 0 && <p className="text-sm text-muted-foreground">{t('no_points_history')}</p>}
      {rows.length > 0 && (
        <ul className="divide-y text-sm">
          {rows.map((r) => (
            <li key={`${r.kind}-${r.orderId}-${r.at}`} className="flex justify-between gap-2 py-1.5">
              <span>
                {t(`activity.${r.kind}`)}
                {r.orderId && <span className="text-muted-foreground"> · {t('order_ref', { id: r.orderId })}</span>}
                <time dateTime={r.at} className="block text-xs text-muted-foreground">
                  {formatDateTime(r.at, locale)}
                </time>
              </span>
              <span className={r.kind === 'EARNED' ? 'font-medium text-green-600' : 'font-medium'}>
                {r.kind === 'EARNED' ? '+' : '−'}
                {number.format(r.points)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {hasNextPage && (
        <ButtonCustom variant="outline" size="sm" onClick={() => fetchNextPage()} loading={isFetchingNextPage}>
          {t('load_more')}
        </ButtonCustom>
      )}
    </CardCustom>
  );
}
