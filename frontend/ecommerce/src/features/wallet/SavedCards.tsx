'use client';

import { makeDefaultPaymentMethod, removeSavedPaymentMethod } from '@/api/paymentApi';
import EmptyState from '@/components/common/EmptyState';
import QueryError from '@/components/common/QueryError';
import { BadgeCustom, ButtonCustom, CardCustom } from '@/components/custom';
import { Skeleton } from '@/components/ui';
import { stripeEnabled } from '@/features/checkout/components/StripePayment';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { PAYMENT_METHOD_KEY } from '@/utils/constants/queryKey';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CreditCard } from 'lucide-react';
import { useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { toast } from 'react-toastify';
import { useSavedPaymentMethods } from './hooks';

const CardSetupForm = dynamic(() => import('./CardSetupForm'), { ssr: false });

export default function SavedCards() {
  const t = useTranslations('wallet');
  const errorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);
  const { data, isPending, isError, refetch } = useSavedPaymentMethods();

  const onDone = {
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [PAYMENT_METHOD_KEY] }),
    onError: (e: unknown) => toast.error(errorMessage(e)),
  };
  const remove = useMutation({ mutationFn: removeSavedPaymentMethod, ...onDone });
  const makeDefault = useMutation({ mutationFn: makeDefaultPaymentMethod, ...onDone });

  return (
    <CardCustom className="p-4" contentClassName="space-y-3 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <CreditCard size={18} aria-hidden />
          {t('saved_cards')}
        </h2>
        {stripeEnabled() && !adding && (
          <ButtonCustom variant="outline" size="sm" onClick={() => setAdding(true)}>
            {t('add_card')}
          </ButtonCustom>
        )}
      </div>
      {adding && <CardSetupForm onSaved={() => setAdding(false)} />}
      {isPending && <Skeleton className="h-16 w-full" />}
      {isError && <QueryError onRetry={() => refetch()} />}
      {data?.length === 0 && !adding && <EmptyState icon={CreditCard} title={t('no_cards')} className="py-4" />}
      <ul className="space-y-2">
        {data?.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded border p-3 text-sm">
            <span className="flex items-center gap-2">
              <span className="font-medium capitalize">{c.brand ?? t('card')}</span>
              <span>•••• {c.last4}</span>
              <span className="text-muted-foreground">{t('card_expires', { month: String(c.expMonth).padStart(2, '0'), year: c.expYear })}</span>
              {c.isDefault && <BadgeCustom>{t('default_card')}</BadgeCustom>}
            </span>
            <span className="flex gap-2">
              {!c.isDefault && (
                <ButtonCustom variant="ghost" size="sm" onClick={() => makeDefault.mutate(c.id)} disabled={makeDefault.isPending}>
                  {t('make_default')}
                </ButtonCustom>
              )}
              <ButtonCustom variant="ghost" size="sm" onClick={() => remove.mutate(c.id)} disabled={remove.isPending}>
                {t('remove_card')}
              </ButtonCustom>
            </span>
          </li>
        ))}
      </ul>
    </CardCustom>
  );
}
