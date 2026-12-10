'use client';

import { getMyStoredValueAccounts, getStoredValueHistory } from '@/api/walletApi';
import EmptyState from '@/components/common/EmptyState';
import QueryError from '@/components/common/QueryError';
import { ButtonCustom, CardCustom } from '@/components/custom';
import { Skeleton } from '@/components/ui';
import type { StoredValueAccount } from '@/models/types';
import { WALLET_KEY } from '@/utils/constants/queryKey';
import { formatDateTime } from '@/utils/date';
import { formatMoney } from '@/utils/helper';
import { useQuery } from '@tanstack/react-query';
import { Gift } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import GiftCardRedeemForm from './GiftCardRedeemForm';

function AccountHistory({ account }: { account: StoredValueAccount }) {
  const t = useTranslations('wallet');
  const locale = useLocale();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [WALLET_KEY, 'history', account.id],
    queryFn: () => getStoredValueHistory(account.id),
  });

  if (isPending) return <Skeleton className="h-16 w-full" />;
  if (isError) return <QueryError onRetry={() => refetch()} />;
  if (data.length === 0) return <p className="text-sm text-muted-foreground">{t('no_history')}</p>;

  return (
    <ul className="divide-y text-sm">
      {data.map((m) => (
        <li key={`${m.at}-${m.type}-${m.amount}`} className="flex justify-between gap-2 py-1.5">
          <span>
            {t.has(`movement.${m.type}`) ? t(`movement.${m.type}`) : m.type}
            {m.reason && <span className="text-muted-foreground"> · {m.reason}</span>}
            <time dateTime={m.at} className="block text-xs text-muted-foreground">
              {formatDateTime(m.at, locale)}
            </time>
          </span>
          <span className="font-medium">{formatMoney({ amount: m.amount, currency: m.currency }, locale)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function StoredValueCard() {
  const t = useTranslations('wallet');
  const locale = useLocale();
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [WALLET_KEY, 'stored-value'],
    queryFn: getMyStoredValueAccounts,
  });

  return (
    <CardCustom className="p-4" contentClassName="space-y-3 p-0">
      <h2 className="flex items-center gap-2 font-semibold">
        <Gift size={18} aria-hidden />
        {t('balance')}
      </h2>
      <GiftCardRedeemForm />
      {isPending && <Skeleton className="h-16 w-full" />}
      {isError && <QueryError onRetry={() => refetch()} />}
      {data?.length === 0 && <EmptyState icon={Gift} title={t('no_balance')} className="py-4" />}
      <ul className="space-y-3">
        {data?.map((a) => (
          <li key={a.id} className="rounded border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-medium">{t.has(`kind.${a.kind}`) ? t(`kind.${a.kind}`) : a.kind}</p>
                <p className="text-sm text-muted-foreground">
                  {t('available')}: {formatMoney({ amount: a.available, currency: a.currency }, locale)}
                  {a.status !== 'ACTIVE' &&
                    ` · ${t.has(`account_status.${a.status}`) ? t(`account_status.${a.status}`) : a.status}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-lg font-semibold">
                  {formatMoney({ amount: a.balance, currency: a.currency }, locale)}
                </span>
                <ButtonCustom
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-expanded={openId === a.id}
                  onClick={() => setOpenId(openId === a.id ? null : a.id)}
                >
                  {t(openId === a.id ? 'hide_history' : 'show_history')}
                </ButtonCustom>
              </div>
            </div>
            {openId === a.id && (
              <div className="mt-2">
                <AccountHistory account={a} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </CardCustom>
  );
}
