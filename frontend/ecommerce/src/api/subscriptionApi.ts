import axiosInstance from '@/config/axiosConfig';
import type { Subscription } from '@/models/types';

const path = (id: string, action = '') => `subscriptions/${encodeURIComponent(id)}${action}`;

export const getMySubscriptions = async (): Promise<Subscription[]> => (await axiosInstance.get<Subscription[]>('subscriptions/mine')).data;

export const skipSubscription = async (id: string): Promise<Subscription> => (await axiosInstance.post<Subscription>(path(id, '/skip'))).data;

export const pauseSubscription = async (id: string, until?: string | null): Promise<Subscription> =>
  (await axiosInstance.post<Subscription>(path(id, '/pause'), { until: until || null })).data;

export const resumeSubscription = async (id: string): Promise<Subscription> => (await axiosInstance.post<Subscription>(path(id, '/resume'))).data;

export const cancelSubscription = async (id: string, reason?: string | null): Promise<Subscription> =>
  (await axiosInstance.post<Subscription>(path(id, '/cancel'), { reason: reason || null })).data;

export const changeSubscriptionInterval = async (id: string, intervalDays: number): Promise<Subscription> =>
  (await axiosInstance.patch<Subscription>(path(id), { intervalDays })).data;

export type CreateSubscriptionInput = {
  lines: { productId: string; quantity: number }[];
  intervalDays: number;
  /** yyyy-MM-dd */
  firstDeliveryDate: string;
  /** Token thẻ đã lưu; payment-service kiểm thẻ thuộc đúng khách trước khi trừ tiền. */
  paymentMethodRef: string;
  currency: string;
  addressId?: string | null;
};

export const createSubscription = async (input: CreateSubscriptionInput): Promise<Subscription> =>
  (await axiosInstance.post<Subscription>('subscriptions', input)).data;
