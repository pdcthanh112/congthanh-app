'use client';

import { getActiveFlashSales, getProductById } from '@/api/productApi';
import QueryError from '@/components/common/QueryError';
import { CardCustom } from '@/components/custom';
import { Skeleton } from '@/components/ui';
import ShowListProduct from '@/features/product/components/ShowListProduct';
import { FLASH_SALE_KEY, PRODUCT_KEY } from '@/utils/constants/queryKey';
import { formatDateTime } from '@/utils/date';
import { useQueries, useQuery } from '@tanstack/react-query';
import { Zap } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

export default function FlashSaleList() {
  const t = useTranslations('deal');
  const locale = useLocale();
  const sales = useQuery({ queryKey: [FLASH_SALE_KEY], queryFn: getActiveFlashSales, refetchInterval: 30_000 });
  const productIds = [...new Set((sales.data ?? []).map((s) => s.productId))];
  const products = useQueries({
    queries: productIds.map((id) => ({ queryKey: [PRODUCT_KEY, 'by-id', id], queryFn: () => getProductById(id), staleTime: 60_000 })),
  });

  if (sales.isPending) return <Skeleton className="h-32 w-full" />;
  if (sales.isError) return <QueryError onRetry={() => sales.refetch()} />;
  if (sales.data.length === 0) return null;

  const now = sales.dataUpdatedAt;
  const loaded = products.flatMap((q) => (q.data ? [q.data] : []));

  return (
    <section aria-labelledby="deal-flash" className="space-y-3">
      <h2 id="deal-flash" className="flex items-center gap-2 text-lg font-medium">
        <Zap size={18} aria-hidden />
        {t('flash_sales')}
      </h2>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {sales.data.map((s) => {
          const name = loaded.find((p) => p.id === s.productId)?.name ?? s.productId;
          const upcoming = new Date(s.opensAt).getTime() > now;
          const percentLeft = s.initial > 0 ? Math.round((s.remaining / s.initial) * 100) : 0;
          return (
            <li key={`${s.saleId}-${s.productId}`}>
              <CardCustom className="p-3" contentClassName="space-y-1 p-0 text-sm">
                <p className="line-clamp-1 font-medium">{name}</p>
                <p className="text-muted-foreground">
                  {upcoming ? t('flash_opens', { date: formatDateTime(s.opensAt, locale) }) : s.endsAt ? t('ends_at', { date: formatDateTime(s.endsAt, locale) }) : t('flash_live')}
                </p>
                <div
                  role="progressbar"
                  aria-label={t('flash_remaining', { remaining: s.remaining, initial: s.initial })}
                  aria-valuemin={0}
                  aria-valuemax={s.initial}
                  aria-valuenow={s.remaining}
                  className="h-2 w-full overflow-hidden rounded bg-muted"
                >
                  <div className="h-full bg-red-500" style={{ width: `${percentLeft}%` }} />
                </div>
                <p className="text-xs text-muted-foreground">
                  {t('flash_remaining', { remaining: s.remaining, initial: s.initial })}
                  {' · '}
                  {t('flash_limit', { limit: s.perCustomerLimit })}
                </p>
              </CardCustom>
            </li>
          );
        })}
      </ul>
      {loaded.length > 0 && <ShowListProduct listProduct={loaded} loading={false} />}
    </section>
  );
}
