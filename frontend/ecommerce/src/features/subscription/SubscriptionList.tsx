'use client';

import { cancelSubscription, getMySubscriptions, pauseSubscription, resumeSubscription, skipSubscription } from '@/api/subscriptionApi';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import EmptyState from '@/components/common/EmptyState';
import QueryError from '@/components/common/QueryError';
import { BadgeCustom, ButtonCustom } from '@/components/custom';
import { Skeleton } from '@/components/ui';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import type { Subscription } from '@/models/types';
import type { SubscriptionAction } from '@/utils/constants/enum';
import { SUBSCRIPTION_KEY } from '@/utils/constants/queryKey';
import { SUBSCRIPTION_ACTIONS_BY_STATUS, SUBSCRIPTION_STATUS_TONE } from '@/utils/constants/status';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Repeat } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'react-toastify';
import SubscriptionLineName from './SubscriptionLineName';

const ACTIONS: Record<SubscriptionAction, (id: string) => Promise<Subscription>> = {
  skip: skipSubscription,
  pause: (id) => pauseSubscription(id),
  resume: resumeSubscription,
  cancel: (id) => cancelSubscription(id),
};

const deliveryDate = (d: string, locale: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));

export default function SubscriptionList() {
  const t = useTranslations('subscription');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: [SUBSCRIPTION_KEY, 'mine'],
    queryFn: getMySubscriptions,
  });
  const act = useMutation({
    mutationFn: ({ id, action }: { id: string; action: SubscriptionAction }) => ACTIONS[action](id),
    onSuccess: (_, { action }) => {
      queryClient.invalidateQueries({ queryKey: [SUBSCRIPTION_KEY] });
      toast.success(t(`done.${action}`));
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (isPending)
    return (
      <div className="space-y-3" aria-busy>
        {Array.from({ length: 2 }, (_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
    );
  if (isError) return <QueryError onRetry={() => refetch()} />;
  if (data.length === 0) return <EmptyState icon={Repeat} title={t('empty')} description={t('empty_hint')} />;

  return (
    <ul className="space-y-3">
      {data.map((s) => (
        <li key={s.id} className="space-y-2 rounded border p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium">{t('every_days', { count: s.intervalDays })}</span>
            <BadgeCustom tone={SUBSCRIPTION_STATUS_TONE[s.status]}>{t(`status.${s.status}`)}</BadgeCustom>
          </div>
          <ul className="list-inside list-disc text-sm">
            {s.lines.map((l) => (
              <li key={l.productId}>
                <SubscriptionLineName productId={l.productId} /> × {l.quantity}
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">
            {s.nextDeliveryDate && s.status === 'ACTIVE' && t('next_delivery', { date: deliveryDate(s.nextDeliveryDate, locale) })}
            {s.pausedUntil && t('paused_until', { date: deliveryDate(s.pausedUntil, locale) })}
            {s.cancelReason && t('cancel_reason', { reason: s.cancelReason })}
          </p>
          <div className="flex flex-wrap gap-2">
            {SUBSCRIPTION_ACTIONS_BY_STATUS[s.status].map((action) =>
              action === 'cancel' ? (
                <ConfirmDialog key={action} title={t('cancel_confirm')} onConfirm={() => act.mutate({ id: s.id, action })}>
                  <ButtonCustom type="button" size="sm" variant="ghost" loading={act.isPending}>
                    {t(`actions.${action}`)}
                  </ButtonCustom>
                </ConfirmDialog>
              ) : (
                <ButtonCustom key={action} type="button" size="sm" variant="outline" loading={act.isPending} onClick={() => act.mutate({ id: s.id, action })}>
                  {t(`actions.${action}`)}
                </ButtonCustom>
              )
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
