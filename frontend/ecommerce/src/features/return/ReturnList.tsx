'use client';

import { cancelReturn, getMyReturns } from '@/api/returnApi';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import EmptyState from '@/components/common/EmptyState';
import QueryError from '@/components/common/QueryError';
import { BadgeCustom, ButtonCustom } from '@/components/custom';
import { Skeleton } from '@/components/ui';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { RETURN_KEY } from '@/utils/constants/queryKey';
import { CANCELLABLE_RETURN_STATUSES, RETURN_STATUS_TONE } from '@/utils/constants/status';
import { formatDateTime } from '@/utils/date';
import { formatMoney } from '@/utils/helper';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Undo2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'react-toastify';

export default function ReturnList() {
  const t = useTranslations('return');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({ queryKey: [RETURN_KEY, 'mine'], queryFn: getMyReturns });
  const cancel = useMutation({
    mutationFn: cancelReturn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [RETURN_KEY] });
      toast.success(t('cancelled'));
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (isPending)
    return (
      <div className="space-y-3" aria-busy>
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  if (isError) return <QueryError onRetry={() => refetch()} />;
  if (data.length === 0) return <EmptyState icon={Undo2} title={t('empty')} description={t('empty_hint')} />;

  const sorted = [...data].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <ul className="divide-y">
      {sorted.map((r) => (
        <li key={r.id} className="space-y-1 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium">{r.rmaCode}</span>
            <BadgeCustom tone={RETURN_STATUS_TONE[r.status]}>{t(`status.${r.status}`)}</BadgeCustom>
          </div>
          <p className="text-sm text-muted-foreground">
            {t('created_at', { date: formatDateTime(r.createdAt, locale) })} ·{' '}
            {t('item_count', { count: r.lines.reduce((sum, l) => sum + l.quantity, 0) })} ·{' '}
            {t(`refund_methods.${r.refundMethod}`)}
          </p>
          {r.refundAmount !== null && r.currency && (
            <p className="text-sm">
              {t('refund_amount')}: {formatMoney({ amount: r.refundAmount, currency: r.currency }, locale)}
            </p>
          )}
          {r.note && <p className="text-sm italic">{r.note}</p>}
          {CANCELLABLE_RETURN_STATUSES.includes(r.status) && (
            <ConfirmDialog title={t('cancel_confirm')} onConfirm={() => cancel.mutate(r.id)}>
              <ButtonCustom type="button" size="sm" variant="ghost" loading={cancel.isPending}>
                {t('cancel_request')}
              </ButtonCustom>
            </ConfirmDialog>
          )}
        </li>
      ))}
    </ul>
  );
}
