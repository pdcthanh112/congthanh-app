import axiosInstance from '@/config/axiosConfig';
import type { LoyaltyActivity, LoyaltySummary, StoredValueAccount, StoredValueMovement } from '@/models/types';

export const getMyLoyalty = async (): Promise<LoyaltySummary> => (await axiosInstance.get<LoyaltySummary>('loyalty/me')).data;

export const getMyStoredValueAccounts = async (): Promise<StoredValueAccount[]> => (await axiosInstance.get<StoredValueAccount[]>('stored-value/me')).data;

export const getStoredValueHistory = async (accountId: string, limit = 50): Promise<StoredValueMovement[]> =>
  (
    await axiosInstance.get<StoredValueMovement[]>(`stored-value/accounts/${encodeURIComponent(accountId)}/history`, {
      params: { limit },
    })
  ).data;

/** Điểm được cộng và đã dùng, mới nhất trước; trang sau truyền `before` = thời điểm của dòng cuối. */
export const getLoyaltyHistory = async (before?: string | null, limit = 20): Promise<LoyaltyActivity[]> =>
  (await axiosInstance.get<LoyaltyActivity[]>('loyalty/me/history', { params: { before: before ?? undefined, limit } })).data;

/** Nạp thẻ quà tặng vào store credit; gateway giới hạn số lần thử để chặn dò mã. */
export const redeemGiftCard = async (code: string): Promise<StoredValueMovement> =>
  (await axiosInstance.post<StoredValueMovement>('stored-value/gift-cards/redeem', { code })).data;
