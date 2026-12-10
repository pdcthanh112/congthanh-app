'use client';

import { formatAddress } from '@/api/addressApi';
import PaymentPaypal from '@/assets/icons/payment-paypal.png';
import { ButtonCustom, ImageCustom, TextareaCustom } from '@/components/custom';
import AddressPicker from '@/features/address/AddressPicker';
import { useMyAddresses } from '@/features/address/hooks';
import { useMyCart } from '@/features/cart/hooks';
import { newIdempotencyKey, useCheckoutSession } from '@/features/checkout/hooks';
import type { CheckoutResult, PaymentMethod, ShippingAddress } from '@/graphql/types';
import { useErrorMessage } from '@/hooks/useErrorMessage';
import { useRouter } from '@/i18n/routing';
import { errorReason } from '@/lib/errors';
import { type CheckoutPaymentOption } from '@/utils/constants/enum';
import { useLocale, useTranslations } from 'next-intl';
import React, { useRef, useState } from 'react';
import { toast } from 'react-toastify';
import CheckoutSummary from './CheckoutSummary';
import ShippingOptions from './ShippingOptions';
import StripePayment, { stripeEnabled, type StripePaymentHandle } from './StripePayment';
import WalletRedemption, { type WalletRedemptionValue } from './WalletRedemption';

const NO_REDEMPTION: WalletRedemptionValue = { storeCredit: 0, loyaltyPoints: 0 };

function useAfterPlaced() {
  const router = useRouter();
  const t = useTranslations('checkout');
  return (result: CheckoutResult) => {
    if (result.status === 'REJECTED') {
      toast.error(result.failureReason ?? t('payment_failed'));
      return;
    }
    if (result.status === 'PENDING_REVIEW') {
      toast.info(t('pending_review'));
      router.push({ pathname: '/checkout/thank-you', query: { session: result.checkoutSessionId } });
      return;
    }
    toast.success(t('success'));
    router.push({ pathname: '/checkout/thank-you', query: { order: result.orderCode ?? '' } });
  };
}

