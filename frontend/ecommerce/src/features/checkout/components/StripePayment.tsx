'use client';

import type { PaymentMethod } from '@/graphql/types';
import { STRIPE_PAYMENT_METHODS } from '@/utils/constants/enum';
import { toMinorUnits } from '@/utils/helper';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { loadStripe, type Stripe } from '@stripe/stripe-js';
import { useLocale, useTranslations } from 'next-intl';
import { type RefObject, useImperativeHandle } from 'react';

const PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? '';

let stripePromise: Promise<Stripe | null> | null = null;
export const getStripe = () => {
  stripePromise ??= loadStripe(PUBLISHABLE_KEY);
  return stripePromise;
};

export const stripeEnabled = () => PUBLISHABLE_KEY !== '';

export type StripeTokenResult = { paymentToken: string; paymentMethod: PaymentMethod };

export type StripePaymentHandle = { tokenize: (returnUrl: string) => Promise<StripeTokenResult> };

function PaymentForm({ handle }: { handle: RefObject<StripePaymentHandle | null> }) {
  const stripe = useStripe();
  const elements = useElements();
  const t = useTranslations('checkout');

  useImperativeHandle(handle, () => ({
    tokenize: async (returnUrl: string) => {
      if (!stripe || !elements) throw new Error(t('stripe_not_ready'));
      const submitted = await elements.submit();
      if (submitted.error) throw new Error(submitted.error.message ?? t('payment_failed'));
      const { error, confirmationToken } = await stripe.createConfirmationToken({
        elements,
        params: { return_url: returnUrl },
      });
      if (error || !confirmationToken) throw new Error(error?.message ?? t('payment_failed'));
      const preview = confirmationToken.payment_method_preview;
      const wallet = preview.card?.wallet?.type;
      const paymentMethod = STRIPE_PAYMENT_METHODS[wallet ?? preview.type];
      if (!paymentMethod) throw new Error(t('payment_method_unsupported'));
      return { paymentToken: confirmationToken.id, paymentMethod };
    },
  }));

  return <PaymentElement options={{ layout: 'tabs' }} />;
}

export default function StripePayment({ amount, currency, handle }: { amount: number; currency: string; handle: RefObject<StripePaymentHandle | null> }) {
  const locale = useLocale();

  const minor = Math.max(1, toMinorUnits(amount, currency));

  return (
    <Elements
      stripe={getStripe()}
      options={{
        mode: 'payment',
        amount: minor,
        currency: currency.toLowerCase(),
        paymentMethodCreation: 'manual',
        locale: locale as 'auto',
      }}
    >
      <PaymentForm handle={handle} />
    </Elements>
  );
}
