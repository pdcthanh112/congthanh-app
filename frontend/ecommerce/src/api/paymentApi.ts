import axiosInstance from '@/config/axiosConfig';
import type { SavedPaymentMethod } from '@/models/types';

const path = (id: string, action = '') => `payment/methods/${encodeURIComponent(id)}${action}`;

export const getSavedPaymentMethods = async (): Promise<SavedPaymentMethod[]> => (await axiosInstance.get<SavedPaymentMethod[]>('payment/methods')).data;

/** Mở phiên lưu thẻ ở Stripe; trả client secret cho Payment Element xác nhận trên trình duyệt. */
export const startCardSetup = async (): Promise<string> => (await axiosInstance.post<{ clientSecret: string }>('payment/methods/setup')).data.clientSecret;

/** Ghi thẻ sau khi Stripe xác nhận SetupIntent (`seti_...`). */
export const confirmCardSetup = async (setupId: string): Promise<SavedPaymentMethod> => (await axiosInstance.post<SavedPaymentMethod>('payment/methods', { setupId })).data;

export const removeSavedPaymentMethod = async (id: string): Promise<void> => {
  await axiosInstance.delete(path(id));
};

export const makeDefaultPaymentMethod = async (id: string): Promise<SavedPaymentMethod> => (await axiosInstance.post<SavedPaymentMethod>(path(id, '/default'))).data;