export default function CheckoutView() {
  const t = useTranslations('checkout');
  const tc = useTranslations('common');
  const tAddressRequired = useTranslations('address')('required');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const afterPlaced = useAfterPlaced();

  const { data: cart, isLoading: cartLoading, isError: cartError, refetch: refetchCart } = useMyCart();
  const { data: addressData } = useMyAddresses();
  const [pickedAddress, setAddress] = useState<ShippingAddress | null>(null);
  const address = pickedAddress ?? addressData?.defaultAddress ?? null;
  const [pickerOpen, setPickerOpen] = useState(false);

  const { session, open, update, place, reopen } = useCheckoutSession(address?.id ?? null);
  const quoting = open.isPending || update.isPending;

  const stripeOn = stripeEnabled();
  const [option, setOption] = useState<CheckoutPaymentOption>(stripeOn ? 'STRIPE' : 'PAYPAL');
  const [note, setNote] = useState('');
  const [redemption, setRedemption] = useState<WalletRedemptionValue>(NO_REDEMPTION);
  const [placeKey, setPlaceKey] = useState(newIdempotencyKey);
  const stripe = useRef<StripePaymentHandle | null>(null);

  const amountDue = session ? Math.max(0, session.total.amount - redemption.storeCredit) : null;

  const handleUpdateError = (e: unknown) => toast.error(errorMessage(e));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) {
      toast.error(tAddressRequired);
      return;
    }
    if (!session) return;
    const returnUrl = `${window.location.origin}/${locale}/checkout/thank-you`;
    try {
      if (note.trim()) await update.mutateAsync({ note: note.trim() });
      let paymentMethod: PaymentMethod = 'PAYPAL';
      let paymentToken: string | null = null;
      if (option === 'STRIPE') {
        if (!stripe.current) throw new Error(t('stripe_not_ready'));
        ({ paymentMethod, paymentToken } = await stripe.current.tokenize(returnUrl));
      }
      const result = await place.mutateAsync({
        idempotencyKey: placeKey,
        paymentMethod,
        paymentToken,
        returnUrl,
        expectedTotal: session.total.amount,
        storeCredit: redemption.storeCredit || null,
        loyaltyPoints: redemption.loyaltyPoints || null,
      });
      setPlaceKey(newIdempotencyKey());
      afterPlaced(result);
    } catch (err) {
      handlePlaceError(err);
    }
  };

  const handlePlaceError = (err: unknown) => {
    const reason = errorReason(err);
    if (reason === 'PRICE_CHANGED') {
      setPlaceKey(newIdempotencyKey());
      update.mutate({});
      toast.warn(t('price_changed'));
      return;
    }
    if (reason === 'SESSION_EXPIRED' || session?.status === 'EXPIRED') {
      reopen();
      toast.warn(t('session_expired'));
      return;
    }
    toast.error(err instanceof Error && !errorReason(err) ? err.message : errorMessage(err));
  };

  const placing = place.isPending;
  const canPlace = Boolean(session) && session?.status === 'OPEN' && Boolean(cart?.checkoutReady) && !quoting;

  return (
    <div className="bg-card py-3">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-4 px-4 lg:flex-row">
        <form onSubmit={handleSubmit} className="w-full space-y-5 rounded-md border border-border px-4 py-5 lg:flex-1" noValidate>
          <h1 className="text-xl font-medium">{t('title')}</h1>

          <section aria-labelledby="checkout-address">
            <h2 id="checkout-address" className="mb-2 font-medium">
              {t('shipping_address')}
            </h2>
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <p className="break-words">
                {address ? (
                  <>
                    <span className="font-medium">{address.fullName}</span> · {address.phoneNumber}
                    <br />
                    {formatAddress(address)}
                  </>
                ) : (
                  <span className="text-red-600">{tAddressRequired}</span>
                )}
              </p>
              <ButtonCustom type="button" variant="outline" onClick={() => setPickerOpen(true)}>
                {tc('change')}
              </ButtonCustom>
            </div>
          </section>

          <AddressPicker open={pickerOpen} onOpenChange={setPickerOpen} selectedId={address?.id} onSelect={setAddress} />

          {session && (
            <ShippingOptions
              options={session.shippingOptions}
              disabled={quoting}
              onSelect={(o) => update.mutate({ carrier: o.carrier, serviceCode: o.serviceCode }, { onError: handleUpdateError })}
            />
          )}

          {session && <WalletRedemption currency={session.total.currency} orderTotal={session.total.amount} value={redemption} onChange={setRedemption} />}

          <fieldset className="space-y-3">
            <legend className="mb-2 font-medium">{t('payment_method')}</legend>
            <div className="flex flex-wrap gap-4">
              {stripeOn && (
                <label className="flex cursor-pointer items-center gap-2">
                  <input type="radio" name="payment-option" checked={option === 'STRIPE'} onChange={() => setOption('STRIPE')} />
                  <span>{t('pay_with_stripe')}</span>
                </label>
              )}
              <label className="flex cursor-pointer items-center gap-2">
                <input type="radio" name="payment-option" checked={option === 'PAYPAL'} onChange={() => setOption('PAYPAL')} />
                <span>{t('paypal')}</span>
                <ImageCustom src={PaymentPaypal} alt="" width={40} />
              </label>
            </div>
            {option === 'STRIPE' && session && amountDue !== null && <StripePayment amount={amountDue} currency={session.total.currency} handle={stripe} />}
            {option === 'PAYPAL' && <p className="text-sm text-muted-foreground">{t('gateway_redirect_notice')}</p>}
          </fieldset>

          <TextareaCustom id="checkout-note" label={t('note')} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} showCount />

          <div className="flex justify-center">
            <ButtonCustom type="submit" className="w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 sm:w-2/5" disabled={placing || !canPlace}>
              {placing ? t('placing') : t('place_order')}
            </ButtonCustom>
          </div>
        </form>

        <CheckoutSummary
          cart={cart}
          cartLoading={cartLoading}
          cartError={cartError}
          onRetryCart={() => refetchCart()}
          session={session}
          quoting={quoting}
          amountDue={amountDue}
          onApplyPromotion={(code) => update.mutate({ promotionCode: code }, { onError: handleUpdateError })}
          onRemovePromotion={() => update.mutate({ removePromotion: true }, { onError: handleUpdateError })}
        />
      </div>
    </div>
  );
}
