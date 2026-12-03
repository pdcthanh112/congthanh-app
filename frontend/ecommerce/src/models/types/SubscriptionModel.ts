import type { SubscriptionStatus } from '@/utils/constants/enum';

export type Subscription = {
  id: string;
  status: SubscriptionStatus;
  currency: string;
  lines: { productId: string; quantity: number }[];
  intervalDays: number;
  nextDeliveryDate: string | null;
  cycle: number;
  pausedUntil: string | null;
  cancelReason: string | null;
};
