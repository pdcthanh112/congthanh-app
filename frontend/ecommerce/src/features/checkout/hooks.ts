'use client';

import { openCheckout, placeCheckout, updateCheckout } from '@/api/checkoutApi';
import type { CheckoutResult, ID, PlaceCheckoutInput, UpdateCheckoutInput } from '@/graphql/types';
import { useMutation } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

export const newIdempotencyKey = () => crypto.randomUUID();

export function useCheckoutSession(addressId: ID | null) {
  const [session, setSession] = useState<CheckoutResult | null>(null);
  const openKey = useRef(newIdempotencyKey());
  const openedFor = useRef<ID | null>(null);

  const open = useMutation({
    mutationFn: (shippingAddressId: ID) => openCheckout({ idempotencyKey: openKey.current, shippingAddressId }),
    onSuccess: setSession,
  });
  const update = useMutation({
    mutationFn: (input: UpdateCheckoutInput) => {
      if (!session) throw new Error('checkout session is not open');
      return updateCheckout(session.checkoutSessionId, input);
    },
    onSuccess: setSession,
  });
  const place = useMutation({
    mutationFn: (input: PlaceCheckoutInput) => {
      if (!session) throw new Error('checkout session is not open');
      return placeCheckout(session.checkoutSessionId, input);
    },
    onSuccess: setSession,
  });

  const { mutate: openMutate } = open;
  const { mutate: updateMutate } = update;
  useEffect(() => {
    if (!addressId || openedFor.current === addressId) return;
    const first = openedFor.current === null;
    openedFor.current = addressId;
    if (first) openMutate(addressId);
    else updateMutate({ shippingAddressId: addressId });
  }, [addressId, openMutate, updateMutate]);

  const reopen = useCallback(() => {
    if (!addressId) return;
    openKey.current = newIdempotencyKey();
    openMutate(addressId);
  }, [addressId, openMutate]);

  return { session, open, update, place, reopen };
}
