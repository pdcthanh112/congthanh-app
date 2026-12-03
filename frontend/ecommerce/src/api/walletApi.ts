import axiosInstance from '@/config/axiosConfig';
import type { LoyaltySummary, StoredValueAccount, StoredValueMovement } from '@/models/types';

export const getMyLoyalty = async (): Promise<LoyaltySummary> => (await axiosInstance.get<LoyaltySummary>('loyalty/me')).data;

export const getMyStoredValueAccounts = async (): Promise<StoredValueAccount[]> => (await axiosInstance.get<StoredValueAccount[]>('stored-value/me')).data;

export const getStoredValueHistory = async (accountId: string, limit = 50): Promise<StoredValueMovement[]> =>
  (
    await axiosInstance.get<StoredValueMovement[]>(`stored-value/accounts/${encodeURIComponent(accountId)}/history`, {
      params: { limit },
    })
  ).data;
