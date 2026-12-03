'use client';

import { getMyLoyalty } from '@/api/walletApi';
import QueryError from '@/components/common/QueryError';
import { CardCustom } from '@/components/custom';
import { Skeleton } from '@/components/ui';
import { WALLET_KEY } from '@/utils/constants/queryKey';
import { formatDate } from '@/utils/date';
import { formatMoney } from '@/utils/helper';
import { useQuery } from '@tanstack/react-query';
import { Award } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

export default function LoyaltyCard() {
  const t = useTranslations('wallet');
  const locale = useLocale();
  const { data, isPending, isError, refetch } = useQuery({ queryKey: [WALLET_KEY, 'loyalty'], queryFn: getMyLoyalty });

  if (isPending) return <Skeleton className="h-32 w-full" />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  const number = new Intl.NumberFormat(locale);
  const expiring = data.lots.filter((l) => l.remaining > 0 && l.expiresAt).slice(0, 5);

  return (
    <CardCustom className="p-4" contentClassName="space-y-3 p-0">
      <h2 className="flex items-center gap-2 font-semibold">
        <Award size={18} aria-hidden />
        {t('loyalty')}
      </h2>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <dt className="text-sm text-muted-foreground">{t('tier')}</dt>
          <dd className="font-medium">{t.has(`tiers.${data.tier}`) ? t(`tiers.${data.tier}`) : data.tier}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">{t('available_points')}</dt>
          <dd className="font-medium">{number.format(data.available)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">{t('pending_points')}</dt>
          <dd className="font-medium">{number.format(data.pending)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">{t('points_value')}</dt>
          <dd className="font-medium">
            {formatMoney({ amount: data.availableValue, currency: data.currency }, locale)}
          </dd>
        </div>
      </dl>
      {expiring.length > 0 && (
        <div>
          <h3 className="mb-1 text-sm font-medium">{t('expiring')}</h3>
          <ul className="text-sm text-muted-foreground">
            {expiring.map((l) => (
              <li key={`${l.orderId}-${l.earnedAt}`}>
                {t('expiring_line', { points: number.format(l.remaining), date: formatDate(l.expiresAt!, locale) })}
              </li>
            ))}
          </ul>
        </div>
      )}
    </CardCustom>
  );
}
