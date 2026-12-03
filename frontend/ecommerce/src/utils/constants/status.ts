import type { BadgeTone } from '@/components/custom';
import { OrderStatus, type ReturnStatus, type SubscriptionAction, type SubscriptionStatus } from './enum';

export const CANCELLABLE_STATUSES: readonly string[] = [OrderStatus.PLACED, 'PENDING', OrderStatus.PREPARING];

export const DELIVERED_STATUSES: readonly string[] = [OrderStatus.DELIVERED, OrderStatus.COMPLETED];

export const CANCELLABLE_RETURN_STATUSES: readonly ReturnStatus[] = ['REQUESTED'];

export const SUBSCRIPTION_ACTIONS_BY_STATUS: Record<SubscriptionStatus, readonly SubscriptionAction[]> = {
  ACTIVE: ['skip', 'pause', 'cancel'],
  PAUSED: ['resume', 'cancel'],
  PAST_DUE: ['cancel'],
  CANCELLED: [],
};

export const ORDER_STATUS_TONE: Record<string, BadgeTone> = {
  [OrderStatus.PLACED]: 'info',
  PENDING: 'info',
  [OrderStatus.PREPARING]: 'warning',
  [OrderStatus.SHIPPING]: 'warning',
  [OrderStatus.DELIVERED]: 'success',
  [OrderStatus.COMPLETED]: 'success',
  [OrderStatus.CANCELLED]: 'danger',
  [OrderStatus.RETURNED]: 'accent',
  [OrderStatus.FAILED]: 'neutral',
};

export const RETURN_STATUS_TONE: Record<ReturnStatus, BadgeTone> = {
  REQUESTED: 'info',
  APPROVED: 'info',
  REJECTED: 'danger',
  RECEIVED: 'warning',
  REFUND_PENDING: 'warning',
  REFUNDED: 'success',
  REFUND_FAILED: 'danger',
  CANCELLED: 'neutral',
};

export const SUBSCRIPTION_STATUS_TONE: Record<SubscriptionStatus, BadgeTone> = {
  ACTIVE: 'success',
  PAUSED: 'warning',
  PAST_DUE: 'danger',
  CANCELLED: 'neutral',
};
