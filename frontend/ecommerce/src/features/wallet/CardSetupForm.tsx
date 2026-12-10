'use client';

import { confirmCardSetup, startCardSetup } from '@/api/paymentApi';
import QueryError from '@/components/common/QueryError';
import { ButtonCustom } from '@/components/custom';
import { Skeleton } from '@/components/ui';
import { getStripe } from '@/features/checkout/components/StripePayment';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { PAYMENT_METHOD_KEY } from '@/utils/constants/queryKey';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { toast } from 'react-toastify';

function SetupForm({ onSaved }: { onSaved: () => void }) {
  const t = useTranslations('wallet');
  const stripe = useStripe();
  const elements = useElements();
  const errorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);

  const save = useMutation({
    mutationFn: confirmCardSetup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PAYMENT_METHOD_KEY] });
      toast.success(t('card_saved'));
      onSaved();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;
    setConfirming(true);
    const { error, setupIntent } = await stripe.confirmSetup({ elements, redirect: 'if_required' });
    setConfirming(false);
    if (error || !setupIntent) {
      toast.error(error?.message ?? t('card_save_failed'));
      return;
    }
    save.mutate(setupIntent.id);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <PaymentElement options={{ layout: 'tabs' }} />
      <ButtonCustom type="submit" loading={confirming || save.isPending} disabled={!stripe}>
        {t('save_card')}
      </ButtonCustom>
    </form>
  );
}

export default function CardSetupForm({ onSaved }: { onSaved: () => void }) {
  const locale = useLocale();
  const {
    data: clientSecret,
    isPending,
    isError,
    refetch,
  } = useQuery({
    queryKey: [PAYMENT_METHOD_KEY, 'setup'],
    queryFn: startCardSetup,
    gcTime: 0,
    staleTime: 0,
    retry: false,
  });

  if (isPending) return <Skeleton className="h-40 w-full" />;
  if (isError) return <QueryError onRetry={() => refetch()} />;

  return (
    <Elements stripe={getStripe()} options={{ clientSecret, locale: locale as 'auto' }}>
      <SetupForm onSaved={onSaved} />
    </Elements>
  );
}
