'use client';

import { getDiscountedProducts } from '@/api/productApi';
import { getActivePromotions } from '@/api/voucherApi';
import EmptyState from '@/components/common/EmptyState';
import QueryError from '@/components/common/QueryError';
import { Skeleton } from '@/components/ui';
import ShowListProduct from '@/features/product/components/ShowListProduct';
import { Link } from '@/i18n/routing';
import { cn } from '@/lib/utils';
import { DEAL_TYPES, type DealType } from '@/utils/constants/enum';
import { DEAL_PRODUCT_POOL } from '@/utils/constants/limits';
import { PATH } from '@/utils/constants/path';
import { PRODUCT_KEY, PROMOTION_KEY } from '@/utils/constants/queryKey';
import { useQuery } from '@tanstack/react-query';
import { Ticket } from 'lucide-react';
import { useTranslations } from 'next-intl';
import FlashSaleList from './FlashSaleList';
import PromotionCard from './PromotionCard';

export default function DealsView({ type }: { type: DealType | null }) {
  const t = useTranslations('deal');
  const promotions = useQuery({ queryKey: [PROMOTION_KEY, 'active'], queryFn: () => getActivePromotions(), staleTime: 60_000 });
  const discounted = useQuery({
    queryKey: [PRODUCT_KEY, 'discounted', DEAL_PRODUCT_POOL],
    queryFn: () => getDiscountedProducts(DEAL_PRODUCT_POOL),
    staleTime: 60_000,
  });

  const items = (promotions.data?.items ?? []).filter((p) => p.active && (!type || p.type === type));
  const tabs: { key: DealType | null; href: string }[] = [{ key: null, href: PATH.DEALS }, ...DEAL_TYPES.map((k) => ({ key: k, href: `${PATH.DEALS}?type=${k}` }))];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-5">
      <h1 className="text-2xl font-semibold">{type ? t(`type.${type}`) : t('title')}</h1>
      <nav aria-label={t('title')} className="flex gap-2">
        {tabs.map((tab) => (
          <Link
            key={tab.key ?? 'all'}
            href={tab.href}
            aria-current={tab.key === type ? 'page' : undefined}
            className={cn('rounded-full border px-3 py-1 text-sm', tab.key === type && 'bg-primary text-primary-foreground')}
          >
            {tab.key ? t(`type.${tab.key}`) : t('all')}
          </Link>
        ))}
      </nav>

      {(!type || type === 'FLASH_SALE') && <FlashSaleList />}

      <section aria-labelledby="deal-codes" className="space-y-3">
        <h2 id="deal-codes" className="text-lg font-medium">
          {t('codes')}
        </h2>
        {promotions.isPending && <Skeleton className="h-32 w-full" />}
        {promotions.isError && <QueryError onRetry={() => promotions.refetch()} />}
        {promotions.isSuccess && items.length === 0 && <EmptyState icon={Ticket} title={t('no_codes')} />}
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <li key={p.id}>
              <PromotionCard promotion={p} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="deal-products" className="space-y-3">
        <h2 id="deal-products" className="text-lg font-medium">
          {t('discounted_products')}
        </h2>
        {discounted.isError ? <QueryError onRetry={() => discounted.refetch()} /> : <ShowListProduct listProduct={discounted.data ?? []} loading={discounted.isPending} />}
      </section>
    </div>
  );
}
