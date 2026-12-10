'use client';

import { getSavedPaymentMethods } from '@/api/paymentApi';
import { getMyLoyalty, getMyStoredValueAccounts } from '@/api/walletApi';
import { PAYMENT_METHOD_KEY, WALLET_KEY } from '@/utils/constants/queryKey';
import { useQuery } from '@tanstack/react-query';

export const useMyLoyalty = (enabled = true) =>
  useQuery({
    queryKey: [WALLET_KEY, 'loyalty'],
    queryFn: getMyLoyalty,
    enabled,
    staleTime: 30_000,
  });

export const useMyStoredValueAccounts = (enabled = true) =>
  useQuery({
    queryKey: [WALLET_KEY, 'stored-value'],
    queryFn: getMyStoredValueAccounts,
    enabled,
    staleTime: 30_000,
  });

export const useSavedPaymentMethods = (enabled = true) =>
  useQuery({
    queryKey: [PAYMENT_METHOD_KEY],
    queryFn: getSavedPaymentMethods,
    enabled,
    staleTime: 30_000,
  });
